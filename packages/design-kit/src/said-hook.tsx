'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';

import type { SayOptions } from './status.js';
import { useSpeaker } from './status-hooks.js';

/*
 * The hook that says a line worked out from a page's state, apart from the others, so only a page
 * that keeps one sends its code.
 */

/**
 * Says the words given on the status line of the nearest `StatusProvider`, as a part of the hook's
 * own, each time they change, and nothing for empty words. Words still waiting to settle or to be
 * put on the line are dropped once the words change or empty, or the component unmounts. The same
 * words twice in a row are said once, so words a page must say again for each event are said from
 * the event through `useStatus`. The options are read as the words change, so a page may write them
 * inline, and a change to an option alone says nothing. With no provider above it, it throws, since
 * its words would reach no one.
 */
export const useSaid = (words: string, options: SayOptions = {}): void => {
    const say = useSpeaker('useSaid', undefined, false);
    const how = useRef(options);
    useLayoutEffect(() => {
        how.current = options;
    });
    useEffect(() => {
        if (words === '') return;
        let live = true;
        const { settle, polite } = how.current;
        say(() => (live ? words : null), { settle, polite });
        return () => {
            live = false;
        };
    }, [say, words]);
};
