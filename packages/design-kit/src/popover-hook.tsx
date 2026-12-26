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

/**
 * Returns a ref for a button whose panel opens under it, which closes the panel as focus moves
 * outside both, as `attachPopover` does. The button's `popovertarget` names the panel, and the ref
 * takes no options.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#a-panel-under-its-button
 */
export const usePopover = (): RefCallback<HTMLButtonElement> => useLiveRef(attachOne)[0];
