import { recordedTable } from '../../../scripts/record.mjs';
import { table } from '../../../scripts/summary.mjs';

/**
 * The kept focus record, written from its raw results alone, so a test can write one without
 * running the benchmark.
 */

/** The keys pressed in each run, and the keys pressed before them that are not counted. */
export const KEYS = 200;
export const WARM = 10;
/** The pairs of runs of each scene. */
export const RUNS = 40;
/** How many times slower the processor runs. */
export const THROTTLE = 4;
/** The bar a scene's cost per key stays under, in milliseconds. */
export const BAR = 0.1;
/** The resamples the bootstrap interval is drawn from, and the seed that makes them again. */
export const RESAMPLES = 10_000;
export const SEED = 1332;

/** Where a pull request's number links to. */
export const PULLS = 'https://github.com/jasonsdevspace/design-kit/pull/';

/**
 * One run's time per key in the kit's own calls, in milliseconds, the part of it the style and
 * layout those calls force take, its whole task time per key, and the deliveries per key.
 */
export type PerKey = {
    readonly kit: number;
    readonly forced: number;
    readonly task: number;
    readonly deliveries: number;
};

/** A median, its interquartile range and its 90 percent interval. */
type Summary = {
    readonly median: number;
    readonly quartiles: readonly [number, number];
    readonly interval: readonly [number, number];
};

/** A scene as the record keeps it. */
export type SceneRecord = Summary & {
    readonly scene: string;
    readonly name: string;
    readonly raw: Summary;
    readonly unforced: Summary;
    readonly verdict: string;
    readonly deliveries: { readonly main: string; readonly change: string };
    readonly expected: boolean;
    readonly main: readonly PerKey[];
    readonly change: readonly PerKey[];
};

/**
 * The raw results: when and where the run was, the commit of `origin/main` it ran against, and
 * the pull request its branch is squashed into.
 */
export type KeptRecord = {
    readonly recorded: {
        readonly date: string;
        readonly commit: string;
        readonly machine: string;
        readonly node: string;
    };
    readonly chromium: string;
    readonly against: string;
    readonly pullRequest: number;
    readonly scenes: readonly SceneRecord[];
};

/** The value at the share given of the values, read between the two nearest. */
export const quantile = (values: readonly number[], share: number): number => {
    const sorted = [...values].sort((a, b) => a - b);
    const at = (sorted.length - 1) * share;
    const low = Math.floor(at);
    const lower = sorted[low] ?? NaN;
    const upper = sorted[Math.min(low + 1, sorted.length - 1)] ?? NaN;
    return lower + (upper - lower) * (at - low);
};

export const median = (values: readonly number[]): number => quantile(values, 0.5);

/** Milliseconds to two places, or three for a cost. */
const ms = (value: number, places = 2): string => `${value.toFixed(places)} ms`;

/** A difference in milliseconds with its sign, to three places. */
export const signed = (value: number): string => `${value >= 0 ? '+' : ''}${value.toFixed(3)} ms`;

/** An interval as a low and a high difference. */
export const range = ([low, high]: readonly [number, number]) =>
    `${signed(low)} to ${signed(high)}`;

/** gh's JSON, or nothing where the output is not JSON. */
const parsed = (output: string): { readonly number?: unknown; readonly state?: unknown } => {
    try {
        return (JSON.parse(output) ?? {}) as {
            readonly number?: unknown;
            readonly state?: unknown;
        };
    } catch {
        return {};
    }
};

/**
 * The number of the open pull request `gh pr view --json number,state` gives for the branch, from
 * its output or the error it failed with. A run records only on a branch with an open pull
 * request, since the squash takes the branch's commit off main and the record names both. With
 * no open one, gh gives the branch's latest merged or closed pull request, which may not hold the
 * commit measured, so that stops the run too.
 */
