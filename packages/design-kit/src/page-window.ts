/*
 * Which page numbers a row of page numbers shows. No entry of the package names this module, so a
 * page imports it only through `./controls`.
 */

/**
 * A run of pages a row leaves out, its first and its last, which may be the same page.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#a-row-of-page-numbers
 */
export type PageGap = readonly [from: number, to: number];

/**
 * Returns what a row of page numbers shows for the `current` page of `total`, in order: each
 * number, and a `[from, to]` pair for each run of pages left out. Up to six pages it gives every
 * number, and for one page or none an empty list. It throws a `RangeError` where `current` is not a
 * page of `total`. It reads nothing from the page, so it runs on a server too.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#a-row-of-page-numbers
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
    // From seven pages, the first, the last, the current and one either side, so the row holds
    // three lines on a narrow screen at twice the text size.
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
