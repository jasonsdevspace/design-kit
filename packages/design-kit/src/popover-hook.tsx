'use client';

import { type RefCallback } from 'react';

import { useLiveRef } from './hook-ref.js';
import { attachPopover } from './popover.js';

/*
 * The hook for a button whose panel opens under it, apart from the others, so only a page with one
 * sends its code.
 */

const attachOne = (button: HTMLButtonElement, signal: AbortSignal) => {
    attachPopover(button, { signal });
    return undefined;
};

/** A ref for a button whose panel opens under it, which `attachPopover` closes as focus leaves. */
export const usePopover = (): RefCallback<HTMLButtonElement> => useLiveRef(attachOne)[0];
