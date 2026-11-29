/**
 * What a check writes to its run's page on GitHub, so a reviewer sees what it found without
 * opening the log: a table or a line, never the log itself, and nothing at all outside a run.
 *
 * Run as `node scripts/summary.mjs playwright <report.json> <title> <status>` after a browser test
 * run, with the status the run exited with, or
 * `node scripts/summary.mjs package <tarball>` after packing. The Lighthouse audit calls
 * `lighthouseSummary` itself. A summary reports a check and never decides it, so the workflow
 * steps that run this carry on when it fails.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

import { isRunDirectly } from './repository.mjs';

/**
 * Appends to the run's summary, or does nothing outside a run, where there is none. A summary
 * that cannot be written is said in the log and never thrown, so it cannot decide the check it
 * reports.
 *
 * @param {string} markdown
 * @param {Record<string, string | undefined>} [env]
 */
export const writeSummary = (markdown, env = process.env) => {
    const file = env['GITHUB_STEP_SUMMARY'];
    if (!file) return;
    try {
        appendFileSync(file, markdown);
    } catch (error) {
        console.warn(`The run's summary could not be written: ${String(error)}`);
    }
};

/**
 * A Markdown table, with a bar in a cell escaped so it stays in its cell.
 *
 * @param {readonly string[]} head
 * @param {readonly (readonly string[])[]} rows
 */
export const table = (head, rows) => {
    /** @param {readonly string[]} cells */
    const row = (cells) => `| ${cells.map((cell) => cell.replaceAll('|', '\\|')).join(' | ')} |\n`;
    return row(head) + row(head.map(() => '---')) + rows.map(row).join('');
};

/**
 * A page as the audit judged it, with what it missed of the gates in the audit's own words. A page
 * the audit stopped before measuring for performance has no performance figures.
 *
 * @typedef {{
 *     path: string,
 *     accessibility: number,
 *     performance?: number,
 *     paint?: number,
 *     shift?: number,
 *     missed: readonly string[],
 * }} LighthousePage
 * @typedef {{ accessibility: number, performance: number, paint: number, shift: number }} LighthouseGates
 */

/**
 * Each page's scores against the gates, and what the audit found it missed.
 *
 * @param {readonly LighthousePage[]} pages
 * @param {LighthouseGates} gates
 */
export const lighthouseSummary = (pages, gates) => {
    if (pages.length === 0) {
        return '### Lighthouse\n\nThe audit stopped before it measured a page.\n';
    }
    const rows = pages.map((page) => [
        page.path,
        String(page.accessibility),
        page.performance === undefined
            ? 'Not measured'
            : String(Math.round(page.performance * 100)),
        page.paint === undefined ? 'Not measured' : `${String(Math.round(page.paint))} ms`,
        page.shift === undefined ? 'Not measured' : page.shift.toFixed(3),
        page.missed.length === 0 ? 'Pass' : `Missed: ${page.missed.join(', ')}`,
    ]);
    return (
        '### Lighthouse\n\n' +
        `Each page on a first visit as a slow phone makes it, held to accessibility ` +
        `${String(gates.accessibility)}, performance ${String(Math.round(gates.performance * 100))} ` +
        `or more, a largest paint within ${String(gates.paint)} ms and a layout shift of ` +
        `${String(gates.shift)} or less.\n\n` +
        table(
            ['Page', 'Accessibility', 'Performance', 'Largest paint', 'Layout shift', 'Result'],
            rows
        )
    );
};

/**
 * @typedef {{ status: string }} PlaywrightTest
 * @typedef {{ title: string, file: string, line: number, tests: PlaywrightTest[] }} PlaywrightSpec
 * @typedef {{ title: string, file: string, specs?: PlaywrightSpec[], suites?: PlaywrightSuite[] }} PlaywrightSuite
 * @typedef {{
 *     config?: { rootDir?: string },
 *     stats: { expected: number, unexpected: number, flaky: number, skipped: number },
 *     suites: PlaywrightSuite[],
 *     errors?: { message?: string }[],
 * }} PlaywrightReport
 */

/**
 * A browser test run's totals in a line, and when a test failed, each failing test by its file and
 * line, and where its report is kept when the run failed and so kept one. A run that stopped
 * before its tests says why.
 *
 * @param {PlaywrightReport} report
 * @param {{ title: string, runUrl: string, root?: string, failed?: boolean }} where `root` is the
 *     folder the report's files are named from, relative to the repository, so each line names a
 *     file a reader can open, and `failed` whether the run exited with a failure, which is when CI
 *     keeps the report.
 */
