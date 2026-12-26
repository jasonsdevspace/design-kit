'use client';

import { useCallback } from 'react';

import { useAfterCommit } from './after-commit.js';
import { isDrawn } from './find.js';
import type { FocusTarget, MoveFocusOptions } from './focus.js';
import { byIdOutward, focusWas, moveFocus } from './request.js';

/*
 * The hook that moves focus once the change that asks is drawn. It makes its request after a commit
 * by the module it shares with the form's refusal, so a page that moves focus and refuses no form
 * sends no form code, and it never reads the presses, so a page that moves focus only after a
 * change adds none of their listeners.
 */

/**
 * Moves focus to `target` once the change that asked for it is drawn, as `moveFocus` does, and
 * returns a function that calls the request off.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#moving-focus-in-react
 */
export type FocusAfterDraw = (target: FocusTarget, options?: MoveFocusOptions) => () => void;

/**
 * Returns a function, the same across renders, that moves focus to a control once the render that
 * draws it commits, with fallbacks where it is gone. Call it in a handler, after an await in it
 * too, or in an effect with dependencies, never as the component renders, since asking renders it
 * again. The last request asked wins, and a visitor who has moved focus since stays where they are.
 * Unmounting calls no request off, so a row that is removed can send focus to the next.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#moving-focus-in-react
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
            // in each root around it.
            const near = page ?? from;
            const within = (place: FocusTarget): FocusTarget =>
                typeof place === 'string' ? () => byIdOutward(near, place) : place;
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
              ? target()
              : target;
    return place instanceof Element && place.isConnected && isDrawn(place);
};
