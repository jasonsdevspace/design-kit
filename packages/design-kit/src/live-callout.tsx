'use client';

import type { ReactNode } from 'react';

import { useHeld } from './hold-hook.js';

/*
 * The callout's hold, the one part of the callout that holds state, drawn around every callout so
 * its root stays the same element whether it is live or not. No entry of the package exports this
 * module, so a page reaches it only through `Callout`.
 */

/**
 * A callout, given as the callout draws it with its words and, where it is live, as it draws it
 * while they wait, which shows the waiting one for a moment where its words were not on screen
 * before, so its region is in the page empty first. Both are drawn by the callout's own markup, its
 * root, its region, its detail and its actions the same elements, so the page's ref and an open
 * detail stay as they are.
 */
export const LiveCallout = ({
    live,
    words,
    text,
    waiting,
    children,
}: {
    readonly live: boolean;
    readonly words: boolean;
    /** The words of the callout's title and message, read as text. */
    readonly text: string;
    readonly waiting: ReactNode;
    readonly children: ReactNode;
}) => (useHeld(live, words, text) ? waiting : children);
