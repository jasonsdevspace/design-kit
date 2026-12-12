'use client';

import { type RefCallback, useCallback, useRef, useState } from 'react';

import type { FocusTarget } from './focus.js';
import { useLiveRef } from './hook-ref.js';
import { keepFocus, type KeptFocusOptions } from './kept.js';
import { moveFocusOut, placeOf } from './request.js';

/*
 * The hook over `keepFocus`, apart from the others, so only a page that keeps focus in a part sends
 * its code.
 */

/**
 * A ref for a part of the page whose focused control a later change may take away, such as results
 * an answer redraws, which moves focus to the target, as `keepFocus` does. The target and the
 * options are read as the control goes, so a function written inline on every render is never set
 * again. The part is taken down as the component unmounts, and focus inside it then goes to the
 * same places by `moveFocusOut`, unless the part is attached again first.
 */
export const useKeptFocus = <Part extends HTMLElement>(
    target: FocusTarget,
    options: Omit<KeptFocusOptions, 'signal'> = {}
): RefCallback<Part> => {
    // Written as the hook renders, so a part React takes away in the render that changes its
    // target finds the new one as its ref is let go, which comes before any effect of that render.
    const latest = useRef({ target, options });
    latest.current = { target, options };
    // The request made as each part last went, called off as that part is attached again, as
    // `StrictMode` lets a part go and takes it back at once.
    const [outs] = useState(() => new WeakMap<Element, () => void>());
    const attachPart = useCallback(
        (element: Part, signal: AbortSignal) => {
            outs.get(element)?.();
            outs.delete(element);
            keepFocus(element, () => placeOf(latest.current.target, element), {
                get fallbacks() {
                    return latest.current.options.fallbacks;
                },
                get preventScroll() {
                    return latest.current.options.preventScroll;
                },
                signal,
            });
            // React lets the ref go while the part is still on the page, before it takes it away.
            return () => {
                const { target: place, options: given } = latest.current;
                outs.set(element, moveFocusOut(element, place, given));
            };
        },
        [outs]
    );
    return useLiveRef(attachPart)[0];
};
