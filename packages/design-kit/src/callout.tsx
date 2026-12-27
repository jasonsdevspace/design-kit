import { Children, type ComponentPropsWithRef, isValidElement, type ReactNode } from 'react';

import { LiveCallout } from './live-callout.js';
import { filled, spaced } from './react-parts.js';

/*
 * The callout, a message in one of four tones with its heading, said as it arrives where a page
 * makes it live as a status or an alert.
 */

/**
 * What a callout is about: news, something that went right, something that needs care, such as
 * stock running low, or something that went wrong.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#callouts
 */
export type CalloutTone = 'info' | 'success' | 'warning' | 'danger';

/** The word a screen reader reads before each tone's message, so the tone is not color alone. */
const TONE_WORDS: Readonly<Record<CalloutTone, string>> = {
    info: '',
    success: 'Success:',
    warning: 'Warning:',
    danger: 'Error:',
};

/** The element a callout's title is drawn as, at each heading level a page may give it. */
const HEADINGS = { 2: 'h2', 3: 'h3', 4: 'h4', 5: 'h5', 6: 'h6' } as const;

/**
 * A tone or a heading level the types refuse, as a page in plain JavaScript can pass, draws news
 * and a paragraph, rather than a class the sheet has no rule for or an element React refuses.
 */
const toneOf = (tone: CalloutTone): CalloutTone =>
    Object.hasOwn(TONE_WORDS, tone) ? tone : 'info';
export const titleOf = (level: CalloutProps['headingLevel']) =>
    level !== undefined && Object.hasOwn(HEADINGS, level) ? HEADINGS[level] : 'p';

/**
 * The props of `Callout`, beside a `<div>`'s own, its `ref` among them. Never move focus to a
 * callout with `live`, whose controls take none for a moment after it mounts and whose words can be
 * read twice. Its `title` is drawn, and is not the attribute.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#callouts
 */
export type CalloutProps = Omit<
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
    /** What went right, needs care or went wrong, `'info'` unless given. */
    readonly tone?: CalloutTone | undefined;
    /** What the callout is about, drawn before its message. */
    readonly title?: ReactNode;
    /** The title's heading level, where the callout is a section a visitor would jump to. */
    readonly headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
    /**
     * The role of a message that arrives once the page is drawn, `'status'` read when the screen
     * reader is idle or `'alert'` at once. A component in the title or the message then mounts
     * twice.
     */
    readonly live?: 'status' | 'alert' | undefined;
    /** The word read before the title or the message, the tone's own unless given. */
    readonly prefix?: string | undefined;
    /** Buttons or links that act on the message. */
    readonly actions?: ReactNode;
    /** More on the message, drawn under it and outside its live region. */
    readonly detail?: ReactNode;
    /** The message. */
    readonly children?: ReactNode;
};

/**
 * The words a slot reads as, its strings and numbers through every element in it, so a callout can
 * tell words it showed from new ones when it is given `live`, however often the page draws them
 * afresh.
 */
const textOf = (node: ReactNode): string =>
    Children.toArray(node)
        .map((child) => {
            if (isValidElement<{ readonly children?: ReactNode }>(child))
                return textOf(child.props.children);
            return typeof child === 'string' || typeof child === 'number' ? String(child) : '';
        })
        .join('');

/**
 * Whether a callout is live with nothing to say yet: no title, no message, no detail and no
 * actions.
 */
const isEmpty = (live: CalloutProps['live'], holds: readonly boolean[]): boolean =>
    live !== undefined && !holds.includes(true);

/**
 * The word a screen reader reads before the title or the message, or nothing for an empty one. The
 * space after it sits outside its hidden span, since a name read where layout is not run, as in
 * jsdom, trims a span's own spaces and would run the word into the title.
 */
export const wordOf = (spoken: string) =>
    spoken === '' ? null : (
        <>
            <span className="dk-visually-hidden">{spoken}</span>{' '}
        </>
    );

