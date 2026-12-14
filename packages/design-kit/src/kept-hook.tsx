'use client';

import { type RefCallback, useCallback, useEffect, useLayoutEffect, useRef } from 'react';

import type { FocusTarget } from './focus.js';
import { type Held, useLiveRef } from './hook-ref.js';
import { type HeldOptions, keepFocus, type KeptFocusOptions, letGo } from './kept.js';

/*
 * The hook over `keepFocus`, apart from the others, so only a page that keeps focus in a part sends
 * its code.
 */

/**
 * A ref for a part of the page whose focused control a later change may take away, such as results
 * an answer redraws, which moves focus to the target, as `keepFocus` does. The target and the
 * options are read as focus lands, from the last render React committed, so a function written
 * inline on every render is never set again. As the component unmounts with focus inside the part,
 * or a Suspense boundary or a hidden `Activity` hides it, focus goes to the first place that
 * outlives the part, its target and fallbacks, then those of each watched part around it, then the
 * homes. The part is taken down as the component unmounts.
 */
export const useKeptFocus = <Part extends HTMLElement>(
    target: FocusTarget,
    options: Omit<KeptFocusOptions, 'signal'> = {}
): RefCallback<Part> => {
    const latest = useRef({ target, options });
    useEffect(() => {
        latest.current = { target, options };
    });
    // The elements attached now, which the ref cleanup reads a microtask later to tell whether the
    // element was attached again.
    const attached = useRef<ReadonlyMap<Part, Held>>(undefined);
    const attachPart = useCallback((element: Part, signal: AbortSignal) => {
        // The landing reads the target and options through `read`, from the last committed
        // render, while the hook is the newest holder of the part.
        const options: HeldOptions = { signal, read: () => latest.current };
        keepFocus(element, null, options);
        return () => {
            letGo(element, () => attached.current?.has(element) ?? false);
        };
    }, []);
    const [ref, elements] = useLiveRef(attachPart);
    useLayoutEffect(() => {
        attached.current = elements;
    }, [elements]);
    return ref;
};
