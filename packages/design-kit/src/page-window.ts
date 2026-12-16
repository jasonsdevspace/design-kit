/*
 * Which page numbers a row of page numbers shows. No entry of the package names this module, so a
 * page imports it only through `./controls`.
 */

/** A run of pages a row leaves out, the first and the last of it, which may be the same page. */
export type PageGap = readonly [from: number, to: number];

/**
 * The page numbers a row shows for the current page of a total, in order, with a gap for each run
 * of pages between them that it leaves out. Up to six pages it shows every one. From seven it shows
 * the first, the last, the current and one either side, so the row holds three lines on a narrow
 * screen at twice the text size, and a run of one page left out is a gap too. One page or none
 * gives nothing, since a row of one number leads nowhere. The words a gap says are the page's.
 */
export const pageWindow = (current: number, total: number): (number | PageGap)[] => {
    if (
        !Number.isInteger(total) ||
        total < 0 ||
        !Number.isInteger(current) ||
        current < 1 ||
        current > Math.max(total, 1)
    )
        throw new RangeError(`no page ${String(current)} of ${String(total)}`);
    if (total < 2) return [];
    const pages =
        total < 7
            ? Array.from({ length: total }, (_, index) => index + 1)
            : [...new Set([1, current - 1, current, current + 1, total])].filter(
                  (page) => page >= 1 && page <= total
              );
    const row: (number | PageGap)[] = [];
    let last = 0;
    for (const page of pages) {
        if (page > last + 1) row.push([last + 1, page - 1]);
        row.push(page);
        last = page;
    }
    return row;
};
