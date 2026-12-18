import { Fragment, type ReactNode } from 'react';

import { filled } from './react-parts.js';

/*
 * The page chrome a demo draws around its page: the skip link, the strip above the page that says
 * whose demo it is, and the footer below it, with the addresses they link to.
 */

/** Where the portfolio is, and the section of it that lists the work. */
export const PORTFOLIO_URL = 'https://jasonsdevspace.com/';
export const PORTFOLIO_WORK_URL = 'https://jasonsdevspace.com/#work';
/** Where the rest of the work is. */
export const GITHUB_PROFILE_URL = 'https://github.com/jasonsdevspace';

/**
 * The first stop for the keyboard, out of sight until it takes focus, and then at the column's
 * inset. Following it moves focus past the strip to the element whose id it names, the page's main
 * content, which has a tabindex of -1 so it can take focus.
 */
export type SkipLinkProps = {
    /** The id of the element the link leads to. */
    readonly target?: string | undefined;
    readonly children?: ReactNode;
};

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
 * Whose demo this is, above the page, with three links together on the left: the author's name,
 * which leads to the portfolio as the footer's does, how it works and the source. It is a
 * navigation landmark in a plain div rather than a header, so the demo's own header stays the
 * page's one banner. A demo with switches of its own puts them beside the links, in a landmark of
 * their own named for them, since a name a screen reader hears has to say what the section holds,
 * and while
 * they are on their way the strip keeps their room in that section, unnamed and so no landmark,
 * with a line in it that only a visitor without script sees, since for them the switches never
 * come. A switch drawn into a template and copied out by a page's script leaves its own such line
 * behind, which is why the room carries one.
 */
export type PortfolioStripProps = {
    /** The demo's explainer, relative to the page or absolute, written by the demo's author. */
    readonly about: string;
    /** The demo's repository, written by the demo's author. */
    readonly source: string;
    /** The link that is the page the strip sits on, marked as the current page. */
    readonly current?: ChromePage | undefined;
    /**
     * The switches are on their way, so the strip keeps the room of one row of design-kit's
     * controls, or of `toolsRoom`, in their section, unnamed, so no landmark, until `tools` holds
     * them and the section takes its name.
     */
    readonly toolsWaiting?: boolean | undefined;
    /**
     * The switches as they will be drawn, held unseen and out of reach in the room while they are
     * on their way, so the browser wraps the room as it will wrap them, at any width and text size,
     * where one row of controls would not hold, as a collapsed theme switch whose button drops
     * under its name, which needs a copy of its name and button here. Only a waiting strip draws
     * it. React still mounts it, so it is plain markup drawn as the switches are, with no state,
     * effects or handlers.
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

/** A link of the demo's own on the footer's line, after the license. */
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
 * The exit after a long scroll: a line of links, how it works, the source, the license and any of
 * the demo's own, then a line on what the demo counts of a visit, ending in a link to its privacy
 * notice.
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
     * A line of the demo's own, beside the links on a wide screen when no second line follows
     * them, and under the second line otherwise. It is drawn in a paragraph, so it holds text,
     * links and code, never a block.
     */
    readonly aside?: ReactNode;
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
    </footer>
);
