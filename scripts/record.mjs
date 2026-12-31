/**
 * The records under `docs/benchmarks` of what the package weighs and how the site's pages score,
 * each a Markdown page beside the raw results as JSON, as ShelfLens keeps its own.
 *
 *   npm run bench:package
 *
 * runs this file, which packs the package and records it.
 *
 *   npm run bench:pages
 *
 * runs the site's Lighthouse audit, which records the pages through `pagesRecord` once every page
 * passes.
 *
 * Every record says when it ran, at which commit, on which machine and on which Node, so a figure
 * in it can be traced to the run that measured it. It refuses to record from a working tree with
 * changes outside the records, since the commit it names would not be the code it measured.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';

import { isRunDirectly } from './repository.mjs';
import { fileRows, isModule, isSheet, kb, packedOf, table } from './summary.mjs';

/** @typedef {{ date: string, commit: string, machine: string, node: string }} Recorded */
/** @typedef {import('./summary.mjs').Packed} Packed */
/**
 * What the package record before this one measured, for a record to say what changed since.
 *
 * @typedef {{ date: string, commit: string, machine?: string, version: string, size: number, sheets: number }} PackageSince
 */
/**
 * What the pages record before this one measured, for a record to say what changed since.
 *
 * @typedef {{ date: string, commit: string, machine?: string, lighthouse?: string, kit: string, bytes: number }} PagesSince
 */
/**
 * The package, with what the record before it measured where there is one.
 *
 * @typedef {Packed & { since?: PackageSince }} Measured
 */
/**
 * A page of the site as the audit measured it on a first visit, its scores out of a hundred.
 *
 * @typedef {{ path: string, accessibility: number, performance: number, paint: number, shift: number, bytes: number, requests: number }} Page
 */
/**
 * What measured the pages: the Lighthouse and the Chrome, and the version of design-kit the site
 * drew from, since the site draws design-kit as npm publishes it at the version it pins.
 *
 * @typedef {{ lighthouse: string, chrome: string, kit: string }} Tools
 */

/**
 * How many traces a pages record's timings are the medians of, written in its raw results, since
 * the records before it took one.
 */
const RECORDED_TRACES = 5;

/** Where the records are kept, from the repository's root. */
export const BENCHMARKS = new URL('../docs/benchmarks/', import.meta.url);

/** The commit the working tree is at, short, or unknown outside a repository. */
const commit = () => {
    try {
        return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
    } catch {
        return 'unknown';
    }
};

/**
 * Stops a recording run whose working tree has changes outside the records, since the commit the
 * record would name is not the code it measured. Commit the change, then record.
 */
export const requireCommitted = () => {
    const changed = execFileSync('git', ['status', '--porcelain', '--', '.', ':!docs/benchmarks'], {
        encoding: 'utf8',
    }).trim();
    if (changed !== '') {
        throw new Error(
            `Commit these before recording, so the record names the code it measured:\n${changed}`
        );
    }
};

/**
 * When and where this run is: the local date, the commit, the processor and its cores, and the
 * Node.
 *
 * @returns {Recorded}
 */
export const recorded = () => {
    const processors = cpus();
    return {
        date: new Date().toLocaleDateString('en-CA'),
        commit: commit(),
        machine: `${processors[0]?.model ?? 'unknown'}, ${String(processors.length)} cores`,
        node: process.version,
    };
};

/**
 * The table at the top of every record that says when and where it ran.
 *
 * @param {Recorded} at
 */
export const recordedTable = ({ date, commit: at, machine, node }) =>
    table(['Recorded', 'Commit', 'Machine', 'Node'], [[date, `\`${at}\``, machine, node]]);

/**
 * Where the record before was taken, said only where it differs from this run, so a reader
 * comparing the two records sees a change of machine or of Lighthouse without opening the other. A
 * figure the record before does not hold is left out. Lighthouse comes first, since a machine's
 * name holds commas.
 *
 * @param {{ machine?: string, lighthouse?: string }} before
 * @param {{ machine?: string, lighthouse?: string }} now
 */
const takenOn = (before, now) => {
    const differs = (/** @type {string | undefined} */ was, /** @type {string | undefined} */ is) =>
        was !== undefined && was !== is;
    const lighthouse = differs(before.lighthouse, now.lighthouse)
        ? ` with Lighthouse ${String(before.lighthouse)}`
        : '';
    const machine = differs(before.machine, now.machine) ? ` on ${String(before.machine)}` : '';
    return lighthouse === '' && machine === '' ? '' : `, taken${lighthouse}${machine}`;
};

