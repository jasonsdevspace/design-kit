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
 * again. The part is taken down as the component unmounts, and a part that goes with focus inside
 * it still sends focus to the first place that outlives it.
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
        // Read while the part is on the page, so a part moved into a widget's shadow root finds the
        // widget's own places, and kept once it goes, so one that unmounts from a shadow root still
        // finds the widget's own places first.
        let root = rootOf(element);
        const near = () => (element.isConnected ? (root = rootOf(element)) : root);
        keepFocus(element, () => placeOf(latest.current.target, near()), {
            get fallbacks() {
                return latest.current.options.fallbacks;
            },
            get preventScroll() {
                return latest.current.options.preventScroll;
            },
            signal,
        });
        return undefined;
    }, []);
    return useLiveRef(attachPart)[0];
};
