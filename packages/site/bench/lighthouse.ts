import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from '@playwright/test';
import { launch } from 'chrome-launcher';
import kit from 'design-kit-release/package.json' with { type: 'json' };
import lighthouse from 'lighthouse';
import { build, preview, runnerImport } from 'vite';

import {
    pagesBefore,
    pagesRecord,
    recorded,
    requireCommitted,
    writeRecord,
} from '../../../scripts/record.mjs';
import {
    accessibilityMissed,
    lighthouseSummary,
    sayError,
    writeSummary,
} from '../../../scripts/summary.mjs';
import {
    budgetOf,
    downloadsLine,
    downloadsOf,
    gzipped,
    sheetSizes,
    type Sizes,
    weighed,
} from '../src/budgets.ts';
import { readChangelog, releasePages } from '../src/releases.ts';
import { BASE, RELEASES, ROUTES } from '../src/routes.ts';
import {
    LARGEST_PAINT_MS,
    LAYOUT_SHIFT,
    type Measure,
    middle,
    missed,
    PERFORMANCE,
    traced,
} from './traces.ts';

/**
 * Lighthouse over the built site, held to the gates ShelfLens is held to.
 *
 *   npm run lighthouse
 *
 * Builds the site first. Every page in the site's routes is audited, so a page added to them is
 * held to the same gates, and the last page of releases with them. Accessibility must score a
 * hundred, and on a first visit as a phone on a slow network makes it, performance at least ninety,
 * the largest paint within the time a visit counts as good, and no more layout shift than a good
 * visit has. One trace on a shared machine can be slow for reasons of its own, so a page that
 * misses on its first is measured twice more and judged on the middle of the three, as `traces.ts`
 * sets out. Each page's script and the site's own styles are held to the budgets in
 * `src/budgets.ts` too, measured over the files the build wrote, gzipped, so a page that grows past
 * one fails here whatever a trace makes of it, and the whole of its sheets is said beside them. The
 * site's own styles are its sheets with design-kit's three sheets cut out, built alone as the
 * site's build writes them.
 *
 *   npm run bench:pages
 *
 * runs the same audit with `--record`, which measures every page five times and judges it on the
 * median of each figure. Once every page passes, it writes those medians to `docs/benchmarks`, with
 * what each page downloads, beside the commit, machine and Node it ran on and the Lighthouse and
 * Chrome that measured it.
 */

const SITE = fileURLToPath(new URL('..', import.meta.url));
const PORT = 4181;
const ORIGIN = `http://localhost:${String(PORT)}`;

type Report = NonNullable<Awaited<ReturnType<typeof lighthouse>>>['lhr'];

/** The number of rows an audit's table holds, as the network requests audit lists each request. */
const rowsOf = (report: Report, id: string): number => {
    const details = report.audits[id]?.details;
    const items: unknown = details === undefined ? undefined : Reflect.get(details, 'items');
    return Array.isArray(items) ? items.length : 0;
};

const measureOf = (report: Report): Measure => ({
    performance: report.categories['performance']?.score ?? 0,
    paint: report.audits['largest-contentful-paint']?.numericValue ?? Number.POSITIVE_INFINITY,
    shift: report.audits['cumulative-layout-shift']?.numericValue ?? Number.POSITIVE_INFINITY,
    bytes: report.audits['total-byte-weight']?.numericValue ?? 0,
    requests: rowsOf(report, 'network-requests'),
});

/** The accessibility audits that did not pass, named, so a failure says what to fix. */
const findingsOf = (report: Report): readonly string[] =>
    (report.categories['accessibility']?.auditRefs ?? []).flatMap((ref) => {
        const audit = report.audits[ref.id];
        return audit?.score !== null && audit !== undefined && audit.score < 1 ? [audit.id] : [];
    });

/**
 * The pages audited: every route, the first page of releases among them, and the last page of
 * releases, which stands for the pages after the first, since they share its file and its head.
 */
const LAST_RELEASES = releasePages(readChangelog(), kit.version, RELEASES).at(-1);
const AUDITED = [
    ...ROUTES,
    ...(LAST_RELEASES === undefined || LAST_RELEASES.number === 1 ? [] : [LAST_RELEASES]),
];

