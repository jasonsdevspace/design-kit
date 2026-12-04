/*
 * How long words a screen reader should hear wait to be put in, for the status line and a live
 * callout mounted with its words. No entry of the package exports this module, so a page never
 * reaches it.
 */

/**
 * How long after a live region is emptied, or drawn empty, the words for it are put in, in
 * milliseconds, so the same words twice are heard twice and words in a region just added are heard
 * at all.
 */
export const PUT_IN_AFTER = 100;
