/*
 * The pieces out of sight, spelled as the sheet spells them wherever a step between neighbors or a
 * first or last piece passes over one: text hidden but read, a link hidden until focused while it
 * has no focus, a hidden element other than one hidden until found, which the browser still draws
 * as a box, an empty live callout and a dialog, which the browser draws out of the flow whether
 * open or closed. No entry of the package exports
 * this module, so a page never reaches it.
 */
export const OUT_OF_SIGHT =
    ".dk-visually-hidden, .dk-hidden-until-focus:not(:focus-within), [hidden]:not([hidden='until-found' i]), .dk-callout[data-empty], dialog";
