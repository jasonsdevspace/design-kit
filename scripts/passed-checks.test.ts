// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

/*
 * A merge leaves the browser and Lighthouse jobs out only where a pull request has already passed
 * every check over the files it puts on main. The deploy's lookup is run here with its own shell
 * and filters against answers in the shape GitHub gives, and the conditions around it are read, so
 * every other run, a release's included, runs every job.
 */

interface Step {
    readonly name?: string;
    readonly uses?: string;
    readonly run?: string;
    readonly env?: Record<string, string>;
}

interface Job {
    readonly name?: string;
    readonly needs?: string | readonly string[];
    readonly if?: string;
    readonly uses?: string;
    readonly with?: Record<string, unknown>;
    readonly permissions?: Record<string, string>;
    readonly outputs?: Record<string, string>;
    readonly steps?: readonly Step[];
}

interface Workflow {
    readonly on: Record<string, unknown>;
    readonly jobs: Record<string, Job>;
}

const folder = new URL('../.github/workflows/', import.meta.url);
const workflow = (name: string) =>
    parse(readFileSync(new URL(`${name}.yml`, folder), 'utf8')) as Workflow;

const ci = workflow('ci');
const deploy = workflow('deploy').jobs;
const release = workflow('release').jobs;

/** The gate, which needs every browser job, and the jobs a merge can leave out. */
const gate = ci.jobs['browser'] ?? {};
const leftOut = [...(gate.needs ?? []), 'lighthouse'];
/** What the ruleset requires of ci.yml: the gate, and each job the gate does not wait on. */
const required = Object.entries(ci.jobs)
    .filter(([id]) => !(gate.needs ?? []).includes(id))
    .map(([, { name }]) => name ?? '');

const lookup = deploy['passed'] ?? {};
const step = lookup.steps?.[0] ?? {};

const TREE = 'a'.repeat(40);
const OTHER = 'c'.repeat(40);
/** The commit on main, and the one the run checked, the branch merged into its base. */
const MAIN = 'b'.repeat(40);
const CHECKED = 'd'.repeat(40);

/** The gate step's name as GitHub writes it, on a pull request that is ready or a draft. */
const stepName = (draft: boolean) =>
    (gate.steps?.[0]?.name ?? '')
        .replace('${{ github.sha }}', CHECKED)
        .replace(
            "${{ github.event.pull_request.draft == true && ', on a draft' || '' }}",
            draft ? ', on a draft' : ''
        );

const passing = {
    id: 7,
    run_attempt: 2,
    head_commit: { tree_id: TREE },
    head_repository: { id: 1 },
    repository: { id: 1 },
    path: '.github/workflows/ci.yml',
    event: 'pull_request',
    status: 'completed',
    conclusion: 'success',
};

/** The jobs of a run that passed, the gate naming the commit it checked. */
const jobsWith = (gateName = stepName(false), gateStep = 'success') =>
    [...required, 'Browser tests in WebKit, shard 1 of 5'].map((name) => ({
        name,
        conclusion: 'success',
        steps: [
            { name: 'Set up job', conclusion: 'success' },
            ...(name === 'Browser tests' ? [{ name: gateName, conclusion: gateStep }] : []),
        ],
    }));
const passed = jobsWith();
const page = (jobs: readonly object[], total = jobs.length) => ({ total_count: total, jobs });

interface Given {
    readonly runs?: readonly object[];
    /** The jobs of a run's attempt, by both numbers. */
    readonly jobs?: Readonly<Record<string, object>>;
    readonly checked?: string;
    /** A path whose call fails as a refused one does, with the error's body printed. */
    readonly down?: string;
}

/**
 * What the lookup answers where GitHub gives these runs and jobs. A stand-in for `gh` puts the
 * lookup's own filter through jq, as `gh` does, and refuses a path it does not know.
 */
