'use client';

import { type RefCallback, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { useAfterCommit } from './after-commit.js';
import { attachForm, type FormOptions, type Refuse } from './form.js';
import { useLiveRef } from './hook-ref.js';
import { focusWas } from './request.js';
import { useSpeaker } from './status-hooks.js';
import type { Failure } from './words.js';

/*
 * The hook that refuses a form's submit, apart from the others, so only a page that refuses a form
 * sends the form's code.
 */

/**
 * Returns a ref for a form and a function that refuses its submit. A submit whose fields fail the
 * browser's constraints is stopped and handed to `onInvalid`, which must be given and sets the
 * page's errors. Once they are drawn, focus moves to the summary or the first field in error, and
 * what is wrong is said. Clear those errors in the submit handler, which a failing submit never
 * reaches.
 *
 * Call the function in the submit handler for a check of the page's own, once it has set its
 * errors, and never as the component renders. It needs a `StatusProvider` above it or a `say`, and
 * throws with neither.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#a-refused-form
 */
export const useFormRefusal = <Form extends HTMLElement>(
    options: Pick<FormOptions, 'say' | 'summary' | 'errorWords' | 'onInvalid' | 'invalid'> &
        (
            | { readonly onInvalid: NonNullable<FormOptions['onInvalid']> }
            | { readonly invalid: NonNullable<FormOptions['invalid']> }
        )
): readonly [RefCallback<Form>, Refuse] => {
    const say = useSpeaker('useFormRefusal', options.say);
    // Read as a refusal lands, so options written inline on every render are never set again.
    const latest = useRef(options);
    useLayoutEffect(() => {
        latest.current = options;
    });
    // What refuses through each form attached now, the newest last, so one ref on two forms keeps
    // refusing through the one left as the other goes.
    const [refusers] = useState(() => new Map<Form, Refuse>());
    // A refusal still waiting as the form's component unmounts is called off, since the form it
    // would point at and speak for is leaving with it.
    const afterCommit = useAfterCommit(false);
    // Where focus was as the refusal was asked for, not as the render that draws the errors
    // commits, so a visitor who moved it since is not pulled back, read through the form it refuses
    // for, into a closed shadow root that form sits in.
    const refuseThrough = useCallback(
        (pick: () => Refuse | undefined, near: () => Form | undefined): Refuse =>
            (asked) => {
                const { from } = focusWas(asked?.from, near());
                return afterCommit(() => pick()?.({ from }) ?? (() => undefined));
            },
        [afterCommit]
    );
    // The page's own refusal goes through the newest form attached, and each form's own failed
    // submit through that form.
    const refuse = useMemo(
        () =>
            refuseThrough(
                () => [...refusers.values()].at(-1),
                () => [...refusers.keys()].at(-1)
            ),
        [refuseThrough, refusers]
    );
    const attachOne = useCallback(
        (form: Form, signal: AbortSignal) => {
            const handle = attachForm(form, {
                signal,
                say,
                summary: () => latest.current.summary?.() ?? null,
                // Read as each failure is put in words, so words written inline on every render are
                // never set again.
                errorWords: new Proxy(
                    {},
                    {
                        get: (_, failure) =>
                            typeof failure === 'string'
                                ? latest.current.errorWords?.[failure as Failure]
                                : undefined,
                    }
                ),
                // A refusal of its own, made once the errors the page sets are drawn.
                onInvalid: (failures, shown) => {
                    // Called on the options, which a callback written as a method reads through
                    // `this`. A form with neither still draws, since its page may refuse it alone.
                    const name = latest.current.onInvalid ? 'onInvalid' : 'invalid';
                    if (!latest.current[name]) throw new Error('useFormRefusal needs an onInvalid');
                    latest.current[name](failures, shown);
                    refuseThrough(
                        () => refusers.get(form),
                        () => form
                    )();
                },
            });
            refusers.set(form, handle);
            return () => {
                refusers.delete(form);
            };
        },
        [say, refuseThrough, refusers]
    );
    const [ref] = useLiveRef(attachOne);
    return [ref, refuse] as const;
};
