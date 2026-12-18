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

/** What a view's arrival is told apart by, compared by value, such as a round's number. */
export type ArrivalKey = string | number | boolean | null | undefined;

/**
 * A ref for what a view's arrival focuses, such as its heading, which takes focus when a visitor's
 * press or submit brings the view, so a screen reader says where they are: when the key given
 * changes, such as the round on screen, and when a view is drawn by a press, as a tab bar's view
 * is, by `focusOnArrival`. In a browser with the Navigation API, a key that changes as Back or
 * Forward goes to another entry of the page takes focus too, while a view they draw for the first
 * time does not. It never moves focus as the page first draws, nor as a visitor moves along a row
 * of tabs with the arrow keys or Tabs past, nor from focus the view placed itself as it drew, as a
 * field with autofocus does, nor from where a visitor or a script has moved it since the press, nor
 * for a key a poll or a timer changes more than five seconds after the press, unless focus fell to
 * the body as the view's own drawing removed the control pressed, or after the visitor's next
 * input, and a view gone in the frame it arrived in moves nothing. The key is a string, a number
 * or a boolean, compared by value, so a key drawn again with the same value moves nothing. A
 * heading, or any element that cannot take focus by itself, takes a tabindex of -1 where it has
 * none, so it can take focus at all, and a button, a link or a field keeps its place in the Tab
 * order. The key changes on a visitor's press or submit, never as they choose in a list or a set of
 * radios, which would move them as they choose. Inside a closed shadow root that design-kit has
 * read focus in, a view a press there draws for the first time reads where focus was through the
 * control pressed.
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
