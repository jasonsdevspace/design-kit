/**
 * What a check writes to its run's page on GitHub, so a reviewer sees what it found without
 * opening the log: a table or a line, never the log itself, and nothing at all outside a run.
 *
 * Run as `node scripts/summary.mjs package <tarball>` after packing. The Lighthouse audit calls
 * `lighthouseSummary` itself. A summary reports a check and never decides it, so the workflow
 * steps that run this carry on when it fails.
 */
import { appendFileSync, readFileSync, statSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';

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
 * The path a pax header gives, read record by record by each record's own length, so a path with a
 * newline in it is read whole.
 *
 * @param {Buffer} records
 * @returns {string | undefined}
 */
const paxPath = (records) => {
    let at = 0;
    /** @type {string | undefined} */
    let path;
    while (at < records.length) {
        const space = records.indexOf(0x20, at);
        if (space < 0) break;
        const length = parseInt(records.subarray(at, space).toString('utf8'), 10);
        if (!(length > 0)) break;
        const record = records.subarray(space + 1, at + length - 1).toString('utf8');
        if (record.startsWith('path=')) path = record.slice('path='.length);
        at += length;
    }
    return path;
};

/**
 * The files a packed tarball holds, read from its tar blocks: each file's path inside the package
 * and its bytes. npm packs plain files under `package/`, so only those are read.
 *
 * @param {Buffer} tarball the `.tgz` as npm packed it
 * @returns {{ path: string, bytes: Buffer }[]}
 */
export const filesOf = (tarball) => {
    const tar = gunzipSync(tarball);
    /** @type {{ path: string, bytes: Buffer }[]} */
    const files = [];
    let at = 0;
    // A path too long for the header's own fields comes before its entry, in a pax header or in
    // the long name entry GNU tar writes.
    /** @type {string | undefined} */
    let long;
    while (at + 512 <= tar.length) {
        const header = tar.subarray(at, at + 512);
        if (header.every((byte) => byte === 0)) break;
        const text = (/** @type {number} */ from, /** @type {number} */ to) =>
            header.subarray(from, to).toString('utf8').replace(/\0.*$/s, '');
        const name = text(0, 100);
        const prefix = text(345, 500);
        const size = parseInt(text(124, 136).trim() || '0', 8);
        const type = text(156, 157);
        const content = tar.subarray(at + 512, at + 512 + size);
        if (type === 'x') {
            long = paxPath(content) ?? long;
            at += 512 + Math.ceil(size / 512) * 512;
            continue;
        }
        if (type === 'L') {
            long = content.toString('utf8').replace(/\0.*$/s, '');
            at += 512 + Math.ceil(size / 512) * 512;
            continue;
        }
        const path = long ?? (prefix ? `${prefix}/${name}` : name);
        long = undefined;
        if ((type === '0' || type === '') && path.startsWith('package/')) {
            files.push({ path: path.slice('package/'.length), bytes: content });
        }
        at += 512 + Math.ceil(size / 512) * 512;
    }
    return files;
};

/**
 * A packed tarball measured file by file, raw and gzipped, named from its own manifest.
 *
 * @param {string} tarball
 * @returns {Packed}
 */
export const packedOf = (tarball) => {
    const files = filesOf(readFileSync(tarball));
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
    const [kind, tarball] = process.argv.slice(2);
    if (kind === 'package' && tarball) {
        writeSummary(packageSummary(packedOf(tarball), (path) => isSheet(path) || isModule(path)));
    } else {
        console.error('Usage: summary.mjs package <tarball>');
        process.exitCode = 1;
    }
}
