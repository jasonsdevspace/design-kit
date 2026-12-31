/**
 * How many traces the site's Lighthouse audit takes of a page, and the figures it judges and
 * records from them, apart from Lighthouse itself, so a test can hold the rule without a browser.
 */

/** The lowest performance score a page may have. */
export const PERFORMANCE = 0.9;
/** The largest paint, in milliseconds, within which a visit counts as good. */
export const LARGEST_PAINT_MS = 2500;
/** The layout shift past which a visit no longer counts as good. */
export const LAYOUT_SHIFT = 0.1;
/** How many traces a page that misses on its first is judged on. */
export const TRACES = 3;
/**
 * How many traces a recording run takes of every page. One trace can be slow for reasons of its
 * own, and Lighthouse's guidance on variability compares the median of five runs.
 */
export const RECORDED_TRACES = 5;

export interface Measure {
    readonly performance: number;
    readonly paint: number;
    readonly shift: number;
    /** What the page downloads, in bytes, as the trace saw the files arrive. */
    readonly bytes: number;
    /** How many requests the page makes. */
    readonly requests: number;
}

/**
 * Each figure's middle value across the traces, each taken on its own, since one trace can be slow
 * in paint and not in shift. One slow trace among three or five does not decide.
 */
export const middle = (measures: readonly Measure[]): Measure => {
    const of = (pick: (measure: Measure) => number) =>
        measures.map(pick).sort((a, b) => a - b)[Math.floor(measures.length / 2)] ?? Number.NaN;
    return {
        performance: of((m) => m.performance),
        paint: of((m) => m.paint),
        shift: of((m) => m.shift),
        bytes: of((m) => m.bytes),
        requests: of((m) => m.requests),
    };
};

/** What a measure misses of the gates, each in a few words, or nothing when it passes. */
export const missed = ({ performance, paint, shift }: Measure): readonly string[] => [
    ...(performance < PERFORMANCE ? [`performance ${String(Math.round(performance * 100))}`] : []),
    ...(paint > LARGEST_PAINT_MS ? [`largest paint ${String(Math.round(paint))} ms`] : []),
    ...(shift > LAYOUT_SHIFT ? [`layout shift ${shift.toFixed(3)}`] : []),
];

/**
 * A page's traces, one after another. A recording run takes five of every page, so the record
 * keeps their medians. The gate alone takes one, and two more where the first misses, so CI's
 * audit costs no more than it did.
 */
export const traced = async (
    trace: () => Promise<Measure>,
    record: boolean
): Promise<readonly Measure[]> => {
    const measures = [await trace()];
    const wanted = record ? RECORDED_TRACES : missed(middle(measures)).length > 0 ? TRACES : 1;
    while (measures.length < wanted) measures.push(await trace());
    return measures;
};
