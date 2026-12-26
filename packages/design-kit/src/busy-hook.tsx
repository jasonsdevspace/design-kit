'use client';

import { type RefCallback, useCallback } from 'react';

import { attachBusy, type BusyOptions } from './busy.js';
import { useLiveRef } from './hook-ref.js';
import { useSpeaker } from './status-hooks.js';

/*
 * The hook for a button that can be busy, apart from the others, so only a page with one sends its
 * code.
 */

/**
 * Returns a ref for a `Button` that can be `busy`, which ignores presses while it is and says its
 * busy words once the wait is long enough to notice. The words go to the nearest `StatusProvider`,
 * or to `say` where the page gives one, and it throws with neither.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#a-busy-button
 */
export const useBusy = <Busy extends HTMLElement>(
    options: Pick<BusyOptions, 'say'> = {}
): RefCallback<Busy> => {
    const say = useSpeaker('useBusy', options.say);
    const attachOne = useCallback(
        (button: Busy, signal: AbortSignal) => {
            attachBusy(button, { say, signal });
            return undefined;
        },
        [say]
    );
    return useLiveRef(attachOne)[0];
};