export const playwrightSummary = (report, { title, runUrl, root = '', failed = false }) => {
    const { expected, unexpected, flaky, skipped } = report.stats;
    const totals = [
        `${String(expected)} passed`,
        ...(unexpected > 0 ? [`${String(unexpected)} failed`] : []),
        ...(flaky > 0 ? [`${String(flaky)} passed on a retry`] : []),
        ...(skipped > 0 ? [`${String(skipped)} skipped`] : []),
    ].join(', ');
    /** @type {string[]} */
    const failing = [];
    /** @type {string[]} */
    const retried = [];
    /**
     * @param {PlaywrightSuite} suite
     * @param {readonly string[]} groups
     */
    const walk = (suite, groups) => {
        for (const spec of suite.specs ?? []) {
            const name = [...groups, spec.title].join(' › ');
            const line = `- ${name} (\`${join(root, spec.file)}:${String(spec.line)}\`)`;
            if (spec.tests.some((test) => test.status === 'unexpected')) failing.push(line);
            else if (spec.tests.some((test) => test.status === 'flaky')) retried.push(line);
        }
        for (const inner of suite.suites ?? []) walk(inner, [...groups, inner.title]);
    };
    // A file's own suite is named by the file, which each line already gives, so its title is
    // left out of the names.
    for (const suite of report.suites) walk(suite, []);
    // An error outside every test, such as a server that never started, in its first line.
    const stopped = (report.errors ?? [])
        .map((error) => (error.message ?? '').split('\n')[0]?.trim() ?? '')
        .filter((line) => line !== '');
    const lines = [`### ${title}`, ''];
    if (stopped.length > 0) {
        lines.push(
            'The run stopped outside its tests:',
            '',
            ...stopped.map((line) => `- ${line}`),
            ''
        );
    }
    lines.push(`${totals}.`);
    // A test that passed only on a retry is named too, so a test that is starting to fail shows
    // before it fails, and fails the run where the run holds tests to their first try.
    if (failing.length > 0) lines.push('', 'Failed:', '', ...failing);
    if (retried.length > 0) lines.push('', 'Passed only on a retry:', '', ...retried);
    if (failed) {
        lines.push(
            '',
            `The report, with each failure's trace and screenshot, is in [the run's artifacts](${runUrl}#artifacts).`
        );
    }
    return `${lines.join('\n')}\n`;
};

/**
 * A size in kilobytes, to a tenth.
 *
 * @param {number} bytes
 */
export const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

/**
 * @typedef {{ path: string, size: number, gzip: number, stripped?: number }} PackedFile a file of
 *     the package, raw and gzipped, and a sheet gzipped without its comments too
 * @typedef {{ name: string, version: string, size: number, files: PackedFile[], sheets?: number }}
 *     Packed the package, its files, and the sheets a page loads gzipped together without their
 *     comments, which a tarball with no sheets leaves out
 */

/** Whether a file of the package is a sheet, which a page loads. */
export const isSheet = (/** @type {string} */ path) => path.endsWith('.css');

/** The sheets in the order a page loads them. */
export const SHEET_ORDER = ['tokens.css', 'base.css', 'components.css'];

/**
 * A sheet without its comments and blank lines, which is most of what a page's minifier takes out
 * and all of what the kit writes for a reader, so the record measures close to what a visitor
 * downloads rather than what a reader of the source reads.
 *
 * @param {string} sheet
 */
export const withoutComments = (sheet) =>
    sheet.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\n/gm, '');

/** Whether a file of the package is a module, which a page's build imports. */
export const isModule = (/** @type {string} */ path) => /\.(js|mjs)$/.test(path);

/**
 * Each file as a row of a table: its path, raw and gzipped.
 *
 * @param {readonly PackedFile[]} files
 */
export const fileRows = (files) => files.map((file) => [file.path, kb(file.size), kb(file.gzip)]);

/**
 * The package as npm ships it: its styles and scripts, raw and gzipped, and every file folded away
 * under them.
 *
 * @param {Packed} packed
 * @param {(path: string) => boolean} loads
 */
