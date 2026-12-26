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
 * Returns a ref for a part of the page whose focused control a later change may take away, such as
 * results an answer redraws, and moves focus to `target` when it does. As the part itself goes,
 * focus goes to the first place that outlives it, so name a fallback outside the part. `target` and
 * the options may be written inline.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#when-a-later-change-takes-the-control-away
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
