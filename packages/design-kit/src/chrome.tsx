import { Fragment, type ReactNode } from 'react';

import { filled } from './react-parts.js';

/*
 * The page chrome a demo draws around its page: the skip link, the strip above the page that says
 * whose demo it is, and the footer below it, with the addresses they link to.
 */

/**
 * The portfolio's address, which `PortfolioStrip` links.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#page-chrome
 */
export const PORTFOLIO_URL = 'https://jasonsdevspace.com/';
/**
 * The address of the portfolio's list of work, for a page to link itself.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#page-chrome
 */
export const PORTFOLIO_WORK_URL = 'https://jasonsdevspace.com/#work';
/**
 * The author's GitHub profile, for a page to link itself.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#page-chrome
 */
export const GITHUB_PROFILE_URL = 'https://github.com/jasonsdevspace';

/**
 * The props of `SkipLink`.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#page-chrome
 */
export type SkipLinkProps = {
    /** The id of the element the link leads to, `main-content` unless given. */
    readonly target?: string | undefined;
    /** The link's words, "Skip to content" unless given. */
    readonly children?: ReactNode;
};

/**
 * The keyboard's first stop, a link past the top of the page, out of sight until it takes focus.
 * Draw it first on the page. The element it leads to, `main-content` unless `target` says
 * otherwise, needs a `tabindex` of -1, so it can take focus.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#page-chrome
 */
export const SkipLink = ({
    target = 'main-content',
    children = 'Skip to content',
}: SkipLinkProps) => (
    <a className="dk-skip" href={`#${target}`}>
        {children}
    </a>
);

/** A page of the demo's that the chrome links to, and can mark as the one it sits on. */
type ChromePage = 'about';

/** A page of the demo's that the footer links to, and can mark as the one it sits on. */
type FooterPage = 'about' | 'privacy';

/** The mark a link to `page` takes when it is the page the chrome sits on, and none otherwise. */
const currentAs = (current: ChromePage | FooterPage | undefined, page: ChromePage | FooterPage) =>
    current === page ? 'page' : undefined;

/**
 * The props of `PortfolioStrip`. `tools` needs a `toolsLabel`, which names the switches for a
 * screen reader. The addresses go into links unchecked, so never take one from a visitor.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#page-chrome
 */
export type PortfolioStripProps = {
    /** The demo's explainer, relative to the page or absolute, written by the demo's author. */
    readonly about: string;
    /** The demo's repository, written by the demo's author. */
    readonly source: string;
    /** The link that is the page the strip sits on, marked as the current page. */
    readonly current?: ChromePage | undefined;
    /**
     * Whether the switches are on their way, which keeps one row of room, or the room of
     * `toolsRoom`, until `tools` holds them.
     */
    readonly toolsWaiting?: boolean | undefined;
    /**
     * The switches as they will be drawn, held unseen while they are on their way, so the room
     * wraps as they will. React still mounts it, so it is plain markup with no state, effects or
     * handlers.
     */
    readonly toolsRoom?: ReactNode;
    /**
     * What a visitor without script reads in the room, since the switches never come for them.
     * Empty draws no line.
     */
    readonly toolsNoscript?: ReactNode;
} & (
    | {
          /** The demo's own switches, drawn beside the links. */
          readonly tools: ReactNode;
          /** The name a screen reader hears for the switches' landmark, such as Settings. */
          readonly toolsLabel: string;
      }
    | { readonly tools?: undefined; readonly toolsLabel?: undefined }
);

/*
 * A navigation landmark in a plain div rather than a header, so the demo's own header stays the
 * page's one banner.
 */

/**
 * The strip above a demo's page that says whose demo it is, with links to the portfolio, how the
 * demo works and its source. A demo's own switches go in `tools`. Where a script draws them later,
 * `toolsWaiting` keeps their room, so nothing below moves as they come.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#page-chrome
 */
export const PortfolioStrip = ({
    about,
    source,
    current,
    tools,
    toolsLabel,
    toolsWaiting = false,
    toolsRoom,
    toolsNoscript = "With scripts on, the demo's switches sit here.",
}: PortfolioStripProps) => (
    <div className="dk-strip">
        <nav className="dk-strip-links" aria-label="Portfolio">
            <a href={PORTFOLIO_URL}>Jason Poteet</a>
            <a href={about} aria-current={currentAs(current, 'about')}>
                How it works
            </a>
            <a href={source}>Source on GitHub</a>
        </nav>
        {filled(tools) ? (
            // A blank name would be an attribute that names nothing, so the section goes unnamed,
            // and is no landmark, as the room is.
            <section
                className="dk-strip-tools"
                aria-label={toolsLabel === '' ? undefined : toolsLabel}
            >
                {tools}
            </section>
        ) : toolsWaiting ? (
            <section className="dk-strip-tools">
                {filled(toolsRoom) ? (
                    <div className="dk-strip-room dk-strip-room-copy" aria-hidden="true" inert>
                        {toolsRoom}
                    </div>
                ) : (
                    <span className="dk-strip-room" />
                )}
                {filled(toolsNoscript) ? (
                    <noscript>
                        <p className="dk-strip-noscript">{toolsNoscript}</p>
                    </noscript>
                ) : null}
            </section>
        ) : null}
    </div>
);

