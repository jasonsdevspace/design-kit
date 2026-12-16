import { recordedTable } from '../../../scripts/record.mjs';
import { table } from '../../../scripts/summary.mjs';

/**
 * The kept focus record, written from its raw results alone, so a run writes it and a test can
 * write it again from `docs/benchmarks/kept-focus.json` without running the benchmark.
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
const PULLS = 'https://github.com/jasonsdevspace/design-kit/pull/';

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

/**
 * A scene as the record keeps it: the commit it ran at, the commit of `origin/main` it ran
 * against, and the pull request its branch had, none where the branch had none yet.
 */
export type SceneRecord = Summary & {
    readonly scene: string;
    readonly name: string;
    readonly commit: string;
    readonly against?: string;
    readonly pullRequest?: number | null;
    readonly raw: Summary;
    readonly unforced: Summary;
    readonly verdict: string;
    readonly deliveries: { readonly main: string; readonly change: string };
    readonly expected: boolean;
    readonly main: readonly PerKey[];
    readonly change: readonly PerKey[];
};

/**
 * The raw results. A record that keeps scenes from the records before it gives why only the
 * others were rerun, and the commits its scenes ran at, newest first.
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
    readonly why?: string;
    readonly commits?: readonly string[];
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

/** Names joined as a sentence lists them. */
const listed = (names: readonly string[]) =>
    names.length < 2
        ? names.join('')
        : `${names.slice(0, -1).join(', ')} and ${names.at(-1) ?? ''}`;

/** A small count in words. */
const counted = (count: number) =>
    ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'][count] ?? String(count);

/** A pull request linked by its number, or none yet. */
const pullRequestCell = (number: number | null | undefined) =>
    number ? `[#${String(number)}](${PULLS}${String(number)})` : 'None yet';

/** Where a branch's commits went, its pull request or none yet. */
const inPullRequest = (number: number | null | undefined) =>
    number
        ? `in [#${String(number)}](${PULLS}${String(number)})`
        : 'on a branch with no pull request yet';

/** The scenes grouped by a key, in the order the keys are given, then as the scenes have them. */
const groupedBy = (
    scenes: readonly SceneRecord[],
    key: (scene: SceneRecord) => string,
    first: readonly string[]
) => {
    const keys = [...new Set([...first, ...scenes.map(key)])].filter((one) =>
        scenes.some((scene) => key(scene) === one)
    );
    return keys.map((one) => ({ key: one, scenes: scenes.filter((scene) => key(scene) === one) }));
};

/**
 * The paragraph a record that keeps scenes from earlier runs gives: which scenes this run reran
 * and why, which it kept from each earlier run, where those runs were, and whose cost is its raw
 * difference. A record that reran every scene gives none.
 */
const combined = (record: KeptRecord): string => {
    const against = (scene: SceneRecord) => scene.against ?? record.against;
    const runs = groupedBy(record.scenes, (scene) => scene.commit, [
        record.recorded.commit,
        ...(record.commits ?? []),
    ]);
    const [current, ...earlier] = runs;
    if (!current || earlier.length === 0) return '';
    const names = (scenes: readonly SceneRecord[]) => scenes.map((scene) => scene.scene);
    const rerun = names(current.scenes);
    const kept = earlier
        .map(
            (run, index) =>
                `${index > 0 && index === earlier.length - 1 ? 'and ' : ''}${listed(names(run.scenes))}${index === 0 ? ` ${run.scenes.length === 1 ? 'is' : 'are'} kept` : ''} from the run at \`${run.key}\``
        )
        .join(', ');
    const pulls = [...new Set(earlier.map((run) => run.scenes[0]?.pullRequest ?? null))];
    const bases = [...new Set(earlier.map((run) => against(run.scenes[0] as SceneRecord)))];
    const where =
        pulls.length === 1 && bases.length === 1
            ? `${earlier.length === 1 ? 'That run was' : earlier.length === 2 ? 'Both runs were' : `All ${counted(earlier.length)} runs were`} ${inPullRequest(pulls[0])} and measured against \`origin/main\` at \`${bases[0] ?? ''}\`.`
            : earlier
                  .map(
                      (run) =>
                          `The run at \`${run.key}\` was ${inPullRequest(run.scenes[0]?.pullRequest)} and measured against \`origin/main\` at \`${against(run.scenes[0] as SceneRecord)}\`.`
                  )
                  .join(' ');
    const raw = runs
        .filter((run) => !run.scenes.some((scene) => scene.scene === 'C'))
        .flatMap((run) => names(run.scenes));
    const ordered = record.scenes.map((scene) => scene.scene).filter((one) => raw.includes(one));
    return `\n\nThis record combines ${counted(runs.length)} runs. Each scene's row names the commit it ran at and the pull request that commit was squashed into, since the squash left the commit off main. Only ${listed(rerun)} ${rerun.length === 1 ? 'was' : 'were'} rerun, at \`${current.key}\` ${inPullRequest(current.scenes[0]?.pullRequest)}, the commit in the table below, against \`origin/main\` at \`${record.against}\`${record.why ? `, since ${record.why}` : ''}. ${kept}, as ${earlier.length === 1 ? "that run's record" : "those runs' records"} gave them. ${where} ${runs.length === 2 ? 'Both' : `All ${counted(runs.length)}`} ran in the same Chromium on the same machine. Scene C runs no kit code, so its drift is none by construction, and the cost of ${listed(ordered)} is ${ordered.length === 1 ? 'its' : 'their'} raw difference.`;
};

