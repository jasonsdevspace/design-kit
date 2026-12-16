import { describe, expect, it } from 'vitest';

import { type PageGap, pageWindow } from './page-window.js';

/**
 * The rule read plainly over every page: up to six pages, every one, and from seven, the first, the
 * last, the current and one either side, with each run of pages left out between them as a gap.
 */
const plainly = (current: number, total: number): (number | PageGap)[] => {
    if (total < 2) return [];
    const shown = (page: number) =>
        total < 7 || page === 1 || page === total || Math.abs(page - current) <= 1;
    const row: (number | PageGap)[] = [];
    let from = 0;
    for (let page = 1; page <= total; page += 1) {
        if (!shown(page)) {
            if (from === 0) from = page;
            continue;
        }
        if (from !== 0) row.push([from, page - 1]);
        from = 0;
        row.push(page);
    }
    return row;
};

describe('pageWindow', () => {
    it('gives no row for one page or none', () => {
        expect(pageWindow(1, 1)).toEqual([]);
        expect(pageWindow(1, 0)).toEqual([]);
    });

    it('gives every number up to six pages', () => {
        expect(pageWindow(1, 2)).toEqual([1, 2]);
        expect(pageWindow(4, 6)).toEqual([1, 2, 3, 4, 5, 6]);
    });

    it('gives the first, the last, the current and one either side from seven, a gap for a run of one page too', () => {
        expect(pageWindow(4, 7)).toEqual([1, [2, 2], 3, 4, 5, [6, 6], 7]);
        expect(pageWindow(7, 20)).toEqual([1, [2, 5], 6, 7, 8, [9, 19], 20]);
    });

    it('gives the first page and the one after it, then a gap, with the first or the last current', () => {
        expect(pageWindow(1, 7)).toEqual([1, 2, [3, 6], 7]);
        expect(pageWindow(7, 7)).toEqual([1, [2, 5], 6, 7]);
    });

    it('gives no gap before the second or the third page current', () => {
        expect(pageWindow(2, 9)).toEqual([1, 2, 3, [4, 8], 9]);
        expect(pageWindow(3, 9)).toEqual([1, 2, 3, 4, [5, 8], 9]);
    });

    it('reads every total up to twelve at every current page as the rule says', () => {
        for (let total = 0; total <= 12; total += 1)
            for (let current = 1; current <= Math.max(total, 1); current += 1)
                expect(
                    pageWindow(current, total),
                    `${String(current)} of ${String(total)}`
                ).toEqual(plainly(current, total));
    });

    it('gives the same five numbers for a million pages, from the pages it shows alone', () => {
        expect(pageWindow(500_000, 1_000_000)).toEqual([
            1,
            [2, 499_998],
            499_999,
            500_000,
            500_001,
            [500_002, 999_999],
            1_000_000,
        ]);
        // A total no loop over every page could finish.
        const most = Number.MAX_SAFE_INTEGER;
        expect(pageWindow(1, most)).toEqual([1, 2, [3, most - 1], most]);
    });

    it('refuses a total or a current page out of range or not whole, naming both', () => {
        for (const [current, total] of [
            [0, 5],
            [6, 5],
            [2, 1],
            [1.5, 5],
            [1, 5.5],
            [1, -1],
            [Number.NaN, 5],
            [1, Number.POSITIVE_INFINITY],
        ] as const)
            expect(
                () => pageWindow(current, total),
                `${String(current)} of ${String(total)}`
            ).toThrow(new RangeError(`no page ${String(current)} of ${String(total)}`));
    });
});
