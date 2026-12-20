import { Children, type ComponentPropsWithRef, isValidElement, type ReactNode } from 'react';

import { LiveCallout } from './live-callout.js';
import { filled, spaced } from './react-parts.js';

/*
 * The callout, a message in one of four tones with its heading, said as it arrives where a page
 * makes it live as a status or an alert.
 */

/**
 * What a callout is about: news, something that went right, something that went wrong, or
 * something that needs care before it goes wrong, such as stock running low.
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
const titleOf = (level: CalloutProps['headingLevel']) =>
    level !== undefined && Object.hasOwn(HEADINGS, level) ? HEADINGS[level] : 'p';

/**
 * A callout's own props, beside a `<div>`'s own, its `id`, a page's class, drawn after
 * design-kit's, and its `ref` among them. The ref holds the callout drawn, for a page that moves
 * focus to a callout without `live`, such as a summary of what went wrong in a form. Never move
 * focus to a live callout, since it is empty and out of sight for a moment after it mounts. Its
 * `title` is the callout's, not the attribute.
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
    readonly tone?: CalloutTone | undefined;
    /** What the callout is about, drawn before its message. */
    readonly title?: ReactNode;
    /** The title's heading level, where the callout is a section a visitor would jump to. */
    readonly headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
    /**
     * A message a screen reader reads when it changes, politely or at once. Mounted on the client
     * with words, it draws them a moment after it mounts, so they are a change.
     */
    readonly live?: 'status' | 'alert' | undefined;
    /** The word read before the title or the message, the tone's own unless given. */
    readonly prefix?: string | undefined;
    /** Buttons or links that act on the message. */
    readonly actions?: ReactNode;
    /** More on the message, drawn under it and outside its live region. */
    readonly detail?: ReactNode;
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
const waitingFor = (live: CalloutProps['live'], holds: readonly boolean[]): boolean =>
    live !== undefined && !holds.includes(true);

/**
 * The word a screen reader reads before the title or the message, or nothing for an empty one. The
 * space after it sits outside its hidden span, since a name read where layout is not run, as in
 * jsdom, trims a span's own spaces and would run the word into the title.
 */
const wordOf = (spoken: string) =>
    spoken === '' ? null : (
        <>
            <span className="dk-visually-hidden">{spoken}</span>{' '}
        </>
    );

/**
 * Draws a callout, with its title, message, detail and actions left out while `held`, so a live
 * callout that holds its words draws as one with nothing to say yet.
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
    const Title = titleOf(headingLevel);
    const given = [filled(title), filled(children), filled(actions), filled(detail)] as const;
    const [titled, said, acting, telling] = held ? [false, false, false, false] : given;
    const waiting = waitingFor(live, [titled, said, acting, telling]);
    return (
        // The page's own props first and the kit's after, as a button's are, so a role, a style,
        // inner HTML or a live region plain JavaScript passes never lands on the callout, whose
        // message takes its role from `live` alone.
        <div
            // A live callout with nothing to say yet is marked, so it is out of sight and out of
            // the flow in every browser the kit supports, and the mark goes once it has words. It
            // comes before the page's own props, so a page that marks it itself is left to.
            data-empty={waiting ? '' : undefined}
            {...native}
            role={undefined}
            style={undefined}
            dangerouslySetInnerHTML={undefined}
            aria-live={undefined}
            aria-atomic={undefined}
            aria-relevant={undefined}
            className={spaced('dk-callout', kind !== 'info' && `dk-callout-${kind}`, className)}
        >
            {titled || said || live !== undefined ? (
                <div className="dk-callout-body" role={live}>
                    {titled ? (
                        <Title className="dk-callout-title">
                            {word}
                            {title}
                        </Title>
                    ) : null}
                    {!titled && said ? word : null}
                    {said ? children : null}
                </div>
            ) : null}
            {telling ? <div className="dk-callout-detail">{detail}</div> : null}
            {acting ? <div className="dk-callout-actions">{actions}</div> : null}
        </div>
    );
};

/**
 * A message set apart from the page, with an optional title before it, and a detail and actions
 * after it. It has no role unless the page gives `live`, whatever its tone, since a message on the
 * page when it loads is read in its place. A live message is drawn even when empty, so the page can
 * mount it first and fill it after, which is when a screen reader reads it, and a live callout
 * mounted on the client with words draws empty first and puts them in a moment later. The role sits
 * on the message, which holds the title and the tone's word too, so they are read with it, and the
 * detail and the actions are not. A detail that changes alone starts no wait, since only new words
 * of the message are a change a screen reader reads. Every callout is drawn through the client
 * component that holds, so giving `live`, taking it away or changing it changes only the message's
 * role, and the callout stays the same element.
 */
export const Callout = (props: CalloutProps) => (
    <LiveCallout
        live={props.live !== undefined}
        words={[props.title, props.children, props.actions, props.detail].some(filled)}
        text={textOf([props.title, props.children])}
        empty={props.live === undefined ? null : drawCallout(true, props)}
    >
        {drawCallout(false, props)}
    </LiveCallout>
);
