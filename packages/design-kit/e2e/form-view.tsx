import type { ReactNode, Ref } from 'react';

import { Button, CheckboxField, ChoiceField, InputField } from '../src/react.js';

/*
 * The forms form.spec.tsx scrolls to an edge of the screen and refuses, drawn once as static markup
 * for `attachForm` and once by React for `useFormRefusal`: a text field, a lone checkbox and a set
 * of radios, each required and alone in a form of its own, so each refusal lands on it, with room
 * around every form that is taller than the screen.
 */

type FieldProps = { readonly error?: string | undefined };

/** Each form's id, the name of its button and the field it holds. */
export const FORMS: readonly {
    readonly id: string;
    readonly save: string;
    readonly Field: (props: FieldProps) => ReactNode;
}[] = [
    {
        id: 'title-form',
        save: 'Save title',
        Field: ({ error }) => (
            <InputField
                id="title"
                name="title"
                label="Title"
                hint="As it reads on the cover."
                required
                error={error}
            />
        ),
    },
    {
        id: 'terms-form',
        save: 'Save terms',
        Field: ({ error }) => (
            <CheckboxField
                id="terms"
                name="terms"
                label="I agree to the rules"
                required
                error={error}
            />
        ),
    },
    {
        id: 'size-form',
        save: 'Save size',
        Field: ({ error }) => (
            <ChoiceField
                id="size"
                name="size"
                label="Size"
                hint="The size of the table."
                error={error}
                choices={[
                    { value: 'small', label: 'Small', required: true },
                    { value: 'large', label: 'Large', required: true },
                ]}
            />
        ),
    },
];

/** One form with its field and its button, and room after it. */
export const OneForm = ({
    id,
    save,
    Field,
    form,
    error,
}: (typeof FORMS)[number] & FieldProps & { readonly form?: Ref<HTMLFormElement> | undefined }) => (
    <>
        <form id={id} ref={form}>
            <Field error={error} />
            <Button type="submit">{save}</Button>
        </form>
        <div className="room" />
    </>
);