/**
 * A link of the demo's own in `DemoFooter`, drawn after the license.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#page-chrome
 */
export type DemoFooterLink = {
    /** Where it leads, written by the demo's author. */
    readonly href: string;
    /** Its words. */
    readonly children: ReactNode;
    /** Whether it is the page the footer sits on, marked as the current page. */
    readonly current?: boolean | undefined;
};

/** The dot between two links, left to the eye and held to the link before it. */
const DOT = <span aria-hidden="true">{'\u00a0· '}</span>;

/**
 * The props of `DemoFooter`. A `notice` needs `privacy`, the address its line ends on. The
 * addresses go into links unchecked, so never take one from a visitor.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#page-chrome
 */
export type DemoFooterProps = {
    /** The demo's explainer, relative to the page or absolute, written by the demo's author. */
    readonly about: string;
    /** The demo's repository, written by the demo's author. */
    readonly source: string;
    /**
     * The demo's license, written by the demo's author, or `LICENSE` on the main branch of `source`
     * unless given.
     */
    readonly license?: string | undefined;
    /** What the license is called, as its link reads. */
    readonly licenseName?: string | undefined;
    /** The demo's own links, after the license. A link whose words draw nothing is left out. */
    readonly links?: readonly DemoFooterLink[] | undefined;
    /**
     * A line of the demo's own after the footer's lines, such as the version. It is drawn in a
     * paragraph, so it holds text, links and code, never a block.
     */
    readonly aside?: ReactNode;
    /**
     * The demo's theme switch, or another part that takes a row of its own, drawn last. Several
     * controls go in one element of the page's.
     */
    readonly tools?: ReactNode;
} & (
    | {
          /** The demo's privacy notice, written by the demo's author. */
          readonly privacy: string;
          /** What the demo counts of a visit, before the link to its notice. */
          readonly notice?: ReactNode;
          /** The page the footer sits on, How it works or Privacy, its link marked as current. */
          readonly current?: FooterPage | undefined;
      }
    | {
          readonly privacy?: undefined;
          /** With no privacy notice to link, a notice that draws nothing, as an empty slot is. */
          readonly notice?: null | false | '' | undefined;
          /** With no privacy notice, only How it works can be the page the footer sits on. */
          readonly current?: 'about' | undefined;
      }
);

/**
 * The footer of a demo's page: a line of links to how the demo works, its source, its license and
 * any of the demo's own. With `privacy` a second line says what the demo counts of a visit, from
 * `notice`, and links to its privacy notice. A demo's theme switch goes in `tools`, on a row of its
 * own at the end.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#page-chrome
 */
export const DemoFooter = ({
    about,
    source,
    current,
    license = `${source.endsWith('/') ? source.slice(0, -1) : source}/blob/main/LICENSE`,
    licenseName = 'MIT license',
    links = [],
    privacy,
    notice,
    aside,
    tools,
}: DemoFooterProps) => (
    <footer className="dk-footer">
        <p className="dk-footer-links">
            <a href={about} aria-current={currentAs(current, 'about')}>
                How it works
            </a>
            {DOT}
            <a href={source}>Source on GitHub</a>
            {DOT}
            <a href={license}>{licenseName}</a>
            {links
                .filter((link) => filled(link.children))
                .map((link, index) => (
                    <Fragment key={index}>
                        {DOT}
                        <a href={link.href} aria-current={link.current ? 'page' : undefined}>
                            {link.children}
                        </a>
                    </Fragment>
                ))}
        </p>
        {privacy === undefined ? null : (
            <p>
                {filled(notice) ? <>{notice} </> : null}
                <a href={privacy} aria-current={currentAs(current, 'privacy')}>
                    Privacy
                </a>
            </p>
        )}
        {filled(aside) ? <p className="dk-footer-aside">{aside}</p> : null}
        {filled(tools) ? tools : null}
    </footer>
);
