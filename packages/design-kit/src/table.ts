import { isElement } from './find.js';
import { OUT_OF_SIGHT } from './out-of-sight.js';
import { type AttachOptions, join, keep, type Kept, teardown } from './teardown.js';

/*
 * The table's frame, which brings what the keyboard reaches fully into view, clear of a pinned
 * column. No entry of the package names this module, so a page imports it only through
 * `./controls`.
 */

/** The cell the sheet pins, the first in sight in its row. */
const PINNED = `:scope > :is(th, td):nth-child(1 of :not(${OUT_OF_SIGHT}))`;

/** The pinned cell in the row of what has focus, in this frame, unless focus is in it. */
const pinnedBeside = (frame: Element, reached: Element): Element | undefined => {
    const pinned = reached.closest('tr')?.querySelector(PINNED);
    return pinned &&
        frame.contains(pinned) &&
        !pinned.contains(reached) &&
        getComputedStyle(pinned).position === 'sticky'
        ? pinned
        : undefined;
};

const attachedTables = new WeakMap<HTMLElement, Kept<() => void>>();

/**
 * Brings what the keyboard reaches in a table's frame fully into view, clear of a pinned column,
 * since Chromium leaves a link or a button that is partly in view where it is, cut by the frame's
 * edge or under the pinned column, and Safari does once more than a target's width of it shows. The
 * pinned cell in the same row, or the frame's scroll padding where that is wider, marks where the
 * room starts, at the side the table starts from by its `dir`, and the scroll padding at its end
 * where it ends. Wider than the room, its start meets the room's, so its first words show. Only
 * focus the keyboard brings is followed, so a press of a pointer never moves what it pressed. It
 * takes the frame or anything in it, attaches each frame once, and returns what takes it down
 * again, as its `signal` does.
 */
export const attachTable = (element: HTMLElement, options?: AttachOptions): (() => void) => {
    const frame = element.closest<HTMLElement>('.dk-table-scroll');
    if (!frame) throw new Error('a table needs its frame');
    if (options?.signal?.aborted) return () => undefined;
    const already = join(attachedTables, frame, options);
    if (already) return already;
    const down = teardown(options?.signal);
    const onFocusIn = ({ target }: FocusEvent) => {
        if (!isElement(target) || !target.matches(':focus-visible')) return;
        // Measured along the way the table reads by its dir, as the sheet pins its column, so a
        // start is the smaller figure either way.
        const read = getComputedStyle(frame);
        const way = frame.querySelector(':scope > table:dir(rtl)') ? -1 : 1;
        const along = ({ left, right }: { left: number; right: number }): [number, number] =>
            way > 0 ? [left, right] : [-right, -left];
        const left = frame.getBoundingClientRect().left + frame.clientLeft;
        const [inner, outer] = along({ left, right: left + frame.clientWidth });
        // The scroll padding at each end, which reads `auto` where the sheet keeps none.
        const ahead =
            Number.parseFloat(way > 0 ? read.scrollPaddingLeft : read.scrollPaddingRight) || 0;
        const behind =
            Number.parseFloat(way > 0 ? read.scrollPaddingRight : read.scrollPaddingLeft) || 0;
        // The room the frame's scroll padding keeps, where the browser itself would bring it, so
        // the browser finds nothing more to do, or the pinned cell's inner edge where that is
        // further in and the cell stands at the frame's edge the table starts from, which it does
        // not in a table turned by CSS alone.
        const pinned = pinnedBeside(frame, target);
        const [edge, inside] = pinned ? along(pinned.getBoundingClientRect()) : [inner, inner];
        const from = Math.max(inner + ahead, Math.abs(edge - inner) < 1 ? inside : inner);
        const to = outer - behind;
        const [start, end] = along(target.getBoundingClientRect());
        // By whole pixels, rounded toward showing the start, or the end where only the end is cut,
        // since Safari drops a part of a pixel, which would leave a link that much under a pinned
        // column.
        if (start < from || end - start > to - from)
            frame.scrollLeft += Math.floor(start - from) * way;
        else if (end > to) frame.scrollLeft += Math.ceil(end - to) * way;
    };
    frame.addEventListener('focusin', onFocusIn, { signal: down.signal });
    return keep(attachedTables, frame, down, down.stop);
};
