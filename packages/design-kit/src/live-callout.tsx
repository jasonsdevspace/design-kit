'use client';

import type { ReactNode } from 'react';

import { useHeld } from './hold-hook.js';

/*
 * The live callout's hold, the one part of the callout that holds state, so a callout without
 * `live` stays markup a server draws. No entry of the package exports this module, so a page
 * reaches it only through `Callout`.
 */

/**
 * A live callout, given as the callout draws it with its words and as it draws it empty, which
 * shows the empty one for a moment where it mounts on the client with words, so its region is in
 * the page empty first. Both are drawn by the callout's own markup, its root the same element, so
 * the page's ref holds one element throughout.
 */
export const LiveCallout = ({
    words,
    empty,
    children,
}: {
    readonly words: boolean;
    readonly empty: ReactNode;
    readonly children: ReactNode;
}) => (useHeld(words) ? empty : children);