export const packageSummary = (packed, loads) => {
    const rows = fileRows;
    return (
        '### Package size\n\n' +
        `\`${packed.name}@${packed.version}\`, ${kb(packed.size)} packed.\n\n` +
        'Its styles and scripts:\n\n' +
        table(['File', 'Raw', 'Gzipped'], rows(packed.files.filter((file) => loads(file.path)))) +
        '\n<details>\n<summary>Every file in the package</summary>\n\n' +
        table(['File', 'Raw', 'Gzipped'], rows(packed.files)) +
        '\n</details>\n'
    );
};

/**
 * The files a packed tarball holds, unpacked with the system's `tar`: each file's path inside the
 * package and its bytes. npm packs every file under `package/`.
 *
 * @param {string} tarball
 * @returns {{ path: string, bytes: Buffer }[]}
 */
const unpacked = (tarball) => {
    const into = mkdtempSync(join(tmpdir(), 'design-kit-unpacked-'));
    try {
        execFileSync('tar', ['-xzf', tarball, '-C', into]);
        const root = join(into, 'package');
        return readdirSync(root, { recursive: true, withFileTypes: true })
            .filter((entry) => entry.isFile())
            .map((entry) => {
                const file = join(entry.parentPath, entry.name);
                return {
                    path: relative(root, file).split(sep).join('/'),
                    bytes: readFileSync(file),
                };
            });
    } finally {
        rmSync(into, { recursive: true, force: true });
    }
};

/**
 * A packed tarball measured file by file, raw and gzipped, named from its own manifest.
 *
 * @param {string} tarball
 * @returns {Packed}
 */
export const packedOf = (tarball) => {
    const files = unpacked(tarball);
    const manifest = files.find((file) => file.path === 'package.json');
    if (!manifest) throw new Error(`${tarball} holds no package.json`);
    /** @type {{ name: string, version: string }} */
    const { name, version } = JSON.parse(manifest.bytes.toString('utf8'));
    // Each sheet without its comments, stripped once for its own figure and for the sheets together.
    const stripped = new Map(
        files
            .filter((file) => isSheet(file.path))
            .map((file) => [file.path, withoutComments(file.bytes.toString('utf8'))])
    );
    // The sheets a page loads, joined in the order it loads them and gzipped together without their
    // comments, which is less than the sum of each gzipped on its own, since gzip sends what the
    // sheets repeat once. A package with some of the sheets and not others is a broken build,
    // which is said rather than measured.
    const ordered = SHEET_ORDER.map((sheet) => stripped.get(`dist/${sheet}`));
    const found = ordered.filter((text) => text !== undefined);
    if (found.length > 0 && found.length < SHEET_ORDER.length)
        throw new Error(`${tarball} holds some of ${SHEET_ORDER.join(', ')} and not the rest`);
    return {
        name,
        version,
        size: statSync(tarball).size,
        ...(found.length > 0 ? { sheets: gzipSync(found.join('\n')).length } : {}),
        files: files
            .map(({ path, bytes }) => ({
                path,
                size: bytes.length,
                gzip: gzipSync(bytes).length,
                ...(isSheet(path) ? { stripped: gzipSync(stripped.get(path) ?? '').length } : {}),
            }))
            .sort((a, b) => a.path.localeCompare(b.path)),
    };
};

if (isRunDirectly(import.meta.url)) {
    const [kind, first, second] = process.argv.slice(2);
    const runUrl = `${process.env['GITHUB_SERVER_URL'] ?? ''}/${process.env['GITHUB_REPOSITORY'] ?? ''}/actions/runs/${process.env['GITHUB_RUN_ID'] ?? ''}`;
    if (kind === 'playwright' && first && second) {
        /** @type {PlaywrightReport} */
        const report = JSON.parse(readFileSync(first, 'utf8'));
        const root = report.config?.rootDir ? relative(process.cwd(), report.config.rootDir) : '';
        const failed = (process.argv[5] ?? '0') !== '0';
        writeSummary(playwrightSummary(report, { title: second, runUrl, root, failed }));
    } else if (kind === 'package' && first) {
        writeSummary(packageSummary(packedOf(first), (path) => isSheet(path) || isModule(path)));
    } else {
        console.error(
            'Usage: summary.mjs playwright <report.json> <title> <status> | package <tarball>'
        );
        process.exitCode = 1;
    }
}
