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
 * What a part `useKeptFocus` holds costs a page that React draws again on each key, or that a Tab
 * moves through, on main and on the working tree, in one run on one machine.
 *
 *   npm run bench:kept
 *
 * bundles the page in `kept-focus-page.tsx` twice, once with the kit's sources as `origin/main`
 * has them and once with the working tree's, and presses keys in each scene in Chromium with the
 * processor slowed four times, as Lighthouse slows a phone. Each key is waited to its next frame.
 * Per key it takes the time the page spent in script, in style and in tasks, from the browser's
 * own counters over the whole run, divided by the keys, and the deliveries the kit's observers
 * took. Each scene runs fifteen pairs, one run of each build in a fresh browser context, the build
 * that goes first taking turns from pair to pair, and the scenes run in a shuffled order in each
 * round. A pair's difference is the change's task time less main's, and a scene's cost is its
 * difference less the difference of the scene with no kept part in the same round. The record
 * gives the median and the interquartile range of the costs, and a bootstrap 90 percent interval
 * of the median over the pairs. It writes `docs/benchmarks/kept-focus.md` and its raw results
 * beside it, and refuses a working tree with changes outside the records, since the commit the
 * record names would not be the code it measured.
 */

const REPOSITORY = fileURLToPath(new URL('../../../', import.meta.url));
const PAGE = fileURLToPath(new URL('kept-focus-page.tsx', import.meta.url));
const ORIGIN = 'https://bench.test';

/** The keys pressed in each run, and the keys pressed before them that are not counted. */
const KEYS = 200;
const WARM = 10;
/** The pairs of runs of each scene. */
const RUNS = 15;
/** How many times slower the processor runs. */
const THROTTLE = 4;
/** The bar a scene's cost per key stays under, in milliseconds. */
const BAR = 0.1;
/** The resamples the bootstrap interval is drawn from, and the seed that makes them again. */
const RESAMPLES = 10_000;
const SEED = 1332;

type Scene = Bench['scene'];

/**
 * Each scene, what it holds, and the deliveries per key the kit's observers are expected to take
 * on the change and on main.
 */
const SCENES: Record<
    Scene,
    { readonly name: string; readonly change: number; readonly main: number }
> = {
    A: { name: 'A, the field inside a kept part, the rows outside', change: 0, main: 0 },
    A2: {
        name: 'A2, the same, the rows in a wrapper keyed afresh in the main content',
        change: 1,
        main: 0,
    },
    B: { name: 'B, the rows held by a kept part, the field outside', change: 0, main: 1 },
    C: { name: 'C, no kept part', change: 0, main: 0 },
    D1: { name: 'D1, the rows in a list beside the field inside the part', change: 0, main: 1 },
    D2: { name: 'D2, the rows as children of the part around the field', change: 1, main: 1 },
    Tab: { name: 'Tab, through twenty fields nested deep in a kept part', change: 0, main: 0 },
};
const ORDER = Object.keys(SCENES) as Scene[];

const BUILDS = ['main', 'change'] as const;
type Build = (typeof BUILDS)[number];

/** One run's time per key, in milliseconds, and the deliveries per key. */
type PerKey = {
    readonly script: number;
    readonly style: number;
    readonly task: number;
    readonly deliveries: number;
};

/**
 * Counts each delivery to an observer the page makes, before any of the page's own script runs,
 * so every observer the kit makes is counted. The bench page makes none of its own.
 */
const COUNT_DELIVERIES = `<script>
window.deliveries = 0;
const Observer = window.MutationObserver;
window.MutationObserver = class extends Observer {
    constructor(changed) {
        super((records, observer) => {
            window.deliveries += 1;
            changed(records, observer);
        });
    }
};
</script>`;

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

/** A generator of numbers from 0 to 1 drawn from the seed given, the same on every run. */
const seeded = (seed: number) => {
    let state = seed;
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
        mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
    };
};

/** The value at the share given of the values, read between the two nearest. */
const quantile = (values: readonly number[], share: number): number => {
    const sorted = [...values].sort((a, b) => a - b);
    const at = (sorted.length - 1) * share;
    const low = Math.floor(at);
    const lower = sorted[low] ?? NaN;
    const upper = sorted[Math.min(low + 1, sorted.length - 1)] ?? NaN;
    return lower + (upper - lower) * (at - low);
};

const median = (values: readonly number[]): number => quantile(values, 0.5);

/** The 90 percent interval of the median, from resamples of the values drawn with replacement. */
const interval = (values: readonly number[], random: () => number): [number, number] => {
    const medians = Array.from({ length: RESAMPLES }, () =>
        median(values.map(() => values[Math.floor(random() * values.length)] ?? NaN))
    );
    return [quantile(medians, 0.05), quantile(medians, 0.95)];
};

