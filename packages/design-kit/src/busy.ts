import { speakOn } from './line.js';
import type { Say } from './status.js';
import { type AttachOptions, join, keep, type Kept, teardown } from './teardown.js';

/*
 * The busy button, which refuses a press while busy and says so once a wait is long enough to
 * notice, and `waitOf`, which reads that wait for a page's own script. No entry of the package
 * names this module, so a page imports it only through `./controls`.
 */

/**
 * The options of `attachBusy`: where a busy button's words are said, and the `signal` that takes it
 * down. With neither `status` nor `say`, nothing is said.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#a-busy-button
 */
export type BusyOptions = AttachOptions & {
    /** The status line the busy words are said on, such as the screen's own. */
    readonly status?: HTMLElement | null | undefined;
    /** What says the busy words, for a page that has one already, such as React's `useStatus`. */
    readonly say?: Say | undefined;
};

/**
 * The wait `--dk-wait` sets for an element, in milliseconds, as its computed style holds it, so a
 * script times its own change to the wait a busy button and a loading line keep there. A value
 * that is not one time in `s` or `ms`, such as `none`, a bare `0` or none at all, gives 0, as the
 * sheets' delays take it. A `calc()` gives 0 too, though the sheets resolve it, since the computed
 * value of a property design-kit leaves unregistered holds it as written.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#a-busy-button
 */
export const waitOf = (element: Element): number => {
    const [, amount = '', unit] =
        /^(\+?\d*\.?\d+(?:e[+-]?\d+)?)(m?)s$/i.exec(
            getComputedStyle(element).getPropertyValue('--dk-wait').trim()
        ) ?? [];
    const wait = +amount * (unit ? 1 : 1000);
    return Number.isFinite(wait) ? wait : 0;
};

const attachedBusy = new WeakMap<HTMLElement, Kept<() => void, BusyOptions>>();

/**
 * Makes a button ignore presses while it is marked `data-busy`, and says so on a status line once
 * the wait is long enough to notice. The words are the value of `data-busy`, or "Saving." where it
 * is empty. The page sets the mark as the work starts and takes it away as it ends. It returns a
 * function that takes it down.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#a-busy-button
 */
export const attachBusy = (button: HTMLElement, options?: BusyOptions): (() => void) => {
    // A signal already aborted does nothing, so even new options for a button already attached are
    // not taken.
    if (options?.signal?.aborted) return () => undefined;
    const already = join(attachedBusy, button, options);
    if (already) return already;
    const down = teardown(options?.signal, options);
    let chosen: BusyOptions = options ?? {};
    // The button speaks on a line as a part of its own, so its notice replaces only its own.
    const part = {};
    let timer = 0;
    let marked = false;
    // Each busy run counts, so a notice waiting from a run that ended says nothing in another.
    let runs = 0;
    const busy = () => button.hasAttribute('data-busy');
    const speak = () => {
        if (!busy()) return;
        const given = button.getAttribute('data-busy') ?? '';
        const words = given === '' ? 'Saving.' : given;
        const run = runs;
        const still = () => (busy() && run === runs ? words : null);
        // Polite, as a notice that work goes on, so it gives way to a result, and the end of a
        // progress said beside it, which is polite too, takes its place rather than being dropped.
        speakOn(chosen, part, still, { polite: true });
    };
    const start = () => {
        runs += 1;
        window.clearTimeout(timer);
        if (button.getAttribute('aria-disabled') !== 'true') {
            button.setAttribute('aria-disabled', 'true');
            marked = true;
        }
        // Read as the button is marked busy, so its words keep the --dk-wait in force then, the
        // wait a dk-button's look is held back by.
        timer = window.setTimeout(speak, waitOf(button));
    };
    const end = () => {
        runs += 1;
        window.clearTimeout(timer);
        if (marked) button.removeAttribute('aria-disabled');
        marked = false;
    };
    // A record whose old value is null is the mark arriving, so a busy that ends and starts again
    // within one task still starts a wait of its own.
    const kept = new MutationObserver((records) => {
        if (!busy()) end();
        else if (records.some(({ oldValue }) => oldValue === null)) start();
    });
    kept.observe(button, { attributeFilter: ['data-busy'], attributeOldValue: true });
    const stop = (event: Event) => {
        if (!busy()) return;
        event.preventDefault();
        event.stopImmediatePropagation();
    };
    button.addEventListener('click', stop, { capture: true, signal: down.signal });
    if (busy()) start();
    // Ending clears the wait's timer and counts a run, so words already handed to the line find
    // their run over and are left unsaid.
    down.add(() => {
        kept.disconnect();
        end();
    });
    down.set = (next) => {
        chosen = next;
    };
    return keep(attachedBusy, button, down, down.stop);
};
