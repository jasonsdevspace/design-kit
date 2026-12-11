'use client';

import { type RefCallback, useCallback, useEffect, useRef } from 'react';

import { rootOf } from './find.js';
import type { FocusTarget } from './focus.js';
import { useLiveRef } from './hook-ref.js';
import { keepFocus, type KeptFocusOptions } from './kept.js';
import { placeOf } from './request.js';

/*
 * The hook over `keepFocus`, apart from the others, so only a page that keeps focus in a part sends
 * its code.
 */

/**
 * A ref for a part of the page whose focused control a later change may take away, such as results
 * an answer redraws, which moves focus to the target, as `keepFocus` does. The target and the
 * options are read as the control goes, so a function written inline on every render is never set
 * again. The part is taken down as the component unmounts, and focus inside it then goes on as
 * `keepFocus` has it.
 */
export const useKeptFocus = <Part extends HTMLElement>(
    target: FocusTarget,
    options: Omit<KeptFocusOptions, 'signal'> = {}
): RefCallback<Part> => {
    const latest = useRef({ target, options });
    useEffect(() => {
        latest.current = { target, options };
    });
    const attachPart = useCallback((element: Part, signal: AbortSignal) => {
        // An id is looked for from the part while it is on the page, else from the root it was in
        // as its ref was let go, so a part React takes away from a widget's shadow root finds the
        // widget's own.
        let root = rootOf(element);
        keepFocus(
            element,
            () => placeOf(latest.current.target, element.isConnected ? element : root),
            {
                get fallbacks() {
                    return latest.current.options.fallbacks;
                },
                get preventScroll() {
                    return latest.current.options.preventScroll;
                },
                signal,
            }
        );
        return () => {
            root = rootOf(element);
        };
    }, []);
    return useLiveRef(attachPart)[0];
};
