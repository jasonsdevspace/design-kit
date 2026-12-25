/**
 * What a check writes to its run's page on GitHub, so a reviewer sees what it found without
 * opening the log: a table or a line, never the log itself. Outside a run no summary is written,
 * and an error is only printed.
 *
 * Run as `node scripts/summary.mjs package <tarball>` after packing, and as `sizes <json>` over
 * what `size-limit --json` printed. The Lighthouse audit calls `lighthouseSummary` itself. A
 * summary reports a check and never decides it, so the workflow steps that run this carry on when
 * it fails.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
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
 * Says why a check failed, on the run's page too when it runs in one. A control character becomes a
 * space, so the marked line stays one line, whatever text a page or a tool gives.
 *
 * @param {string} reason
 * @param {Record<string, string | undefined>} [env]
 */
export const sayError = (reason, env = process.env) => {
    const line = reason.replace(/\p{Cc}+/gu, ' ');
    console.error(env['GITHUB_ACTIONS'] === 'true' ? `::error::${line}` : line);
};

/**
 * What a page misses of a full accessibility score, with the audits that failed, or nothing.
 *
 * @param {number} score
 * @param {readonly string[]} audits
 */
export const accessibilityMissed = (score, audits) =>
    score < 100
        ? [`accessibility ${String(score)}${audits.map((id) => `, failed ${id}`).join('')}`]
        : [];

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
 * A size in kilobytes, to a tenth.
 *
 * @param {number} bytes
 */
export const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

/**
 * @typedef {{ path: string, size: number, gzip: number }} PackedFile a file of the package, raw and
 *     gzipped
 * @typedef {{ name: string, version: string, size: number, files: PackedFile[], sheets?: number }}
 *     Packed the package, its files, and the sheets a page loads gzipped together, which a tarball
 *     with no sheets leaves out
 */

/** Whether a file of the package is a sheet, which a page loads. */
export const isSheet = (/** @type {string} */ path) => path.endsWith('.css');

/** The sheets in the order a page loads them. */
export const SHEET_ORDER = ['tokens.css', 'base.css', 'components.css'];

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
    const sheets = new Map(
        files.filter((file) => isSheet(file.path)).map((file) => [file.path, file.bytes])
    );
    // The sheets a page loads, joined in the order it loads them and gzipped together, which is
    // less than the sum of each gzipped on its own, since gzip sends what the sheets repeat once. A package with some of the sheets and not others is a broken build,
    // which is said rather than measured.
    const ordered = SHEET_ORDER.map((sheet) => sheets.get(`dist/${sheet}`));
    const found = ordered.filter((text) => text !== undefined);
    if (found.length > 0 && found.length < SHEET_ORDER.length)
        throw new Error(`${tarball} holds some of ${SHEET_ORDER.join(', ')} and not the rest`);
    return {
        name,
        version,
        size: statSync(tarball).size,
        ...(found.length > 0
            ? { sheets: gzipSync(found.map((bytes) => bytes.toString('utf8')).join('\n')).length }
            : {}),
        files: files
            .map(({ path, bytes }) => ({
                path,
                size: bytes.length,
                gzip: gzipSync(bytes).length,
            }))
            .sort((a, b) => a.path.localeCompare(b.path)),
    };
};

/**
 * An entry of the size check as `size-limit --json` gives it. One whose file is missing passes
 * there with a size of 0 and no limit, though the check itself fails.
 *
 * @typedef {{ name: string, size: number, sizeLimit?: number }} SizeEntry
 */

/** A size to the byte, since a limit can be a few bytes away. */
const bytes = (/** @type {number} */ size) => `${size.toLocaleString('en-US')} bytes`;

/** The room an entry has left under its limit, how far it is past it, or that it has no file. */
const room = (/** @type {SizeEntry} */ { size, sizeLimit }) => {
    if (sizeLimit === undefined) return 'no file found';
    return size > sizeLimit ? `${bytes(size - sizeLimit)} past` : `${bytes(sizeLimit - size)} left`;
};

/** Each entry's name, the room under its limit, which a phone shows first, and its sizes. */
const sizeRows = (/** @type {readonly SizeEntry[]} */ entries) =>
    entries.map((entry) => [
        entry.name,
        room(entry),
        bytes(entry.size),
        entry.sizeLimit === undefined ? 'None' : bytes(entry.sizeLimit),
    ]);

/**
 * Says what the size check measured in the log and in the run's summary, and why it failed where it
 * did. The check's own exit decides the step.
 *
 * @param {SizeEntry[] | { error: string }} result
 */
const saySizes = (result) => {
    if (!Array.isArray(result)) {
        const lines = stripVTControlCharacters(result.error).split(/\r?\n|\r/);
        // The log holds all of it, each line after a bar so none starts a workflow command. The first
        // lines are the reason, and the rest an excerpt or a stack.
        for (const line of lines) console.log(`| ${line}`);
        sayError(`The size check stopped: ${lines.slice(0, 3).join(' ')}`);
        return;
    }
    const rows = sizeRows(result);
    // The name last, so the figures line up and none of its text starts a line.
    for (const [name, left, size, limit] of rows)
        console.log(`${size?.padStart(12)} of ${limit?.padStart(12)}, ${left?.padEnd(18)} ${name}`);
    writeSummary(`### Size limits\n\n${table(['Measured', 'Room', 'Size', 'Limit'], rows)}`);
    const missed = result.filter(
        ({ size, sizeLimit }) => sizeLimit === undefined || size > sizeLimit
    );
    if (missed.length > 0)
        sayError(
            `Missed the size limits: ${missed.map((entry) => `${entry.name} (${room(entry)})`).join(', ')}`
        );
};

if (isRunDirectly(import.meta.url)) {
    const [kind, file] = process.argv.slice(2);
    if (kind === 'package' && file) {
        writeSummary(packageSummary(packedOf(file), (path) => isSheet(path) || isModule(path)));
    } else if (kind === 'sizes' && file) {
        saySizes(JSON.parse(readFileSync(file, 'utf8')));
    } else {
        console.error('Usage: summary.mjs package <tarball>, or summary.mjs sizes <json>');
        process.exitCode = 1;
    }
}
