import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { type Browser, chromium } from '@playwright/test';
import { build } from 'vite';

import {
    recorded,
    recordedTable,
    requireCommitted,
    writeRecord,
} from '../../../scripts/record.mjs';
import { table } from '../../../scripts/summary.mjs';
import type { Bench } from './kept-focus-page.tsx';

/**
 * What a part `useKeptFocus` holds costs a page that React draws again on each key, on main and on
 * the working tree, in one run on one machine.
 *
 *   npm run bench:kept
 *
 * bundles the page in `kept-focus-page.tsx` twice, once with the kit's sources as `origin/main`
 * has them and once with the working tree's, and types into its search field in Chromium with the
 * processor slowed four times, as Lighthouse slows a phone. Each key is waited to its next frame.
 * Per key it takes the time the page spent in script, in style and in tasks, from the browser's
 * own counters over the whole run, divided by the keys. Each build and scene runs seven times, the
 * builds taking turns, and the record keeps the median with the lowest and highest. It writes
 * `docs/benchmarks/kept-focus.md` and its raw results beside it, and refuses a working tree with
 * changes outside the records, since the commit the record names would not be the code it
 * measured.
 */

const REPOSITORY = fileURLToPath(new URL('../../../', import.meta.url));
const PAGE = fileURLToPath(new URL('kept-focus-page.tsx', import.meta.url));
const ORIGIN = 'https://bench.test';

/** The keys typed in each run, and the keys typed before them that are not counted. */
const KEYS = 200;
const WARM = 10;
/** The runs of each build and scene. */
const RUNS = 7;
/** How many times slower the processor runs. */
const THROTTLE = 4;

const SCENES = {
    inside: 'A, the field inside a kept part',
    around: 'B, the results held by a kept part, the field outside',
    none: 'C, no kept part',
} as const satisfies Record<Bench['scene'], string>;
type Scene = keyof typeof SCENES;

const BUILDS = ['main', 'change'] as const;
type Build = (typeof BUILDS)[number];

/** One run's time per key, in milliseconds. */
type PerKey = { readonly script: number; readonly style: number; readonly task: number };

/** A build's figures for a scene: the medians per key, and the lowest and highest task time. */
type Figures = PerKey & { readonly low: number; readonly high: number };

/**
 * The page bundled with React into one module, with the kit's sources from the folder given, or
 * the working tree's where none is given.
 */
const bundle = async (sources?: string): Promise<string> => {
    const output = await build({
        configFile: false,
        logLevel: 'silent',
        root: REPOSITORY,
        define: { 'process.env.NODE_ENV': JSON.stringify('production') },
        resolve: {
            // React from the repository's own install, wherever the kit's sources are read from.
            dedupe: ['react', 'react-dom'],
            alias: sources
                ? [{ find: /^\.\.\/src\/react\.js$/, replacement: join(sources, 'react.tsx') }]
                : [],
        },
        build: {
            write: false,
            lib: { entry: PAGE, formats: ['es'], fileName: 'page' },
        },
    });
    const chunks = (Array.isArray(output) ? output : [output])
        .flatMap((result) => ('output' in result ? result.output : []))
        .filter((file) => file.type === 'chunk');
    const [only] = chunks;
    if (chunks.length !== 1 || !only) throw new Error('the page should build into one script');
    return only.code;
};

/** The middle of the figures given. */
const median = (values: readonly number[]): number => {
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)] ?? NaN;
};

/** Types the keys into one fresh page of the build and scene given, and gives the time per key. */
const run = async (browser: Browser, script: string, scene: Scene): Promise<PerKey> => {
    const page = await browser.newPage();
    try {
        await page.route(`${ORIGIN}/**`, (route) => {
            const path = new URL(route.request().url()).pathname;
            return path === '/page.js'
                ? route.fulfill({ body: script, contentType: 'text/javascript' })
                : route.fulfill({
                      contentType: 'text/html',
                      body:
                          '<!doctype html><html lang="en"><head><title>Kept focus</title>' +
                          `<script>window.scene = ${JSON.stringify(scene)}</script>` +
                          '<script type="module" src="/page.js"></script></head>' +
                          '<body><div id="root"></div></body></html>',
                  });
        });
        await page.goto(`${ORIGIN}/`);
        await page.waitForFunction(() => (window as unknown as Bench).ready === true);
        await page.locator('#field').focus();
        const session = await page.context().newCDPSession(page);
        await session.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
        await session.send('Performance.enable');
        /** Types the keys given into the focused field, each waited to its next frame. */
        const type = (keys: number) =>
            page.evaluate(async (count) => {
                for (let key = 0; key < count; key += 1) {
                    document.execCommand('insertText', false, String.fromCharCode(97 + (key % 26)));
                    await new Promise((done) => requestAnimationFrame(done));
                }
            }, keys);
        const metrics = async () => {
            const { metrics: all } = await session.send('Performance.getMetrics');
            const of = (name: string) => all.find((metric) => metric.name === name)?.value ?? NaN;
            return {
                script: of('ScriptDuration'),
                style: of('RecalcStyleDuration'),
                task: of('TaskDuration'),
            };
        };
        await type(WARM);
        const before = await metrics();
        await type(KEYS);
        const after = await metrics();
        // The counters are in seconds.
        const per = (name: keyof PerKey) => ((after[name] - before[name]) * 1000) / KEYS;
        if (!(await page.evaluate(() => document.activeElement?.id === 'field')))
            throw new Error(`focus left the field in scene ${scene}`);
        return { script: per('script'), style: per('style'), task: per('task') };
    } finally {
        await page.close();
    }
};

