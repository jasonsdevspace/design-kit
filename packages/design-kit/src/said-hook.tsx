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
 * Says `words` on the line of the nearest `StatusProvider` each time they change, such as a count
 * of results, and nothing while they are empty. The same words twice in a row are said once, so
 * words said again for each press go through `useStatus`. It throws with no provider above it.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#status-line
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
