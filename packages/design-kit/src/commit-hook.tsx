'use client';

import { type Ref, type RefCallback, useCallback, useLayoutEffect, useRef } from 'react';

/*
 * The listener a slider field keeps on its input for the native `change` event, which comes once a
 * drag lets go and at each press of a key, where React's `onChange` comes at every step. Only the
 * slider field reaches this module, and no entry of the package exports it.
 */

/**
 * One ref for the input that listens for `change` and runs the page's own ref, undoing both as
 * React lets the input go, a page's ref callback by the cleanup it returned or by a call with null
 * where it returned none, as React would have called it. The latest `onCommit` is kept in a ref,
 * so a page that passes a new function on every render keeps one listener.
 */
export const useCommit = (
    onCommit: ((value: number) => void) | undefined,
    page: Ref<HTMLInputElement> | undefined
): RefCallback<HTMLInputElement> => {
    const latest = useRef(onCommit);
    useLayoutEffect(() => {
        latest.current = onCommit;
    });
    return useCallback(
        (input: HTMLInputElement | null) => {
            if (!input) return;
            const committed = () => latest.current?.(input.valueAsNumber);
            input.addEventListener('change', committed);
            let undoPage: (() => void) | undefined;
            if (typeof page === 'function') {
                const returned = page(input);
                undoPage = typeof returned === 'function' ? returned : () => page(null);
            } else if (page) {
                page.current = input;
                undoPage = () => {
                    page.current = null;
                };
            }
            return () => {
                input.removeEventListener('change', committed);
                undoPage?.();
            };
        },
        [page]
    );
};