const answer = ({
    runs = [passing],
    jobs = { '7-2': page(passed) },
    checked = TREE,
    down = '',
}: Given = {}) => {
    const at = mkdtempSync(join(tmpdir(), 'passed-checks-'));
    try {
        const write = (name: string, value: unknown) => {
            writeFileSync(join(at, `${name}.json`), JSON.stringify(value));
        };
        write(MAIN, { tree: { sha: TREE } });
        write(CHECKED, { tree: { sha: checked } });
        write('runs', { total_count: runs.length, workflow_runs: runs });
        for (const [run, body] of Object.entries(jobs)) write(run, body);
        const gh = join(at, 'gh');
        writeFileSync(
            gh,
            `#!/usr/bin/env bash
if [ -n "$DOWN" ] && [[ "$2" == *"$DOWN"* ]]; then echo '{"message":"Not Found"}'; exit 1; fi
case "$2" in
    repos/owner/name/git/commits/*) file="\${2##*/}" ;;
    "repos/owner/name/actions/workflows/ci.yml/runs?event=pull_request&status=success&per_page=100") file=runs ;;
    repos/owner/name/actions/runs/*/attempts/*/jobs"?per_page=100")
        file="\${2#*/actions/runs/}"
        file="\${file%/jobs*}"
        file="\${file/\\/attempts\\//-}" ;;
    *) exit 1 ;;
esac
[ "$1 $3" = "api -q" ] && jq -r "$4" "$FOLDER/$file.json"
`
        );
        chmodSync(gh, 0o755);
        const { GH_TOKEN: _token, ...env } = step.env ?? {};
        const ran = spawnSync('bash', ['-e', '-c', step.run ?? 'exit 1'], {
            encoding: 'utf8',
            env: {
                ...env,
                PATH: `${at}:${process.env['PATH'] ?? ''}`,
                FOLDER: at,
                DOWN: down,
                GITHUB_REPOSITORY: 'owner/name',
                GITHUB_SHA: MAIN,
                GITHUB_OUTPUT: join(at, 'output'),
            },
        });
        expect(ran.status, ran.stderr).toBe(0);
        return readFileSync(join(at, 'output'), 'utf8').trim();
    } finally {
        rmSync(at, { recursive: true, force: true });
    }
};

describe('looking for a pass over the files a merge puts on main', () => {
    it('finds a pull request that passed every check over the same files', () => {
        expect(answer()).toBe('passed=true');
        // A run that does not count comes first, and the one after it does.
        expect(
            answer({
                runs: [{ ...passing, id: 8 }, passing],
                jobs: { '7-2': page(passed), '8-2': page(jobsWith(stepName(true))) },
            })
        ).toBe('passed=true');
    });

    const without = (name: string) => passed.filter((job) => job.name !== name);
    const ending = (name: string, conclusion: string | null) =>
        passed.map((job) => (job.name === name ? { ...job, conclusion } : job));

    it.each<[string, Given]>([
        ['no run at all', { runs: [] }],
        ['a run over other files', { runs: [{ ...passing, head_commit: { tree_id: OTHER } }] }],
        ['a run from a fork', { runs: [{ ...passing, head_repository: { id: 2 } }] }],
        ['a run from a fork since deleted', { runs: [{ ...passing, head_repository: null }] }],
        ['another workflow', { runs: [{ ...passing, path: '.github/workflows/repeat.yml' }] }],
        ['a run started by hand', { runs: [{ ...passing, event: 'workflow_dispatch' }] }],
        ['a run started again and still going', { runs: [{ ...passing, status: 'in_progress' }] }],
        ['a run that failed', { runs: [{ ...passing, conclusion: 'failure' }] }],
        ["a draft's run", { jobs: { '7-2': page(jobsWith(stepName(true))) } }],
        [
            'a pass on an earlier attempt alone',
            { jobs: { '7-1': page(passed), '7-2': page(ending('Browser tests', 'failure')) } },
        ],
        [
            'a shard that failed beside a gate that passed',
            { jobs: { '7-2': page(ending('Browser tests in WebKit, shard 1 of 5', 'failure')) } },
        ],
        ['a page that leaves a job out', { jobs: { '7-2': page(passed, passed.length + 1) } }],
        ['files its base changed', { checked: OTHER }],
        ['a gate that names no commit', { jobs: { '7-2': page(jobsWith('Every job passed')) } }],
        [
            'a gate step that did not pass',
            { jobs: { '7-2': page(jobsWith(undefined, 'failure')) } },
        ],
        ['an error about the commit on main', { down: `/git/commits/${MAIN}` }],
        ['an error about the commit checked', { down: `/git/commits/${CHECKED}` }],
        ['an error about the runs', { down: '/workflows/' }],
        ['an error about the jobs', { down: '/jobs' }],
    ])('runs every check on %s', (_name, given) => {
        expect(answer(given)).toBe('passed=false');
    });

    it.each(required)('runs every check where %s is missing or did not pass', (name) => {
        expect(answer({ jobs: { '7-2': page(without(name)) } })).toBe('passed=false');
        for (const conclusion of ['failure', 'cancelled', 'skipped', null])
            expect(
                answer({ jobs: { '7-2': page(ending(name, conclusion)) } }),
                String(conclusion)
            ).toBe('passed=false');
    });

    it('asks for each job of ci.yml the ruleset requires, by the name it has there', () => {
        const asked = JSON.parse(step.env?.['REQUIRED'] ?? '[]') as string[];
        expect(required).toContain('Browser tests');
        expect([...asked].sort()).toEqual([...required].sort());
    });

    it('reads the runs in a job of its own that can write nothing and runs no other code', () => {
        expect(lookup.permissions).toEqual({ contents: 'read', actions: 'read' });
        expect(lookup.outputs).toEqual({ passed: '${{ steps.passed.outputs.passed }}' });
        expect(lookup.steps).toHaveLength(1);
        expect(step.uses).toBeUndefined();
        expect(step.run).not.toMatch(/\b(?:npm|npx|node|git (?:clone|fetch))\b/);
    });
});

