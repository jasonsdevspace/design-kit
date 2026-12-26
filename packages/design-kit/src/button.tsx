import { Children, type ComponentPropsWithRef, type ReactNode } from 'react';

import { spaced } from './react-parts.js';

/*
 * The button, in each of its kinds, which carries the busy words `attachBusy` says while what its
 * press started runs. A page that draws a button sends this module alone of the fields and the
 * other pieces.
 */

type NativeButton = Omit<
    ComponentPropsWithRef<'button'>,
    'style' | 'disabled' | 'aria-disabled' | 'aria-pressed' | 'aria-current'
>;

/** What a current button stands for, as `aria-current` names it, true for no kind in particular. */
type Current = boolean | 'page' | 'step' | 'location' | 'date' | 'time';

/**
 * The props of `Button`, beside a `<button>`'s own, its `ref` among them. The types refuse the
 * kinds that do not go together, such as an accent toggle or a large text button.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#buttons
 */
export type ButtonProps = NativeButton & {
    /** Off, but still in the tab order, so a keyboard keeps its place and finds out why. */
    readonly off?: boolean | undefined;
    /**
     * Busy while what its press started runs, such as a save, which stops presses at once and is
     * drawn once the wait is long enough to notice. A string is the words `useBusy` or `attachBusy`
     * says, "Saving." where it is true.
     */
    readonly busy?: boolean | string | undefined;
} & (
        | {
              /** The one action a view leads with, filled in the accent. */
              readonly accent?: boolean | undefined;
              readonly pressed?: undefined;
              readonly current?: undefined;
              readonly text?: false | undefined;
              readonly small?: undefined;
              readonly quiet?: undefined;
              /**
               * A thumb's target tall at every width, with wider inline padding and the body text
               * size.
               */
              readonly large?: boolean | undefined;
              /**
               * The larger target tall at every width, for what a screen is for, with `large` or
               * without.
               */
              readonly tall?: boolean | undefined;
              /**
               * A face that is an icon alone, with the button's name in words out of sight beside
               * it.
               */
              readonly icon?: boolean | undefined;
              /** As wide as its container, for the one action of a panel or a body. */
              readonly full?: boolean | undefined;
          }
        | {
              readonly accent?: false | undefined;
              /** Whether the toggle is on. False still marks it a toggle, undefined an action. */
              readonly pressed?: boolean | undefined;
              readonly current?: undefined;
              readonly text?: false | undefined;
              readonly small?: undefined;
              readonly quiet?: undefined;
              readonly large?: boolean | undefined;
              readonly tall?: boolean | undefined;
              readonly icon?: boolean | undefined;
              readonly full?: boolean | undefined;
          }
        | {
              readonly accent?: false | undefined;
              readonly pressed?: undefined;
              /**
               * The place the visitor is in, such as the open page among page numbers, written as
               * `aria-current`, true or the kind of place.
               */
              readonly current?: Current | undefined;
              readonly text?: false | undefined;
              readonly small?: undefined;
              readonly quiet?: undefined;
              readonly large?: boolean | undefined;
              readonly tall?: boolean | undefined;
              readonly icon?: boolean | undefined;
              readonly full?: boolean | undefined;
          }
        | {
              readonly accent?: false | undefined;
              readonly pressed?: undefined;
              readonly current?: Current | undefined;
              /**
               * Drawn as a link, with no edge and no inline padding, in the accent and underlined.
               */
              readonly text: true;
              /** At the small text size, for an action under a list such as Show more. */
              readonly small?: boolean | undefined;
              readonly quiet?: false | undefined;
              readonly large?: undefined;
              readonly tall?: undefined;
              readonly icon?: undefined;
              readonly full?: undefined;
          }
        | {
              readonly accent?: false | undefined;
              readonly pressed?: undefined;
              readonly current?: undefined;
              readonly text: true;
              /**
               * Muted with no underline, for a Close at a panel's corner. With no children it draws
               * a × named Close.
               */
              readonly quiet: true;
              readonly small?: undefined;
              readonly off?: false | undefined;
              readonly large?: undefined;
              readonly tall?: undefined;
              readonly icon?: undefined;
              readonly full?: undefined;
          }
    );

/** The words a busy button is said with, empty for the default, or nothing where it is not busy. */
const busyWords = (busy: ButtonProps['busy']): string | undefined =>
    busy === true ? '' : typeof busy === 'string' ? busy : undefined;

/**
 * Whether a button's children are words alone, numbers and strings with no element among them, at
 * least one of them not empty, so an empty string draws no empty label.
 */
const wordsAlone = (children: ReactNode): boolean => {
    const words = Children.toArray(children).filter((child) => child !== '');
    return (
        words.length > 0 &&
        words.every((child) => typeof child === 'string' || typeof child === 'number')
    );
};

/** The classes of a button's forms, then the page's own. */
const formClasses = ({
    accent,
    large,
    tall,
    icon,
    full,
    text,
    small,
    quiet,
    className,
}: Pick<
    ButtonProps,
    'accent' | 'large' | 'tall' | 'icon' | 'full' | 'text' | 'small' | 'quiet' | 'className'
>): string =>
    spaced(
        'dk-button',
        accent === true && 'dk-button-accent',
        large === true && 'dk-button-large',
        tall === true && 'dk-button-tall',
        icon === true && 'dk-button-icon',
        full === true && 'dk-button-full',
        text === true && 'dk-button-text',
        small === true && 'dk-button-small',
        quiet === true && 'dk-button-quiet',
        className
    );

/**
 * A button of any kind, with `type="button"` unless given another, so it never submits a form by
 * surprise. While it is `off` or `busy` it keeps focus, a press runs no `onClick`, and it submits
 * nothing. Its other handlers, for keys or a pointer, still run, so they check `off` themselves.
 * Children that hold an icon beside words need a `dk-button-label` around the words, which it
 * writes itself around words alone.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#buttons
 */
export const Button = ({
    accent,
    large,
    tall,
    icon,
    full,
    text,
    small,
    quiet,
    pressed,
    current,
    off = false,
    busy,
    type = 'button',
    className,
    onClick,
    children,
    ...native
}: ButtonProps) => {
    const words = busyWords(busy);
    // Off or busy, a press does nothing.
    const stopped = off || words !== undefined;
    return (
        <button
            {...native}
            type={type}
            className={formClasses({
                accent,
                large,
                tall,
                icon,
                full,
                text,
                small,
                quiet,
                className,
            })}
            aria-pressed={pressed}
            // A page with no types may still hand on aria-current, which current replaces.
            aria-current={
                current ?? (native as { readonly 'aria-current'?: Current })['aria-current']
            }
            aria-disabled={stopped ? true : undefined}
            data-busy={words}
            onClick={
                stopped
                    ? (event) => {
                          event.preventDefault();
                      }
                    : onClick
            }
        >
            {icon !== true && wordsAlone(children) ? (
                <span className="dk-button-label">{children}</span>
            ) : quiet === true && (children ?? null) === null ? (
                <>
                    <span aria-hidden="true">×</span>
                    <span className="dk-visually-hidden">Close</span>
                </>
            ) : (
                children
            )}
        </button>
    );
};
