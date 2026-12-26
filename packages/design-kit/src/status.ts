import { claimLine, lineOf, releaseLine, sayOn } from './line.js';
import { type AttachOptions, join, keep, type Kept, teardown } from './teardown.js';

/*
 * `attachStatus`, which hands a page the function that says a message on a status line, and the
 * types of what it says. The line's state and speech, which every piece that speaks shares, are in
 * the line module. No entry of the package names this module, so a page imports it only through
 * `./controls`.
 */

/**
 * How a message is said on a status line: once its words stop changing, or giving way to a result.
 * Without either, it is said at once.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#status-line
 */
export type SayOptions = {
    /**
     * How long, in milliseconds, the words wait to stop changing before they are said, for words
     * that change with each press, such as a count. Only the last of them is said.
     */
    readonly settle?: number | undefined;
    /**
     * Whether the words give way to words said without this, as progress does to a result: left
     * unsaid where both come in the same moment, and held until the line is free where those are on
     * it.
     */
    readonly polite?: boolean | undefined;
};

/**
 * Says a message on a status line. A message given as a function is read as it goes on the line,
 * and one that gives null then is not said, for words that may no longer be true.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#status-line
 */
export type Say = (message: string | (() => string | null), options?: SayOptions) => void;

/**
 * The function each attached line says by, kept so attaching it again returns the same one, and
 * what takes that attach down.
 */
const attachedLines = new WeakMap<HTMLElement, Kept<Say>>();

/**
 * Returns the function that says a message on a status line, so a screen reader hears it without
 * focus moving. Put the line on the page from the start, out of sight with `role="log"`, since one
 * added as it speaks may go unheard. Each message replaces only words said by the same function.
 * Only its `signal` takes the line down, and nothing is said on it after that.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#status-line
 */
export const attachStatus = (line: HTMLElement, options?: AttachOptions): Say => {
    // A signal already aborted does nothing, even to a line already attached.
    if (options?.signal?.aborted) return () => undefined;
    // A line let go of while still attached, as a toast's own line is when the toast is taken down,
    // is attached afresh, and its old attach taken down first, which drops it from the map, so the
    // old attach's signal holds nothing of it and the join below finds none.
    if (lineOf(line).released) attachedLines.get(line)?.down.stop();
    const already = join(attachedLines, line, options);
    if (already) return already;
    const down = teardown(options?.signal);
    claimLine(line);
    // The function this attach returns is the page's part, the same on every join.
    const part = {};
    const speak: Say = (message, given) => {
        if (!down.signal.aborted) sayOn(line, part, message, given);
    };
    down.add(() => {
        releaseLine(line);
    });
    return keep(attachedLines, line, down, speak);
};
