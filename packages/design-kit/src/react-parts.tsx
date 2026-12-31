import {
    Children,
    type ComponentPropsWithRef,
    Fragment,
    isValidElement,
    type MouseEvent,
    type ReactNode,
} from 'react';

/*
 * The parts the markup components share: whether a slot holds something to draw, a list of names an
 * attribute holds, an error's words with a break allowed after each "@", and the label a choice and
 * the theme switch share.
 */

/**
 * Whether a slot holds something to draw: a demo's `cond && <X />` leaves false or null, an empty
 * string draws nothing either, and nor does a list or a fragment of only those. Every slot a
 * component leaves out when it is empty is read the same way. A number draws, 0 included, as React
 * draws it, so a page that writes `count && <X />` writes `count > 0 && <X />` instead.
 */
export const filled = (node: ReactNode): boolean =>
    Children.toArray(node).some((child) =>
        isValidElement<{ readonly children?: ReactNode }>(child) && child.type === Fragment
            ? filled(child.props.children)
            : child !== ''
    );

/**
 * A list of names an attribute holds, such as the classes a component draws, its own first and a
 * page's after them, or the ids that describe a control, with any left out or empty dropped.
 */
export const spaced = (...names: readonly (string | false | undefined)[]): string =>
    names.filter((name) => typeof name === 'string' && name !== '').join(' ');

/**
 * An error given as words, with a break allowed after each "@", as the controls draw their own, so
 * an address too long for its line breaks there, rather than at whichever letter or stop the line
 * runs out on. An error given as markup is the page's own and is left as it is.
 */
export const breakable = (error: ReactNode): ReactNode =>
    typeof error === 'string'
        ? error.split('@').map((part, at) =>
              at === 0 ? (
                  part
              ) : (
                  <Fragment key={at}>
                      @<wbr />
                      {part}
                  </Fragment>
              )
          )
        : error;

/**
 * One choice among a set: a label holding a native radio or checkbox and its word, with a gloss
 * after the word when it has one. The theme switch's choices are drawn by it too, under their own
 * class, so the two cannot drift apart.
 */
export const ChoiceLabel = ({
    className,
    wordsClass,
    word,
    figure,
    gloss,
    ...input
}: Omit<ComponentPropsWithRef<'input'>, 'className' | 'children'> & {
    readonly className: string;
    /** The class of the element holding the word, which a choice's exact layout keys on. */
    readonly wordsClass?: string;
    readonly word: ReactNode;
    /** A figure after the word, after a comma only a screen reader reads, so it is heard apart. */
    readonly figure?: ReactNode;
    readonly gloss?: ReactNode;
}) => (
    <label className={className}>
        <input {...input} />
        <span className={wordsClass}>
            {word}
            {filled(figure) ? (
                <>
                    <span className="dk-visually-hidden">,</span>{' '}
                    <span className="dk-choice-figure">{figure}</span>
                </>
            ) : null}
            {filled(gloss) ? (
                <>
                    {' '}
                    <span className="dk-choice-hint">{gloss}</span>
                </>
            ) : null}
        </span>
    </label>
);

/**
 * Whether a choice is off for now, kept in the tab order, or can never be made. A choice is never
 * both, since `disabled` would take it out of the tab order that `off` keeps it in.
 */
export type OffOrDisabled =
    | {
          /** Off for now, kept in the tab order, and a press changes nothing. */
          readonly off?: boolean | undefined;
          readonly disabled?: false | undefined;
      }
    | {
          readonly off?: false | undefined;
          readonly disabled?: boolean | undefined;
      };

/**
 * What an off choice's control takes over the page's. Its click is stopped in the capture phase,
 * at the element React renders into, before react-dom reads the box in the bubble phase, so React
 * builds no `onChange` and its record of the box's value stays right, and the canceled click puts
 * the box back. Nothing is written to `checked`, since jsdom flips a canceled box that was changed
 * during its click again rather than putting it back. Only a React `onClickCapture` around the
 * control, and a listener that captures at that element or above it, hear the click. Its handlers
 * for keys or a pointer still run.
 */
const OFF = {
    'aria-disabled': true,
    onClickCapture: (event: MouseEvent<HTMLInputElement>) => {
        event.preventDefault();
        event.stopPropagation();
    },
} as const;

/** The control's props with those of an off choice over the page's, where it is off. */
export const offOver = <P extends { readonly off?: boolean | undefined }>({
    off,
    ...control
}: P): Omit<P, 'off'> => (off === true ? { ...control, ...OFF } : control);