/**
 * What changed since the package record before this one, for a record that knows it.
 *
 * @param {Measured} packed
 * @param {Recorded} at
 */
const packageSince = ({ since, ...packed }, at) =>
    since
        ? ` Since the record of version ${since.version} on ${since.date} at \`${since.commit}\`${takenOn(since, at)}, it packs ${kb(packed.size)} where it packed ${kb(since.size)}${since.sheets > 0 ? `, and the sheets together came to ${kb(since.sheets)}` : ''}.`
        : '';

/** What the pages download together. */
const downloadsOf = (/** @type {readonly Page[]} */ pages) =>
    pages.reduce((sum, page) => sum + page.bytes, 0);

/**
 * A record as the commit checked out holds it, which the run before wrote, or nothing where that
 * commit holds none. It is read from the commit rather than the folder, so a record taken again
 * before it is committed is not measured against itself.
 *
 * @param {string} name
 * @returns {unknown}
 */
const committed = (name) => {
    let text;
    try {
        text = execFileSync('git', ['show', `HEAD:docs/benchmarks/${name}.json`], {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
        });
    } catch {
        // The commit holds no such record.
        return undefined;
    }
    return JSON.parse(text);
};

/**
 * The package record the run before wrote, as what changed is measured from, or nothing where there
 * is none or it was taken at the commit given.
 *
 * @param {Recorded} at
 * @returns {PackageSince | undefined}
 */
export const packageBefore = (at) => {
    const before = /** @type {(Packed & { recorded: Recorded }) | undefined} */ (
        committed('package-size')
    );
    if (!before || before.recorded.commit === at.commit) return undefined;
    return {
        date: before.recorded.date,
        commit: before.recorded.commit,
        machine: before.recorded.machine,
        version: before.version,
        size: before.size,
        sheets: before.sheets ?? 0,
    };
};

/**
 * The pages record the run before wrote, as what changed is measured from, or nothing where there is
 * none or it was taken at the commit given.
 *
 * @param {Recorded} at
 * @returns {PagesSince | undefined}
 */
export const pagesBefore = (at) => {
    const before = /** @type {{ recorded: Recorded, tools: Tools, pages: Page[] } | undefined} */ (
        committed('site-pages')
    );
    if (!before || before.recorded.commit === at.commit) return undefined;
    return {
        date: before.recorded.date,
        commit: before.recorded.commit,
        machine: before.recorded.machine,
        lighthouse: before.tools.lighthouse,
        kit: before.tools.kit,
        bytes: downloadsOf(before.pages),
    };
};

/**
 * The package as npm ships it, as a record: the tarball, then the sheets a page loads, then the
 * modules a page's build imports, each raw and gzipped, then every other file it carries.
 *
 * @param {Measured} packed
 * @param {Recorded} at
 */
export const packageRecord = (packed, at) => {
    const files = (/** @type {(path: string) => boolean} */ keep) =>
        table(['File', 'Raw', 'Gzipped'], fileRows(packed.files.filter((file) => keep(file.path))));
    const markdown = `# Package size

Run \`npm run bench:package\` to reproduce it. The raw results are in [package-size.json](package-size.json).

What a demo installs when it adds design-kit, measured from the tarball \`npm pack\` makes, which is what npm publishes. Each file is shown as it sits in the package and gzipped, as a server would send it. A page loads the sheets it imports, which ship without their comments or indentation, and the sheets together are also shown gzipped as one, joined in the order a page loads them. Of the modules, the plugin in \`vite.js\` runs only in a build, the theme script from \`theme.js\` goes inline in the page's head, \`react.js\` reaches a visitor only on a page that renders React in the browser, and \`controls.js\` reaches one on a page that attaches a control.

${recordedTable(at)}
\`${packed.name}@${packed.version}\`, ${kb(packed.size)} packed.${packed.sheets === undefined ? '' : ` The sheets a page loads come to ${kb(packed.sheets)} gzipped together.`}${packageSince(packed, at)}

The sheets a page loads:

${files(isSheet)}
The modules a page's build imports:

${files(isModule)}
Every other file the package carries, which a page never loads:

${files((path) => !isSheet(path) && !isModule(path))}`;
    return { markdown, json: `${JSON.stringify({ recorded: at, ...packed }, null, 4)}\n` };
};

