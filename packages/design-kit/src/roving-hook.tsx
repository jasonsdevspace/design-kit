'use client';

import { type RefCallback, useCallback, useEffect, useRef } from 'react';

import { useLiveRef } from './hook-ref.js';
import { attachRoving, type RovingOptions } from './roving.js';

/*
 * The hook for a group of cells the arrow keys move through, apart from the others, so only a page
 * with such a group sends its code.
 */

/**
 * Returns a ref for a group of cells, such as a row of tabs or a grid of buttons, which gives the
 * group one stop for the Tab key and moves focus among its cells with the arrow keys, Home and End.
 * It chooses nothing, so a page chooses a tab in `onMove`, and on a click itself. The options may
 * be written inline.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#tabs
 */
export const useRoving = <Group extends HTMLElement>(
    options: Omit<RovingOptions, 'signal'> = {}
): RefCallback<Group> => {
    // Read as the keys land, so functions written inline on every render are never set again.
    const latest = useRef(options);
    useEffect(() => {
        latest.current = options;
    });
    const wired = useCallback(
        (): RovingOptions => ({
            orientation: latest.current.orientation,
            current: latest.current.current ? () => latest.current.current?.() ?? null : undefined,
            onMove: (cell) => {
                latest.current.onMove?.(cell);
            },
        }),
        []
    );
    const { orientation } = options;
    const names = options.current !== undefined;
    // What the group was last attached with, so it is attached again only when that changes.
    const shape = useRef<string | null>(null);
    const attachOne = useCallback(
        (element: Group, signal: AbortSignal) => {
            const now = latest.current;
            shape.current = `${now.orientation ?? ''}|${String(now.current !== undefined)}`;
            attachRoving(element, { ...wired(), signal });
            return undefined;
        },
        [wired]
    );
    const [ref, groups] = useLiveRef(attachOne);
    // Every group attached now takes the new options, so one ref on two groups keeps both. Each is
    // attached with its own signal, so the options are this hook's where another hook shares the
    // group.
    useEffect(() => {
        const now = `${orientation ?? ''}|${String(names)}`;
        if (groups.size === 0 || shape.current === now) return;
        shape.current = now;
        for (const [group, { signal }] of groups) attachRoving(group, { ...wired(), signal });
    }, [orientation, names, wired, groups]);
    return ref;
};
