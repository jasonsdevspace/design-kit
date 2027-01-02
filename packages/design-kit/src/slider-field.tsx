'use client';

import { type ComponentPropsWithRef } from 'react';

import { useCommit } from './commit-hook.js';
import { FieldError, FieldHint, type FieldParts, Labeled, measured, useControl } from './fields.js';
import { spaced } from './react-parts.js';

/*
 * The slider field, the native range input with its value in words straight above it. It is a
 * client component, the first field that is one, since a page applies its setting on the native
 * `change` event, once a drag lets go and at each press of a key, and React's `onChange` comes at
 * every step instead. So the field listens for `change` on the input itself, through a hook of
 * its own.
 */

/** What a slider adds to a field's props. */
type SliderOwn = {
    /**
     * The value in words, such as "High", drawn straight above the track and given as the
     * input's value text, so a screen reader says the same words at each step. The page writes it
     * from the value.
     */
    readonly words: string;
    /**
     * Called with the value once a drag lets go and at each press of a key, from the native
     * `change` event, where the page applies the setting. `onChange` still comes at every step.
     */
    readonly onCommit?: ((value: number) => void) | undefined;
    /**
     * Marks the field optional in words in its label. A slider always holds a value, and ARIA
     * gives a slider no `aria-required`, so it is never marked required.
     */
    readonly mark?: 'optional' | undefined;
};

/**
 * The props of `SliderField`: a field's label, hint and error, the value in words, what is called
 * once the visitor lets go, and every prop of an `<input>` but its type and its value text, its
 * `ref` among them.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#slider
 */
export type SliderFieldProps = Omit<FieldParts, 'mark'> &
    SliderOwn &
    Omit<
        ComponentPropsWithRef<'input'>,
        'style' | 'id' | 'type' | 'aria-invalid' | 'aria-valuetext' | 'children'
    >;

/**
 * A slider with its label, a hint and an error where given, and its value in words straight above
 * the track. The words stay outside the label, so the slider's name holds still as the value
 * moves. Every other prop goes to the input.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#slider
 */
export const SliderField = (props: SliderFieldProps) => {
    const { words, onCommit, className, ref, mark, ...rest } = props;
    // A page without types can pass a required mark, which would give the input aria-required,
    // so any mark but optional is dropped.
    const parts = { ...rest, mark: mark === 'optional' ? mark : undefined };
    const { native, field } = useControl(parts);
    const both = useCommit(onCommit, ref);
    return (
        <div className={spaced('dk-field', measured(parts.measure))}>
            <label className="dk-field-label" htmlFor={field.id} id={`${field.id}-label`}>
                <Labeled parts={parts} />
            </label>
            <FieldHint parts={parts} field={field} />
            <FieldError parts={parts} field={field} />
            <output
                className="dk-slider-words"
                htmlFor={field.id}
                id={`${field.id}-words`}
                aria-live="off"
            >
                {words}
            </output>
            <input
                className={spaced('dk-slider', className)}
                {...native}
                {...field.wired}
                type="range"
                ref={both}
                aria-valuetext={words || undefined}
            />
        </div>
    );
};
