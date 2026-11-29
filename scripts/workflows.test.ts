// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import { repositoryFiles } from './repository.mjs';

/*
 * What the workflows promise that only reading them can hold: a browser installed without the
 * system packages the runner already has, and within a time of its own, the token that can publish
 * or deploy held by no job in CI and by
 * the deploy workflow's deploy job alone, and the required Browser tests kept as a gate that passes
 * only where every browser job it waits on passed.
 */

const workflows = repositoryFiles(import.meta.url, (path) =>
    /^\.github\/workflows\/[^/]+\.ya?ml$/.test(path)
);

/** One step of a workflow: how far its dash is indented, and its lines. */
interface Step {
    readonly indent: string;
    readonly text: string;
}

/**
 * A workflow's steps, each with its lines, read without comments or Windows line ends. A comment
 * after a value is dropped as well as a line of one, so a step that mentions a flag in a comment
 * is not taken for using it.
 */
const stepsOf = (text: string): Step[] =>
    [
        ...`${text}\n`
            .replace(/\r\n/g, '\n')
            .replace(/^[ \t]*#.*\n/gm, '')
            .replace(/[ \t]+#[ \t].*$/gm, '')
            .matchAll(/^( *)- .*\n(?:\1 {2}.*\n|[ \t]*\n)*/gm),
    ].map(([step = '', indent = '']) => ({ indent, text: step }));

/** Whether a step installs a browser, by the Playwright package or command it runs. */
const installsBrowser = ({ text }: Step) =>
    /(?:@playwright\/test|playwright(?:-core)?)(?:@\S+)?\s+install\b/.test(text);

/** Whether the step has a time limit of its own, as a key of the step and not of an input. */
const hasOwnTimeLimit = ({ indent, text }: Step) =>
    new RegExp(`^${indent} {2}timeout-minutes: ['"]?[1-5]['"]?\\s*$`, 'm').test(text);

/** A workflow's jobs, each by its id with the lines under it, read without comments. */
const jobsOf = (text: string) => {
    const lines = `${text}\n`
        .replace(/\r\n/g, '\n')
        .replace(/^[ \t]*#.*\n/gm, '')
        .replace(/[ \t]+#[ \t].*$/gm, '');
    const start = lines.search(/^jobs:/m);
    if (start < 0) return [];
    return lines
        .slice(start)
        .split(/^ {4}(?=[A-Za-z_][\w-]*:\s*$)/m)
        .slice(1)
        .map((block) => ({
            id: block.slice(0, block.indexOf(':')),
            body: `\n${block.slice(block.indexOf('\n') + 1)}`,
        }));
};

/**
 * Whether permissions grant what a publish or a deploy needs: `write-all`, or a map giving
 * `id-token` or `pages` write, as GitHub reads them once the workflow is parsed, so quotes, maps on
 * one line, anchors and every other spelling YAML allows come to the same value.
 */
const grantsDeploy = (permissions: unknown): boolean =>
    permissions === 'write-all' ||
    (typeof permissions === 'object' &&
        permissions !== null &&
        ['id-token', 'pages'].some(
            (scope) => (permissions as Record<string, unknown>)[scope] === 'write'
        ));

/**
 * What holds what a publish or a deploy needs in a workflow, read from the parsed workflow: the
 * workflow itself, by its own permissions, and each job by its own or by the workflow's, which
 * GitHub gives a job that sets none of its own. A workflow with no jobs, or a job that is not a map,
 * throws, so a reading that finds nothing fails.
 */
const holdingOf = (text: string): string[] => {
    const workflow: unknown = parse(text);
    if (typeof workflow !== 'object' || workflow === null) throw new Error('no workflow read');
    const { permissions, jobs } = workflow as { permissions?: unknown; jobs?: unknown };
    if (typeof jobs !== 'object' || jobs === null || Object.keys(jobs).length === 0) {
        throw new Error('no jobs read in the workflow');
    }
    const inherited = grantsDeploy(permissions);
    return [
        ...(inherited ? ['the workflow'] : []),
        ...Object.entries(jobs).flatMap(([id, job]: [string, unknown]) => {
            if (typeof job !== 'object' || job === null) throw new Error(`job ${id} is not a map`);
            const own = 'permissions' in job;
            const holds = own ? grantsDeploy(job.permissions) : inherited;
            return holds ? [id] : [];
        }),
    ];
};

/**
 * What keeps CI's Browser tests from standing for every browser job in Chromium: the gate missing,
 * renamed or skipped where a job it needs fails, a job that runs Chromium's or the site's tests
 * left out of its needs, or a step that does not hold every needed job's result to success.
 */
const gateProblems = (text: string): string[] => {
    const jobs = jobsOf(text);
    const gate = jobs.find(({ id }) => id === 'browser');
    if (!gate) return ['no browser job'];
    const problems: string[] = [];
    if (!/^ {8}name: Browser tests\s*$/m.test(gate.body)) problems.push('not named Browser tests');
    if (!/^ {8}if: always\(\)\s*$/m.test(gate.body))
        problems.push('not run whatever its needs did');
    const needs = /^ {8}needs: \[([^\]]*)\]/m
        .exec(gate.body)?.[1]
        ?.split(',')
        .map((id) => id.trim());
    for (const { id, body } of jobs)
        if (
            id !== 'browser' &&
            /--project chromium|playwright test packages\/site/.test(body) &&
            !needs?.includes(id)
        )
            problems.push(`does not need ${id}`);
    if (!/\$\{\{ join\(needs\.\*\.result, ' '\) \}\}/.test(gate.body))
        problems.push("does not read every needed job's result");
    if (!/\[ "\$result" = success \] \|\| exit 1/.test(gate.body))
        problems.push('does not hold each result to success');
    return problems;
};

/** The shell's own words and the commands a job holding a token may run. */
const ALLOWED = new Set([
    'git',
    'gh',
    'echo',
    'cp',
    'exit',
    '[',
    'test',
    'true',
    'if',
    'then',
    'else',
    'elif',
    'fi',
    'for',
    'do',
    'done',
]);

/** Words an allowed command may not be given, since with them it runs anything. */
const ESCAPES = /^(?:git\s+(?:-c\b|.*\balias\b)|gh\s+(?:extension|alias)\b)/;

/** The lines of a `run` key's block, which runs on while they sit deeper than the key or are blank. */
const blockOf = (lines: readonly string[], at: number, indent: number, value: string): string[] => {
    if (!/^[|>][-+0-9]*$/.test(value)) return [value];
    const block: string[] = [];
    for (const next of lines.slice(at + 1)) {
        if (next.trim() !== '' && next.length - next.trimStart().length <= indent) break;
        block.push(next);
    }
    return block;
};

/**
 * Each command a script runs, from its first word, those in a `$()`, a process substitution or
 * after a single `&` among them, with the assignments before a command left off.
 */
const commandsOf = (script: string): string[] =>
    script
        .replace(/\\\n\s*/g, ' ')
        .split(/&&|\|\||;|\||&|\$\(|[<>]\(|`|\n/)
        .map((command) =>
            command
                .trim()
                .replace(/^(?:(?:if|then|else|elif|do|!)\s+)+/, '')
                .replace(/^(?:[A-Za-z_]\w*=(?:"[^"]*"|'[^']*'|\S*)\s*)+/, '')
                .trim()
        )
        .filter((command) => command !== '' && !command.startsWith('#'));

/**
 * What a job runs beyond what `ALLOWED` names: the first word of each command in its `run` blocks
 * that is not allowed or is given a word that lets it run anything, each action of the
 * repository's own it uses, any shell it names, and any write to the environment or the path later
 * steps run with.
 */
const straysOf = (body: string, repository = 'jasonsdevspace/design-kit'): string[] => {
    const lines = body.split('\n');
    return lines.flatMap((line, at) => {
        const uses = /^\s*(?:-\s+)?uses:\s*['"]?([^'"\s]+)/.exec(line)?.[1];
        if (uses?.startsWith('.') || uses?.startsWith(`${repository}/`)) return [uses];
        const shell = /^\s*(?:-\s+)?shell:\s*(\S+)/.exec(line)?.[1];
        if (shell) return [`shell: ${shell}`];
        const run = /^(\s*)(?:-\s+)?run:\s*(.*)$/.exec(line);
        if (!run) return [];
        const script = blockOf(lines, at, (run[1] ?? '').length, run[2] ?? '').join('\n');
        const written = /\$\{?GITHUB_(?:ENV|PATH)\b/.test(script)
            ? ['GITHUB_ENV or GITHUB_PATH']
            : [];
        return [
            ...written,
            ...commandsOf(script).flatMap((command) => {
                const first = command.split(/\s+/)[0] ?? '';
                return !ALLOWED.has(first) || ESCAPES.test(command) ? [first] : [];
            }),
        ];
    });
};

describe('the workflows', () => {
    const steps = [...workflows.values()].flatMap(stepsOf);

    it('install a browser without the system packages the runner already has', () => {
        // The packages come from Ubuntu's mirror, which has been slow enough to run a job out
        // of time before its tests began.
        expect(steps.filter(({ text }) => /--with-deps|\binstall-deps\b/.test(text))).toEqual([]);
    });

    it('give each browser install a time limit of its own', () => {
        const installs = steps.filter(installsBrowser);
        expect(installs.length).toBeGreaterThan(0);
        expect(installs.filter((step) => !hasOwnTimeLimit(step))).toEqual([]);
    });

    // A workflow that can publish to npm, by the environment npm's trusted publisher is registered
    // against. Its publishing job holds the token trusted publishing issues, so what it installs is
    // what a release trusts most, and every such workflow is held to the same rules.
    const releases = [...workflows].filter(([, text]) =>
        /^\s+environment:\s*(?:npm|\n\s+name:\s*npm)\s*$/m.test(text)
    );
    const publishing = releases.flatMap(([, text]) => stepsOf(text));

    // The kit releases through the one workflow, from its own tag.
    const RELEASE = '.github/workflows/release.yml';
    const PACKAGES = ['design-kit'] as const;
    const releaseJob = (id: string) =>
        jobsOf(workflows.get(RELEASE) ?? '').find((job) => job.id === id)?.body ?? '';

    it("publish to npm from one workflow, from the kit's tag", () => {
        expect(releases.map(([path]) => path)).toEqual([RELEASE]);
        for (const name of PACKAGES)
            expect(workflows.get(RELEASE)).toMatch(new RegExp(`^\\s+- '${name}-v\\*'\\s*$`, 'm'));
    });

    it('use no cache in any workflow that publishes to npm', () => {
        expect(
            releases
                .filter(([, text]) => !/^cache-mode: none\s*$/m.test(text))
                .map(([path]) => path)
        ).toEqual([]);
    });

    it('publish the tarball CI packed, from its artifact and the checksum the oldest Node check reported', () => {
        const publish = releaseJob('publish');
        expect(publish).toMatch(/^\s+name: design-kit-package\s*$/m);
        expect(publish).toMatch(
            /^ {12}SHA256: \$\{\{ needs\.checks\.outputs\.package-sha256 \}\}$/m
        );
        const ci = workflows.get('.github/workflows/ci.yml') ?? '';
        expect(ci).toMatch(/^\s+name: design-kit-package\s*$/m);
        expect(ci).toMatch(/^ {16}value: \$\{\{ jobs\.floor\.outputs\.sha256 \}\}$/m);
    });

    it('record only a stable release, and open the records only once they are recorded', () => {
        expect(releaseJob('records')).toMatch(
            /^ {8}if: needs\.agree\.outputs\.prerelease != 'true'$/m
        );
        expect(releaseJob('records-pull-request')).toMatch(/^\s+needs: \[agree, records\]\s*$/m);
        expect(releaseJob('records-pull-request')).toMatch(
            /^\s+if: needs\.records\.result == 'success'\s*$/m
        );
    });

    it('stop a release while a change file is left beside its package', () => {
        for (const name of PACKAGES)
            expect(
                existsSync(new URL(`../packages/${name}/changes/README.md`, import.meta.url)),
                name
            ).toBe(true);
        expect(releaseJob('agree')).toMatch(/^\s+dir=packages\/design-kit\s*$/m);
        expect(releaseJob('agree')).toMatch(
            /left=\$\(find "\$dir\/changes" ! -type d ! -path "\$dir\/changes\/README\.md"\)\n\s+if \[ -n "\$left" \]; then\n(?:\s+echo[^\n]*\n)+\s+exit 1\n/
        );
    });

    it('install npm where a release publishes only from a tarball held to a pinned checksum', () => {
        for (const [path, text] of releases)
            expect(
                stepsOf(text).some(({ text: step }) => /\bnpm install -g\b/.test(step)),
                path
            ).toBe(true);
        const installs = publishing.filter(({ text }) => /\bnpm install -g\b/.test(text));
        expect(installs.length).toBeGreaterThan(0);
        for (const { text } of installs) {
            expect(text).toMatch(/NPM_INTEGRITY: sha512-[A-Za-z0-9+/]+=*\s*$/m);
            // The digest is compared with the pin, and a mismatch stops the step, before the
            // install.
            const compared = text.search(
                /if \[ "\$got" != "\$NPM_INTEGRITY" \]; then\n\s+echo[^\n]*\n\s+exit 1\n/
            );
            expect(text.indexOf('openssl dgst -sha512')).toBeGreaterThan(-1);
            expect(compared).toBeGreaterThan(text.indexOf('openssl dgst -sha512'));
            expect(compared).toBeLessThan(text.indexOf('npm install -g'));
            expect(text).toMatch(/npm install -g --offline --ignore-scripts "\$tarball"/);
            expect(text).not.toMatch(/npm install -g[^\n]*\bnpm@/);
        }
    });

    it('grant only read access to the repository by default, in every workflow', () => {
        expect(
            [...workflows]
                .filter(
                    ([, text]) => !/^permissions:\n {4}contents: read\n(?! {4}[\w-]+:)/m.test(text)
                )
                .map(([path]) => path)
        ).toEqual([]);
    });

    it('pin every action to a full commit, in every workflow', () => {
        const unpinned = [...workflows].flatMap(([path, text]) =>
            [...text.matchAll(/^\s+(?:- )?uses: (\S+)/gm)]
                .map((match) => match[1] ?? '')
                .filter((use) => !use.startsWith('./') && !/@[0-9a-f]{40}$/.test(use))
                .map((use) => `${path} ${use}`)
        );
        expect(unpinned).toEqual([]);
        for (const path of ['.github/workflows/message.yml', '.github/workflows/release.yml'])
            expect(workflows.get(path) ?? '', path).toMatch(/uses: \S+@[0-9a-f]{40}/);
    });

    it('check out without keeping the token in the repository, in every workflow', () => {
        const keeping = [...workflows].flatMap(([path, text]) =>
            stepsOf(text)
                .filter(({ text: step }) => /uses: actions\/checkout@/.test(step))
                .filter(({ text: step }) => !/^\s+persist-credentials: false$/m.test(step))
                .map(() => path)
        );
        expect(keeping).toEqual([]);
        expect(workflows.get('.github/workflows/ci.yml') ?? '').toMatch(/uses: actions\/checkout@/);
    });

    it('publish a kit that runs no script of its own when it is installed', () => {
        const manifest: unknown = JSON.parse(
            readFileSync(new URL('../packages/design-kit/package.json', import.meta.url), 'utf8')
        );
        const scripts =
            typeof manifest === 'object' && manifest !== null && 'scripts' in manifest
                ? Object.keys(manifest.scripts ?? {})
                : [];
        expect(scripts.filter((name) => /^(?:pre|post)?install$/.test(name))).toEqual([]);
    });

    it('give the token that can publish or deploy to no job in CI, and to the deploy job alone where the site deploys', () => {
        // Called from a release, every job in CI runs as the release, so any of them holding the
        // token and naming the npm environment could publish to npm as the release does, and a
        // caller has to grant whatever a job in it asks for. The workflow's own permissions would
        // give it to every job, as write-all would give it to a job.
        const holdingIn = (path: string) => holdingOf(workflows.get(path) ?? '');
        expect(holdingIn('.github/workflows/ci.yml')).toEqual([]);
        expect(holdingIn(DEPLOY)).toEqual(['deploy']);
    });

    it("read a grant in every form GitHub takes, and a job without permissions of its own as holding the workflow's", () => {
        const workflow = (top: string, job: string) =>
            `on: push\n${top}jobs:\n    one:\n${job}        runs-on: ubuntu-latest\n`;
        const own = (lines: string) => workflow('', `        permissions:\n${lines}`);
        expect(holdingOf(own("            id-token: 'write'\n"))).toEqual(['one']);
        expect(holdingOf(own('            "pages": "write"\n'))).toEqual(['one']);
        expect(
            holdingOf(workflow('', '        permissions: { contents: read, id-token: write }\n'))
        ).toEqual(['one']);
        expect(holdingOf(workflow('', '        permissions: write-all\n'))).toEqual(['one']);
        expect(holdingOf(workflow('', "        permissions: 'write-all'\n"))).toEqual(['one']);
        expect(holdingOf(workflow('permissions:\n    pages: write\n', ''))).toEqual([
            'the workflow',
            'one',
        ]);
        expect(holdingOf(workflow('permissions: write-all\n', ''))).toEqual([
            'the workflow',
            'one',
        ]);
        expect(
            holdingOf(workflow('permissions: write-all\n', '        permissions: {}\n'))
        ).toEqual(['the workflow']);
        expect(holdingOf(own('            id-token: read\n            pages: none\n'))).toEqual([]);
        expect(holdingOf(workflow('', '        permissions: read-all\n'))).toEqual([]);
        expect(holdingOf(own('            contents: read  # pages: write\n'))).toEqual([]);
        expect(holdingOf(own('            id-token: write #publish\n'))).toEqual(['one']);
        expect(
            holdingOf(
                'on: push\njobs:\n    one:\n      permissions:\n        pages: write\n      runs-on: x\n'
            )
        ).toEqual(['one']);
        expect(holdingOf(workflow('', '        "permissions": write-all\n'))).toEqual(['one']);
        expect(holdingOf(workflow('', '        permissions : write-all\n'))).toEqual(['one']);
        expect(holdingOf(workflow('', '        permissions: >-\n            write-all\n'))).toEqual(
            ['one']
        );
        expect(
            holdingOf(
                'on: push\njobs:\n    one:\n        runs-on: x\n    two: { runs-on: x, permissions: write-all }\n'
            )
        ).toEqual(['two']);
        expect(
            holdingOf(
                "on: push\njobs:\n    one:\n        runs-on: x\n    'two':\n        permissions:\n            pages: write\n"
            )
        ).toEqual(['two']);
        expect(
            holdingOf(
                'on: push\njobs:\n    one:\n        permissions: &grant\n            pages: write\n    two:\n        permissions: *grant\n'
            )
        ).toEqual(['one', 'two']);
        expect(
            holdingOf(
                'on: push\njobs:\n    one:\n        runs-on: x\npermissions:\n    id-token: write\n'
            )
        ).toEqual(['the workflow', 'one']);
        expect(holdingOf('on: push\njobs:\n  one:\n    permissions: write-all\n')).toEqual(['one']);
        expect(() => holdingOf('on: push\njobs: {}\n')).toThrow();
        expect(() => holdingOf('')).toThrow();
        expect(() => holdingOf('on: push\njobs:\n    one: x\n')).toThrow();
    });

    it("run only git, gh and the shell's own words in a job that holds a token that can write", () => {
        // A token from an app can push and open pull requests, so the job that takes one runs no
        // command but those it needs, rather than none of a list of runners, so a script, a package
        // or an action of the repository's own, which a dependency's code or a change on a branch
        // could reach it through, fails here whatever runs it.
        const holding = [...workflows].flatMap(([path, text]) =>
            jobsOf(text)
                .filter(({ body }) => /actions\/create-github-app-token@/.test(body))
                .map(({ id, body }) => ({ job: `${path} ${id}`, strays: straysOf(body) }))
        );
        expect(holding.map(({ job }) => job)).toEqual(
            expect.arrayContaining([
                '.github/workflows/release.yml records-pull-request',
                '.github/workflows/site-pages.yml record-pull-request',
            ])
        );
        expect(holding.filter(({ strays }) => strays.length > 0)).toEqual([]);
        // An artifact the build job made lands apart from the checkout, so none of its files, such
        // as a git setting, reaches the folder git runs in but those the job copies in by name.
        const landing = [...workflows].flatMap(([path, text]) =>
            jobsOf(text)
                .filter(({ body }) => /actions\/create-github-app-token@/.test(body))
                .flatMap(({ id, body }) =>
                    body
                        .split(/\n(?=\s+- name:)/)
                        .filter((step) => /actions\/download-artifact@/.test(step))
                        .filter((step) => !/^\s+path:\s*\$\{\{\s*runner\.temp\s*\}\}\//m.test(step))
                        .map(() => `${path} ${id}`)
                )
        );
        expect(landing).toEqual([]);
        const steps = (line: string) => `\n        steps:\n            - ${line}\n`;
        const stray = (line: string) => straysOf(steps(line));
        expect(stray('run: npx something')).toEqual(['npx']);
        expect(stray('run: ./scripts/release.sh')).toEqual(['./scripts/release.sh']);
        expect(stray('run: .github/scripts/x.sh')).toEqual(['.github/scripts/x.sh']);
        expect(stray('run: source x.sh')).toEqual(['source']);
        expect(stray('run: . x.sh')).toEqual(['.']);
        expect(stray('run: NODE_OPTIONS=x npm ci')).toEqual(['npm']);
        expect(stray('run: git status & npm ci')).toEqual(['npm']);
        expect(stray('run: echo <(npm ci)')).toEqual(['npm']);
        expect(stray("run: git -c alias.x='!npm ci' x")).toEqual(['git']);
        expect(stray('run: gh extension install x')).toEqual(['gh']);
        expect(stray('run: echo "$PWD/scripts" >> "$GITHUB_PATH"')).toEqual([
            'GITHUB_ENV or GITHUB_PATH',
        ]);
        expect(stray('uses: ./.github/actions/x')).toEqual(['./.github/actions/x']);
        expect(stray("uses: './.github/actions/x'")).toEqual(['./.github/actions/x']);
        expect(stray('uses: jasonsdevspace/design-kit/.github/actions/x@main')).toEqual([
            'jasonsdevspace/design-kit/.github/actions/x@main',
        ]);
        expect(straysOf(`${steps('run: echo hi')}              shell: node {0}\n`)).toEqual([
            'shell: node',
        ]);
        expect(stray('run: |-\n                  gh pr list')).toEqual([]);
        expect(
            stray('run: |\n                  open="$(gh pr list)"\n                  git push')
        ).toEqual([]);
    });

    it('name no secret but in a job that holds the records token, and none for a whole workflow', () => {
        // A secret named in a job is sent to that job's runner, where any code the job runs can
        // read it, so only the jobs that run nothing but git and gh name one, and a secret named
        // before the jobs, which every job would take, is refused outright.
        const naming = [...workflows].flatMap(([path, text]) => {
            const jobs = jobsOf(text);
            expect(jobs.length, `${path} has jobs the test can read`).toBeGreaterThan(0);
            const before = text.slice(0, Math.max(0, text.search(/^jobs:/m)));
            return [
                ...(/\bsecrets\b/.test(before) ? [`${path} before its jobs`] : []),
                ...jobs
                    .filter(({ body }) => /\bsecrets\b(?!\.GITHUB_TOKEN\b)/.test(body))
                    .filter(
                        ({ body }) =>
                            !/actions\/create-github-app-token@/.test(body) ||
                            straysOf(body).length > 0
                    )
                    .map(({ id }) => `${path} ${id}`),
            ];
        });
        expect(naming).toEqual([]);
    });

    // Ubuntu, but for CI's jobs that draw in WebKit, on a Mac, where it needs no system packages,
    // and the job that keeps their installed dependencies. Firefox starts on what the Ubuntu image
    // has, which leaves the Mac runners an account may use at once to WebKit's shards.
    it('run every job on a named image, with a name and a time limit of its own', () => {
        const unready = [...workflows].flatMap(([path, text]) =>
            jobsOf(text)
                // A job that calls another workflow takes the image and the time limits of the
                // jobs in it.
                .filter(({ body }) => !/^ {8}uses:/m.test(body))
                .filter(
                    ({ id, body }) =>
                        !/^ {8}name: \S/m.test(body) ||
                        !/^ {8}timeout-minutes: \d+\s*$/m.test(body) ||
                        !(
                            (path === '.github/workflows/ci.yml' && id === 'webkit') ||
                            (path === '.github/workflows/dependencies.yml' &&
                                id === 'dependencies-mac')
                                ? /^ {8}runs-on: macos-26\s*$/m
                                : /^ {8}runs-on: ubuntu-26\.04\s*$/m
                        ).test(body)
                )
                .map(({ id }) => `${path} ${id}`)
        );
        expect([...workflows.keys()].length).toBeGreaterThan(0);
        expect(unready).toEqual([]);
    });

    it('keep the required Browser tests as a gate on every browser job in Chromium', () => {
        expect(gateProblems(workflows.get('.github/workflows/ci.yml') ?? '')).toEqual([]);
    });

    // WebKit and Firefox run the specs slower than Chromium, so each takes more shards to end well
    // inside a job's time limit. Each job reads how many from the strategy's total, for
    // its name as for what it runs, so the matrix's list is the one place the number is set.
    it('run WebKit and Firefox in more shards than Chromium, each counted from its matrix alone', () => {
        const jobs = jobsOf(workflows.get('.github/workflows/ci.yml') ?? '');
        const bodyOf = (engine: string) => jobs.find(({ id }) => id === engine)?.body ?? '';
        const shardsOf = (engine: string) =>
            /^ {16}shard: \[([^\]]*)\]\s*$/m
                .exec(bodyOf(engine))?.[1]
                ?.split(',')
                .map((shard) => Number(shard)) ?? [];
        const chromium = shardsOf('chromium');
        expect(chromium.length).toBeGreaterThan(0);
        for (const engine of ['chromium', 'webkit', 'firefox']) {
            const body = bodyOf(engine);
            const shards = shardsOf(engine);
            expect(shards, engine).toEqual(shards.map((_, index) => index + 1));
            if (engine !== 'chromium')
                expect(shards.length, engine).toBeGreaterThan(chromium.length);
            expect(body, engine).toMatch(
                /^ {8}name: .*shard \$\{\{ matrix\.shard \}\} of \$\{\{ strategy\.job-total \}\}\s*$/m
            );
            expect(body, engine).toContain('SHARDS: ${{ strategy.job-total }}');
            expect(body, engine).toContain(`--project ${engine} --shard "$SHARD/$SHARDS"`);
        }
    });

    // The dependencies workflow alone writes the cache of installed dependencies, on a push to main
    // alone, and its jobs run nothing but the install. Every CI job reads it and installs afresh on
    // a miss, the jobs that build what is published or deployed always install afresh, and a
    // release reads it only in the checks it calls, which ask for no more than that, so the run
    // starts.
    describe('the cache of installed dependencies', () => {
        const ci = workflows.get('.github/workflows/ci.yml') ?? '';
        const writer = workflows.get('.github/workflows/dependencies.yml') ?? '';
        const jobs = jobsOf(ci);
        const WRITERS = ['dependencies', 'dependencies-mac'];
        const FRESH = ['floor'];
        const KEY =
            /key: deps-\$\{\{ runner\.os \}\}-\$\{\{ runner\.arch \}\}-node-\$\{\{ steps\.node\.outputs\.node-version \}\}-\$\{\{ hashFiles\('package-lock\.json'\) \}\}\s*$/m;
        const PATHS = /path: \|\n\s+node_modules\n\s+packages\/\*\/node_modules\n/;
        const stepTexts = (body: string) => stepsOf(body).map(({ text }) => text);
        const at = (steps: readonly string[], pattern: RegExp) =>
            steps.findIndex((text) => pattern.test(text));
        const RESTORE = /uses: actions\/cache\/restore@[0-9a-f]{40}\b/;
        const SAVE = /uses: actions\/cache\/save@[0-9a-f]{40}\b/;
        const INSTALL = /\bnpm ci\b/;

        it('reads it in CI and on the site pages, and in a release only in the checks it calls', () => {
            expect(ci).toMatch(/^cache-mode: read\s*$/m);
            // A called workflow that asks for more than its caller allows never starts.
            expect(ci).not.toMatch(/cache-mode: (?:write|write-only)\b/);
            expect(workflows.get('.github/workflows/site-pages.yml') ?? '').toMatch(
                /^cache-mode: read\s*$/m
            );
            expect(workflows.get(DEPLOY) ?? '').toMatch(/^cache-mode: read\s*$/m);
            expect(releases.length).toBe(1);
            for (const [path, text] of releases) {
                expect(text, path).toMatch(/^cache-mode: none\s*$/m);
                const checks = jobsOf(text).find(({ body }) =>
                    /^ {8}uses: \.\/\.github\/workflows\/ci\.yml\s*$/m.test(body)
                );
                expect(checks?.body ?? '', path).toMatch(/^ {8}cache-mode: read\s*$/m);
            }
        });

        it('writes it from the dependencies workflow alone, on a push to main, straight after the install', () => {
            const writing = [...workflows].flatMap(([path, text]) =>
                /^cache-mode: (?:write|write-only)\b/m.test(text)
                    ? jobsOf(text).map(({ id }) => `${path} ${id}`)
                    : jobsOf(text)
                          .filter(
                              ({ body }) =>
                                  /^ {8}cache-mode: (?:write|write-only)\b/m.test(body) ||
                                  SAVE.test(body)
                          )
                          .map(({ id }) => `${path} ${id}`)
            );
            expect(writing.sort()).toEqual(
                WRITERS.map((id) => `.github/workflows/dependencies.yml ${id}`).sort()
            );
            expect(writer).toMatch(/^on:\n {4}push:\n {8}branches: \[main\]\n\n/m);
            for (const id of WRITERS) {
                const body = jobsOf(writer).find((job) => job.id === id)?.body ?? '';
                const steps = stepTexts(body);
                const install = at(steps, INSTALL);
                expect(install, id).toBeGreaterThan(at(steps, RESTORE));
                expect(at(steps, SAVE), id).toBe(install + 1);
                expect(steps[at(steps, SAVE)], id).toMatch(
                    /key: \$\{\{ steps\.deps\.outputs\.cache-primary-key \}\}/
                );
                expect(steps[at(steps, SAVE)], id).toMatch(PATHS);
                expect(steps[at(steps, RESTORE)], id).toMatch(KEY);
                // Nothing but the install runs in it.
                expect(
                    steps.filter((text) => /^\s*(?:- )?run:/m.test(text)),
                    id
                ).toHaveLength(1);
            }
        });

        it('restores it before each other install, keyed on the system, Node and the lockfile, and installs only on a miss', () => {
            const unready = jobs
                .filter(({ id, body }) => INSTALL.test(body) && !FRESH.includes(id))
                .flatMap(({ id, body }) => {
                    const steps = stepTexts(body);
                    const restore = at(steps, RESTORE);
                    const install = at(steps, INSTALL);
                    const problems: string[] = [];
                    if (
                        !/^\s+id: node\s*$/m.test(
                            steps[at(steps, /uses: actions\/setup-node@/)] ?? ''
                        )
                    )
                        problems.push('names no Node version for its key');
                    if (restore < 0 || restore > install)
                        problems.push('restores nothing before it installs');
                    else {
                        if (!/^\s+id: deps\s*$/m.test(steps[restore] ?? ''))
                            problems.push('reads no hit');
                        if (!KEY.test(steps[restore] ?? ''))
                            problems.push('keys its restore on something else');
                        if (!PATHS.test(steps[restore] ?? ''))
                            problems.push('restores other paths');
                    }
                    if (!/if: steps\.deps\.outputs\.cache-hit != 'true'/.test(steps[install] ?? ''))
                        problems.push('installs on a hit');
                    return problems.map((problem) => `${id} ${problem}`);
                });
            expect(jobs.filter(({ body }) => INSTALL.test(body)).length).toBeGreaterThan(
                FRESH.length
            );
            expect(unready).toEqual([]);
        });

        it('installs afresh where a job builds what is published or deployed', () => {
            const built = [
                ...FRESH.map((id) => jobs.find((job) => job.id === id)),
                jobsOf(workflows.get(DEPLOY) ?? '').find((job) => job.id === 'site'),
            ];
            for (const [index, job] of built.entries()) {
                const id = job?.id ?? String(index);
                const body = job?.body ?? '';
                expect(body, id).toMatch(INSTALL);
                expect(body, id).not.toMatch(RESTORE);
                expect(body, id).not.toMatch(/cache-hit/);
            }
        });
    });

    // The WebKit shards name their workers, and the job's comment says why.
    it('run the WebKit shards with two workers on their Mac runners', () => {
        const webkit =
            jobsOf(workflows.get('.github/workflows/ci.yml') ?? '').find(
                ({ id }) => id === 'webkit'
            )?.body ?? '';
        expect(webkit).toMatch(/npm run e2e -- --project webkit\b[^\n]*--workers 2\b/);
    });

    // The Chromium shards run the site's tests against its pinned release only where the site
    // tests script says, which needs the pull request's merge and its base, and the site's tests
    // over the commit's kit run on every change in a job of their own.
    it('run the site tests against the pinned release where the script says, and over the kit always', () => {
        const ci = workflows.get('.github/workflows/ci.yml') ?? '';
        const jobs = jobsOf(ci);
        const chromium = jobs.find(({ id }) => id === 'chromium')?.body ?? '';
        const steps = stepsOf(chromium).map(({ text }) => text);
        const checkout = steps.find((text) => /uses: actions\/checkout@/.test(text)) ?? '';
        expect(checkout).toMatch(/^\s+fetch-depth: 2\s*$/m);
        const decide = steps.findIndex((text) =>
            /node scripts\/site-tests\.mjs "\$EVENT"/.test(text)
        );
        const run = steps.findIndex((text) => /npm run e2e -- --project chromium\b/.test(text));
        expect(decide).toBeGreaterThan(-1);
        expect(steps[decide]).toMatch(/^\s+id: site\s*$/m);
        expect(steps[decide]).toMatch(/EVENT: \$\{\{ github\.event_name \}\}/);
        expect(run).toBeGreaterThan(decide);
        expect(steps[run]).toMatch(
            /SKIP_SITE: \$\{\{ steps\.site\.outputs\.tests == 'skip' && '1' \|\| '' \}\}/
        );
        const skipping = [...workflows].flatMap(([path, text]) =>
            jobsOf(text)
                .filter(({ body }) => /\bSKIP_SITE\b/.test(body))
                .map(({ id }) => `${path} ${id}`)
        );
        expect(skipping).toEqual(['.github/workflows/ci.yml chromium']);
        const siteKit = jobs.find(({ id }) => id === 'site-kit')?.body ?? '';
        expect(siteKit).toMatch(
            /npx --no-install playwright test packages\/site --project chromium/
        );
        expect(siteKit).not.toMatch(/^ {8}if:/m);
    });

    it('find a gate that stops checking a job it needs', () => {
        const ci = workflows.get('.github/workflows/ci.yml') ?? '';
        expect(
            gateProblems(ci.replace('needs: [chromium, site-kit]', 'needs: [chromium]'))
        ).toEqual(['does not need site-kit']);
        expect(
            gateProblems(ci.replace('join(needs.*.result', 'join(needs.chromium.result'))
        ).toEqual(["does not read every needed job's result"]);
        expect(gateProblems(ci.replace('        if: always()\n', ''))).toEqual([
            'not run whatever its needs did',
        ]);
    });

    it("read a workflow's jobs by their ids, each with its own lines", () => {
        const jobs = jobsOf(
            [
                'on: push',
                'jobs:',
                '    build:',
                '        name: Build',
                '        runs-on: ubuntu-26.04',
                '        timeout-minutes: 5',
                '    checks:',
                '        uses: ./.github/workflows/ci.yml',
                '    Lint_All:',
                '        runs-on: ubuntu-26.04 # a comment after the value',
            ].join('\n')
        );
        expect(jobs.map(({ id }) => id)).toEqual(['build', 'checks', 'Lint_All']);
        expect(jobs[2]?.body).toMatch(/^ {8}runs-on: ubuntu-26\.04\s*$/m);
        expect(jobs[0]?.body).toContain('timeout-minutes: 5');
        expect(jobs[1]?.body).not.toContain('runs-on');
    });

    it('read a step the way GitHub does, whatever the step looks like', () => {
        const [step] = stepsOf(
            [
                '            - run: npx @playwright/test install chromium # not --with-deps',
                '              with:',
                '                  timeout-minutes: 3',
            ].join('\n')
        );
        if (!step) throw new Error('expected a step');
        expect(installsBrowser(step)).toBe(true);
        expect(step.text).not.toMatch(/--with-deps/);
        // A time limit given to an action's input is not the step's own.
        expect(hasOwnTimeLimit(step)).toBe(false);
        const [quoted] = stepsOf("    - run: npx playwright install\n      timeout-minutes: '3'");
        if (!quoted) throw new Error('expected a step');
        expect(hasOwnTimeLimit(quoted)).toBe(true);
    });
});

const DEPLOY = '.github/workflows/deploy.yml';

describe('the deploy workflow', () => {
    const text = workflows.get(DEPLOY) ?? '';
    const job = (id: string) => jobsOf(text).find((found) => found.id === id)?.body ?? '';

    it('runs on a push to main alone, and CI runs only on pull requests and when called', () => {
        expect(text).toMatch(/^on:\n {4}push:\n {8}branches: \[main\]\n\n/m);
        const ci = workflows.get('.github/workflows/ci.yml') ?? '';
        const triggers = /^on:\n((?: {4}.*\n|[ \t]*\n)*)/m.exec(ci)?.[1] ?? '';
        expect(triggers.match(/^ {4}[a-z_]+(?=:)/gm)?.map((name) => name.trim())).toEqual([
            'pull_request',
            'workflow_call',
        ]);
    });

    it('builds the site only once every check in CI has passed, and deploys only what it built', () => {
        expect(job('checks')).toMatch(/^ {8}uses: \.\/\.github\/workflows\/ci\.yml\s*$/m);
        expect(job('checks')).toMatch(/^ {8}permissions:\n {12}contents: read\n(?! {12})/m);
        expect(job('site')).toMatch(/^ {8}needs: checks\s*$/m);
        expect(job('site')).toMatch(/uses: actions\/upload-pages-artifact@[0-9a-f]{40}\b/);
        expect(job('deploy')).toMatch(/^ {8}needs: site\s*$/m);
        expect(job('deploy')).toMatch(
            /^ {8}permissions:\n {12}pages: write\n {12}id-token: write\n {8}environment:\n {12}name: github-pages\n/m
        );
    });

    it('runs one deploy at a time, never canceling one under way', () => {
        expect(text).toMatch(/^concurrency:\n {4}group: deploy\n {4}cancel-in-progress: false\n/m);
    });
});

describe('the release workflow', () => {
    const text = workflows.get('.github/workflows/release.yml') ?? '';
    const jobs = jobsOf(text);
    const job = (id: string) => jobs.find((found) => found.id === id)?.body ?? '';

    it('runs one release at a time for a tag, never canceling one under way', () => {
        expect(text).toMatch(
            /^concurrency:\n {4}group: release-\$\{\{ github\.ref \}\}\n {4}cancel-in-progress: false\n/m
        );
    });

    it('releases only a commit on main', () => {
        expect(job('agree')).toMatch(
            /^ {18}if ! git merge-base --is-ancestor "\$GITHUB_SHA" origin\/main; then\n {22}echo "the tagged commit is not on main"\n {22}exit 1\n/m
        );
    });

    it('grants the checks it calls read access alone', () => {
        expect(job('checks')).toMatch(/^ {8}permissions:\n {12}contents: read\n(?! {12})/m);
    });

    it('holds the npm environment and its publishing token in the publish job alone', () => {
        expect(
            jobs.filter(({ body }) => /^ {8}environment: npm$/m.test(body)).map(({ id }) => id)
        ).toEqual(['publish']);
        expect(job('publish')).toMatch(
            /^ {8}permissions:\n {12}contents: read\n {12}id-token: write\n/m
        );
    });

    it('stages with provenance, under next for a version with a hyphen and latest otherwise', () => {
        const publish = job('publish');
        expect(publish).toMatch(
            /^ {18}tag=latest\n {18}\[ "\$PRERELEASE" = "true" \] && tag=next\n {18}npm stage publish "\$tarball" --provenance --access public --tag "\$tag"$/m
        );
        expect(job('agree')).toMatch(
            /^ {22}\*-\*\) echo "prerelease=true" >> "\$GITHUB_OUTPUT" ;;$/m
        );
    });

    it("leaves each kit release the repository's latest, as GitHub marks it", () => {
        expect(text).not.toMatch(/--latest/);
    });
});

/** How far a line is indented. */
const indentOf = (line: string): number => line.length - line.trimStart().length;

/** Where a step key sits: its indent, and two more past a dash that opens the step. */
const keyIndentOf = (line: string): number => indentOf(line) + (/^\s*- /.test(line) ? 2 : 0);

/** The lines after `start` that sit deeper than `base`, blank lines among them. */
const linesUnder = (lines: readonly string[], start: number, base: number): string[] => {
    const body: string[] = [];
    for (const line of lines.slice(start + 1)) {
        if (line.trim() !== '' && indentOf(line) <= base) break;
        body.push(line);
    }
    return body;
};

/**
 * Every `run:` value in a workflow, and every `script:` input, which an `actions/github-script`
 * step runs, so a test can read what reaches a shell or a script and nothing else. A block's lines,
 * and a plain or quoted value's continuation lines, sit deeper than its key, and the key of a
 * `- run:` step sits two places past the dash.
 */
const runsIn = (text: string): string[] => {
    const lines = text.split('\n');
    return lines.flatMap((line, at) => {
        const value = /^\s*(?:- )?(?:run|script):\s*(.*)$/.exec(line)?.[1];
        if (value === undefined) return [];
        const first = /^[|>][-+0-9]*\s*$/.test(value) ? '' : value;
        return [[first, ...linesUnder(lines, at, keyIndentOf(line))].join('\n').trim()];
    });
};

/** A workflow's text without its comment lines, so a word in a comment is not taken for a key. */
const uncommented = (text: string): string => text.replace(/^\s*#.*$/gm, '');

describe('the message workflow', () => {
    const message = workflows.get('.github/workflows/message.yml') ?? '';

    it('calls the shared check pinned to a commit, with the version it was tagged beside it', () => {
        expect(message).toMatch(
            /^ {8}uses: jasonsdevspace\/tooling\/\.github\/workflows\/pr-message\.yml@[0-9a-f]{40} # pr-message-v\d+\.\d+\.\d+\s*$/m
        );
        expect(message).not.toMatch(/^ {8}steps:/m);
    });

    it('hands the shared check no secret', () => {
        expect(uncommented(message)).not.toMatch(/\bsecrets\b/);
    });

    it('grants the shared check read access to the repository alone', () => {
        expect(message).toMatch(/^permissions:\n {4}contents: read\n(?! {4}[\w-]+:)/m);
        expect(message).not.toMatch(/^ {8}permissions:/m);
    });

    it('runs on pull requests alone, and again on an edit to the title or body', () => {
        expect(uncommented(message)).toMatch(
            /^on:\n {4}pull_request:\n {8}types: \[opened, edited, reopened, synchronize\]\n(?! {4}\w)/m
        );
    });
});

describe('what reaches a script', () => {
    /** ci.yml's text. */
    const ci = () => workflows.get('.github/workflows/ci.yml') ?? '';

    it('passes no pull request or event text into a script, only through env', () => {
        const pasted = [...workflows].flatMap(([path, text]) =>
            runsIn(uncommented(text))
                .filter((run) =>
                    /\$\{\{(?:(?!\}\})[\s\S])*?\bgithub\.(?:event\b|head_ref)/.test(run)
                )
                .map(() => path)
        );
        expect(pasted).toEqual([]);
        expect(runsIn(ci()).length).toBeGreaterThan(0);
    });

    it('runs on no trigger that hands a pull request a privileged token', () => {
        expect(
            [...workflows]
                .filter(([, text]) =>
                    /^on:.*\b(?:pull_request_target|workflow_run)\b|^\s+(?:- *)?(?:pull_request_target|workflow_run)\s*(?::|$)/m.test(
                        uncommented(text)
                    )
                )
                .map(([path]) => path)
        ).toEqual([]);
    });

    it('finds event text in a script however it is written, and a privileged trigger however it is named', () => {
        const pasted = (yaml: string) =>
            runsIn(yaml).some((run) =>
                /\$\{\{(?:(?!\}\})[\s\S])*?\bgithub\.(?:event\b|head_ref)/.test(run)
            );
        expect(pasted('      - run: echo "${{ github.event.pull_request.title }}"\n')).toBe(true);
        expect(pasted('      - run: |\n          printf %s "${{ toJSON(github.event) }}"\n')).toBe(
            true
        );
        expect(
            pasted('      - run: echo start &&\n          echo "${{ github.head_ref }}"\n')
        ).toBe(true);
        expect(
            pasted(
                "      - uses: actions/github-script@v8\n        with:\n          script: |\n            core.info('${{ format('{0}', github.event.issue.title) }}')\n"
            )
        ).toBe(true);
        expect(
            pasted(
                '      - run: echo "$TITLE"\n        env:\n          TITLE: ${{ github.event.pull_request.title }}\n'
            )
        ).toBe(false);
        for (const on of [
            'on: pull_request_target\n',
            'on: [push, workflow_run]\n',
            'on:\n    - pull_request_target\n',
            'on:\n    workflow_run:\n        workflows: [CI]\n',
        ])
            expect(
                /^on:.*\b(?:pull_request_target|workflow_run)\b|^\s+(?:- *)?(?:pull_request_target|workflow_run)\s*(?::|$)/m.test(
                    on
                ),
                on
            ).toBe(true);
    });
});

/**
 * Where each of `patterns` first matches in `text`, in order, each search starting where the
 * one before ended, or the first pattern that does not match after the one before it.
 */
const inOrder = (text: string, patterns: readonly RegExp[]): string[] => {
    let from = 0;
    return patterns.flatMap((pattern) => {
        const match = new RegExp(pattern.source, pattern.flags.replace('g', '')).exec(
            text.slice(from)
        );
        if (!match) return [pattern.source];
        from += match.index + match[0].length;
        return [];
    });
};

describe('the oldest Node job', () => {
    const ci = workflows.get('.github/workflows/ci.yml') ?? '';
    const floor = /^ {4}floor:\n(?: {8}.*\n|[ \t]*\n)*/m.exec(ci)?.[0] ?? '';

    it('proves the tarball it reports a checksum for, on the oldest Node and the project Node, before uploading that same tarball', () => {
        expect(floor).not.toBe('');
        expect(
            inOrder(floor, [
                /id: pack\n[\s\S]*?sha256sum "\$\{tarballs\[0\]\}"[\s\S]*?echo "sha256=\$sum" >> "\$GITHUB_OUTPUT"/,
                /floorOf\(require\('\.\/packages\/design-kit\/package\.json'\)\.engines\.node\)[\s\S]*?> package-floor/,
                /uses: actions\/setup-node@[0-9a-f]{40}[^\n]*\n\s+with:\n\s+node-version-file: package-floor/,
                /npm install --engine-strict --ignore-scripts --allow-git=none --allow-remote=none "\$RUNNER_TEMP"\/jasonsdevspace-design-kit-\*\.tgz/,
                /working-directory: \$\{\{ runner\.temp \}\}\/consumer/,
                /uses: actions\/setup-node@[0-9a-f]{40}[^\n]*\n\s+with:\n\s+node-version-file: \.nvmrc/,
                /working-directory: \$\{\{ runner\.temp \}\}\/consumer\n\s+run: [^\n]*node consumer\.mjs/,
                /uses: actions\/upload-artifact@[0-9a-f]{40}[\s\S]*?path: \$\{\{ runner\.temp \}\}\/jasonsdevspace-design-kit-\*\.tgz/,
            ])
        ).toEqual([]);
    });
});