/** The built site, whose files the byte budgets are measured over. */
const DIST = new URL('../dist/', import.meta.url);

/**
 * design-kit's three sheets as the site's build writes them, built alone from `kit-sheets.css`
 * with the target and CSS options the site's config gives its own build, and read with no final
 * newline, so the text can be found in the site's shared sheet and cut out of it. The config is
 * loaded as Vite loads it for a build, and the output goes to a folder of its own, removed once
 * read, so the site's build is left as it is.
 */
const kitSheets = async (): Promise<string> => {
    const { module } = await runnerImport<typeof import('../vite.config.ts')>(
        fileURLToPath(new URL('../vite.config.ts', import.meta.url))
    );
    const { target, css } = module.SHEET_SETTINGS;
    const out = await mkdtemp(join(tmpdir(), 'design-kit-sheets-'));
    try {
        await build({
            root: SITE,
            configFile: false,
            publicDir: false,
            logLevel: 'silent',
            css,
            build: {
                target,
                outDir: out,
                emptyOutDir: true,
                rollupOptions: { input: fileURLToPath(new URL('kit-sheets.css', import.meta.url)) },
            },
        });
        const assets = join(out, 'assets');
        const sheets = (await readdir(assets)).filter((each) => each.endsWith('.css'));
        const [sheet] = sheets;
        if (sheets.length !== 1 || sheet === undefined) {
            throw new Error(
                `design-kit's sheets built alone came to ${String(sheets.length)} files`
            );
        }
        return (await readFile(join(assets, sheet), 'utf8')).replace(/\n$/, '');
    } finally {
        await rm(out, { recursive: true, force: true });
    }
};

/**
 * The bytes the page built from an HTML file downloads, each file gzipped as a server sends it:
 * its script, the whole of its sheets, and the site's own part of them, with design-kit's text
 * cut out.
 *
 * @param kit design-kit's three sheets as the site's build writes them alone
 */
const bytesOf = (file: string, kit: string): Sizes => {
    const { scripts, styles } = downloadsOf(
        readFileSync(new URL(file, DIST), 'utf8'),
        BASE,
        ORIGIN
    );
    return {
        script: scripts.reduce((sum, each) => sum + gzipped(readFileSync(new URL(each, DIST))), 0),
        ...sheetSizes(
            styles.map((each) => readFileSync(new URL(each, DIST), 'utf8')),
            kit
        ),
    };
};

/**
 * What a page's bytes miss of its budget, with each size and its budget said in the log. A page
 * whose files cannot be read, or whose sheets cannot be cut, is a miss too, said in the log in its
 * place.
 */
const pastItsBudget = (path: string, file: string, kit: string): readonly string[] => {
    const budget = budgetOf(file);
    const page = weighed(() => bytesOf(file, kit), budget);
    console.log(downloadsLine(path, budget, page));
    return page.missed;
};

/** Whether this run records what it measured, as `npm run bench:pages` asks. */
const RECORD = process.argv.includes('--record');

type Recorded = Parameters<typeof pagesRecord>[0][number];
type Tools = Parameters<typeof pagesRecord>[2];

/**
 * A page as its record keeps it: its scores out of a hundred, its paint to a tenth of a
 * millisecond and its shift to four places, so a record run again shows only real changes.
 */
const recordedOf = (path: string, accessibility: number, judged: Measure): Recorded => ({
    path,
    accessibility,
    performance: Math.round(judged.performance * 100),
    paint: Math.round(judged.paint * 10) / 10,
    shift: Math.round(judged.shift * 10000) / 10000,
    bytes: Math.round(judged.bytes),
    requests: judged.requests,
});

/**
 * The Lighthouse and the Chrome a report was made with, and the version of design-kit the site
 * drew from, as a record names them. Chrome gives only its major version in its user agent, the
 * rest written as zeros, so only the major is named.
 */
const toolsOf = (report: Report): Tools => ({
    lighthouse: report.lighthouseVersion,
    chrome: /Chrome\/(\d+)/.exec(report.environment.hostUserAgent)?.[1] ?? 'unknown',
    kit: kit.version,
});