/**
 * A callout's title and message, each null where there is none, with the tone's word before
 * whichever comes first.
 */
const messageOf = (
    title: ReactNode,
    said: ReactNode,
    word: ReactNode,
    Title: ReturnType<typeof titleOf>
) => (
    <>
        {title === null ? null : (
            <Title className="dk-callout-title">
                {word}
                {title}
            </Title>
        )}
        {title === null && said !== null ? word : null}
        {said}
    </>
);

/**
 * The detail or the actions, or nothing for an empty one. It is drawn once and is `inert` while the
 * message waits, so it takes its room but no focus, and what is in it stays as it was.
 */
const partOf = (name: 'detail' | 'actions', part: ReactNode, waits: boolean) =>
    filled(part) ? (
        <div className={`dk-callout-${name}`} inert={waits}>
            {part}
        </div>
    ) : null;

/**
 * Draws a callout. While `held`, one with something to say keeps its live region empty and out of
 * sight, and paints its message beside it, at the size it will have and out of a screen reader's
 * and the keyboard's reach, so nothing below it moves as the words go in. The region is the same
 * element throughout and takes the words as nodes added to it, in the commit that takes the painted
 * ones away, which is the change a screen reader reads. One with nothing to say draws the same held
 * or not.
 */
const drawCallout = (
    held: boolean,
    {
        tone = 'info',
        title,
        headingLevel,
        live,
        prefix,
        actions,
        detail,
        className,
        children,
        ...native
    }: CalloutProps
) => {
    const kind = toneOf(tone);
    const word = wordOf((prefix ?? TONE_WORDS[kind]).trim());
    const given = [filled(title), filled(children), filled(actions), filled(detail)] as const;
    const [titled, said] = given;
    const waits = held && given.includes(true);
    const message = messageOf(
        titled ? title : null,
        said ? children : null,
        word,
        titleOf(headingLevel)
    );
    return (
        // The page's own props first and the kit's after, as a button's are, so a role, a style,
        // inner HTML or a live region plain JavaScript passes never lands on the callout, whose
        // message takes its role from `live` alone.
        <div
            // A live callout with nothing to say yet is marked, so it is out of sight and out of
            // the flow in every browser the kit supports, and the mark goes once it has words. It
            // comes before the page's own props, so a page that marks it itself is left to.
            data-empty={isEmpty(live, given) ? '' : undefined}
            {...native}
            role={undefined}
            style={undefined}
            dangerouslySetInnerHTML={undefined}
            aria-live={undefined}
            aria-atomic={undefined}
            aria-relevant={undefined}
            className={spaced('dk-callout', kind !== 'info' && `dk-callout-${kind}`, className)}
        >
            {/* The region is not `dk-callout-body` while it waits, since the sheet takes a callout
                with an empty body, and no detail or actions, out of sight. */}
            {titled || said || live !== undefined ? (
                <div className={waits ? 'dk-visually-hidden' : 'dk-callout-body'} role={live}>
                    {waits ? null : message}
                </div>
            ) : null}
            {waits ? (
                <div className="dk-callout-body" aria-hidden inert>
                    {message}
                </div>
            ) : null}
            {partOf('detail', detail, waits)}
            {partOf('actions', actions, waits)}
        </div>
    );
};

/*
 * Every callout is drawn through the client component that holds, so giving `live`, taking it away
 * or changing it changes only the message's role, and the callout stays the same element.
 */

/**
 * A message set apart from the page in one of four tones, with an optional title, detail and
 * actions. It is not announced unless given `live`, which is for a message that arrives once the
 * page is drawn. Only the title and the message are read then, never the detail or the actions.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#callouts
 */
export const Callout = (props: CalloutProps) => (
    <LiveCallout
        live={props.live !== undefined}
        words={[props.title, props.children, props.actions, props.detail].some(filled)}
        text={textOf([props.title, props.children])}
        waiting={props.live === undefined ? null : drawCallout(true, props)}
    >
        {drawCallout(false, props)}
    </LiveCallout>
);
