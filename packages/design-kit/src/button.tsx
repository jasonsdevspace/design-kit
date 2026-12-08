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
 * A button's own props: the accent for the one action a view leads with, `large` for a bigger
 * target, `tall` for the larger target what a screen is for takes, `icon` for a face that is an
 * icon alone, `full` for a button as wide as its container, `text` for a button drawn as a link,
 * `small` beside it for an action under a list, `quiet` beside it for a Close, `pressed` for a
 * toggle that stands alone, `current` for the place the visitor is in, and `off`, beside a
 * `<button>`'s own, its `ref` among them, which holds the button drawn for a page that moves focus
 * to it. The accent is never a toggle and never a text button, a text button is never a toggle,
 * never large, never tall, never full and never an icon, a quiet one is never off and never small,
 * only a text button is small, and the current place is never a toggle and never the accent, so
 * none of those go together.
 */
export type ButtonProps = NativeButton & {
    /** Off, but still in the tab order, so a keyboard keeps its place and finds out why. */
    readonly off?: boolean | undefined;
    /**
     * Busy while what its press started runs, such as a save: off at once, drawn off only once the
     * wait outlasts --dk-wait, then with a row of dots that shows it at work, and said by
     * `attachBusy` or `useBusy` in the words given, or "Saving." where it is just true.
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
               * The larger target tall at every width, for what a screen is for. It sets the
               * height, and the least width with it, so it goes with `large` or without.
               */
              readonly tall?: boolean | undefined;
              /**
               * A face that is an icon alone, its icon drawn at 1.25rem so it reads in the
               * square, with the button's name in words out of sight beside it.
               */
              readonly icon?: boolean | undefined;
              /**
               * As wide as its container, a block for the one action of a panel or a body. It goes
               * with the accent, `large` and `tall`.
               */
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
               * The place the visitor is in, such as the open page among page numbers, drawn as a
               * place rather than a toggle. Written as `aria-current`, true or the kind of place.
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
              /**
               * At the small text size, for an action under a list such as Show more, at least
               * 1.5rem wide so a short word keeps a 24 pixel target.
               */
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
               * Quiet, for a Close at a panel's corner: muted with no underline. With no children
               * it draws a × hidden from a screen reader beside Close out of sight. A Close always
               * closes, so a quiet button is never off.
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
 * A button, of type button unless a page gives another, so it never submits a form by surprise.
 * Off, it is marked aria-disabled rather than disabled, since a disabled button that has focus
 * drops it, and a press of it runs no click handler of the page's and stops the form it would
 * submit. The page's other handlers, for keys or a pointer, still run, and check `off` themselves.
 * Busy, it is off in the same way, and marked `data-busy` with the words `attachBusy` says. Its
 * words alone, strings and numbers, go in a `dk-button-label`, so a word too long for the screen
 * breaks inside the button. An icon button's face, and children with an element among them, such
 * as an icon beside words, are drawn as the page wrote them, and the page writes the label around
 * its words itself.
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
