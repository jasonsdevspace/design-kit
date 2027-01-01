/*
 * `waitOf`, which reads the wait a busy button and a loading line keep, for a page's own script. It
 * is a module apart from the busy button's, which reads its wait through it, so a page that imports
 * `waitOf` where it imports no busy button is sent none of the button's code. No entry of the
 * package names this module, so a page imports it only through `./controls`.
 */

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
