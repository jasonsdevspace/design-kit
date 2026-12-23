'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

import { PUT_IN_AFTER } from './put-in.js';

/*
 * The hold a live callout keeps where its region would arrive with its words, so the region is in
 * the page empty before its words are put in, which is when a screen reader reads them. Only the
 * callout reaches this module, and no entry of the package exports it, so a page never reaches it.
 */

/** Hears nothing, since whether React hydrates never changes while a callout renders. */
const listen = () => () => undefined;

/**
 * Whether a callout holds its words back, given whether it is live, whether it was given any, and
 * the words of its title and message read as text. It holds for the put-in wait from the commit
 * that draws its region empty where its words were not on screen before that commit: a live callout
 * React draws on the client with words, as it mounts, as a callout that drew nothing is given
 * `live` and words at once, or as a callout is given `live` with words other than those it showed.
 * That includes a callout in server markup React draws again on the client, after a mismatch or an
 * update that reaches its part of the page before it hydrates, while markup the server drew that
 * hydrates keeps its words, a part of the page streamed in late included. Giving `live` with the
 * words it shows, or changing it, changes only the role, taking it away ends a wait, and one
 * without `live` never waits. Words changed during the wait never start it again, and an unmount
 * during it sets nothing.
 */
export const useHeld = (live: boolean, words: boolean, text: string): boolean => {
    const arriving = live && words;
    // The server's answer while React hydrates, and the client's otherwise. The client's differs
    // only where a message would arrive with its words, so a callout with nothing to hold renders
    // once as it hydrates.
    const hydrating = useSyncExternalStore(
        listen,
        () => !arriving,
        () => true
    );
    const drawn = live || words;
    const [state, setState] = useState(() => ({
        live,
        drawn,
        text,
        held: arriving && !hydrating,
    }));
    if (state.live !== live || state.drawn !== drawn || state.text !== text) {
        // Words not on screen before: nothing drawn, or words shown without `live` that differ.
        const unseen = !state.drawn || (!state.live && state.text !== text);
        setState({
            live,
            drawn,
            text,
            held: live && (state.held || (arriving && !hydrating && unseen)),
        });
    }
    const { held } = state;
    useEffect(() => {
        if (!held) return;
        const timer = window.setTimeout(() => {
            setState((now) => ({ ...now, held: false }));
        }, PUT_IN_AFTER);
        return () => {
            window.clearTimeout(timer);
        };
    }, [held]);
    return held;
};
