'use client';

import { type RefCallback, useCallback, useEffect, useRef } from 'react';

import { useLiveRef } from './hook-ref.js';
import { attachProgress, type ProgressOptions } from './progress.js';
import { useSpeaker } from './status-hooks.js';

/*
 * The hook that says a progress bar's steps, apart from the others, so only a page with one sends
 * its code.
 */

/**
 * Returns a ref for a `progress` element, and says how far it has come at each quarter, or at the
 * `steps` given, and once at the end, or `done` in its place. The words go to the nearest
 * `StatusProvider`, or to `say` where the page gives one, and it throws with neither.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#progress
 */
export const useProgress = (
    options: Pick<ProgressOptions, 'say' | 'steps' | 'done'> = {}
): RefCallback<HTMLProgressElement> => {
    const say = useSpeaker('useProgress', options.say);
    const { steps, done } = options;
    const given = useRef({ steps, done });
    const optionsFor = useCallback(
        (next: { steps: number | undefined; done: string | undefined }): ProgressOptions => ({
            ...next,
            say,
        }),
        [say]
    );
    const attachOne = useCallback(
        (progress: HTMLProgressElement, signal: AbortSignal) => {
            attachProgress(progress, { ...optionsFor(given.current), signal });
            return undefined;
        },
        [optionsFor]
    );
    const [ref, bars] = useLiveRef(attachOne);
    // Every bar attached now takes the new steps or words, so one ref on two bars keeps both, each
    // with its own signal, so the options are this hook's where another hook shares the bar.
    useEffect(() => {
        if (given.current.steps === steps && given.current.done === done) return;
        given.current = { steps, done };
        for (const [bar, { signal }] of bars)
            attachProgress(bar, { ...optionsFor(given.current), signal });
    }, [steps, done, optionsFor, bars]);
    return ref;
};
