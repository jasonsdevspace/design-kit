'use client';

import { type ComponentPropsWithRef } from 'react';

import { useCommit } from './commit-hook.js';
import { FieldError, FieldHint, type FieldParts, Labeled, measured, useControl } from './fields.js';
import { spaced } from './react-parts.js';

/*
 * The slider field, the native range input with its value in words under its label. It is a
 * client component, the first field with one, since the setting a page applies once the visitor
 * lets go comes by the native `change` event, which React's `onChange` does not give, so the field
 * listens for it on the input itself, through a hook of its own.
 */

/** What a slider adds to a field's props. */
type SliderOwn = {
    /**
     * The value in words, such as "High", drawn under the label and given as the input's value
     * text, so a screen reader says the same words at each step. The page writes it from the
     * value.
     */
    readonly words: string;
    /**
     * Called with the value once a drag lets go and at each press of a key, from the native
     * `change` event, where the page applies the setting. `onChange` still comes at every step.
     */
    readonly onCommit?: ((value: number) => void) | undefined;
};

/**
 * The props of `SliderField`: a field's label, hint and error, the value in words, what is called
 * once the visitor lets go, and every prop of an `<input>` but its type, its `ref` among them.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#slider
 */
export type SliderFieldProps = FieldParts &
    SliderOwn &
    Omit<
        ComponentPropsWithRef<'input'>,
        'style' | 'id' | 'type' | 'aria-invalid' | 'aria-valuetext' | 'children'
    >;

/**
 * A slider with its label, its value in words under the label, and a hint and an error where
 * given. The words stay outside the label, so the slider's name holds still as the value moves.
 * Every other prop goes to the input.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#slider
 */
export const SliderField = (props: SliderFieldProps) => {
    const { words, onCommit, className, ref, ...parts } = props;
    const { native, field } = useControl(parts);
    const both = useCommit(onCommit, ref);
    return (
        <div className={spaced('dk-field', measured(parts.measure))}>
            <label className="dk-field-label" htmlFor={field.id} id={`${field.id}-label`}>
                <Labeled parts={parts} />
            </label>
            <output
                className="dk-slider-words"
                htmlFor={field.id}
                id={`${field.id}-words`}
                aria-live="off"
            >
                {words}
            </output>
            <FieldHint parts={parts} field={field} />
            <FieldError parts={parts} field={field} />
            <input
                className={spaced('dk-slider', className)}
                {...native}
                {...field.wired}
                type="range"
                ref={both}
                aria-valuetext={words}
            />
        </div>
    );
};