/**
 * Fails the run where a page missed the gates, and otherwise writes the record a recording run
 * asks for, so a record never shows a failing page.
 */
const finish = (
    failures: readonly string[],
    measured: readonly Recorded[],
    tools: Tools | undefined
) => {
    if (failures.length > 0) {
        sayError(`Missed the gates: ${failures.join('; ')}`);
        process.exitCode = 1;
    } else if (RECORD && tools !== undefined) {
        const at = recorded();
        writeRecord('site-pages', pagesRecord(measured, at, tools, pagesBefore(at)));
    }
};

const main = async () => {
    if (RECORD) requireCommitted();
    // Built for the origin the audit serves it from, so the policy lets the site's script load.
    execFileSync('npm', ['run', 'site'], {
        stdio: 'inherit',
        env: { ...process.env, SITE_ORIGIN: ORIGIN },
    });
    const kit = await kitSheets();
    const server = await preview({ root: SITE, preview: { port: PORT, strictPort: true } });
    const origin = ORIGIN;
    const chrome = await launch({
        chromePath: chromium.executablePath(),
        chromeFlags: ['--headless=new', '--no-sandbox'],
    });
    const run = async (url: string, category: string): Promise<Report> => {
        const result = await lighthouse(url, {
            port: chrome.port,
            onlyCategories: [category],
            output: 'json',
            logLevel: 'error',
        });
        if (!result) throw new Error(`Lighthouse returned nothing for ${url}`);
        return result.lhr;
    };
    const failures: string[] = [];
    // Each page as it was judged, for the run's summary.
    const pages: Parameters<typeof lighthouseSummary>[0][number][] = [];
    // Each page as it was measured, for the record a recording run writes, and what measured it.
    const measured: Recorded[] = [];
    let tools: Tools | undefined;
    try {
        for (const { path, file } of AUDITED) {
            const url = `${origin}${path}`;
            const heavy = pastItsBudget(path, file, kit);
            failures.push(...heavy.map((each) => `${path} (${each})`));
            const access = await run(url, 'accessibility');
            const score = Math.round((access.categories['accessibility']?.score ?? 0) * 100);
            const findings = findingsOf(access);
            console.log(
                `${path}: accessibility ${String(score)}${findings.length > 0 ? `, ${findings.join(', ')}` : ''}`
            );
            const barred = accessibilityMissed(score, findings);
            const short = [...heavy, ...barred];
            failures.push(...barred.map((each) => `${path} (${each})`));
            // Kept now, so a page whose performance run fails is still reported, and replaced at
            // its own place once performance is measured.
            const at = pages.length;
            pages.push({
                path,
                accessibility: score,
                missed: [...short, 'stopped before performance'],
            });
            const measures = await traced(async () => {
                const report = await run(url, 'performance');
                tools ??= toolsOf(report);
                return measureOf(report);
            }, RECORD);
            const judged = middle(measures);
            console.log(
                `${path} on a first visit: performance ${String(Math.round(judged.performance * 100))}, ` +
                    `largest paint ${String(Math.round(judged.paint))} ms, layout shift ${judged.shift.toFixed(3)}`
            );
            const misses = missed(judged);
            pages[at] = {
                path,
                accessibility: score,
                performance: judged.performance,
                paint: judged.paint,
                shift: judged.shift,
                missed: [...short, ...misses],
            };
            if (misses.length > 0) failures.push(`${path} (${misses.join(', ')})`);
            measured.push(recordedOf(path, score, judged));
        }
    } finally {
        // Written whatever happened, so the pages measured before a failure are still reported.
        writeSummary(
            lighthouseSummary(pages, {
                accessibility: 100,
                performance: PERFORMANCE,
                paint: LARGEST_PAINT_MS,
                shift: LAYOUT_SHIFT,
            })
        );
        chrome.kill();
        await new Promise<void>((resolve) => {
            server.httpServer.close(() => {
                resolve();
            });
        });
    }
    finish(failures, measured, tools);
};

await main();
