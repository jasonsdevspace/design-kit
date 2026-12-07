'use client';

import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { type Part, unsay } from './line.js';
import type { SayOptions } from './status.js';
import { Speaker } from './status-hooks.js';
/*
 * The hook that says a line worked out from a page's state, apart from the others, so only a page
 * that keeps one sends its code.
 */

/**
 * Says the words given on the status line of the nearest `StatusProvider`, as a part of the hook's
 * own, each time they change, and nothing for empty words. Its words, on the line or still waiting
 * to settle or to be put on it, are dropped once the words change or empty, or the component
 * unmounts. The same words twice in a row are said once, so words a page must say again for each
 * event are said from the event through `useStatus`. The options are read as the words change, so a
 * page may write them inline, and a change to an option alone says nothing. With no provider above
 * it, it throws, since its words would reach no one.
 */
export const useSaid = (words: string, options: SayOptions = {}): void => {
    const speak = useContext(Speaker);
    const [part] = useState<Part>({});
    if (!speak) throw new Error('useSaid needs a StatusProvider above it');
    const how = useRef(options);
    useLayoutEffect(() => {
        how.current = options;
    });
    useEffect(() => {
        if (words === '') return;
        const { settle, polite } = how.current;
        speak(part, words, { settle, polite });
        // The words leave the line and every wait as they change or the part unmounts, so a count
        // the visitor has moved past holds nothing up and is never said.
        return () => {
            const line = speak(part, null);
            if (line) unsay(line, part);
        };
    }, [speak, part, words]);
};