/** Every run of each scene and build, the builds and scenes taking turns. */
const measure = async (
    browser: Browser,
    scripts: Record<Build, string>
): Promise<Record<Scene, Record<Build, PerKey[]>>> => {
    const runs: Record<Scene, Record<Build, PerKey[]>> = {
        inside: { main: [], change: [] },
        around: { main: [], change: [] },
        none: { main: [], change: [] },
    };
    for (let round = 0; round < RUNS; round += 1)
        for (const scene of Object.keys(SCENES) as Scene[])
            for (const which of BUILDS)
                runs[scene][which].push(await run(browser, scripts[which], scene));
    return runs;
};

/** Milliseconds to two places. */
const ms = (value: number): string => `${value.toFixed(2)} ms`;

/** A difference in milliseconds with its sign. */
const signed = (value: number): string => `${value >= 0 ? '+' : ''}${value.toFixed(2)} ms`;

const main = async () => {
    requireCommitted();
    const at = recorded();
    const against = execFileSync('git', ['rev-parse', '--short', 'origin/main'], {
        encoding: 'utf8',
    }).trim();
    const folder = mkdtempSync(join(tmpdir(), 'design-kit-main-'));
    try {
        // The kit's sources as main has them, beside the working tree's.
        execFileSync(
            'sh',
            [
                '-c',
                `git archive origin/main packages/design-kit/src | tar -x -C ${JSON.stringify(folder)}`,
            ],
            { stdio: ['ignore', 'ignore', 'inherit'] }
        );
        const scripts: Record<Build, string> = {
            main: await bundle(join(folder, 'packages/design-kit/src')),
            change: await bundle(),
        };
        const browser = await chromium.launch();
        try {
            const runs = await measure(browser, scripts);
            const chrome = browser.version();
            const figuresOf = (taken: readonly PerKey[]): Figures => ({
                script: median(taken.map((one) => one.script)),
                style: median(taken.map((one) => one.style)),
                task: median(taken.map((one) => one.task)),
                low: Math.min(...taken.map((one) => one.task)),
                high: Math.max(...taken.map((one) => one.task)),
            });
            const scenes = (Object.keys(SCENES) as Scene[]).map((scene) => ({
                scene,
                main: figuresOf(runs[scene].main),
                change: figuresOf(runs[scene].change),
            }));
            const markdown = `# Kept focus

Run \`npm run bench:kept\` to reproduce it. The raw results are in [kept-focus.json](kept-focus.json).

What a part \`useKeptFocus\` holds costs a page as a visitor types into a search field and React draws a thousand result rows afresh on each key, measured on the kit's sources at \`origin/main\` and on the commit below in one run. Chromium runs headless with its processor slowed ${String(THROTTLE)} times, as Lighthouse slows a phone. Each run types ${String(KEYS)} keys, each waited to its next frame, after ${String(WARM)} keys that are not counted, and takes the time the page spent in script, in style and in all its tasks from the browser's own counters, divided by the keys. Each build and scene runs ${String(RUNS)} times, the builds taking turns, and the tables give the median, with the lowest and highest task time per key.

${recordedTable(at)}
Measured in Chromium ${chrome}, against \`origin/main\` at \`${against}\`.

${table(
    ['Scene', 'Build', 'Script', 'Style', 'Tasks', 'Tasks, lowest to highest'],
    scenes.flatMap(({ scene, main: before, change }) =>
        (
            [
                ['main', before],
                ['change', change],
            ] as const
        ).map(([which, figures]) => [
            SCENES[scene],
            which,
            ms(figures.script),
            ms(figures.style),
            ms(figures.task),
            `${ms(figures.low)} to ${ms(figures.high)}`,
        ])
    )
)}
What the change adds per key, at the median:

${table(
    ['Scene', 'Script', 'Style', 'Tasks'],
    scenes.map(({ scene, main: before, change }) => [
        SCENES[scene],
        signed(change.script - before.script),
        signed(change.style - before.style),
        signed(change.task - before.task),
    ])
)}`;
            const json = `${JSON.stringify(
                {
                    recorded: at,
                    chromium: chrome,
                    against,
                    throttle: THROTTLE,
                    keys: KEYS,
                    runs: RUNS,
                    scenes,
                },
                null,
                4
            )}\n`;
            writeRecord('kept-focus', { markdown, json });
        } finally {
            await browser.close();
        }
    } finally {
        rmSync(folder, { recursive: true, force: true });
    }
};

await main();
