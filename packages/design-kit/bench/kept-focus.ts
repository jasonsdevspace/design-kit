import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { type Browser, chromium } from '@playwright/test';
import { build } from 'vite';

import {
    BENCHMARKS,
    recorded,
    recordedTable,
    requireCommitted,
    writeRecord,
} from '../../../scripts/record.mjs';
import { table } from '../../../scripts/summary.mjs';
import type { Bench } from './kept-focus-page.tsx';

/**
 * What the kit's own work costs a page that React draws again on each key, or that a Tab moves
 * through, on main and on the working tree, in one run on one machine.
 *
 *   npm run bench:kept
 *
 * bundles the page in `kept-focus-page.tsx` twice, once with the kit's sources as `origin/main`
 * has them and once with the working tree's, each time with the kit's code in a script of its own,
 * and presses keys in each scene in Chromium with the processor slowed four times, as Lighthouse
 * slows a phone. Each key is waited to its next frame. Per key it takes, from a performance trace,
 * the time of the calls the browser makes into the kit's script and into the counter that calls
 * each observer callback, and of the style and layout those calls force inside them, and from the
 * page's counter the deliveries the kit's observers took. Each scene runs its pairs, one run of
 * each build in a fresh browser context, the build that goes first taking turns from pair to pair,
 * and the scenes run in a shuffled order in each round. A pair's raw difference is the change's
 * time less main's, and a scene's cost is that difference less the raw difference of the scene
 * with no kept part in the same round. The record gives the median and the interquartile range of
 * the costs, and a bootstrap 90 percent interval of the median over the pairs. It writes
 * `docs/benchmarks/kept-focus.md` and its raw results beside it, and refuses a working tree with
 * changes outside the records, since the commit the record names would not be the code it
 * measured.
 */

const REPOSITORY = fileURLToPath(new URL('../../../', import.meta.url));
const PAGE = fileURLToPath(new URL('kept-focus-page.tsx', import.meta.url));
const ORIGIN = 'https://bench.test';

/** The keys pressed in each run, and the keys pressed before them that are not counted. */
const KEYS = 200;
const WARM = 10;
/** The pairs of runs of each scene. */
const RUNS = 40;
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
        main: 1,
    },
    B: { name: 'B, the rows held by a kept part, the field outside', change: 0, main: 0 },
    C: { name: 'C, no kept part', change: 0, main: 0 },
    D1: { name: 'D1, the rows in a list beside the field inside the part', change: 0, main: 0 },
    D2: { name: 'D2, the rows as children of the part around the field', change: 1, main: 1 },
    Tab: { name: 'Tab, through twenty fields nested deep in a kept part', change: 0, main: 0 },
};
const ORDER = Object.keys(SCENES) as Scene[];

/**
 * The scenes this run measures, all of them unless `KEPT_SCENES` names some, as `A2,D2,Tab`. The
 * record keeps the other scenes as the record before it gave them, each with the commit it was
 * measured at.
 */
const CHOSEN: readonly Scene[] = (() => {
    const named = process.env['KEPT_SCENES']?.split(',').map((name) => name.trim());
    if (!named) return ORDER;
    const unknown = named.filter((name) => !ORDER.includes(name as Scene));
    if (unknown.length > 0) throw new Error(`no scene ${unknown.join(', ')}`);
    return ORDER.filter((scene) => named.includes(scene));
})();

const BUILDS = ['main', 'change'] as const;
type Build = (typeof BUILDS)[number];

/** The page's scripts: the entry, the kit's own script, and the code of each by its name. */
type Script = {
    readonly entry: string;
    readonly kit: string;
    readonly files: Readonly<Record<string, string>>;
};

/**
 * One run's time per key in the kit's own calls, in milliseconds, the part of it the style and
 * layout those calls force take, its whole task time per key, and the deliveries per key.
 */
type PerKey = {
    readonly kit: number;
    readonly forced: number;
    readonly task: number;
    readonly deliveries: number;
};

/** A call the trace records from the browser into script, with where it ran and for how long. */
type Call = {
    readonly name: string;
    readonly ph: string;
    readonly ts: number;
    readonly dur?: number;
    readonly pid: number;
    readonly tid: number;
    readonly args?: { readonly data?: { readonly url?: string } };
};

/** The trace's events for the style and layout the browser works out. */
const FORCED = new Set(['UpdateLayoutTree', 'Layout']);

