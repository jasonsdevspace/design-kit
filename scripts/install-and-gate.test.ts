// @vitest-environment node
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

/*
 * Promises no workflow linter checks: the kit runs nothing of its own when it is installed, the
 * required Browser tests job waits on every job that runs browser tests, in each engine and over
 * the site, and fails when any of them did, so a browser job added to CI cannot pass a pull request
 * unseen, and the deploy puts only the commit at the head of main on Pages. The installed
 * Playwright splits each job's shards by the weights CI gives them. The quarantine leaves an engine
 * out only where Playwright lists none of its tests. No workflow or local action writes an
 * expression into a shell line, and the run that repeats a test by hand runs on its engine's CI
 * runner and worker count and refuses an input outside its bounds.
 */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

interface Step {
    readonly id?: string;
    readonly name?: string;
    readonly if?: string;
    readonly uses?: string;
    readonly run?: string;
    readonly env?: Record<string, string>;
    readonly with?: Record<string, unknown>;
}

interface Job {
    readonly name?: string;
    readonly 'runs-on'?: string;
    readonly needs?: string | readonly string[];
    readonly if?: string;
    readonly uses?: string;
    readonly permissions?: Record<string, string>;
    readonly environment?: unknown;
    readonly outputs?: Record<string, string>;
    readonly strategy?: {
        readonly matrix?: { readonly shard?: readonly number[]; readonly engine?: string };
    };
    readonly steps?: readonly Step[];
}

interface Workflow {
    readonly on: Record<string, unknown>;
    readonly permissions?: Record<string, string>;
    readonly concurrency?: Record<string, unknown>;
    readonly jobs: Record<string, Job>;
}

/*
 * A job runs browser tests when a step runs Playwright, directly or through the e2e script, so a
 * job that names its engine through a matrix counts as well. A quarantine project's tests report
 * and never block, so a job that runs one is left out, whether its project is named outright or
 * built from a variable.
 */
