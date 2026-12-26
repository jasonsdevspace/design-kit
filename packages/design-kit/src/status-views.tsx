import { type ReactNode, type Ref, useId } from 'react';

import { filled, spaced } from './react-parts.js';

/*
 * The markup the status line, the copy button and progress draw, which say what happens on the
 * page: the copy button beside the status line its copy is said on, and progress beside the line
 * its steps are said on. Each is a few elements with no parts of their own, so they share one
 * module.
 */

/**
 * The props of `CopyButton`.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#copy-button
 */
export type CopyButtonProps = {
    /** What the button copies, read after Copy, such as "install command". */
    readonly name: string;
    /** A page's class, after design-kit's. */
    readonly className?: string | undefined;
    /** The button drawn, for a page that hands it to its attach function. */
    readonly ref?: Ref<HTMLButtonElement> | undefined;
    /**
     * Whether it keeps its room, out of sight, until it is attached, so nothing around it moves as
     * it shows.
     */
    readonly waits?: boolean | undefined;
};

/**
 * A button that copies a block's text, named for what it copies by `name`. It stays hidden until
 * `attachCopyButton` from `@jasonsdevspace/design-kit/controls` attaches it, which an effect calls
 * with the button's `ref`, the block and a status line.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#copy-button
 */
export const CopyButton = ({ name, className, ref, waits }: CopyButtonProps) => (
    <button
        ref={ref}
        type="button"
        className={spaced('dk-button', 'dk-copy', className)}
        hidden
        data-waits={waits ? '' : undefined}
    >
        {/* The three words share one cell, so the button keeps the longest's width whichever shows. */}
        <span className="dk-copy-words">
            <span>Copy</span>
            <span aria-hidden="true">Copied</span>
            <span aria-hidden="true">Selected</span>
        </span>{' '}
        <span className="dk-visually-hidden">{name}</span>
    </button>
);

/**
 * The props of `StatusLine`.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#status-line
 */
export type StatusLineProps = {
    /** A page's class, after design-kit's. */
    readonly className?: string | undefined;
    /** The line drawn, for a page that hands it to `attachStatus` or a copy button's attach. */
    readonly ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * A line out of sight that a screen reader hears messages on without focus moving. Draw one for a
 * screen, from the start, since a line added as it speaks may go unheard. It says nothing by
 * itself, so hand its `ref` to `attachStatus`, or use `StatusProvider`, which draws and attaches
 * its own.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#status-line
 */
export const StatusLine = ({ className, ref }: StatusLineProps = {}) => (
    <div
        ref={ref}
        className={spaced('dk-visually-hidden', className)}
        role="log"
        aria-relevant="additions"
    />
);

/**
 * The props of `CopyStatus`, which are those of `StatusLine`.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#status-line
 */
export type CopyStatusProps = StatusLineProps;

/**
 * `StatusLine` under its older name, which still works.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#status-line
 */
export const CopyStatus = StatusLine;

/**
 * The props of `Progress`. A `value` needs `words` that say it, since the bar's track is too faint
 * to tell how much is left by color alone.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#progress
 */
export type ProgressProps = {
    /** What is progressing, such as "Importing products", which names the bar. */
    readonly label: ReactNode;
    /** The whole amount, 1 until a page gives another. */
    readonly max?: number | undefined;
    /** The bar's id, made with useId unless a page gives one, and what the words' id starts with. */
    readonly id?: string | undefined;
    /** A page's class, after design-kit's, on the field that holds the bar. */
    readonly className?: string | undefined;
    /** The bar drawn, for a page that hands it to `useProgress` or `attachProgress`. */
    readonly ref?: Ref<HTMLProgressElement> | undefined;
} & (
    | {
          /** How far it has come, out of `max`. */
          readonly value: number;
          /** Words that say the amount, such as "12 of 40", drawn under the bar. */
          readonly words: ReactNode;
      }
    | {
          /** Left out while the amount is not yet known, which draws an empty track. */
          readonly value?: undefined;
          readonly words?: ReactNode;
      }
);

/**
 * How far something with a known amount has come, such as an import: its label, a native `progress`
 * bar and the words that say the amount, which describe the bar. With no `value` it draws an empty
 * track. It says nothing as it changes, unless its `ref` is one from `useProgress`.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#progress
 */
export const Progress = ({ label, value, max, words, id, className, ref }: ProgressProps) => {
    const made = useId();
    const bar = id ?? made;
    const said = filled(words);
    return (
        <div className={spaced('dk-field', className)}>
            <label className="dk-field-label" htmlFor={bar}>
                {label}
            </label>
            <progress
                ref={ref}
                id={bar}
                className="dk-progress"
                value={value}
                max={max}
                aria-describedby={said ? `${bar}-words` : undefined}
            />
            {said ? (
                <p className="dk-field-hint" id={`${bar}-words`}>
                    {words}
                </p>
            ) : null}
        </div>
    );
};