/** The commit of `origin/main` each scene ran against, one where they all ran against the same. */
const measuredAgainst = (record: KeptRecord): string => {
    const groups = groupedBy(record.scenes, (scene) => scene.against ?? record.against, [
        record.against,
    ]);
    if (groups.length < 2) return `against \`origin/main\` at \`${record.against}\``;
    return groups
        .map((group, index) => {
            const names = group.scenes.map((scene) => scene.scene);
            const who =
                index === groups.length - 1
                    ? 'and the others'
                    : `the ${listed(names)} ${names.length === 1 ? 'scene' : 'scenes'}`;
            return `${who} against ${index === 0 ? '`origin/main` at ' : ''}\`${group.key}\``;
        })
        .join(', ')
        .replace(', and the others', ' and the others');
};

/** The record's page, from its raw results. */
export const keptFocusMarkdown = (record: KeptRecord): string => `# Kept focus

Run \`npm run bench:kept\` on a change's branch to compare that branch with \`origin/main\`. The raw results are in [kept-focus.json](kept-focus.json).

What the kit's own work costs a page per key as a visitor types into a search field and React draws a thousand result rows afresh on each key, or as a visitor presses Tab through fields nested deep in a kept part, measured on the kit's sources at \`origin/main\` and on the commit each scene names, main and the change running side by side in the same run for each scene.

Chromium runs headless with its processor slowed ${String(THROTTLE)} times, as Lighthouse slows a phone. The page is bundled with the kit's code in a script of its own. Each run presses ${String(KEYS)} keys, each waited to its next frame, after ${String(WARM)} keys that are not counted, in a fresh browser context, under a Chromium performance trace of the \`devtools.timeline\` category. A run's cost per key is the time of every call the trace records from the browser into the kit's script or into the page's counter that calls each observer callback, the kit's listeners and its observer deliveries, with a call inside another counted once, divided by the keys. React calling the kit from its own code is no such call, so React's redraw and the browser's own work after it drop out. The style and layout a kit call forces inside it, as a read of a computed style does, count as the kit's, and are also given apart, since a frame would work them out anyway. The page's counter also gives the deliveries to the kit's observers per key.

Each scene runs ${String(RUNS)} pairs, one run of main and one of the change, the build that goes first taking turns from pair to pair, and the scenes run in a shuffled order in each round. A pair's raw difference is the change's cost less main's. A scene's cost is that raw difference less the raw difference of scene C, which holds no kept part, in the same round. For scene C the cost is that drift itself, and the raw columns give the difference before the drift is taken out. Each figure is a median, with its interquartile range and a bootstrap 90 percent interval of the median, from ${RESAMPLES.toLocaleString('en-US')} resamples of the pairs drawn with seed ${String(SEED)}. The bar is ${String(BAR)} ms per key, judged on the cost with the forced style and layout counted and the drift taken out, and met where the whole interval sits under it.${combined(record)}

${recordedTable(record.recorded)}
Measured in Chromium ${record.chromium}, ${measuredAgainst(record)}.

${table(
    [
        'Scene',
        'Commit',
        'Pull request',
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
        `\`${one.commit}\``,
        pullRequestCell(one.pullRequest),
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
