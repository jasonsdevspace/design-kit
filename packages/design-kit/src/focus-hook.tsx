'use client';

import { useCallback } from 'react';

import { useAfterCommit } from './after-commit.js';
import { rootOf } from './find.js';
import type { FocusTarget, MoveFocusOptions } from './focus.js';
import { byIdOutward, focusWas, moveFocus } from './request.js';

/*
 * The hook that moves focus once the change that asks is drawn. It makes its request after a commit
 * by the module it shares with the form's refusal, so a page that moves focus and refuses no form
 * sends no form code, and it never reads the presses, so a page that moves focus only after a
 * change adds none of their listeners.
 */

/** Moves focus to a control once the change that asked for it is drawn, as `moveFocus` does. */
export type FocusAfterDraw = (target: FocusTarget, options?: MoveFocusOptions) => () => void;

/**
 * The function that moves focus to a control once the change asking for it is drawn, the same
 * across renders, by `moveFocus`: to an element or an id, with fallbacks where it is gone, and
 * never from where a visitor has moved focus, read as focus stood when it was asked, inside a
 * shadow root too. It is called in the press or key handler that makes the change, after an await
 * in it too, or in an effect with dependencies once a change React draws later is drawn, never as
 * the component renders nor in an effect that runs on every render, since asking renders the
 * component again. A change made in a transition is asked for inside the same `startTransition`, so
 * the request waits for the render that draws it. A change drawn in another React root is not
 * waited for. Each call is a new request that takes the place of one not yet landed, so the last
 * asked for wins, and returns what calls that request off, which is all that does: nothing at
 * unmount calls a request off. One still waiting when the component unmounts, or when an `Activity`
 * hides it, is made then, with where focus was read as it was asked, so a row that asks for focus
 * on the next one as it is removed moves focus there, after an await, from a timer or in a
 * transition too, and `moveFocus` lands it only where focus is still there or has fallen to the
 * page's body. A request in a transition an urgent update overtook lands before the transition
 * draws, so it goes to its fallbacks where the transition draws its target. One asked after the
 * component has gone, as a panel that closes and then asks after an await, waits a frame and is
 * made late, taking focus only from the page's body, whatever `from` it was given, and only where
 * its target is in sight, so one whose target an `Activity` hides with the component is held until
 * it shows. A late request still finds an id, its target's or a fallback's, in the root where focus
 * was as it was asked, or where the `from` it was given is, then in each root around it out to the
 * page, and hands a function that same root. Focus has most often fallen to the page's body by then, so a widget drawn inside a shadow
 * root passes `from`, an element still in that root, to find its own control, and with no `from` an
 * id is found there only while focus is still in that root. `preventScroll` passes to `moveFocus`,
 * early or late.
 */
export const useFocusAfterDraw = (): FocusAfterDraw => {
    const afterCommit = useAfterCommit(true);
    return useCallback<FocusAfterDraw>(
        (target, options) => {
            // Read through the target where it is an element, the one target that is an object,
            // into a closed root it sits in.
            const { from, page } = focusWas(
                options?.from,
                typeof target === 'object' ? target : null
            );
            // Where focus was as the page sees it, read as the request is asked, since a late request
            // is made with no place focus was, which is where `moveFocus` would look for an id. An
            // id is looked for from there by the same walk `moveFocus` takes, in that root and then
            // in each root around it, and a function is handed that root.
            const near = page ?? from;
            const within = (place: FocusTarget): FocusTarget =>
                typeof place === 'string'
                    ? () => byIdOutward(near, place)
                    : typeof place === 'function'
                      ? () => place(rootOf(near))
                      : place;
            // No signal tied to the component goes with the request, since the unmount that makes
            // a request still waiting would abort it too, so it is called off only by what
            // moveFocus returns.
            return afterCommit((late) => {
                if (!late) return moveFocus(target, { ...options, from });
                const found = within(target);
                return inSight(found)
                    ? moveFocus(found, {
                          ...options,
                          fallbacks: options?.fallbacks?.map(within),
                          from: null,
                      })
                    : null;
            });
        },
        [afterCommit]
    );
};

/**
 * Whether a request's target is drawn and in sight now, as `moveFocus` finds it, so a late request
 * waits for a target an Activity hides rather than going to the fallbacks.
 */
const inSight = (target: FocusTarget): boolean => {
    const place =
        typeof target === 'string'
            ? byIdOutward(null, target)
            : typeof target === 'function'
              ? target(document)
              : target;
    return place instanceof Element && place.isConnected && place.checkVisibility();
};