const runsBlockingBrowserTests = ({ steps }: Job) =>
    (steps ?? []).some(({ run }) => /\b(?:playwright test|npm run e2e)\b/.test(run ?? '')) &&
    !(steps ?? []).some(({ run }) => /--project[ =]["']?[^\s"']*-quarantine\b/.test(run ?? ''));

const workflow = (name: string) => parse(read(`.github/workflows/${name}.yml`)) as Workflow;

/** The steps of one of the repository's own actions, which its workflows' jobs run as a step. */
const actionSteps = (name: string) =>
    (parse(read(`.github/actions/${name}/action.yml`)) as { runs: { steps: readonly Step[] } }).runs
        .steps;

describe('the kit and CI', () => {
    it('publish a kit that runs no script of its own when it is installed', () => {
        const manifest = JSON.parse(read('packages/design-kit/package.json')) as {
            scripts?: Record<string, string>;
        };
        expect(
            Object.keys(manifest.scripts ?? {}).filter((name) =>
                /^(?:pre|post)?install$/.test(name)
            )
        ).toEqual([]);
    });

    it('count a job as a browser job by what it runs, leaving out a quarantine project', () => {
        const job = (run: string): Job => ({ steps: [{ run }] });
        expect(
            runsBlockingBrowserTests(job('npm run e2e -- --project "${{ matrix.engine }}"'))
        ).toBe(true);
        expect(runsBlockingBrowserTests(job('npx playwright test --project webkit'))).toBe(true);
        expect(runsBlockingBrowserTests(job('npm run e2e -- --project webkit-quarantine'))).toBe(
            false
        );
        expect(runsBlockingBrowserTests(job('npm run e2e -- --project "$ENGINE-quarantine"'))).toBe(
            false
        );
        expect(runsBlockingBrowserTests(job('npm run build'))).toBe(false);
    });

    it("keep the required Browser tests as a gate on every engine's job and both site jobs", () => {
        const { jobs } = parse(read('.github/workflows/ci.yml')) as {
            jobs: Record<string, Job>;
        };
        const browserJobs = Object.entries(jobs)
            .filter(([, job]) => runsBlockingBrowserTests(job))
            .map(([id]) => id);
        const gate = jobs['browser'];
        expect(browserJobs).toContain('chromium');
        expect(browserJobs).toContain('webkit');
        expect(browserJobs).toContain('firefox');
        expect(browserJobs).toContain('site-kit');
        expect(browserJobs).toContain('site');
        expect([...(gate?.needs ?? [])].sort()).toEqual(browserJobs.sort());
        // Without it a failed job skips the gate, and GitHub counts a skipped required check as
        // passed.
        expect(gate?.if).toBe('always()');
        expect(gate?.steps?.[0]?.env?.['RESULTS']).toBe("${{ join(needs.*.result, ' ') }}");
        expect(gate?.steps?.[0]?.env?.['LEFT_OUT']).toBe(
            '${{ inputs.browser-checks-passed == true }}'
        );
        // Its own script, run as the runner runs it, on what the needed jobs can end as. A run that
        // leaves them out has to have skipped every one, and any other has to have passed them all.
        const passes = (leftOut: string, results: readonly string[]) =>
            spawnSync('bash', ['-e', '-c', gate?.steps?.[0]?.run ?? 'exit 1'], {
                env: { PATH: process.env['PATH'], LEFT_OUT: leftOut, RESULTS: results.join(' ') },
            }).status === 0;
        for (const [leftOut, good] of [
            ['false', 'success'],
            ['', 'success'],
            ['true', 'skipped'],
        ] as const) {
            const every = browserJobs.map(() => good);
            for (const result of ['success', 'failure', 'cancelled', 'skipped'])
                for (const at of browserJobs.keys())
                    expect(
                        passes(leftOut, every.with(at, result as typeof good)),
                        `${leftOut} with one ${result}`
                    ).toBe(result === good);
            expect(passes(leftOut, []), `${leftOut} with no result`).toBe(false);
        }
    });

    // Playwright's documentation does not name the variable the weights go in. An upgrade that
    // dropped it would split the shards evenly again with no error, and the slowest would lose its
    // room under the time limit. The heaviest shard is listed with the weights and without, which
    // opens no browser, and the weights must give it more tests.
    it.each(['chromium', 'site', 'site-kit', 'webkit', 'firefox'])(
        'split the %s shards by weights the installed Playwright reads',
        (id) => {
            const { strategy, steps } = workflow('ci').jobs[id] ?? {};
            const total = strategy?.matrix?.shard?.length ?? 0;
            const name = 'PWTEST_SHARD_WEIGHTS';
            const step = (steps ?? []).find(({ env }) => env?.[name] !== undefined);
            const weights = step?.env?.[name] ?? '';
            // The folder and the engine the job's own line names, so the tests listed are its own.
            const [, folder, engine = ''] =
                /(?:playwright test|npm run e2e --) (?:(packages\/[\w-]+) )?--project (\w+) --shard "\$SHARD\/\$SHARDS"/.exec(
                    step?.run ?? ''
                ) ?? [];
            const shares = weights.split(':').map(Number);
            const heaviest = shares.indexOf(Math.max(...shares)) + 1;
            const listed = (value: string) =>
                execFileSync(
                    process.execPath,
                    [
                        'node_modules/@playwright/test/cli.js',
                        'test',
                        ...(folder === undefined ? [] : [folder]),
                        '--list',
                        `--project=${engine}`,
                        `--shard=${String(heaviest)}/${String(total)}`,
                    ],
                    {
                        cwd: new URL('..', import.meta.url),
                        env: { ...process.env, [name]: value },
                        encoding: 'utf8',
                    }
                )
                    .split('\n')
                    .filter((line) => line.includes(`[${engine}]`)).length;
            const even = listed('');
            expect(even).toBeGreaterThan(0);
            expect(listed(weights)).toBeGreaterThan(even);
        },
        60_000
    );
});

describe('the quarantine workflow', () => {
    const { jobs } = workflow('quarantine');
    const step = (jobs['listed']?.steps ?? []).find(({ id }) => id === 'listed');
    const NONE = 'Listing tests:\nTotal: 0 tests in 0 files';
    const ONE = 'Listing tests:\n  [e] › a.spec.ts:1:1 › a\nTotal: 1 test in 1 file';

    /** What the step writes for the job after it, with npx standing in for Playwright's list. */
    const engines = (npx: string) => {
        const at = mkdtempSync(join(tmpdir(), 'quarantine-'));
        try {
            const output = join(at, 'output');
            writeFileSync(output, '');
            const { status } = spawnSync(
                'bash',
                ['-e', '-c', `npx() { ${npx}; }\n${step?.run ?? ''}`],
                { env: { PATH: process.env['PATH'], GITHUB_OUTPUT: output, NONE, ONE } }
            );
            return { status, output: readFileSync(output, 'utf8').trim() };
        } finally {
            rmSync(at, { recursive: true, force: true });
        }
    };

    it.each([
        ['no engine where no test is tagged', 'echo "$NONE"', []],
        [
            'the one engine with a test tagged for it',
            'case "$*" in *webkit*) echo "$ONE" ;; *) echo "$NONE" ;; esac',
            ['webkit'],
        ],
        [
            'every engine where the list reads another way',
            'echo "Nothing"',
            ['chromium', 'webkit', 'firefox'],
        ],
    ])('starts %s', (_name, npx, expected) => {
        expect(engines(npx)).toEqual({ status: 0, output: `engines=${JSON.stringify(expected)}` });
    });

    // A failed step stops the job after it, so a list that failed never reads as nothing to run.
    it.each(['chromium', 'webkit', 'firefox'])(
        'fails with no answer where the list fails in %s',
        (engine) => {
            const failed = engines(`echo "$NONE"; case "$*" in *${engine}*) return 1 ;; esac`);
            expect(failed.status).not.toBe(0);
            expect(failed.output).toBe('');
        }
    );

    it('starts a job for each engine listed, and none where the list is empty', () => {
        const { needs, if: when, strategy } = jobs['quarantine'] ?? {};
        expect(needs).toBe('listed');
        expect(when).toBe("needs.listed.outputs.engines != '[]'");
        expect(strategy?.matrix?.engine).toBe('${{ fromJSON(needs.listed.outputs.engines) }}');
    });
});

describe('the deploy', () => {
    const { on, concurrency, jobs } = workflow('deploy');
    const gate = jobs['head'] ?? {};
    const deploy = jobs['deploy'] ?? {};
    const steps = deploy.steps ?? [];
    const IS_HEAD = "steps.head.outputs.head == 'true'";

    it('runs on a push to main, after the checks ci.yml runs when called, and ci.yml on no push', () => {
        expect(Object.keys(on)).toEqual(['push']);
        expect(on['push']).toEqual({ branches: ['main'] });
        expect(Object.keys(workflow('ci').on)).toEqual(['pull_request', 'workflow_call']);
        expect(jobs['checks']?.uses).toBe('$/.github/workflows/ci.yml');
    });

    it('runs one deploy at a time, never canceling one under way', () => {
        expect(concurrency).toEqual({
            group: 'deploy',
            'cancel-in-progress': false,
        });
    });

    it('deploys only the commit at the head of main, checked before the deploy job and again in it', () => {
        // A job of its own with no environment, so a commit left out records no deployment.
        expect(gate.name).toBe('Check the commit is the head of main');
        expect(gate.environment).toBeUndefined();
        expect(gate.permissions).toEqual({ contents: 'read' });
        expect(gate.needs).toBe('checks');
        // By name, since a job skipped among the checks would otherwise skip this one.
        expect(gate.if).toBe("needs.checks.result == 'success' && !cancelled()");
        expect(gate.outputs).toEqual({ head: '${{ steps.head.outputs.head }}' });
        const check = (gate.steps ?? []).find((step) => step.id === 'head');
        expect(check?.run).toContain('gh api "repos/$GITHUB_REPOSITORY/commits/main" -q .sha');
        expect(check?.run).toContain('echo "head=true" >> "$GITHUB_OUTPUT"');
        expect(check?.run).toContain('echo "head=false" >> "$GITHUB_OUTPUT"');
        expect(check?.run).toContain('::notice::');

        expect(deploy.needs).toEqual(['checks', 'site', 'head']);
        expect(deploy.if).toBe(
            "needs.checks.result == 'success' && needs.site.result == 'success' && " +
                "needs.head.outputs.head == 'true' && !cancelled()"
        );
        expect(deploy.permissions).toEqual({
            contents: 'read',
            pages: 'write',
            'id-token': 'write',
        });
        // The same block again as the deploy job's first step, since "Re-run failed jobs" keeps
        // the check job's first output and a merge can land after that job has run. The two read
        // exactly alike, so they cannot drift apart, and every step after it waits on its output.
        const [first, ...later] = steps;
        expect(first?.id).toBe('head');
        expect(first?.name).toBe('Check the commit is still the head of main');
        expect(first?.run).toBe(check?.run);
        expect(first?.env).toEqual(check?.env);
        // A commit left out ends with a notice, not a failed run.
        for (const step of [check, first]) expect(step?.run).not.toMatch(/\bexit 1\b/);
        expect(later.map((step) => step.name)).toEqual([
            'Configure Pages',
            'Deploy to GitHub Pages',
            'Summarize the deploy',
        ]);
        for (const step of later) expect(step.if, step.name).toBe(IS_HEAD);
    });

    /**
     * What a check says of a commit where main's newest is another or the same. A stand-in for `gh`
     * puts the check's own filter through jq, as `gh` does, and refuses any other call.
     */
    const answer = (check: Step | undefined, commit: string, newest: string) => {
        const at = mkdtempSync(join(tmpdir(), 'deploy-head-'));
        try {
            const gh = join(at, 'gh');
            writeFileSync(
                gh,
                `#!/usr/bin/env bash
[ "$1 $2 $3" = "api repos/owner/name/commits/main -q" ] || exit 1
printf '{"sha":"%s"}' "$NEWEST" | jq -r "$4"
`,
                { mode: 0o755 }
            );
            const output = join(at, 'output');
            writeFileSync(output, '');
            const { status, stdout } = spawnSync('bash', ['-e', '-c', check?.run ?? 'exit 1'], {
                encoding: 'utf8',
                env: {
                    PATH: `${at}:${process.env['PATH'] ?? ''}`,
                    NEWEST: newest,
                    GITHUB_REPOSITORY: 'owner/name',
                    GITHUB_SHA: commit,
                    GITHUB_OUTPUT: output,
                },
            });
            return { status, stdout, output: readFileSync(output, 'utf8') };
        } finally {
            rmSync(at, { recursive: true, force: true });
        }
    };

    // Only the check job's step is run, since the deploy job's is held above to the same text.
    it('says to deploy the newest commit of main and no older one', () => {
        const check = (gate.steps ?? []).find((step) => step.id === 'head');
        const newest = 'b'.repeat(40);
        const older = 'a'.repeat(40);
        expect(answer(check, newest, newest)).toEqual({
            status: 0,
            stdout: '',
            output: 'head=true\n',
        });
        expect(answer(check, older, newest)).toEqual({
            status: 0,
            stdout: `::notice::A newer commit, ${newest}, is on main, so ${older} is left out.\n`,
            output: 'head=false\n',
        });
    });

    it('checks nothing out in the job that holds the token that deploys', () => {
        expect(steps.length).toBeGreaterThan(0);
        expect(steps.filter((step) => /^actions\/checkout@/.test(step.uses ?? ''))).toEqual([]);
    });
});

describe('every workflow and local action', () => {
    // An expression in a shell line is pasted into the script before the shell reads it, so a
    // typed input or an event's text could run as a command. A value reaches a script through
    // `env:` instead, where the shell reads it as data.
    const pasted = (steps: readonly Step[]) =>
        steps.filter(({ run }) => (run ?? '').includes('${{')).map(({ name }) => name);

    it.each(readdirSync(new URL('../.github/workflows/', import.meta.url)))(
        '%s writes no expression into a shell line',
        (file) => {
            const { jobs } = parse(read(`.github/workflows/${file}`)) as Workflow;
            expect(pasted(Object.values(jobs).flatMap(({ steps }) => steps ?? []))).toEqual([]);
        }
    );

    it.each(readdirSync(new URL('../.github/actions/', import.meta.url)))(
        'the %s action writes no expression into a shell line',
        (name) => {
            expect(pasted(actionSteps(name))).toEqual([]);
        }
    );
});

describe('the run that repeats a test', () => {
    const { on, permissions, jobs } = workflow('repeat');
    const ci = workflow('ci').jobs;
    const job = jobs['repeat'] ?? {};
    const steps = job.steps ?? [];
    const step = (name: string): Step => {
        const found = steps.find((s) => s.name === name);
        if (found === undefined) throw new Error(`repeat.yml has no step named ${name}`);
        return found;
    };
    const inputs = (on['workflow_dispatch'] as { inputs: Record<string, Record<string, unknown>> })
        .inputs;
    const engines = ['chromium', 'webkit', 'firefox'] as const;

    /** Runs a step's script with bash, as the runner does, in the checkout's root. */
    const runStep = (name: string, env: Record<string, string>, before = '') =>
        execFileSync('bash', ['-e', '-c', `${before}\n${step(name).run ?? ''}`], {
            cwd: new URL('..', import.meta.url),
            env: { ...process.env, ...env },
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'pipe'],
        });

    it('is started by hand alone, with the engine, the spec, a title and the repeats', () => {
        expect(Object.keys(on)).toEqual(['workflow_dispatch']);
        expect(permissions).toEqual({ contents: 'read' });
        expect(inputs['engine']).toMatchObject({ type: 'choice', options: [...engines] });
        expect(inputs['spec']).toMatchObject({ type: 'string', required: true });
        expect(inputs['title']).toMatchObject({ type: 'string', required: false });
        expect(inputs['repeats']).toMatchObject({ type: 'number', required: true });
        // Every engine it offers has shards of its own in CI.
        for (const engine of engines) expect(ci[engine]?.steps).toBeDefined();
    });

    it("runs on each engine's CI runner and worker count, with retries off", () => {
        const workers = (engine: string) =>
            /--workers (\d+)/.exec(
                (ci[engine]?.steps ?? []).map(({ run }) => run ?? '').join('\n')
            )?.[1] ?? '';
        expect(ci['firefox']?.['runs-on']).toBe(ci['chromium']?.['runs-on']);
        expect(workers('chromium')).toBe('');
        expect(workers('firefox')).toBe('');
        const mac = ci['webkit']?.['runs-on'] ?? '';
        const ubuntu = ci['chromium']?.['runs-on'] ?? '';
        expect(job['runs-on']).toBe(`\${{ inputs.engine == 'webkit' && '${mac}' || '${ubuntu}' }}`);
        expect(step('Repeat the test').env?.['WORKERS']).toBe(
            `\${{ inputs.engine == 'webkit' && '${workers('webkit')}' || '' }}`
        );
        expect(step('Repeat the test').run).toMatch(
            /npm run e2e -- .*--retries 0 --repeat-each "\$REPEATS"/
        );
    });

    it('hands every input to a script through its environment, under its own name', () => {
        // The browser's install is a local action, whose own step hands the engine on the same way.
        expect(step('Install the browser').with).toEqual({ engine: '${{ inputs.engine }}' });
        for (const { env } of [...steps, ...actionSteps('browser')]) {
            for (const [name, value] of Object.entries(env ?? {})) {
                const input = /^\$\{\{ inputs\.(\w+) \}\}$/.exec(value)?.[1];
                if (input !== undefined) expect(name).toBe(input.toUpperCase());
            }
        }
        expect(Object.keys(step('Repeat the test').env ?? {}).sort()).toEqual(
            ['ENGINE', 'REPEATS', 'SPEC', 'TITLE', 'WORKERS'].sort()
        );
    });

    it('keeps the report of a failed run as a CI shard does', () => {
        const kept = ({ uses, if: when, with: given }: Step) => ({
            uses,
            when,
            path: given?.['path'],
            retention: given?.['retention-days'],
        });
        const shard = (ci['webkit']?.steps ?? []).find(
            (s) => s.name === 'Keep the report of a failed run'
        );
        expect(shard).toBeDefined();
        expect(kept(step('Keep the report of a failed run'))).toEqual(kept(shard ?? {}));
        expect(steps.at(-1)?.name).toBe('Keep the report of a failed run');
    });

    it('checks the inputs before anything is installed', () => {
        const names = steps.map(({ name }) => name);
        expect(names.indexOf('Check the inputs')).toBeLessThan(
            names.indexOf('Set up Node and the dependencies')
        );
        expect(names.indexOf('Check the inputs')).toBeGreaterThan(-1);
    });

    const ok = {
        ENGINE: 'webkit',
        SPEC: 'packages/design-kit/e2e/status-heard.spec.tsx',
        REPEATS: '20',
    };

    it.each([
        ['one repeat', { REPEATS: '1' }],
        ['twenty repeats', { REPEATS: '20' }],
        [
            'a site spec in Chromium',
            { ENGINE: 'chromium', SPEC: 'packages/site/e2e/install.spec.ts' },
        ],
    ])('takes %s', (_name, change) => {
        expect(() => runStep('Check the inputs', { ...ok, ...change })).not.toThrow();
    });

    it.each([
        ['an engine it does not offer', { ENGINE: 'safari' }],
        ['no repeats', { REPEATS: '0' }],
        ['21 repeats', { REPEATS: '21' }],
        ['a fraction', { REPEATS: '2.5' }],
        ['a negative count', { REPEATS: '-1' }],
        ['a title over two lines', { TITLE: 'a\n::warning::b' }],
        ['a title with a tab', { TITLE: 'a\tb' }],
        ['an empty count', { REPEATS: '' }],
        ['a file outside a spec folder', { SPEC: 'packages/design-kit/src/kept.ts' }],
        ['a spec that does not exist', { SPEC: 'packages/design-kit/e2e/missing.spec.ts' }],
        ['a path that climbs out', { SPEC: 'packages/design-kit/e2e/../../../package.spec.ts' }],
        ['a command', { SPEC: 'packages/design-kit/e2e/$(touch x).spec.ts' }],
        [
            'a spec behind a leading dash',
            { SPEC: '-packages/design-kit/e2e/status-heard.spec.tsx' },
        ],
    ])('refuses %s', (_name, change) => {
        expect(() => runStep('Check the inputs', { ...ok, ...change })).toThrow();
    });

    /** The arguments the repeat step hands Playwright, with npm standing in to print them. */
    const args = (env: Record<string, string>) =>
        runStep('Repeat the test', env, 'npm() { printf "%s\\n" "$@"; }').trimEnd().split('\n');

    it('matches the spec and the title only as written', () => {
        const title = "-a (title) with [every] .* sign? {1} ^and$ | back\\slash /or/ 'quote'";
        const given = args({ ...ok, TITLE: title, WORKERS: '2' });
        const file = new RegExp(given[3] ?? '', 'gi');
        expect(file.test('/home/runner/work/packages/design-kit/e2e/status-heard.spec.tsx')).toBe(
            true
        );
        for (const other of [
            '/w/packages/design-kit/e2e/status-heard.spec.tsx.orig',
            '/w/packages/design-kit/e2e/status-heardXspec.tsx',
            '/w/otherpackages/design-kit/e2e/status-heard.spec.tsx',
        ]) {
            file.lastIndex = 0;
            expect(file.test(other), other).toBe(false);
        }
        const grep = given.find((arg) => arg.startsWith('--grep='))?.slice('--grep='.length);
        expect(new RegExp(grep ?? '', 'i').test(` webkit status-heard.spec.tsx ${title}`)).toBe(
            true
        );
        expect(new RegExp(grep ?? '', 'i').test('-a title with every sign')).toBe(false);
        expect(given).toContain('--retries');
        expect(given.slice(given.indexOf('--workers'), given.indexOf('--workers') + 2)).toEqual([
            '--workers',
            '2',
        ]);
    });

    it('runs the whole spec without a title, on the default workers outside WebKit', () => {
        const given = args({ ...ok, ENGINE: 'chromium', TITLE: '', WORKERS: '' });
        expect(given.some((arg) => arg.startsWith('--grep'))).toBe(false);
        expect(given).not.toContain('--workers');
        expect(given).toEqual(
            expect.arrayContaining(['--project', 'chromium', 'chromium-quarantine'])
        );
    });
});
