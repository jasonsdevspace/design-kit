'use client';

import { type RefCallback, useCallback, useEffect, useRef } from 'react';

import type { FocusTarget } from './focus.js';
import { useLiveRef } from './hook-ref.js';
import { type HeldOptions, holdKept, keepFocus, type KeptFocusOptions, letGo } from './kept.js';

/*
 * The hook over `keepFocus`, apart from the others, so only a page that keeps focus in a part sends
 * its code.
 */

/**
 * A ref for a part of the page whose focused control a later change may take away, such as results
 * an answer redraws, which moves focus to the target, as `keepFocus` does. The target and the
 * options are read as focus lands, from the last render React committed, so a function written
 * inline on every render is never set again. As the component unmounts with focus inside the part,
 * or a Suspense boundary or a hidden `Activity` hides it, focus goes to the first of those places,
 * then those of each watched part around it, that outlives the part. The part is taken down as the
 * component unmounts.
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
        // The landing reads the target and options through `read`, from the last committed
        // render, while the hook is the newest holder of the part.
        const options: HeldOptions = { signal, read: () => latest.current };
        keepFocus(element, null, options);
        holdKept(element);
        return () => {
            letGo(element);
        };
    }, []);
    return useLiveRef(attachPart)[0];
};