/** The order given, shuffled by the generator given. */
const shuffled = <Item>(items: readonly Item[], random: () => number): Item[] => {
    const order = [...items];
    for (let at = order.length - 1; at > 0; at -= 1) {
        const other = Math.floor(random() * (at + 1));
        [order[at], order[other]] = [order[other] as Item, order[at] as Item];
    }
    return order;
};

/** Presses the keys into one fresh page of the build and scene given, and gives the time per key. */
const run = async (browser: Browser, script: string, scene: Scene): Promise<PerKey> => {
    const context = await browser.newContext();
    const page = await context.newPage();
    try {
        await page.route(`${ORIGIN}/**`, (route) => {
            const path = new URL(route.request().url()).pathname;
            return path === '/page.js'
                ? route.fulfill({ body: script, contentType: 'text/javascript' })
                : route.fulfill({
                      contentType: 'text/html',
                      body:
                          '<!doctype html><html lang="en"><head><title>Kept focus</title>' +
                          COUNT_DELIVERIES +
                          `<script>window.scene = ${JSON.stringify(scene)}</script>` +
                          '<script type="module" src="/page.js"></script></head>' +
                          '<body><div id="root"></div></body></html>',
                  });
        });
        await page.goto(`${ORIGIN}/`);
        await page.waitForFunction(() => (window as unknown as Bench).ready === true);
        await page.locator(scene === 'Tab' ? '#field-0' : '#field').focus();
        const session = await context.newCDPSession(page);
        await session.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
        await session.send('Performance.enable');
        const frame = () =>
            page.evaluate(() => new Promise((done) => requestAnimationFrame(() => done(null))));
        let pressed = 0;
        /** Presses the keys given, each waited to its next frame. */
        const press = async (keys: number) => {
            if (scene !== 'Tab') {
                await page.evaluate(async (count) => {
                    for (let key = 0; key < count; key += 1) {
                        document.execCommand(
                            'insertText',
                            false,
                            String.fromCharCode(97 + (key % 26))
                        );
                        await new Promise((done) => requestAnimationFrame(done));
                    }
                }, keys);
                return;
            }
            // Tab out through the nineteen fields after the first, then Shift Tab back in.
            for (let key = 0; key < keys; key += 1, pressed += 1)
                await page.keyboard.press(Math.floor(pressed / 19) % 2 === 0 ? 'Tab' : 'Shift+Tab');
            await frame();
        };
        const metrics = async () => {
            const { metrics: all } = await session.send('Performance.getMetrics');
            const of = (name: string) => all.find((metric) => metric.name === name)?.value ?? NaN;
            return {
                script: of('ScriptDuration'),
                style: of('RecalcStyleDuration'),
                task: of('TaskDuration'),
                deliveries: await page.evaluate(
                    () => (window as unknown as { deliveries: number }).deliveries
                ),
            };
        };
        await press(WARM);
        const before = await metrics();
        await press(KEYS);
        const after = await metrics();
        // The counters are in seconds.
        const per = (name: 'script' | 'style' | 'task') =>
            ((after[name] - before[name]) * 1000) / KEYS;
        const kept = await page.evaluate(() => document.activeElement?.localName === 'input');
        if (!kept) throw new Error(`focus left the fields in scene ${scene}`);
        return {
            script: per('script'),
            style: per('style'),
            task: per('task'),
            deliveries: (after.deliveries - before.deliveries) / KEYS,
        };
    } finally {
        await context.close();
    }
};

/** Every pair of each scene, the scenes shuffled in each round and the builds taking turns. */
const measure = async (
    browser: Browser,
    scripts: Record<Build, string>,
    random: () => number
): Promise<Record<Scene, Record<Build, PerKey[]>>> => {
    const runs = Object.fromEntries(
        ORDER.map((scene) => [scene, { main: [], change: [] }])
    ) as unknown as Record<Scene, Record<Build, PerKey[]>>;
    for (let round = 0; round < RUNS; round += 1)
        for (const scene of shuffled(ORDER, random))
            for (const which of round % 2 === 0 ? BUILDS : [...BUILDS].reverse())
                runs[scene][which].push(await run(browser, scripts[which], scene));
    return runs;
};

/** Milliseconds to two places, or three for a cost. */
const ms = (value: number, places = 2): string => `${value.toFixed(places)} ms`;

/** A difference in milliseconds with its sign, to three places. */
const signed = (value: number): string => `${value >= 0 ? '+' : ''}${value.toFixed(3)} ms`;

