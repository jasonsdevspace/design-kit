import { describe, expect, it } from 'vitest';

import {
    LARGEST_PAINT_MS,
    type Measure,
    middle,
    RECORDED_TRACES,
    traced,
    TRACES,
} from '../packages/site/bench/traces.ts';

/*
 * The site's Lighthouse audit judges a page on one trace, or three where the first misses, and a
 * recording run takes five of every page and records their medians, so one slow trace never
 * reaches a record.
 */

const trace = (paint: number, shift = 0): Measure => ({
    performance: 1,
    paint,
    shift,
    bytes: 41236,
    requests: 4,
});

/** A page's traces, handed out one at a time, with how many were taken. */
const traces = (measures: readonly Measure[]) => {
    let taken = 0;
    return {
        next: () => {
            const measure = measures[taken];
            taken += 1;
            if (measure === undefined) throw new Error('took more traces than the page has');
            return Promise.resolve(measure);
        },
        taken: () => taken,
    };
};

// The home page at 0.9.24: one slow trace, then the paint every other run gave.
const OUTLIER_FIRST = [trace(939), trace(903), trace(902), trace(903), trace(902)];

describe("a recording run's traces", () => {
    it('records the median of five, where one trace alone would have recorded the outlier', async () => {
        const page = traces(OUTLIER_FIRST);
        const recorded = middle(await traced(page.next, true));
        // One trace would have recorded 939 ms, since the first passed the gates.
        expect(recorded.paint).toBe(903);
        expect(page.taken()).toBe(RECORDED_TRACES);
        expect(RECORDED_TRACES).toBe(5);
    });

    it('takes the median of each figure on its own', async () => {
        const page = traces([
            trace(939, 0),
            trace(903, 0.05),
            trace(902, 0),
            trace(903, 0.002),
            trace(902, 0.001),
        ]);
        const recorded = middle(await traced(page.next, true));
        expect(recorded.paint).toBe(903);
        expect(recorded.shift).toBe(0.001);
    });
});

describe("the gate's traces", () => {
    it('takes one trace of a page that passes on its first, as it always has', async () => {
        const page = traces(OUTLIER_FIRST);
        const judged = middle(await traced(page.next, false));
        expect(page.taken()).toBe(1);
        expect(judged.paint).toBe(939);
    });

    it('takes three of a page that misses on its first, and judges their middle', async () => {
        const slow = LARGEST_PAINT_MS + 100;
        const page = traces([trace(slow), trace(1200), trace(1100), trace(1000), trace(900)]);
        const judged = middle(await traced(page.next, false));
        expect(page.taken()).toBe(TRACES);
        expect(TRACES).toBe(3);
        expect(judged.paint).toBe(1200);
    });
});