describe('leaving the browser and Lighthouse jobs out', () => {
    it('is for a plain yes from the lookup, and the checks run whatever became of it', () => {
        const { needs, if: when, with: given } = deploy['checks'] ?? {};
        expect(needs).toBe('passed');
        expect(when).toBe('${{ !cancelled() }}');
        expect(given).toEqual({
            'browser-checks-passed': "${{ needs.passed.outputs.passed == 'true' }}",
        });
    });

    it('leaves out those jobs alone, and only where the input says so', () => {
        const { inputs } = ci.on['workflow_call'] as { inputs: Record<string, unknown> };
        expect(inputs).toMatchObject({
            'browser-checks-passed': { type: 'boolean', default: false },
        });
        for (const [id, job] of Object.entries(ci.jobs)) {
            if (id === 'browser') continue;
            expect(job.if, id).toBe(
                leftOut.includes(id) ? 'inputs.browser-checks-passed != true' : undefined
            );
            // A job that waits on one left out would be left out with it.
            expect(job.needs, id).toBeUndefined();
        }
    });

    it('still builds the site, asking for the result of the checks by name', () => {
        // A job skipped among the checks would otherwise skip the ones after it.
        expect(deploy['site']?.needs).toBe('checks');
        expect(deploy['site']?.if).toBe("needs.checks.result == 'success' && !cancelled()");
    });

    it('is never asked for by a release, whose package comes from a job that always runs', () => {
        expect(release['checks']?.uses).toBe('$/.github/workflows/ci.yml');
        expect(release['checks']?.with).toBeUndefined();
        const { outputs } = ci.on['workflow_call'] as {
            outputs: Record<string, { value: string }>;
        };
        expect(outputs['package-sha256']?.value).toBe('${{ jobs.floor.outputs.sha256 }}');
        const keeps = Object.entries(ci.jobs)
            .filter(([, { steps }]) =>
                (steps ?? []).some(({ name }) => name === 'Upload the packed package')
            )
            .map(([id]) => id);
        expect(keeps).toEqual(['floor']);
        expect(leftOut).not.toContain('floor');
    });

    it('is asked for by the deploy alone', () => {
        const asking = readdirSync(folder).filter((file) =>
            Object.values(workflow(file.replace(/\.yml$/, '')).jobs).some(
                (job) => job.with !== undefined && 'browser-checks-passed' in job.with
            )
        );
        expect(asking).toEqual(['deploy.yml']);
    });
});
