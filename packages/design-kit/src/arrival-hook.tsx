'use client';

import { type RefCallback, useCallback, useEffect, useRef } from 'react';

import { focusOnArrival, pressedNear } from './arrival.js';
import { hearClosed, isBlank } from './focus.js';
import { useLiveRef } from './hook-ref.js';
import { hearIn } from './presses.js';
import { focusWas } from './request.js';

/*
 * The hook that moves focus as a view arrives, by `focusOnArrival`. It is the one hook that reads
 * the presses, so a page that imports it starts their listeners as it loads, and one that loads its
 * arrival views in a later chunk imports the `./arrival-presses` entry in its first, so the press
 * that brings them is heard.
 */

/**
 * What tells one arrival of a view from the next, such as a round's number, compared by value.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#focus-on-arrival
 */
export type ArrivalKey = string | number | boolean | null | undefined;

/**
 * Returns a ref for a view's heading, which takes focus when a visitor's press or submit draws the
 * view or changes `key`, such as the round on screen. Change the key on a press, never as a visitor
 * chooses in a list or a set of radios, which would move them as they choose. The page's first draw
 * moves nothing, and a visitor who has moved focus since stays where they are.
 *
 * A press made before this module loads is not heard, so a page that loads its views in a later
 * chunk imports `@jasonsdevspace/design-kit/arrival-presses` in its first.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#focus-on-arrival
 */
export const useArrivalFocus = <Heading extends HTMLElement>(
    key: ArrivalKey
): RefCallback<Heading> => {
    const heading = useRef<Heading | null>(null);
    const seen = useRef<{ readonly key: ArrivalKey; readonly first: boolean } | null>(null);
    // Where focus was as the change began, read as the view draws, before anything in it can take
    // focus, so a field the view focuses itself is not taken for the visitor's own place. Read
    // into each shadow root and each frame of the page's own origin that holds it, as the request
    // compares it when it lands, so a press inside one is not taken for focus the visitor moved. As
    // the view first draws its heading is not there yet, so the read goes through the control the
    // press that brings it was made on, inside a closed shadow root the kit hears too.
    const from = useRef<Element | null>(null);
    if (
        (seen.current === null || !Object.is(seen.current.key, key)) &&
        typeof document !== 'undefined'
    ) {
        // Focus on nothing, a frame's body among it, with the control pressed still on the page, as
        // Safari leaves it after a press, is read as on that control, so a view drawn in its place
        // takes focus at any delay.
        const near = pressedNear();
        const was = focusWas(undefined, heading.current ?? near).from;
        from.current = (!was || isBlank(was)) && near?.isConnected ? near : was;
    }
    // Asks once for each key, since the effect runs again only when the key changes: as the view
    // first draws, and as its key changes, which answers a press, Back or Forward, each by whether
    // that press still stands. The request is called off as the effect is cleaned up, so React's
    // second run in development asks again and a view gone before its frame moves nothing.
    useEffect(() => {
        // Run again with the same key, as React runs a new effect twice in development, a first
        // draw is still one.
        const first =
            seen.current === null || (seen.current.first && Object.is(seen.current.key, key));
        seen.current = { key, first };
        // A key that changes joins the views a press draws, so the first in the page still takes
        // focus, and the press goes on to where focus landed, so only a view drawn in that place
        // takes it again.
        return focusOnArrival(() => heading.current, { from: from.current, changed: !first });
    }, [key]);
    const attachHeading = useCallback((element: Heading) => {
        // A closed shadow root the heading sits in is heard from here on, so a press inside it is
        // noted with the control it was made on, and the frame it sits in while it is drawn.
        hearClosed(element);
        const unhear = hearIn(element);
        heading.current = element;
        // Only an element that cannot take focus by itself, such as a heading or a link with no
        // address, so a button, a link or a field keeps its place in the Tab order.
        const takes = element.tabIndex >= 0 && !element.matches('a:not([href]), area:not([href])');
        if (!element.hasAttribute('tabindex') && !takes) element.tabIndex = -1;
        return () => {
            unhear();
            if (heading.current === element) heading.current = null;
        };
    }, []);
    return useLiveRef(attachHeading)[0];
};
