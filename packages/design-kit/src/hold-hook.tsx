'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

import { PUT_IN_AFTER } from './put-in.js';

/*
 * The hold a live callout mounted with its words keeps, so its region is in the page empty before
 * its words are put in, which is when a screen reader reads them. Only the live callout reaches
 * this module, and no entry of the package exports it, so a page never reaches it.
 */

/** Hears nothing, since whether React renders on a server or hydrates never changes in a render. */
const listen = () => () => undefined;

/**
 * Whether a live callout holds its words back, given whether it was given any. One mounted on the
 * client with words holds them for the put-in wait from the commit that draws it empty. One the
 * server drew, or that hydrates over the server's markup, starts with its words, since it was on
 * the page when it loaded, and so does one mounted empty, whose words show as they are given. The
 * wait is read once, as the callout mounts, so words changed during it never start it again, and
 * an unmount during it sets nothing.
 */
export const useHeld = (words: boolean): boolean => {
    const server = useSyncExternalStore(
        listen,
        () => false,
        () => true
    );
    const [held, setHeld] = useState(() => !server && words);
    useEffect(() => {
        if (!held) return;
        const timer = window.setTimeout(() => {
            setHeld(false);
        }, PUT_IN_AFTER);
        return () => {
            window.clearTimeout(timer);
        };
    }, [held]);
    return held;
};