/** The deliveries per key a scene's runs took, one figure where every run took the same. */
const deliveriesOf = (taken: readonly PerKey[]): string => {
    const all = taken.map((one) => one.deliveries);
    const [low, high] = [Math.min(...all), Math.max(...all)];
    return low === high ? String(low) : `${String(low)} to ${String(high)}`;
};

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
            const random = seeded(SEED);
            const runs = await measure(browser, scripts, random);
            const chrome = browser.version();
            const differences = (scene: Scene) =>
                runs[scene].change.map(
                    (change, pair) => change.task - (runs[scene].main[pair]?.task ?? NaN)
                );
            const drift = differences('C');
            const scenes = ORDER.map((scene) => {
                const costs =
                    scene === 'C'
                        ? drift
                        : differences(scene).map((value, pair) => value - (drift[pair] ?? NaN));
                const [low, high] = interval(costs, random);
                const deliveries = {
                    main: deliveriesOf(runs[scene].main),
                    change: deliveriesOf(runs[scene].change),
                };
                const expected =
                    deliveries.change === String(SCENES[scene].change) &&
                    deliveries.main === String(SCENES[scene].main);
                return {
                    scene,
                    name: SCENES[scene].name,
                    median: median(costs),
                    quartiles: [quantile(costs, 0.25), quantile(costs, 0.75)],
                    interval: [low, high],
                    verdict: high < BAR ? 'under' : low > BAR ? 'over' : 'spans',
                    deliveries,
                    expected,
                    costs,
                    main: runs[scene].main,
                    change: runs[scene].change,
                };
            });
            const markdown = `# Kept focus

Run \`npm run bench:kept\` to reproduce it. The raw results are in [kept-focus.json](kept-focus.json).

What a part \`useKeptFocus\` holds costs a page as a visitor types into a search field and React draws a thousand result rows afresh on each key, or as a visitor presses Tab through fields nested deep in a kept part, measured on the kit's sources at \`origin/main\` and on the commit below in one run. Chromium runs headless with its processor slowed ${String(THROTTLE)} times, as Lighthouse slows a phone. Each run presses ${String(KEYS)} keys, each waited to its next frame, after ${String(WARM)} keys that are not counted, in a fresh browser context, and takes the time the page spent in all its tasks from the browser's own counters, divided by the keys, and the deliveries to the kit's observers per key.

Each scene runs ${String(RUNS)} pairs, one run of main and one of the change, the build that goes first taking turns from pair to pair, and the scenes run in a shuffled order in each round. A pair's difference is the change's task time less main's. A scene's cost is that difference less the difference of scene C, which holds no kept part, in the same round, so the drift between two runs of the same code is taken out. For scene C the table gives that drift itself. The table gives the median cost, its interquartile range and a bootstrap 90 percent interval of the median, from ${RESAMPLES.toLocaleString('en-US')} resamples of the pairs drawn with seed ${String(SEED)}. The bar is ${String(BAR)} ms per key, met where the whole interval sits under it.

${recordedTable(at)}
Measured in Chromium ${chrome}, against \`origin/main\` at \`${against}\`.

${table(
    [
        'Scene',
        'Deliveries per key, main',
        'Deliveries per key, change',
        'Cost per key, median',
        'Interquartile range',
        '90 percent interval',
    ],
    scenes.map((one) => [
        one.name,
        one.deliveries.main,
        one.deliveries.change,
        signed(one.median),
        `${signed(one.quartiles[0] ?? NaN)} to ${signed(one.quartiles[1] ?? NaN)}`,
        `${signed(one.interval[0] ?? NaN)} to ${signed(one.interval[1] ?? NaN)}`,
    ])
)}
Task time per key at the median of each build's runs:

${table(
    ['Scene', 'Main', 'Change'],
    scenes.map((one) => [
        one.name,
        ms(median(one.main.map((taken) => taken.task))),
        ms(median(one.change.map((taken) => taken.task))),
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
                    bar: BAR,
                    resamples: RESAMPLES,
                    seed: SEED,
                    scenes,
                },
                null,
                4
            )}\n`;
            writeRecord('kept-focus', { markdown, json });
            for (const one of scenes)
                console.log(
                    `${one.scene}: ${signed(one.median)} [${signed(one.interval[0] ?? NaN)}, ${signed(one.interval[1] ?? NaN)}] ${one.verdict}, deliveries main ${one.deliveries.main} change ${one.deliveries.change}${one.expected ? '' : ', not as expected'}`
                );
        } finally {
            await browser.close();
        }
    } finally {
        rmSync(folder, { recursive: true, force: true });
    }
};

await main();
