// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';
import { parse } from 'yaml';

import { accessibilityMissed, sayError } from './summary.mjs';

/*
 * GitHub shows a failed step on the run's page as an exit code alone, unless a line it prints is
 * marked as an error. The checks the release, the package job and the Browser tests job make of
 * their own each run here on a failing input, and mark their reason in a line of its own. The
 * release script's own test holds its line.
 */

interface Step {
    readonly name?: string;
    readonly if?: string;
    readonly run?: string;
    readonly env?: Record<string, string>;
}
interface Steps {
    readonly steps?: readonly Step[];
}

const root = join(import.meta.dirname, '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

/** Runs a job's own step with bash, as the runner does, in a folder holding the files given. */
const runStep = (
    file: string,
    job: string,
    name: string,
    {
        files = {},
        env = {},
        before = '',
    }: { files?: Record<string, string>; env?: Record<string, string>; before?: string }
) => {
    const { jobs } = parse(read(`.github/workflows/${file}.yml`)) as {
        jobs: Record<string, Steps>;
    };
    const step = jobs[job]?.steps?.find((s) => s.name === name);
    if (step?.run === undefined) throw new Error(`${file}.yml has no step named ${name}`);
    const at = mkdtempSync(join(tmpdir(), 'annotations-'));
    try {
        for (const [path, text] of Object.entries(files)) {
            mkdirSync(dirname(join(at, path)), { recursive: true });
            writeFileSync(join(at, path), text);
        }
        const { status, stdout, stderr } = spawnSync(
            'bash',
            ['-e', '-c', `${before}\n${step.run}`],
            {
                cwd: at,
                encoding: 'utf8',
                env: {
                    PATH: process.env['PATH'],
                    RUNNER_TEMP: at,
                    GITHUB_OUTPUT: join(at, 'output'),
                    GITHUB_ENV: join(at, 'env'),
                    GITHUB_STEP_SUMMARY: join(at, 'summary'),
                    ...env,
                },
            }
        );
        const lines = `${stdout}${stderr}`.split('\n');
        // The runner reads `::` as a command after any spaces, and `##[` anywhere in a line. A line
        // that starts with `::error::` is that one command, whatever else it holds.
        return { status, commands: lines.filter((line) => /^\s*::|##\[/.test(line)) };
    } finally {
        rmSync(at, { recursive: true, force: true });
    }
};

describe("a failed check's reason, as the runner reads it", () => {
    const agree = 'Check tag, version, changelog and branch';
    const agreeing = {
        'packages/design-kit/package.json': '{"version":"1.2.3"}',
        'packages/design-kit/CHANGELOG.md': '# Changelog\n\n## 1.2.3\n',
        'packages/design-kit/changes/README.md': '',
    };
    const TAG = 'design-kit-v1.2.3';
    const onMain = 'git() { return 0; }';

    it('is nothing where the tag, the version, the changelog and the branch agree', () => {
        const given = { files: agreeing, env: { TAG }, before: onMain };
        expect(runStep('release', 'agree', agree, given)).toEqual({ status: 0, commands: [] });
    });

    it.each<[string, Record<string, string>, string, string]>([
        [
            'a version that holds a command',
            { 'packages/design-kit/package.json': '{"version":"1\\n::warning::x\\r::warning::y"}' },
            onMain,
            'the tag says 1.2.3 but packages/design-kit/package.json says 1 ::warning::x ::warning::y',
        ],
        [
            'no entry',
            { 'packages/design-kit/CHANGELOG.md': '' },
            onMain,
            'packages/design-kit/CHANGELOG.md has no entry for 1.2.3',
        ],
        [
            'an Unreleased heading',
            { 'packages/design-kit/CHANGELOG.md': '## Unreleased\n\n## 1.2.3\n' },
            onMain,
            'packages/design-kit/CHANGELOG.md still has an Unreleased heading, which ## 1.2.3 replaces',
        ],
        [
            'a change file whose name holds a command',
            { 'packages/design-kit/changes/a\n::warning::b.md': '' },
            onMain,
            'fold these change files into packages/design-kit/CHANGELOG.md and delete them: packages/design-kit/changes/a ::warning::b.md',
        ],
        ['a commit off main', {}, 'git() { return 1; }', 'the tagged commit is not on main'],
    ])('names %s', (_name, change, before, reason) => {
        const given = { files: { ...agreeing, ...change }, env: { TAG }, before };
        const { status, commands } = runStep('release', 'agree', agree, given);
        expect(status).toBe(1);
        expect(commands).toEqual([`::error::${reason}`]);
    });

    const tarball = 'package/jasonsdevspace-design-kit-1.2.3.tgz';
    /** Runs the staging step on an artifact's files, with npm standing in to say that it staged. */
    const stage = (files: Record<string, string>, SHA256: string) =>
        runStep('release', 'publish', 'Stage the version on npm with provenance', {
            files,
            env: { VERSION: '1.2.3', PRERELEASE: 'false', SHA256 },
            before: 'npm() { if [ "$1" = view ]; then return 1; fi; echo "::notice::staged"; }',
        });

    it.each<[string, Record<string, string>, string, string]>([
        [
            'an artifact that holds other files',
            { 'package/::warning::a\nb.tgz': '' },
            'a'.repeat(64),
            'the packed package is not 1.2.3, the artifact holds: ::warning::a b.tgz',
        ],
        [
            'a checksum the checks never gave',
            { [tarball]: '' },
            '',
            'the checks reported no checksum for the packed package',
        ],
        [
            'a tarball that is not the one the checks proved',
            { [tarball]: 'swapped' },
            'a'.repeat(64),
            'the packed package does not match the checksum the checks reported',
        ],
    ])('names %s, and stages nothing', (_name, files, SHA256, reason) => {
        expect(stage(files, SHA256)).toEqual({ status: 1, commands: [`::error::${reason}`] });
    });

    it('stages the tarball the checks proved', () => {
        const proved = createHash('sha256').update('proved').digest('hex');
        expect(stage({ [tarball]: 'proved' }, proved)).toEqual({
            status: 0,
            commands: ['::notice::staged'],
        });
    });

    it('names an npm that is not the pinned one, and installs nothing', () => {
        const { status, commands } = runStep('release', 'publish', 'Use a pinned npm', {
            env: { NPM_VERSION: '1.0.0', NPM_INTEGRITY: 'sha512-x' },
            before: 'curl() { echo other > "$RUNNER_TEMP/npm-1.0.0.tgz"; }; npm() { echo "::notice::ran"; }',
        });
        expect(status).toBe(1);
        expect(commands).toEqual(['::error::npm 1.0.0 does not match its pinned checksum']);
    });

    it.each([
        [
            'two tarballs',
            'touch "$RUNNER_TEMP/jasonsdevspace-design-kit-1.tgz" "$RUNNER_TEMP/jasonsdevspace-design-kit-2.tgz"',
            'packing did not make exactly one tarball',
        ],
        ['no tarball', ':', 'packing did not make exactly one tarball'],
        [
            'a tarball with no build',
            'if [ "$1" = pack ]; then echo a > a; tar -czf "$RUNNER_TEMP/jasonsdevspace-design-kit-1.tgz" a; fi',
            'the packed tarball holds no dist',
        ],
    ])('names %s', (_name, npm, reason) => {
        const { status, commands } = runStep('ci', 'floor', 'Pack the package', {
            before: `npm() { ${npm}; }`,
        });
        expect(status).toBe(1);
        expect(commands).toEqual([`::error::${reason}`]);
    });

    it('names a packed design-kit with no build before the site is tested over it', () => {
        const { status, commands } = runStep(
            'ci',
            'site-kit',
            "Site tests over this commit's design-kit",
            {
                files: { 'made/package/package.json': '{}' },
                env: { SHARD: '1', SHARDS: '2' },
                before: 'npm() { if [ "$1" = pack ]; then tar -czf "$RUNNER_TEMP/jasonsdevspace-design-kit-1.tgz" -C made package; fi; }; npx() { echo "::notice::tested"; }',
            }
        );
        expect(status).toBe(1);
        expect(commands).toEqual(['::error::the packed design-kit tarball holds no dist']);
    });

    it('names an engines field the oldest Node cannot be read from', () => {
        const { status, commands } = runStep('ci', 'floor', 'Find the oldest supported Node', {
            files: {
                'packages/design-kit/package.json': '{"engines":{"node":"22 || 24"}}',
                'packages/design-kit/smoke/floor.mjs': read('packages/design-kit/smoke/floor.mjs'),
            },
        });
        expect(status).toBe(1);
        expect(commands).toEqual([
            '::error::engines.node is not a range the oldest Node check can read',
        ]);
    });

    const naming = 'Name each group of browser jobs that did not pass';
    const groups = (LEFT_OUT: string, results: Record<string, string>) =>
        runStep('ci', 'browser', naming, {
            env: {
                LEFT_OUT,
                NEEDS: JSON.stringify(
                    Object.fromEntries(
                        Object.entries(results).map(([id, result]) => [id, { result, outputs: {} }])
                    ),
                    null,
                    2
                ),
            },
        });

    it('names each group of browser jobs that did not end as the run expects', () => {
        const ended = {
            chromium: 'success',
            webkit: 'failure',
            firefox: 'cancelled',
            site: 'skipped',
            'site-kit': 'failure',
        };
        expect(groups('false', ended)).toEqual({
            status: 0,
            commands: [
                '::error::The webkit jobs ended as failure.',
                '::error::The firefox jobs ended as cancelled.',
                '::error::The site jobs over the pinned release ended as skipped.',
                '::error::The site jobs over this commit ended as failure.',
            ],
        });
        expect(groups('true', { chromium: 'success', site: 'skipped' })).toEqual({
            status: 0,
            commands: ['::error::The chromium jobs ended as success.'],
        });
    });

    it('names the groups only after the check has failed, from the jobs the check needs', () => {
        const { jobs } = parse(read('.github/workflows/ci.yml')) as { jobs: Record<string, Steps> };
        const step = jobs['browser']?.steps?.find(({ name }) => name === naming);
        expect(step?.if).toBe('failure()');
        expect(step?.env?.['NEEDS']).toBe('${{ toJSON(needs) }}');
        expect(step?.env?.['LEFT_OUT']).toBe('${{ inputs.browser-checks-passed == true }}');
    });

    it('marks what a script says only in a run, on one line', () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        sayError('a\r\n::warning::b', { GITHUB_ACTIONS: 'true' });
        sayError('a\n::warning::b', {});
        expect(error.mock.calls).toEqual([['::error::a ::warning::b'], ['a ::warning::b']]);
        error.mockRestore();
    });

    it('names what the installed package failed, and still fails', () => {
        // Outside the job no Node is named for the run, which is the first thing it holds.
        const { status, stderr } = spawnSync(
            process.execPath,
            [join(root, 'packages/design-kit/smoke/consumer.mjs')],
            { encoding: 'utf8', env: { PATH: process.env['PATH'] } }
        );
        expect(status).toBe(1);
        expect(stderr.split('\n').filter((line) => line.startsWith('::'))).toEqual([
            `::error::the check of the packed package failed on Node ${process.version}: FLOOR names the Node this run is meant to be on`,
        ]);
    });

    it('names the audits a page fails beside its accessibility score', () => {
        expect(accessibilityMissed(100, [])).toEqual([]);
        expect(accessibilityMissed(91, ['color-contrast', 'label'])).toEqual([
            'accessibility 91, failed color-contrast, failed label',
        ]);
    });
});
