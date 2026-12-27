import type { ComponentPropsWithRef, ReactNode } from 'react';

import { type CalloutProps, titleOf, wordOf } from './callout.js';
import { breakable, filled, spaced } from './react-parts.js';

/*
 * The error summary of a refused form, a danger callout that lists each field in error with a link
 * to it. It is markup alone. `useFormRefusal` moves focus to its heading and follows its links,
 * told by the class `dk-error-summary`.
 */

/**
 * A field an error summary lists, as `onInvalid` hands each, or as a page writes one for a check of
 * its own, with the field's id in place of the field.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#an-error-summary
 */
export type SummaryError = {
    /** The field in error, or its id. */
    readonly field: Element | string;
    /** The control that fails, whose id the line links to where the field has none. */
    readonly control?: Element | undefined;
    /** The field's label, read before the words, since several fields can share an error. */
    readonly name?: string | undefined;
    /** What is wrong, as the field shows it. */
    readonly words: string;
};

/**
 * The props of `ErrorSummary`, beside a `<div>`'s own, its `ref` among them, which the form's
 * `summary` gives. Its `title` is drawn, and is not the attribute.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#an-error-summary
 */
export type ErrorSummaryProps = Omit<
    ComponentPropsWithRef<'div'>,
    | 'style'
    | 'role'
    | 'title'
    | 'children'
    | 'dangerouslySetInnerHTML'
    | 'aria-live'
    | 'aria-atomic'
    | 'aria-relevant'
> & {
    /** Every field in error, the second list `onInvalid` is handed. */
    readonly errors: readonly SummaryError[];
    /** The heading's words, how many fields need attention unless given. */
    readonly title?: ReactNode;
    /** The heading's level, 2 unless given. */
    readonly headingLevel?: CalloutProps['headingLevel'];
};

/** A line of the summary, a link to its field, or its words alone where neither the field nor its control has an id. */
const lineOf = ({ field, control, name, words }: SummaryError) => {
    const id = typeof field === 'string' ? field : field.id || control?.id;
    const line = breakable([name, words].filter(Boolean).join(': '));
    return id ? <a href={`#${id}`}>{line}</a> : line;
};

/**
 * Lists the fields a refused form has in error, first inside the form, and draws nothing under two,
 * where focus goes to the field itself. Hand its `ref` to `useFormRefusal` as `summary`, which
 * moves focus to its heading and follows each line to its field.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#an-error-summary
 */
export const ErrorSummary = ({
    errors,
    title,
    headingLevel = 2,
    className,
    ...native
}: ErrorSummaryProps) => {
    if (errors.length < 2) return null;
    const Title = titleOf(headingLevel);
    return (
        // The page's own props first and design-kit's after, as a callout's are.
        <div
            {...native}
            role={undefined}
            style={undefined}
            dangerouslySetInnerHTML={undefined}
            aria-live={undefined}
            aria-atomic={undefined}
            aria-relevant={undefined}
            className={spaced('dk-callout dk-callout-danger dk-error-summary', className)}
        >
            <div className="dk-callout-body">
                <Title className="dk-callout-title" tabIndex={-1}>
                    {wordOf('Error:')}
                    {filled(title) ? title : `${String(errors.length)} fields need attention`}
                </Title>
                {/* Safari drops the list from its tree where the bullets are off, without the role. */}
                <ul className="dk-stack dk-stack-pair" role="list">
                    {errors.map((error, at) => (
                        <li key={at}>{lineOf(error)}</li>
                    ))}
                </ul>
            </div>
        </div>
    );
};