/**
 * The time in microseconds of the calls into the scripts given, each counted once where one runs
 * inside another, and of the style and layout worked out inside them. A call into script from the
 * browser is a FunctionCall in the trace, the kit's listeners and observer callbacks among them,
 * and React calling the kit from its own code is not, so React's redraw is left out.
 */
const timeIn = (
    events: readonly Call[],
    urls: readonly string[]
): { readonly all: number; readonly forced: number } => {
    const calls = events
        .filter(
            (event) =>
                event.name === 'FunctionCall' &&
                event.ph === 'X' &&
                urls.includes(event.args?.data?.url ?? '')
        )
        .sort((a, b) => a.ts - b.ts);
    let all = 0;
    const ends = new Map<string, number>();
    const counted: Call[] = [];
    for (const call of calls) {
        const thread = `${String(call.pid)} ${String(call.tid)}`;
        const end = call.ts + (call.dur ?? 0);
        if (call.ts < (ends.get(thread) ?? -Infinity)) continue;
        ends.set(thread, end);
        all += call.dur ?? 0;
        counted.push(call);
    }
    const forced = events
        .filter(
            (event) =>
                FORCED.has(event.name) &&
                event.ph === 'X' &&
                counted.some(
                    (call) =>
                        call.pid === event.pid &&
                        call.tid === event.tid &&
                        event.ts >= call.ts &&
                        event.ts < call.ts + (call.dur ?? 0)
                )
        )
        .reduce((sum, event) => sum + (event.dur ?? 0), 0);
    return { all, forced };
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
const bundle = async (sources?: string): Promise<Script> => {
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
            rolldownOptions: {
                output: {
                    // The kit's own code in a script of its own, so the trace tells its calls from
                    // React's.
                    codeSplitting: {
                        groups: [{ name: 'kit', test: /\/packages\/design-kit\/src\// }],
                    },
                },
            },
        },
    });
    const chunks = (Array.isArray(output) ? output : [output])
        .flatMap((result) => ('output' in result ? result.output : []))
        .filter((file) => file.type === 'chunk');
    const kit = chunks.find((chunk) => chunk.name === 'kit');
    const entry = chunks.find((chunk) => chunk.isEntry);
    if (!kit || !entry) throw new Error("the page should build into its own script and the kit's");
    return {
        entry: entry.fileName,
        kit: kit.fileName,
        files: Object.fromEntries(chunks.map((chunk) => [chunk.fileName, chunk.code])),
    };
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
const interval = (values: readonly number[], random: () => number): readonly [number, number] => {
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
const run = async (browser: Browser, script: Script, scene: Scene): Promise<PerKey> => {
    const context = await browser.newContext();
    const page = await context.newPage();
    try {
        await page.route(`${ORIGIN}/**`, (route) => {
            const file = script.files[new URL(route.request().url()).pathname.slice(1)];
            return file === undefined
                ? route.fulfill({
                      contentType: 'text/html',
                      body:
                          '<!doctype html><html lang="en"><head><title>Kept focus</title>' +
                          COUNT_DELIVERIES +
                          `<script>window.scene = ${JSON.stringify(scene)}</script>` +
                          `<script type="module" src="/${script.entry}"></script></head>` +
                          '<body><div id="root"></div></body></html>',
                  })
                : route.fulfill({ body: file, contentType: 'text/javascript' });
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
        const counted = async () => ({
            task: (await session.send('Performance.getMetrics')).metrics.find(
                (metric) => metric.name === 'TaskDuration'
            )?.value,
            deliveries: await page.evaluate(
                () => (window as unknown as { deliveries: number }).deliveries
            ),
        });
        await press(WARM);
        const before = await counted();
        await browser.startTracing(page, { categories: ['devtools.timeline'] });
        await press(KEYS);
        const trace = JSON.parse((await browser.stopTracing()).toString('utf8')) as {
            readonly traceEvents: readonly Call[];
        };
        const after = await counted();
        const kept = await page.evaluate(() => document.activeElement?.localName === 'input');
        if (!kept) throw new Error(`focus left the fields in scene ${scene}`);
        // The kit's own script, and the page's, whose counter calls each observer callback.
        const urls = [`${ORIGIN}/${script.kit}`, `${ORIGIN}/`];
        const { all, forced } = timeIn(trace.traceEvents, urls);
        return {
            kit: all / 1000 / KEYS,
            forced: forced / 1000 / KEYS,
            // The counter is in seconds.
            task: (((after.task ?? NaN) - (before.task ?? NaN)) * 1000) / KEYS,
            deliveries: (after.deliveries - before.deliveries) / KEYS,
        };
    } finally {
        await context.close();
    }
};

/** Every pair of each scene, the scenes shuffled in each round and the builds taking turns. */
const measure = async (
    browser: Browser,
    scripts: Record<Build, Script>,
    random: () => number
): Promise<Record<Scene, Record<Build, PerKey[]>>> => {
    const runs = Object.fromEntries(
        CHOSEN.map((scene) => [scene, { main: [], change: [] }])
    ) as unknown as Record<Scene, Record<Build, PerKey[]>>;
    for (let round = 0; round < RUNS; round += 1)
        for (const scene of shuffled(CHOSEN, random)) {
            for (const which of round % 2 === 0 ? BUILDS : [...BUILDS].reverse())
                runs[scene][which].push(await run(browser, scripts[which], scene));
            // A line as each pair ends, so a long run can be followed.
            console.log(`Pair ${String(round + 1)} of ${String(RUNS)}, scene ${scene}, done`);
        }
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
        const scripts: Record<Build, Script> = {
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
                    (change, pair) => change.kit - (runs[scene].main[pair]?.kit ?? NaN)
                );
            // Scene C runs no kit code, so where this run leaves it out its drift is taken as none.
            const drift = CHOSEN.includes('C')
                ? differences('C')
                : Array.from({ length: RUNS }, () => 0);
            /** The median, the interquartile range and the 90 percent interval of the values. */
            const summary = (values: readonly number[]) => ({
                median: median(values),
                quartiles: [quantile(values, 0.25), quantile(values, 0.75)] as const,
                interval: interval(values, random),
            });
            const measured = CHOSEN.map((scene) => {
                const raw = differences(scene);
                const adjusted = summary(raw.map((value, pair) => value - (drift[pair] ?? NaN)));
                const deliveries = {
                    main: deliveriesOf(runs[scene].main),
                    change: deliveriesOf(runs[scene].change),
                };
                const [low, high] = adjusted.interval;
                return {
                    scene,
                    name: SCENES[scene].name,
                    commit: at.commit,
                    ...adjusted,
                    raw: summary(raw),
                    // The cost with the style and layout the kit's calls force taken out, which a
                    // frame would work out anyway.
                    unforced: summary(
                        runs[scene].change.map(
                            (change, pair) =>
                                change.kit -
                                change.forced -
                                ((runs[scene].main[pair]?.kit ?? NaN) -
                                    (runs[scene].main[pair]?.forced ?? NaN)) -
                                (drift[pair] ?? NaN)
                        )
                    ),
                    verdict: high < BAR ? 'under' : low > BAR ? 'over' : 'spans',
                    deliveries,
                    expected:
                        deliveries.change === String(SCENES[scene].change) &&
                        deliveries.main === String(SCENES[scene].main),
                    main: runs[scene].main,
                    change: runs[scene].change,
                };
            });
            // The scenes this run left out, as the record before it gave them.
            const before = new URL('kept-focus.json', BENCHMARKS);
            const kept: typeof measured =
                CHOSEN.length < ORDER.length && existsSync(before)
                    ? (() => {
                          const record = JSON.parse(readFileSync(before, 'utf8')) as {
                              readonly recorded: { readonly commit: string };
                              readonly scenes: (Omit<(typeof measured)[number], 'commit'> & {
                                  readonly commit?: string;
                              })[];
                          };
                          return record.scenes
                              .filter((one) => !CHOSEN.includes(one.scene))
                              .map((one) => ({
                                  ...one,
                                  commit: one.commit ?? record.recorded.commit,
                              }));
                      })()
                    : [];
            const scenes = [...measured, ...kept].sort(
                (a, b) => ORDER.indexOf(a.scene) - ORDER.indexOf(b.scene)
            );
            const earlier = [...new Set(kept.map((one) => one.commit))];
            const listed = (names: readonly string[]) =>
                names.length < 2
                    ? names.join('')
                    : `${names.slice(0, -1).join(', ')} and ${names.at(-1) ?? ''}`;
            const combined =
                kept.length === 0
                    ? ''
                    : `\n\nThis record combines runs. ${listed(CHOSEN)} ran at \`${at.commit}\`, the commit in the table below. ${listed(kept.map((one) => one.scene))} are kept from the run at ${earlier.map((one) => `\`${one}\``).join(' and ')} as that run's record gave them. Scene C runs no kit code, so where a run leaves it out, the cost of the scenes it ran is their raw difference.`;
            const range = ([low, high]: readonly [number, number]) =>
                `${signed(low)} to ${signed(high)}`;
            const markdown = `# Kept focus

Run \`npm run bench:kept\` to reproduce it. The raw results are in [kept-focus.json](kept-focus.json).

What the kit's own work costs a page per key as a visitor types into a search field and React draws a thousand result rows afresh on each key, or as a visitor presses Tab through fields nested deep in a kept part, measured on the kit's sources at \`origin/main\` and on the commit each scene names, main and the change running side by side in the same run for each scene.

Chromium runs headless with its processor slowed ${String(THROTTLE)} times, as Lighthouse slows a phone. The page is bundled with the kit's code in a script of its own. Each run presses ${String(KEYS)} keys, each waited to its next frame, after ${String(WARM)} keys that are not counted, in a fresh browser context, under a Chromium performance trace of the \`devtools.timeline\` category. A run's cost per key is the time of every call the trace records from the browser into the kit's script or into the page's counter that calls each observer callback, the kit's listeners and its observer deliveries, with a call inside another counted once, divided by the keys. React calling the kit from its own code is no such call, so React's redraw and the browser's own work after it drop out. The style and layout a kit call forces inside it, as a read of a computed style does, count as the kit's, and are also given apart, since a frame would work them out anyway. The page's counter also gives the deliveries to the kit's observers per key.

Each scene runs ${String(RUNS)} pairs, one run of main and one of the change, the build that goes first taking turns from pair to pair, and the scenes run in a shuffled order in each round. A pair's raw difference is the change's cost less main's. A scene's cost is that raw difference less the raw difference of scene C, which holds no kept part, in the same round. For scene C the cost is that drift itself, and the raw columns give the difference before the drift is taken out. Each figure is a median, with its interquartile range and a bootstrap 90 percent interval of the median, from ${RESAMPLES.toLocaleString('en-US')} resamples of the pairs drawn with seed ${String(SEED)}. The bar is ${String(BAR)} ms per key, judged on the cost with the forced style and layout counted and the drift taken out, and met where the whole interval sits under it.${combined}

${recordedTable(at)}
Measured in Chromium ${chrome}, against \`origin/main\` at \`${against}\`.

${table(
    [
        'Scene',
        'Commit',
        'Deliveries per key, main',
        'Deliveries per key, change',
        'Cost per key',
        'Interquartile range',
        '90 percent interval',
        'Raw difference',
        'Raw 90 percent interval',
        'Without forced style, 90 percent interval',
    ],
    scenes.map((one) => [
        one.name,
        `\`${one.commit}\``,
        one.deliveries.main,
        one.deliveries.change,
        signed(one.median),
        range(one.quartiles),
        range(one.interval),
        signed(one.raw.median),
        range(one.raw.interval),
        range(one.unforced.interval),
    ])
)}
The kit's own time per key, the part of it in style and layout its calls force, and the whole task time per key, at the median of each build's runs:

${table(
    [
        'Scene',
        'Kit, main',
        'Kit, change',
        'Forced, main',
        'Forced, change',
        'Tasks, main',
        'Tasks, change',
    ],
    scenes.map((one) => [
        one.name,
        ms(median(one.main.map((taken) => taken.kit)), 3),
        ms(median(one.change.map((taken) => taken.kit)), 3),
        ms(median(one.main.map((taken) => taken.forced)), 3),
        ms(median(one.change.map((taken) => taken.forced)), 3),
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
                    `${one.scene}: ${signed(one.median)} [${range(one.interval)}] ${one.verdict}, raw ${signed(one.raw.median)} [${range(one.raw.interval)}], deliveries main ${one.deliveries.main} change ${one.deliveries.change}${one.expected ? '' : ', not as expected'}`
                );
        } finally {
            await browser.close();
        }
    } finally {
        rmSync(folder, { recursive: true, force: true });
    }
};

await main();