/**
 * The site's pages as a record: each page's Lighthouse scores, largest paint, layout shift and what
 * it downloads, on a first visit as Lighthouse makes one, its timings the medians of five traces,
 * with the Lighthouse and Chrome that measured it, since either changes the figures.
 *
 * @param {readonly Page[]} pages
 * @param {Recorded} at
 * @param {Tools} tools
 * @param {PagesSince} [since] the record before, for what changed since it
 */
export const pagesRecord = (pages, at, tools, since) => {
    const changed = since
        ? ` Since the record on ${since.date} at \`${since.commit}\`${takenOn(since, { machine: at.machine, lighthouse: tools.lighthouse })}, when the site drew from version ${since.kit} of design-kit, the pages download ${kb(downloadsOf(pages))} together where they downloaded ${kb(since.bytes)}.`
        : '';
    const markdown = `# Site pages

Run \`npm run bench:pages\` to reproduce it. It runs the audits \`npm run lighthouse\` runs, but traces every page five times, and writes the record only when every page's medians pass. The raw results are in [site-pages.json](site-pages.json).

Each page of design-kit.dev, built and served locally, on a first visit as Lighthouse makes one: a phone on a slow network, its processor slowed, with nothing cached. CI holds every page to accessibility of a hundred, performance of at least ninety, a largest paint within 2,500 ms and layout shift within 0.1. Each page's accessibility is audited once and its performance traced five times. Its performance, largest paint and layout shift here are the medians of the five, each figure taken on its own, so one slow trace does not decide and a row's figures can come from different traces. CI's audit takes one trace of a page, and two more where the first misses a performance gate, and judges it on the middle of the three. The local server gzips each file, as GitHub Pages does, so what a page downloads is close to what a visitor's browser receives.

${recordedTable(at)}
Measured with Lighthouse ${tools.lighthouse} in Chrome ${tools.chrome}, the site drawing from version ${tools.kit} of design-kit.${changed}

${table(
    [
        'Page',
        'Accessibility',
        'Performance',
        'Largest paint',
        'Layout shift',
        'Downloads',
        'Requests',
    ],
    pages.map((page) => [
        page.path,
        String(page.accessibility),
        String(page.performance),
        `${String(Math.round(page.paint))} ms`,
        page.shift.toFixed(3),
        kb(page.bytes),
        String(page.requests),
    ])
)}`;
    return {
        markdown,
        json: `${JSON.stringify({ recorded: at, tools, traces: RECORDED_TRACES, pages, ...(since ? { since } : {}) }, null, 4)}\n`,
    };
};

/**
 * Writes a record's page and its raw results under `docs/benchmarks`.
 *
 * @param {string} name
 * @param {{ markdown: string, json: string }} record
 */
export const writeRecord = (name, { markdown, json }) => {
    writeFileSync(new URL(`${name}.md`, BENCHMARKS), markdown);
    writeFileSync(new URL(`${name}.json`, BENCHMARKS), json);
};

if (isRunDirectly(import.meta.url)) {
    requireCommitted();
    // Built by name, since the .npmrc's ignore-scripts skips a prepack, then packed as npm
    // publishes it, into a folder of its own.
    const into = mkdtempSync(join(tmpdir(), 'design-kit-pack-'));
    try {
        // The build's own output shows, so a compiler error says why the record could not be made.
        execFileSync(
            'npm',
            ['run', 'build', '--silent', '--workspace', '@jasonsdevspace/design-kit'],
            { stdio: ['ignore', 'inherit', 'inherit'] }
        );
        execFileSync(
            'npm',
            ['pack', '--workspace', '@jasonsdevspace/design-kit', '--pack-destination', into],
            { stdio: ['ignore', 'ignore', 'inherit'] }
        );
        const tarball = readdirSync(into).find((file) => file.endsWith('.tgz'));
        if (tarball === undefined) throw new Error('npm pack made no tarball');
        const packed = packedOf(join(into, tarball));
        const at = recorded();
        const since = packageBefore(at);
        writeRecord('package-size', packageRecord({ ...packed, ...(since ? { since } : {}) }, at));
    } finally {
        rmSync(into, { recursive: true, force: true });
    }
}