export const pullRequestFrom = ({
    output,
    error,
    command = 'npm run bench:kept',
}: {
    readonly output?: string;
    readonly error?: unknown;
    readonly command?: string;
}): number => {
    const stop = (found: string) =>
        new Error(`${found}, so open the draft pull request first and rerun \`${command}\``);
    if (error !== undefined)
        throw stop(
            `no pull request for this branch (${
                (error as { stderr?: string | Buffer }).stderr?.toString().trim() ??
                (error instanceof Error ? error.message : 'gh failed')
            })`
        );
    const { number, state } = parsed(output ?? '');
    if (typeof number !== 'number' || !Number.isInteger(number) || number <= 0)
        throw stop(`no pull request for this branch (gh gave ${JSON.stringify(output ?? '')})`);
    if (state !== 'OPEN')
        throw stop(`pull request #${String(number)} is ${String(state)}, not open`);
    return number;
};

/** The record's page, from its raw results. */
export const keptFocusMarkdown = (record: KeptRecord): string => `# Kept focus

Run \`npm run bench:kept\` on a change's branch to compare that branch with \`origin/main\`. The raw results are in [kept-focus.json](kept-focus.json).

What the kit's own work costs a page per key as a visitor types into a search field and React draws a thousand result rows afresh on each key, or as a visitor presses Tab through fields nested deep in a kept part, measured on the kit's sources at \`origin/main\` and at the commit recorded, main and the change running side by side in the same run for each scene.

Chromium runs headless with its processor slowed ${String(THROTTLE)} times, as Lighthouse slows a phone. The page is bundled with the kit's code in a script of its own. Each run presses ${String(KEYS)} keys, each waited to its next frame, after ${String(WARM)} keys that are not counted, in a fresh browser context, under a Chromium performance trace of the \`devtools.timeline\` category. A run's cost per key is the time of every call the trace records from the browser into the kit's script or into the page's counter that calls each observer callback, the kit's listeners and its observer deliveries, with a call inside another counted once, divided by the keys. React calling the kit from its own code is no such call, so React's redraw and the browser's own work after it drop out. The style and layout a kit call forces inside it, as a read of a computed style does, count as the kit's, and are also given apart, since a frame would work them out anyway. The page's counter also gives the deliveries to the kit's observers per key.

Each scene runs ${String(RUNS)} pairs, one run of main and one of the change, the build that goes first taking turns from pair to pair, and the scenes run in a shuffled order in each round. A pair's raw difference is the change's cost less main's. A scene's cost is that raw difference less the raw difference of scene C, which holds no kept part, in the same round. For scene C the cost is that drift itself, and the raw columns give the difference before the drift is taken out. Each figure is a median, with its interquartile range and a bootstrap 90 percent interval of the median, from ${RESAMPLES.toLocaleString('en-US')} resamples of the pairs drawn with seed ${String(SEED)}. The bar is ${String(BAR)} ms per key, judged on the cost with the forced style and layout counted and the drift taken out, and met where the whole interval sits under it.

${recordedTable(record.recorded)}
Measured in Chromium ${record.chromium} at \`${record.recorded.commit}\` in [#${String(record.pullRequest)}](${PULLS}${String(record.pullRequest)}), against \`origin/main\` at \`${record.against}\`.

${table(
    [
        'Scene',
        'Deliveries per key, main',
        'Deliveries per key, change',
        'Cost per key',
        'Interquartile range',
        '90 percent interval',
        'Raw difference',
        'Raw 90 percent interval',
        'Without forced style, 90 percent interval',
    ],
    record.scenes.map((one) => [
        one.name,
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
    record.scenes.map((one) => [
        one.name,
        ms(median(one.main.map((taken) => taken.kit)), 3),
        ms(median(one.change.map((taken) => taken.kit)), 3),
        ms(median(one.main.map((taken) => taken.forced)), 3),
        ms(median(one.change.map((taken) => taken.forced)), 3),
        ms(median(one.main.map((taken) => taken.task))),
        ms(median(one.change.map((taken) => taken.task))),
    ])
)}`;
