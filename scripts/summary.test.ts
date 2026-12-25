import { execFileSync, spawnSync } from 'node:child_process';
import {
    existsSync,
    mkdirSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { afterEach, describe, expect, it, vi } from 'vitest';
import { parse } from 'yaml';

import {
    lighthouseSummary,
    packageSummary,
    packedOf,
    SHEET_ORDER,
    table,
    writeSummary,
} from './summary.mjs';

/*
 * What each check writes to its run's page: a table or a line a reviewer reads at a glance, never
 * the log, and nothing at all outside a run.
 */

const made: string[] = [];
afterEach(() => {
    for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('a summary', () => {
    it('lays out a table, keeping a cell with a bar in it whole', () => {
        expect(table(['Page', 'Result'], [['/a|b/', 'Pass']])).toBe(
            '| Page | Result |\n| --- | --- |\n| /a\\|b/ | Pass |\n'
        );
    });

    it('appends to the run summary, and writes nothing outside a run', () => {
        const dir = mkdtempSync(join(tmpdir(), 'summary-'));
        made.push(dir);
        const file = join(dir, 'summary.md');
        writeSummary('one\n', { GITHUB_STEP_SUMMARY: file });
        writeSummary('two\n', { GITHUB_STEP_SUMMARY: file });
        expect(readFileSync(file, 'utf8')).toBe('one\ntwo\n');
        expect(() => {
            writeSummary('nowhere\n', {});
        }).not.toThrow();
    });
});

describe('the Lighthouse summary', () => {
    const gates = { accessibility: 100, performance: 0.9, paint: 2500, shift: 0.1 };

    it('gives a row for each page against the gates, with what the audit found it missed', () => {
        const text = lighthouseSummary(
            [
                {
                    path: '/design-kit/',
                    accessibility: 100,
                    performance: 1,
                    paint: 910,
                    shift: 0,
                    missed: [],
                },
                {
                    path: '/design-kit/controls/',
                    accessibility: 96,
                    performance: 0.88,
                    paint: 2600,
                    shift: 0.12,
                    missed: ['accessibility 96', 'performance 88'],
                },
            ],
            gates
        );
        expect(text).toContain('### Lighthouse');
        expect(text).toContain('| /design-kit/ | 100 | 100 | 910 ms | 0.000 | Pass |');
        expect(text).toContain(
            '| /design-kit/controls/ | 96 | 88 | 2600 ms | 0.120 | Missed: accessibility 96, performance 88 |'
        );
        expect(text).toContain('accessibility 100, performance 90 or more');
    });
});

describe('the package summary', () => {
    it('gives what a page loads first, raw and gzipped, and every file folded away', () => {
        const text = packageSummary(
            {
                name: '@o/kit',
                version: '1.0.0',
                size: 20480,
                files: [
                    { path: 'dist/tokens.css', size: 4096, gzip: 1024 },
                    { path: 'dist/react.js', size: 8192, gzip: 2048 },
                    { path: 'dist/react.d.ts', size: 2048, gzip: 512 },
                    { path: 'README.md', size: 6144, gzip: 2560 },
                ],
            },
            (path) => /\.(css|js)$/.test(path)
        );
        expect(text).toContain('### Package size');
        expect(text).toContain('`@o/kit@1.0.0`, 20.0 KB packed.');
        expect(text).toContain('| dist/tokens.css | 4.0 KB | 1.0 KB |');
        expect(text).toContain('| dist/react.js | 8.0 KB | 2.0 KB |');
        expect(text).toMatch(/<details>\n<summary>Every file in the package<\/summary>/);
        expect(text.indexOf('README.md')).toBeGreaterThan(text.indexOf('<details>'));
    });
});

describe('the sheets of a packed tarball', () => {
    it('are all measured or none, since some without the rest is a broken build', () => {
        const dir = mkdtempSync(join(tmpdir(), 'packed-'));
        made.push(dir);
        mkdirSync(join(dir, 'package', 'dist'), { recursive: true });
        writeFileSync(join(dir, 'package', 'package.json'), '{"name":"@o/kit","version":"1.0.0"}');
        writeFileSync(join(dir, 'package', 'dist', 'tokens.css'), ':root { --a: 1; }\n');
        writeFileSync(join(dir, 'package', 'dist', 'theme.js'), 'export const a = 1;\n');
        const tarball = join(dir, 'kit.tgz');
        execFileSync('tar', ['-czf', tarball, '-C', dir, 'package']);
        expect(() => packedOf(tarball)).toThrow(/holds some of/);
        for (const name of ['base.css', 'components.css'])
            writeFileSync(join(dir, 'package', 'dist', name), ':root { --b: 1; }\n');
        execFileSync('tar', ['-czf', tarball, '-C', dir, 'package']);
        expect(packedOf(tarball).sheets).toBeGreaterThan(0);
    });

    it('are measured joined in the order a page loads them, as a page receives them', () => {
        const dir = mkdtempSync(join(tmpdir(), 'packed-'));
        made.push(dir);
        mkdirSync(join(dir, 'package', 'dist'), { recursive: true });
        writeFileSync(join(dir, 'package', 'package.json'), '{"name":"@o/kit","version":"1.0.0"}');
        const sheet = (name: string) => `:where(.dk-${name}) { color: var(--dk-fg); }\n`.repeat(20);
        for (const name of SHEET_ORDER)
            writeFileSync(join(dir, 'package', 'dist', name), sheet(name.replace('.css', '')));
        const tarball = join(dir, 'kit.tgz');
        execFileSync('tar', ['-czf', tarball, '-C', dir, 'package']);
        const { files, sheets } = packedOf(tarball);
        const joined = SHEET_ORDER.map((name) => sheet(name.replace('.css', '')));
        expect(sheets).toBe(gzipSync(joined.join('\n')).length);
        // Gzipped together they share what repeats, so they come to less than each on its own.
        const summed = files
            .filter((file) => file.path.endsWith('.css'))
            .reduce((sum, file) => sum + file.gzip, 0);
        expect(sheets ?? summed).toBeLessThan(summed);
    });
});

describe('a summary that cannot be written', () => {
    it('is said in the log and never thrown, so it cannot fail the check it reports', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        try {
            expect(() => {
                writeSummary('text\n', { GITHUB_STEP_SUMMARY: '/nowhere/at/all/summary.md' });
            }).not.toThrow();
            expect(warn).toHaveBeenCalledWith(
                expect.stringContaining("The run's summary could not be written")
            );
        } finally {
            warn.mockRestore();
        }
    });
});

describe('an audit that stopped partway', () => {
    const gates = { accessibility: 100, performance: 0.9, paint: 2500, shift: 0.1 };

    it('still gives a page measured for accessibility alone', () => {
        const text = lighthouseSummary(
            [{ path: '/about/', accessibility: 100, missed: ['stopped before performance'] }],
            gates
        );
        expect(text).toContain(
            '| /about/ | 100 | Not measured | Not measured | Not measured | Missed: stopped before performance |'
        );
    });

    it('says it measured nothing, rather than giving an empty table', () => {
        expect(lighthouseSummary([], gates)).toBe(
            '### Lighthouse\n\nThe audit stopped before it measured a page.\n'
        );
    });
});

interface Step {
    readonly name?: string;
    readonly if?: string;
    readonly uses?: string;
    readonly run?: string;
    readonly with?: Record<string, unknown>;
}
interface Steps {
    readonly steps?: readonly Step[];
}
const root = join(import.meta.dirname, '..');
const read = (path: string) => parse(readFileSync(join(root, path), 'utf8')) as unknown;
const jobsOf = (file: string) =>
    Object.entries((read(`.github/workflows/${file}`) as { jobs: Record<string, Steps> }).jobs);

/** Runs a step with bash, as the runner does, and gives what it wrote for the run's page. */
const ran = (step: Step | undefined, env: Record<string, string>, before = '') => {
    const at = mkdtempSync(join(tmpdir(), 'step-'));
    made.push(at);
    const { status, stdout, stderr } = spawnSync(
        'bash',
        ['-e', '-c', `${before}\n${step?.run ?? 'exit 2'}`],
        {
            cwd: root,
            encoding: 'utf8',
            env: {
                PATH: process.env['PATH'],
                GITHUB_ACTIONS: 'true',
                GITHUB_REPOSITORY: 'o/r',
                GITHUB_STEP_SUMMARY: join(at, 'summary'),
                RUNNER_TEMP: at,
                ...env,
            },
        }
    );
    return {
        status,
        stdout,
        errors: stderr.split('\n').filter((line) => line.startsWith('::error::')),
        summary: existsSync(join(at, 'summary')) ? readFileSync(join(at, 'summary'), 'utf8') : '',
    };
};

describe("a failed browser job's report", () => {
    const REPORT = '$/.github/actions/report';

    it('is kept by the one action, on a failure alone, last in every job that runs browser tests', () => {
        const browser = readdirSync(join(root, '.github/workflows'))
            .flatMap(jobsOf)
            .filter(([, { steps }]) =>
                steps?.some(({ run }) => /playwright test(?! --list)|npm run e2e\b/.test(run ?? ''))
            );
        expect(browser.map(([id]) => id)).toEqual(
            expect.arrayContaining(['chromium', 'site-kit', 'quarantine', 'repeat', 'voiceover'])
        );
        for (const [id, { steps }] of browser)
            expect(steps?.at(-1), id).toMatchObject({ if: 'failure()', uses: REPORT });
    });

    it('is kept a week, and linked with the command that opens it, where one was uploaded', () => {
        const { runs } = read('.github/actions/report/action.yml') as { runs: Steps };
        expect(runs.steps?.[0]?.with).toMatchObject({
            path: 'playwright-report',
            'retention-days': 7,
        });
        const link = runs.steps?.find(({ name }) => name === 'Link the report');
        expect(link?.if).toBe("steps.report.outputs.artifact-url != ''");
        const URL = 'https://github.com/o/r/actions/runs/1/artifacts/42';
        const { status, summary } = ran(link, { NAME: 'playwright-report-site-1', ID: '42', URL });
        expect(status).toBe(0);
        expect(summary).toContain(`[playwright-report-site-1](${URL})`);
        expect(summary).toContain(
            '\ngh api repos/o/r/actions/artifacts/42/zip > /tmp/playwright-report-site-1.zip && npx playwright show-report /tmp/playwright-report-site-1.zip\n'
        );
    });
});

describe('the size limits', () => {
    const step = jobsOf('ci.yml')
        .find(([id]) => id === 'verify')?.[1]
        .steps?.find(({ name }) => name === 'Size limits');
    /** Runs the step with npm standing in for the check, on what it prints and how it exits. */
    const sized = (result: unknown, exit: number) =>
        ran(
            step,
            { RESULT: JSON.stringify(result) },
            `npm() { echo "$RESULT"; return ${String(exit)}; }`
        );
    const base = { name: 'base.css', passed: true, size: 1505, sizeLimit: 1536 };

    it('are shown beside each size, with the room left, on a pass', () => {
        const { status, stdout, errors, summary } = sized([base], 0);
        expect({ status, errors }).toEqual({ status: 0, errors: [] });
        expect(summary).toContain('| base.css | 31 bytes left | 1,505 bytes | 1,536 bytes |');
        expect(stdout).toMatch(/1,505 bytes of +1,536 bytes, 31 bytes left +base\.css/);
    });

    it('fail the job where a size is over or a file is missing, with the table and why', () => {
        // The check calls an entry with no file passed, and fails all the same.
        const gone = { name: 'gone.css', passed: true, size: 0 };
        const past = { name: 'a|b.css', passed: false, size: 1540, sizeLimit: 1536 };
        const { status, errors, summary } = sized([base, past, gone], 1);
        expect(status).toBe(1);
        expect(errors).toEqual([
            '::error::Missed the size limits: a|b.css (4 bytes past), gone.css (no file found)',
        ]);
        expect(summary).toContain('| a\\|b.css | 4 bytes past | 1,540 bytes | 1,536 bytes |');
        expect(summary).toContain('| gone.css | no file found | 0 bytes | None |');
        expect(summary).toContain('| base.css |');
    });

    it('fail the job where the check stops before it measures, with the reason in plain text and all of it in the log', () => {
        const error =
            'Error: Build failed with 1 error:\n\n\u001b[31m[UNRESOLVED_IMPORT] \u001b[0mCould not resolve x\n::warning::excerpt';
        const { status, stdout, errors } = sized({ error }, 1);
        expect(status).toBe(1);
        expect(errors).toEqual([
            '::error::The size check stopped: Error: Build failed with 1 error:  [UNRESOLVED_IMPORT] Could not resolve x',
        ]);
        expect(stdout.trimEnd().split('\n')).toEqual([
            '| Error: Build failed with 1 error:',
            '| ',
            '| [UNRESOLVED_IMPORT] Could not resolve x',
            '| ::warning::excerpt',
        ]);
    });
});
