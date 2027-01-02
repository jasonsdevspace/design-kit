import { pageWindow } from 'design-kit-release/controls';
import * as kit from 'design-kit-release/react';
import { cloneElement, Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';

import { type Group, HELD } from '../../design-kit/examples/held.js';
import { declaredIn, namedPropertiesIn } from '../../design-kit/examples/palette.js';
import {
    APP,
    CHROME,
    EXPLAINER,
    LAYOUTS,
    SKIP_LINK,
    skipLink,
} from '../../design-kit/examples/pieces.js';
import { asShown, type Control, CONTROLS, type State } from '../../design-kit/examples/states.js';
import { type Behavior, behaviorKey, BEHAVIORS } from './behavior.js';
import { idOf, kitClassesIn, piecesOf } from './classes.js';
import { HowItWorks } from './explainer.js';
import { LooseTile } from './loose-tile.js';
import { FAINT, TILES } from './mark.js';
import { OWN_PIECES } from './own-palette.js';
import { PRIVACY_LEAD, PrivacyPolicy } from './privacy.js';
import type { ReleasePage } from './releases.js';
import {
    ABOUT,
    BASE,
    licenseAt,
    NPM,
    PRIVACY,
    RELEASES,
    type Route,
    ROUTES,
    SOURCE,
} from './routes.js';
import { Colors, Contrast, Scale, SCALE_GROUPS, Spaces, Table, TypeScale } from './tokens.js';

const { SkipLink } = kit;

/**
 * The version of the kit the site pins, its tokens sheet as the package ships it, its three sheets
 * together, and the commit the site was built at.
 */
export interface Build {
    readonly version: string;
    readonly tokens: string;
    /** The tokens, base and components sheets joined, which the tokens page reads its tokens from. */
    readonly sheets: string;
    /** The sheet the own palette page sets its palette and column in, as the page loads it. */
    readonly ownPalette: string;
    readonly commit: string;
    /** Each state's markup by `codeKey`, and each behavior's by `behaviorKey`, laid out. */
    readonly markup: Readonly<Record<string, string>>;
    /** The pages of releases, from the kit's changelog, from the pinned version down. */
    readonly releases: readonly ReleasePage[];
}

/** The key a state's markup is found by: its control's name and its own. */
export const codeKey = (control: Pick<Control, 'name'>, state: State) =>
    `${control.name} / ${state.name}`;

/** A state's markup, or a build that fails, rather than a page that shows an empty block. */
const markupFor = (markup: Build['markup'], control: Pick<Control, 'name'>, state: State) => {
    const found = markup[codeKey(control, state)];
    if (found === undefined)
        throw new Error(`no markup was laid out for ${codeKey(control, state)}`);
    return found;
};

/**
 * A block of code, titled, as the kit draws one: a frame that scrolls inside itself, named by its
 * title. A screen reader is given the title written whole with the state it is the code of, rather
 * than the short title beside a hidden rest, which a browser reads with a space before the comma.
 * Each block is a panel of its own, which the site's script makes a tab's panel where a state has
 * two, and it puts the one copy button beside the title or the tabs.
 */
const CodeBlock = ({
    id,
    title,
    of,
    code,
}: {
    readonly id: string;
    readonly title: string;
    readonly of?: string;
    readonly code: string;
}) => (
    <div className="site-code-panel">
        <div className="dk-code-head">
            <p className="dk-code-title" aria-hidden="true">
                {title}
            </p>
            <span className="dk-visually-hidden site-code-name" id={id}>
                {of === undefined ? title : `${title}, ${of}`}
            </span>
        </div>
        <pre className="dk-code" role="region" aria-labelledby={id} tabIndex={0} translate="no">
            <code>{code}</code>
        </pre>
    </div>
);

/**
 * A control's name as a group the tests are listed for, or a build that fails, rather than a page
 * that lists none.
 */
const groupOf = (name: string): Group => {
    if (!Object.hasOwn(HELD, name)) throw new Error(`no tests are listed for ${name}`);
    return name as Group;
};

/**
 * A closed panel that names the files of the design-kit tests for a group, each linked to its
 * source at the commit the page was built at. A screen reader hears the group's name with the
 * summary, as with a state's code.
 */
const Tests = ({ group, commit }: { readonly group: Group; readonly commit: string }) => (
    <details className="site-held">
        <summary className="dk-muted">
            <span aria-hidden="true">What the tests check</span>
            <span className="dk-visually-hidden">{`What the tests check for ${group}`}</span>
        </summary>
        <p>
            The design-kit tests for this part, by file. Each file opens on GitHub as it was when
            this page was built, which can be newer than the version in the footer.
        </p>
        <ul className="site-held-files">
            {HELD[group].map((file) => (
                <li key={file}>
                    <a href={`${SOURCE}/blob/${commit}/packages/design-kit/${file}`}>
                        <code>{file}</code>
                    </a>
                    , {file.startsWith('e2e/') ? 'in a browser' : 'without a browser'}
                </li>
            ))}
        </ul>
    </details>
);

/**
 * The end of a section on a page with a list of sections, a link back to the list, so a reader on
 * a phone or zoomed in who jumped to a section has a way back without scrolling the whole page, and
 * a keyboard far down a long page has one on a wide screen too. The kit keeps it in sight on a
 * narrow screen, and where the list stays in sight beside the content it waits out of sight until
 * it has focus. The list takes focus when the link is followed, so the keyboard goes on from there.
 */
const BackToContents = () => (
    <p className="dk-contents-back">
        <a href="#contents">Back to contents</a>
    </p>
);

/**
 * The note under the theme switch, which names design-kit.dev, since the choice is saved for the
 * origin and holds on every page of the site.
 */
const THEME_NOTE = 'Your choice is saved for every page on design-kit.dev.';

/**
 * The site's own footer, the footer piece as a site of its own draws one rather than a demo's: a
 * line of links to how it works, its source, its license, its package on npm and its releases, with
 * no portfolio, so the site reads as design-kit's own, then one line on what the site counts of a
 * visit, which leads to the privacy page that says it in full. The build line under them names the
 * version of design-kit the page is drawn from, linked to its release on GitHub, which says what
 * that version changed. Releases is marked as the page on its first page alone, the page it leads
 * to.
 */
const SiteFooter = ({
    build,
    current,
}: {
    readonly build: Build;
    /**
     * The page the footer sits on, whose link in the footer, if it has one, is marked as the page,
     * or none for a page of releases after the first.
     */
    readonly current: Route['file'] | undefined;
}) => (
    <kit.DemoFooter
        about={ABOUT}
        source={SOURCE}
        license={licenseAt(build.commit)}
        links={[
            { href: NPM, children: 'Package on npm' },
            { href: RELEASES, children: 'Releases', current: current === 'releases/index.html' },
        ]}
        privacy={PRIVACY}
        notice="The site counts visits with Plausible, without a cookie, and never counts a browser that sends Global Privacy Control."
        current={
            current === 'how-it-works/index.html'
                ? 'about'
                : current === 'privacy/index.html'
                  ? 'privacy'
                  : undefined
        }
        aside={
            <>
                This site uses design-kit{' '}
                <a href={`${SOURCE}/releases/tag/design-kit-v${build.version}`}>{build.version}</a>.
            </>
        }
    />
);

/**
 * The site's header at the top of each page, the site header piece: its mark and name, leading to
 * the landing page, the theme switch in its tools section, and its own pages as link pills in the
 * site's navigation, the current one marked as the page. It is the page's banner, so a screen
 * reader that moves to the banner finds the way around the site on every page, the explainer
 * included. The mark is the site's icon in the header's slot, its tiles drawn in the text on the
 * accent and in the page's own theme, in the site's own markup, so the policy that refuses outside
 * styles holds. It is hidden from a screen reader, which hears the name. The tools section, named
 * Settings, is written before the nav, so it shares the brand's row where the two fit and a
 * keyboard reaches the switch in the order it is drawn, near the top of a long page. The switch is
 * hidden until the site's script attaches it, and a room copy beside it, holding the choice word
 * that draws widest, keeps the section one width before the script and after it, so nothing in the
 * header moves as the switch comes. A visitor without script reads a line in its place. The nav
 * starts with the Menu button. The site has more pages than fit one line on a phone, so its header
 * folds: under 40rem the button stands in the pills' place and shows them as its popover, with
 * script or without, and the site's script closes them as focus leaves them.
 */
const SiteNav = ({ current }: { readonly current: Route['file'] | undefined }) => (
    <header className="dk-site-header dk-site-header-fold">
        <a
            className="dk-site-brand"
            href={BASE}
            aria-current={current === 'index.html' ? 'page' : undefined}
        >
            <span className="dk-site-mark site-mark" aria-hidden="true">
                <svg viewBox="0 0 32 32">
                    {TILES.map((tile) =>
                        tile.shape === 'circle' ? (
                            <circle
                                key={`${String(tile.x)} ${String(tile.y)}`}
                                cx={tile.x}
                                cy={tile.y}
                                r={tile.radius}
                            />
                        ) : (
                            <rect
                                key={`${String(tile.x)} ${String(tile.y)}`}
                                x={tile.x}
                                y={tile.y}
                                width={tile.size}
                                height={tile.size}
                                rx={tile.radius}
                                fillOpacity={tile.faint ? FAINT : undefined}
                            />
                        )
                    )}
                </svg>
            </span>
            design-kit
        </a>
        <section className="dk-site-header-tools" aria-label="Settings">
            <kit.ThemeSwitch id="site-theme" name="site-theme" note={THEME_NOTE} noscript="" />
            <div className="dk-room-copy" aria-hidden="true" inert>
                <div className="dk-theme-switch">
                    <span className="dk-theme-switch-name">Theme</span>
                    <button type="button" className="dk-theme-switch-button">
                        System
                    </button>
                </div>
            </div>
            <noscript>
                <p className="dk-theme-switch-noscript">
                    With scripts on, a Theme switch sits here.
                </p>
            </noscript>
        </section>
        <nav aria-label="Site">
            <button
                type="button"
                className="dk-button dk-site-pages-button"
                popoverTarget="site-pages"
            >
                Menu
            </button>
            <ul className="dk-pills" role="list" id="site-pages" popover="">
                {ROUTES.filter((route) => route.nav !== null).map((route) => (
                    <li key={route.file}>
                        <a
                            className="dk-pill"
                            href={route.path}
                            aria-current={route.file === current ? 'page' : undefined}
                        >
                            {route.nav}
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    </header>
);

/**
 * The kit's copy button and status line, in a template the site's script copies a button from for
 * each block of code, and the status line from on a page with code. With no script there is nothing
 * to copy with, and a template is drawn by no browser and read by no screen reader.
 */
const CopyToCome = () => (
    <template id="site-copy">
        <kit.CopyButton name="" />
        <kit.CopyStatus />
    </template>
);

/**
 * A section a page lists, by its heading and the id its heading carries, and any groups within it
 * the list names under it.
 */
interface Listed {
    readonly name: string;
    readonly id: string;
    readonly groups?: readonly Listed[];
}

/** Sections whose ids come from their names, as the pages of states give them. */
const listed = (names: readonly string[]): readonly Listed[] =>
    names.map((name) => ({ name, id: idOf(name) }));

/**
 * The sections of a page as a plain list of links, inside the main content right after the page's
 * lead, so the skip link lands just before it and the keyboard reaches it next. A narrow screen
 * shows it there as a short list of contents, before the rest of the opening, and a wide one beside
 * the content, held in sight as the page scrolls. It is shown at every width, since a phone's
 * reader and one zoomed in, a screen reader among them, need the overview of a long page most.
 */
const OnThisPage = ({ sections }: { readonly sections: readonly Listed[] }) => (
    <nav className="dk-contents" id="contents" tabIndex={-1} aria-labelledby="contents-name">
        <div className="dk-contents-list">
            <p className="dk-eyebrow" id="contents-name">
                On this page
            </p>
            <ListedLinks sections={sections} />
        </div>
    </nav>
);

/** Sections as a list of links to their headings, each with a list of its own groups within it. */
const ListedLinks = ({ sections }: { readonly sections: readonly Listed[] }) => (
    <ul role="list">
        {sections.map(({ name, id, groups }) => (
            <li key={id}>
                <a href={`#${id}`}>{name}</a>
                {groups === undefined ? null : <ListedLinks sections={groups} />}
            </li>
        ))}
    </ul>
);

/**
 * A page of the site: the kit's own skip link and site header, which holds the theme switch, the
 * page's content and the site's own footer, with in the footer's own line the version of the kit it
 * is drawn from. A page with a title opens with it and its lead, a page with sections lists them
 * right after the lead, so the map of a long page is in a phone's first screen, and any
 * introduction follows, so every such page opens the same way and its column starts in the same
 * place.
 */
const Page = ({
    build,
    current,
    title,
    lead,
    intro,
    sections,
    children,
}: {
    readonly build: Build;
    /** The route the page is, or none for a page of releases after the first. */
    readonly current: Route['file'] | undefined;
    readonly title?: string;
    readonly lead?: ReactNode;
    readonly intro?: ReactNode;
    readonly sections?: readonly Listed[];
    readonly children: ReactNode;
}) => (
    <>
        <SkipLink />
        <CopyToCome />
        <SiteNav current={current} />
        <main id="main-content" tabIndex={-1} className="dk-page">
            {title === undefined ? null : <h1>{title}</h1>}
            {lead === undefined ? null : <p className="dk-lead">{lead}</p>}
            {sections === undefined ? null : <OnThisPage sections={sections} />}
            {intro}
            {children}
        </main>
        <SiteFooter build={build} current={current} />
    </>
);

/**
 * The explainer, its content in the kit's own layout as a demo's explainer is, under the site's
 * header and its theme switch as every other page has them, so the site's own words on choosing
 * the theme at the top of the page hold here too. The navigation leaves the explainer out, so no
 * tab is marked, and the footer marks it as the current page.
 */
const Explainer = ({ build }: { readonly build: Build }) => (
    <>
        <SkipLink />
        <CopyToCome />
        <SiteNav current="how-it-works/index.html" />
        <main id="main-content" tabIndex={-1} className="dk-explainer">
            <HowItWorks commit={build.commit} version={build.version} />
        </main>
        <SiteFooter build={build} current="how-it-works/index.html" />
    </>
);

/**
 * The kit's controls as the landing page shows them, in one theme: two buttons, a field and a
 * callout, drawn from the pinned version. Each panel's ids are its own, so the page never holds one
 * twice.
 */
const HeroPanel = ({ theme }: { readonly theme: 'light' | 'dark' }) => (
    <div className={`site-hero-panel site-${theme}`}>
        <p className="dk-eyebrow">{theme === 'light' ? 'Light' : 'Dark'}</p>
        <div className="dk-actions">
            <kit.Button accent>Save rule</kit.Button>
            <kit.Button>Filters</kit.Button>
        </div>
        <div className="site-hero-field">
            <kit.InputField
                id={`hero-email-${theme}`}
                label="Email"
                hint="Where the receipt goes"
            />
        </div>
        <kit.Callout tone="success" title="The rule was saved" headingLevel={3}>
            It applies to the next search.
        </kit.Callout>
    </div>
);

/**
 * A small drawing of what each page shows, across the top of its tile on the landing page, drawn by
 * the site's own styles from the kit's tokens, with no words of its own, since the tile is one link
 * named by its page's name and short line. A screen reader passes the drawing by.
 */
const PREVIEWS: Readonly<Record<Extract<Route, { card: string }>['file'], ReactNode>> = {
    'tokens/index.html': (
        <>
            <span className="site-preview-swatch site-swatch-accent" />
            <span className="site-preview-swatch site-swatch-highlight" />
            <span className="site-preview-swatch site-swatch-success" />
            <span className="site-preview-swatch site-swatch-danger" />
            <span className="site-preview-swatch site-swatch-fg" />
        </>
    ),
    'controls/index.html': (
        <>
            <span className="site-preview-button site-preview-button-accent">
                <span className="site-preview-words" />
            </span>
            <span className="site-preview-button">
                <span className="site-preview-words" />
            </span>
        </>
    ),
    'app-pieces/index.html': (
        <span className="site-preview-phone">
            <span className="site-preview-strip" />
            <span className="site-preview-dock" />
        </span>
    ),
    'layouts/index.html': (
        <span className="site-preview-layout">
            <span className="site-preview-hero">
                <span className="site-preview-hero-words" />
                <span className="site-preview-hero-picture" />
            </span>
            <span className="site-preview-sections">
                <span className="site-preview-line" />
                <span className="site-preview-line" />
            </span>
        </span>
    ),
    'page-chrome/index.html': (
        <span className="site-preview-page">
            <span className="site-preview-bar">
                <span className="site-preview-mark" />
            </span>
            <span className="site-preview-bar" />
        </span>
    ),
    'explainer-pieces/index.html': (
        <span className="site-preview-steps">
            <span className="site-preview-step site-preview-step-done" />
            <span className="site-preview-step" />
        </span>
    ),
};

/**
 * Whether a page has a tile on the landing page: every page with a card's short line, each of
 * which has a drawing in PREVIEWS, which the type holds.
 */
const isCarded = (route: Route): route is Extract<Route, { card: string }> => 'card' in route;

/**
 * A page's own name, the first part of its title, which a landing tile shows in full where the
 * site's navigation keeps a short label, such as Tokens for Tokens and theme.
 */
const titleOf = (route: Route) => route.title.split(' · ')[0] ?? route.title;

/**
 * A tile for each page with a card, in columns, its drawing across the tile's top and the whole
 * tile its link, named by the page's own name first. The landing page and the pieces together
 * draw the same tiles, so the two cannot drift apart, and the landing page adds the rows of the
 * pages that show the pieces at work under them.
 */
const PageTiles = () => (
    <ul className="dk-rows dk-rows-tiles dk-rows-columns site-pages" role="list">
        {ROUTES.filter(isCarded).map((route) => (
            <li key={route.file}>
                <a className="dk-row" href={route.path}>
                    <span className="dk-row-picture site-page-preview" aria-hidden="true">
                        {PREVIEWS[route.file]}
                    </span>
                    <span className="dk-row-text">
                        <span className="dk-row-title">{titleOf(route)}</span>
                        <span className="dk-visually-hidden">,</span>{' '}
                        <span className="dk-row-detail">{route.card}</span>
                    </span>
                    <span className="dk-row-sign" aria-hidden="true">
                        ›
                    </span>
                </a>
            </li>
        ))}
    </ul>
);

/**
 * Whether a page has a row in the list under the landing page's tiles: every page that shows the
 * pieces at work rather than each piece alone, with a short line and no drawing, so it ranks below
 * the tiles.
 */
const isRowed = (route: Route): route is Extract<Route, { row: string }> => 'row' in route;

/** A page as a row that is its link, named by the page's own name first, with a short line. */
const PageRow = ({ route, detail }: { readonly route: Route; readonly detail: string }) => (
    <li>
        <a className="dk-row" href={route.path}>
            <span className="dk-row-text">
                <span className="dk-row-title">{titleOf(route)}</span>
                <span className="dk-visually-hidden">,</span>{' '}
                <span className="dk-row-detail">{detail}</span>
            </span>
            <span className="dk-row-sign" aria-hidden="true">
                ›
            </span>
        </a>
    </li>
);

/**
 * A row for each page that shows the pieces at work, under the tiles, the whole row its link named
 * by the page's own name first, drawn as the rows of the raised panel on the pieces together are.
 */
const PageRows = () => (
    <ul className="dk-rows dk-rows-tiles site-page-rows" role="list">
        {ROUTES.filter(isRowed).map((route) => (
            <PageRow key={route.file} route={route} detail={route.row} />
        ))}
    </ul>
);

/**
 * A small mark for each thing the kit is built to, drawn in the accent beside its heading, and in
 * the system's text color in forced colors.
 */
const RuleMark = ({ d }: { readonly d: string }) => (
    <svg className="site-rule-mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d={d} />
    </svg>
);

/** The controls page, which the landing page leads to first. */
const CONTROLS_PAGE = ROUTES.find(({ file }) => file === 'controls/index.html')?.path ?? BASE;

/** The page that shows the kit's behavior working. */
const BEHAVIOR_PAGE = ROUTES.find(({ file }) => file === 'behavior/index.html')?.path ?? BASE;

/** The page of the kit's color roles, sizes and theme. */
const TOKENS_PAGE = ROUTES.find(({ file }) => file === 'tokens/index.html')?.path ?? BASE;

/** The page drawn in a palette and a column of its own. */
const OWN_PALETTE = ROUTES.find(({ file }) => file === 'own-palette/index.html')?.path ?? BASE;

/** The page that stacks the newer pieces together. */
const TOGETHER = ROUTES.find(({ file }) => file === 'together/index.html')?.path ?? BASE;

/**
 * The install command, the kit's command on one line with its copy button at its end, the block
 * first and the button after it, as they are drawn, so the keyboard and a screen reader meet them
 * in that order. The button keeps its room while it waits for the site's script, so nothing under
 * the row moves when it shows. It names the version the page draws, so what a reader installs is
 * what they see. A prerelease, one with a hyphen, is named by npm's `next` tag, which holds it
 * while the page pins it, so its longer number never crowds the block.
 */
const Install = ({ version }: { readonly version: string }) => (
    <div className="site-install">
        <div className="dk-command">
            <span id="install" hidden>
                The install command
            </span>
            <pre
                className="dk-code"
                role="region"
                aria-labelledby="install"
                tabIndex={0}
                translate="no"
            >
                <code>{`npm i -E @jasonsdevspace/design-kit@${version.includes('-') ? 'next' : version}`}</code>
            </pre>
            <kit.CopyButton name="install command" waits />
        </div>
    </div>
);

/**
 * The landing page: what design-kit is, how to install it, its controls working in both themes, a
 * tile for each page, and what it is built to.
 */
export const Landing = ({ build }: { readonly build: Build }) => (
    <Page build={build} current="index.html">
        <div className="dk-band-hero site-hero">
            <div className="dk-stack site-hero-text">
                <p className="dk-eyebrow dk-eyebrow-as-written">
                    <a href={`${NPM}/v/${build.version}`}>Version {build.version} on npm</a>
                </p>
                <h1>Colors, type and controls for a web page or a small app</h1>
                <p className="dk-lead">
                    design-kit is one package, for pages with React or without it. You keep your own
                    pages and styles, and a fix to a button is made once for every site that
                    installs it. ShelfLens and Game Table Tally are built on it.
                </p>
                <p className="dk-actions">
                    <a className="dk-button dk-button-accent" href={CONTROLS_PAGE}>
                        See every control
                    </a>
                    <a className="dk-button" href={ABOUT}>
                        How design-kit works
                    </a>
                </p>
            </div>
            <figure className="dk-covered site-hero-demo">
                <div className="site-hero-panels dk-picture" inert>
                    <HeroPanel theme="light" />
                    <HeroPanel theme="dark" />
                </div>
                <figcaption className="dk-muted">
                    A picture of buttons, a field and a callout from design-kit, in the light and
                    dark themes. Try them live under{' '}
                    <a className="dk-cover" href={CONTROLS_PAGE}>
                        Controls
                    </a>
                    .
                </figcaption>
            </figure>
            <Install version={build.version} />
        </div>
        <section>
            <h2 id="in-the-kit">What is in design-kit</h2>
            <p>
                The tiles lead to the tokens and the pieces in the light and dark themes, and the
                rows under them to the pieces at work.
            </p>
            <PageTiles />
            <PageRows />
        </section>
        <section>
            <h2 id="built-for">Built for strict security, contrast and screen readers</h2>
            <ul className="site-rules" role="list">
                <li>
                    <RuleMark d="M12 3 5 6v5c0 4.4 3 8.4 7 9.5 4-1.1 7-5.1 7-9.5V6l-7-3Zm-1.2 12.2-3-3 1.4-1.4 1.6 1.6 4-4 1.4 1.4-5.4 5.4Z" />
                    <h3>Works under a strict security policy</h3>
                    <p className="dk-muted">
                        The styles are plain files, and the components write no styles into the
                        page. So design-kit works where a page refuses any style it did not serve
                        itself, as this site does. Its one inline script, the one that sets the
                        theme, comes with the fingerprint a strict page lists to allow it.
                    </p>
                </li>
                <li>
                    <RuleMark d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 2v14a7 7 0 0 1 0-14Z" />
                    <h3>Readable in both themes</h3>
                    <p className="dk-muted">
                        Text stands out from its background by at least the 4.5 to 1 contrast the
                        web&rsquo;s accessibility guidelines ask for, and the edge of a control by 3
                        to 1, in the light and dark themes. A test checks each pairing before a
                        version is released.
                    </p>
                </li>
                <li>
                    <RuleMark d="M4 6h16v2H4V6Zm0 5h10v2H4v-2Zm0 5h7v2H4v-2Zm13-2a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm0 2a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z" />
                    <h3>What you see matches what a screen reader says</h3>
                    <p className="dk-muted">
                        A toggle, an open panel, an unavailable control and a field with an error
                        each take their look from what a screen reader announces. So what you see
                        and what it says come from one place.
                    </p>
                </li>
            </ul>
        </section>
    </Page>
);

/**
 * The theme a copy is drawn in, by name: the page's own, or the other. Both words are in the page,
 * and the page's theme decides which one shows, the theme the script set or the system's where no
 * script ran, as it decides each copy's colors.
 */
const ThemeName = ({ of }: { readonly of: 'page' | 'other' }) => (
    <>
        <span className={of === 'page' ? 'dk-only-light' : 'dk-only-dark'}>Light</span>
        <span className={of === 'page' ? 'dk-only-dark' : 'dk-only-light'}>Dark</span>
    </>
);

/**
 * Code in a state's chip, each of its words in a span of its own, so a line breaks between words
 * and never shows a part of a class as if it were one.
 */
const Words = ({ of }: { readonly of: string }) =>
    of
        .trim()
        .split(/\s+/)
        .map((word, index) => (
            <Fragment key={index}>
                {index === 0 ? null : ' '}
                <span className="site-word">{word}</span>
            </Fragment>
        ));

/** A file the site serves, such as a picture a state draws, by its address under the site's base. */
const served = (name: string) => `${BASE}${name}`;

/** The kit's class for a picture of one theme, by the class for the other theme's picture. */
const OTHER_THEMES: Readonly<Record<string, string>> = {
    'dk-only-light': 'dk-only-dark',
    'dk-only-dark': 'dk-only-light',
};

/** A class list with each picture of one theme marked for the other. */
const swappedIn = (className: unknown) =>
    typeof className === 'string'
        ? className
              .split(' ')
              .map((name) => OTHER_THEMES[name] ?? name)
              .join(' ')
        : className;

/** The props of an element this reads: its class list and its children. */
type Drawn = { readonly className?: unknown; readonly children?: ReactNode };

/** Whether a node holds a picture of one theme among the elements written in it. */
const holdsPicture = (node: ReactNode): boolean =>
    Array.isArray(node)
        ? node.some(holdsPicture)
        : isValidElement<Drawn>(node) &&
          (swappedIn(node.props.className) !== node.props.className ||
              holdsPicture(node.props.children));

/**
 * A copy in the other theme, each picture of one theme marked for the other, so the copy shows the
 * picture of the theme it is drawn in. The kit shows a picture by the theme on the page's root,
 * which the copy in the other theme is not drawn in. The copy is a preview, which the keyboard and
 * a screen reader pass over, and its code is the live copy's. An element holding no such picture
 * is kept as it is, children and keys included. Only the elements a state writes in its children
 * are read, so a picture passed in another prop, such as a strip's tools, or drawn inside a kit
 * component, would keep its own theme's class.
 */
const inOtherTheme = (node: ReactNode): ReactNode => {
    if (Array.isArray(node)) return node.map(inOtherTheme);
    if (!holdsPicture(node) || !isValidElement<Drawn>(node)) return node;
    const { className, children } = node.props;
    const props = swappedIn(className) === className ? {} : { className: swappedIn(className) };
    if (!holdsPicture(children)) return cloneElement(node, props);
    return Array.isArray(children)
        ? cloneElement(node, props, ...children.map(inOtherTheme))
        : cloneElement(node, props, inOtherTheme(children));
};

/**
 * The class or attribute that makes a state, in a chip under its name, and the other classes of its
 * section's pieces it uses on a line under the chip, so a class a state teaches is in the page's
 * text whatever its copies and code hide. A screen reader hears the chip after hidden words of its
 * own, which never say the code, the name of the panel at the card's foot, and hears the other
 * classes next, in the same paragraph.
 */
const StateChip = ({
    attribute,
    markup,
    pieces,
}: {
    readonly attribute: string;
    readonly markup: string;
    readonly pieces: ReadonlySet<string>;
}) => {
    const others = kitClassesIn(markup, attribute, pieces);
    return (
        <p className="site-state-attribute">
            <span className="dk-visually-hidden">Made with:</span>{' '}
            <code>
                <Words of={attribute} />
            </code>
            {others.length === 0 ? null : (
                <>
                    {' '}
                    <span className="site-state-others dk-muted">
                        <span className="site-state-with">with</span>{' '}
                        <code>
                            <Words of={others.join(' ')} />
                        </code>
                    </span>
                </>
            )}
        </p>
    );
};

/**
 * A copy's drawing, inside the kit's explainer where `by` is set, or as it is. The explainer is the
 * page's frame rather than the state's, so its code leaves it out.
 */
const Explained = ({ by, children }: { readonly by: boolean; readonly children: ReactNode }) =>
    by ? <div className="site-explained dk-explainer">{children}</div> : children;

/**
 * A state's live copy, a group named by the state's name, with what a state drawn alone is shown
 * with before it and after it, each apart from the state's own markup.
 */
const LiveCopy = ({
    state,
    id,
    explained,
    shownWith,
    shownAfter,
}: {
    readonly state: State;
    readonly id: string;
    readonly explained: boolean;
    readonly shownWith: ReactNode;
    readonly shownAfter: ReactNode;
}) => (
    <div className="site-copy" role="group" aria-labelledby={`${id}-name`}>
        <p className="site-copy-label" aria-hidden="true">
            <ThemeName of="page" /> <span className="site-live">Live</span>
        </p>
        {shownWith === undefined ? null : <div className="site-shown-with">{shownWith}</div>}
        <Explained by={explained}>{asShown(state.draw(kit, (name) => name, served))}</Explained>
        {shownAfter === undefined ? null : (
            <div className="site-shown-with site-shown-after dk-stack">{shownAfter}</div>
        )}
    </div>
);

/**
 * One state of a control, in one card: its name as a heading and the code that draws it at the top,
 * then its copies, and its code at the foot. The state is drawn live in the visitor's theme and
 * again in the other theme beside it. The other copy is inert, so the keyboard and a screen reader
 * pass over it, and its ids are its own, so the page never holds one twice. The live copy is a
 * group named by the state's name alone, so a screen reader moving from control to control hears
 * which state it is in. A pictured state's copy in the visitor's theme is inert too, and both its
 * copies are labeled as pictures. Each copy is labeled by its theme's name: the live one marked
 * Live, the other a preview, which the site's script explains when it is tapped, and a picture a
 * picture. Every inert copy is a dk-picture, so a frame, a page that ends in a tab bar or a toast
 * in one is not the page's own, and a page's main in one is drawn as a div, so this page keeps its
 * one main. A picture's words, where it has them, sit under its name, outside both copies, so a
 * screen reader that passes over the picture hears what it holds. A live copy can hold what the
 * page shows the state with after it, apart from the state's own markup, such as what it has done.
 * A state drawn alone has its live copy only, which can also hold what the page shows it with
 * before it, such as a button that shows it. It does nothing until a script attaches it, so its
 * copy waits hidden until `live-script.ts` or `app-pieces-script.ts` shows it, and with no script
 * the card holds its name and its code. The code is closed until a reader opens it: its markup, with the main, the rule a page writes for it where no sheet
 * of the kit holds one, and the React a page writes for it where a component draws it, which the
 * site's script shows as tabs. A piece that only an explainer holds is drawn inside one in each
 * copy, so it takes the sizes and the measure an explainer gives it.
 */
const StateShown = ({
    state,
    pictured,
    alone = false,
    explained = false,
    shownWith,
    shownAfter,
    markup,
    id,
    laidOut,
    pieces,
}: {
    readonly state: State;
    readonly pictured: boolean;
    readonly alone?: boolean;
    readonly explained?: boolean;
    readonly shownWith?: ReactNode;
    readonly shownAfter?: ReactNode;
    readonly markup: string;
    readonly id: string;
    readonly laidOut: boolean;
    /** The pieces its section shows, whose classes its chip lists. */
    readonly pieces: ReadonlySet<string>;
}) => (
    <li
        id={id}
        className={[
            'site-state',
            pictured ? 'site-state-pictured' : null,
            alone ? 'site-state-alone' : null,
            state.phone === true ? 'site-state-phone' : null,
        ]
            .filter(Boolean)
            .join(' ')}
    >
        <div className="site-state-head">
            <h3 className="site-state-name" id={`${id}-name`}>
                {state.name}
            </h3>
            <StateChip attribute={state.attribute} markup={markup} pieces={pieces} />
        </div>
        {state.says === undefined ? null : <p className="site-state-says">{state.says}</p>}
        <div className="site-state-copies" hidden={alone}>
            {pictured ? (
                <div className="site-copy dk-picture" inert>
                    <p className="site-copy-label">
                        <ThemeName of="page" />, a picture
                    </p>
                    <Explained by={explained}>
                        {asShown(
                            state.picture?.(kit, (name) => `${name}-yours`) ??
                                state.draw(kit, (name) => `${name}-yours`, served)
                        )}
                    </Explained>
                </div>
            ) : (
                <LiveCopy
                    state={state}
                    id={id}
                    explained={explained}
                    shownWith={shownWith}
                    shownAfter={shownAfter}
                />
            )}
            {alone ? null : (
                <div className="site-copy site-other dk-picture" inert>
                    <p className="site-copy-label">
                        <ThemeName of="other" />
                        {pictured ? ', a picture' : ', preview only'}
                    </p>
                    <Explained by={explained}>
                        {inOtherTheme(
                            asShown(
                                state.picture?.(kit, (name) => `${name}-other`) ??
                                    state.draw(kit, (name) => `${name}-other`, served)
                            )
                        )}
                    </Explained>
                </div>
            )}
        </div>
        <StateCode state={state} markup={markup} id={id} laidOut={laidOut} />
    </li>
);

/**
 * A state's code, closed until a reader opens it: its markup, the rule a page writes for it where
 * no design-kit sheet holds one, the plain JavaScript that attaches it where its markup needs some,
 * and the React a page writes for it where a component draws it, which the site's script shows as
 * tabs.
 */
const StateCode = ({
    state,
    markup,
    id,
    laidOut,
}: {
    readonly state: State;
    readonly markup: string;
    readonly id: string;
    readonly laidOut: boolean;
}) => (
    <details className="site-code" data-layout={laidOut ? 'laid-out' : 'as-written'}>
        <summary className="dk-muted">
            <span aria-hidden="true">The code</span>
            <span className="dk-visually-hidden">{`The code, ${state.name}`}</span>
        </summary>
        <CodeBlock id={`${id}-markup`} title="Markup" of={state.name} code={markup} />
        {state.css === undefined ? null : (
            <CodeBlock id={`${id}-css`} title="CSS" of={state.name} code={state.css} />
        )}
        {state.js === undefined ? null : (
            <CodeBlock id={`${id}-js`} title="JavaScript" of={state.name} code={state.js} />
        )}
        {state.react === undefined ? null : (
            <CodeBlock id={`${id}-react`} title="React" of={state.name} code={state.react} />
        )}
    </details>
);

/**
 * Nothing, or a build that fails where a control drawn alone has other than one live state, or
 * where something to show a state with is given to a control not drawn alone, rather than a page
 * that draws it twice or under a picture.
 */
const checkedAlone = (control: Control, shownWith: ReactNode) => {
    if (control.alone === true) {
        if (control.states.length !== 1)
            throw new Error(`${control.name} is drawn alone, so it holds one state`);
        if (control.pictured === true || control.states.some((state) => state.pictured))
            throw new Error(`${control.name} is drawn alone, so it is live, not pictured`);
    } else if (shownWith !== undefined) {
        throw new Error(`${control.name} is shown with something but is not drawn alone`);
    }
    return null;
};

/** Whether a state of a control is drawn as a picture, by its control's word or its own. */
const picturedIn = (control: Control, state: State) => control.pictured ?? state.pictured ?? false;

/**
 * What the page shows each state with after it, by the state's name, or a build that fails where
 * one names no live state of the controls, rather than words that are never shown or sit under a
 * picture.
 */
const checkedAfter = (
    controls: readonly Control[],
    shownAfter: Readonly<Record<string, ReactNode>>
) => {
    const live = controls.flatMap((control) =>
        control.states.filter((state) => !picturedIn(control, state)).map(({ name }) => name)
    );
    const stray = Object.keys(shownAfter).filter((name) => !live.includes(name));
    if (stray.length > 0) throw new Error(`shown after no live state: ${stray.join(', ')}`);
    return shownAfter;
};

/** Whether every state of a control is drawn as a picture. */
const isPictured = (control: Control) =>
    control.states.every((state) => picturedIn(control, state));

/**
 * A section's lead, the paragraph under its heading on every page of states: what the piece is and
 * when to use it, and after it any note of the page's own, such as where a pictured state works,
 * in the same paragraph. A section with no words of its own fails the build rather than reach the
 * page bare.
 */
const Lead = ({ control, note }: { readonly control: Control; readonly note?: ReactNode }) => {
    if (control.lead.trim() === '') throw new Error(`${control.name} has no lead`);
    return (
        <p className="site-lead">
            {control.lead}
            {note === undefined ? null : <> {note}</>}
        </p>
    );
};

/** A state's card's id, which its heading's id and its code blocks' ids start with. */
const stateIdOf = (control: Control, state: State) => `${idOf(control.name)}-${idOf(state.name)}`;

/**
 * Links to each state of a section on the pages of states, after its lead, so a state far down a
 * long section is one link from its start. Each leads to its state's card, and the list is named
 * for its section, since two sections can name a state alike. A section of one state has none,
 * since its state follows the lead, and the own palette page's few states follow their paragraph.
 * The wrapper that draws them as design-kit's contents list is a plain one, not a nav, so a page of
 * many sections gains no landmark for each.
 */
const StateLinks = ({ control }: { readonly control: Control }) =>
    control.states.length < 2 ? null : (
        <div className="dk-contents">
            <ul className="site-state-links" role="list" aria-label={`States of ${control.name}`}>
                {control.states.map((state) => (
                    <li key={state.name}>
                        <a href={`#${stateIdOf(control, state)}`}>{state.name}</a>
                    </li>
                ))}
            </ul>
        </div>
    );

/**
 * Each control under its own heading, with its lead and links to each of its states, then each of
 * its states, its two copies side by side, or one above the other at the column's full width where
 * `wide` is set, then the tests that check it and the link back to the list of sections. A
 * control's note joins its lead, what a control alone is shown with sits in its live copy before
 * the state, and what a state is shown with after it, by the state's name, sits after it there.
 * Where `explained` is set, each copy is drawn inside the kit's explainer.
 */
const Shown = ({
    controls,
    build: { markup, commit },
    wide = false,
    explained = false,
    notes = {},
    shownWith = {},
    shownAfter = {},
}: {
    readonly controls: readonly Control[];
    readonly build: Build;
    readonly wide?: boolean;
    readonly explained?: boolean;
    readonly notes?: Readonly<Record<string, ReactNode>>;
    readonly shownWith?: Readonly<Record<string, ReactNode>>;
    readonly shownAfter?: Readonly<Record<string, ReactNode>>;
}) =>
    controls.map((control) => (
        <section key={control.name}>
            {checkedAlone(control, shownWith[control.name])}
            <h2 id={idOf(control.name)}>{control.name}</h2>
            <Lead control={control} note={notes[control.name]} />
            <StateLinks control={control} />
            <ul
                className={wide || control.alone ? 'site-states site-states-wide' : 'site-states'}
                role="list"
            >
                {control.states.map((state) => (
                    <StateShown
                        key={state.name}
                        state={state}
                        pictured={picturedIn(control, state)}
                        alone={control.alone ?? false}
                        explained={explained}
                        shownWith={shownWith[control.name]}
                        shownAfter={checkedAfter(controls, shownAfter)[state.name]}
                        markup={markupFor(markup, control, state)}
                        id={stateIdOf(control, state)}
                        laidOut={control.laidOut ?? false}
                        pieces={piecesOf(control)}
                    />
                ))}
            </ul>
            <Tests group={groupOf(control.name)} commit={commit} />
            <BackToContents />
        </section>
    ));

/**
 * A note after the lead of each control on the controls page with a state pictured, leading to the
 * section where it is shown working and naming the button to press there, to live navigation drawn
 * the same way where the picture is navigation, or to the script a page writes for it in the
 * reference of the version the site pins, where the site attaches none. A control has one note, so
 * the fields' note also says their errors are written into this page.
 */
const pictureNoteWords = (version: string): Readonly<Record<string, ReactNode>> => ({
    Buttons: (
        <>
            The page numbers and the busy button are pictures here. The row at the foot of{' '}
            <a href={RELEASES}>Releases</a> is a live one, and to see a busy button work, press Save
            the round on the Behavior page, under{' '}
            <a href={`${BEHAVIOR_PAGE}#a-busy-button`}>A busy button</a>.
        </>
    ),
    Callouts: (
        <>
            The failure with Try again is a picture here. To see one work, press Show the failure on
            the Behavior page, under{' '}
            <a href={`${BEHAVIOR_PAGE}#loading-and-a-failure`}>Loading, and a failure</a>.
        </>
    ),
    'Loading and progress': (
        <>
            The part of the page that is loading is a picture here. To see one work, press Load
            again on the Behavior page, under{' '}
            <a href={`${BEHAVIOR_PAGE}#loading-and-a-failure`}>Loading, and a failure</a>.
        </>
    ),
    Pills: (
        <>
            The links among pages are a picture here. The site&rsquo;s own navigation, at the top of
            this page, is the live one.
        </>
    ),
    Tabs: (
        <>
            The links in a row are a picture here. The row at the top of{' '}
            <a href={TOGETHER}>The pieces together</a> is a live one.
        </>
    ),
    Fields: (
        <>
            The drop zones are pictures here, since a page marks a file dragged over one with a
            script of its own, which also keeps a dropped file from opening in place of the page.
            The reference holds it, under{' '}
            <a
                href={`${SOURCE}/blob/design-kit-v${version}/packages/design-kit/REFERENCE.md#a-drop-zone`}
            >
                A drop zone
            </a>
            . The errors here are written into this page, so they stay while you fix them. To see
            design-kit clear one, try{' '}
            <a href={`${BEHAVIOR_PAGE}#a-refused-form`}>the first form on the Behavior page</a>.
        </>
    ),
});

/**
 * The notes, or a build that fails where a control with a pictured state has none, or a note names
 * no such control, rather than a picture with no way to its working copy.
 */
const picturedNotes = (version: string) => {
    const words = pictureNoteWords(version);
    const pictured = CONTROLS.filter(
        (control) => control.pictured === true || control.states.some((state) => state.pictured)
    ).map(({ name }) => name);
    const missing = pictured.filter((name) => !Object.hasOwn(words, name));
    if (missing.length > 0) throw new Error(`no note leads from ${missing.join(', ')}`);
    const stray = Object.keys(words).filter((name) => !pictured.includes(name));
    if (stray.length > 0) throw new Error(`a note names no pictured control: ${stray.join(', ')}`);
    return words;
};

const APP_PIECES = ROUTES.find(({ file }) => file === 'app-pieces/index.html')?.path ?? BASE;

/** The remote screen's control, by the name its heading, its id, its note and its keys go by. */
const REMOTE = 'Remote screen';

/** The remote screen's one state, by its name. */
const REMOTE_STATE = 'A screen to take control of';

/** The row that is off, by its state's name. */
const OFF_ROW_STATE = 'A row that is off';

/** The toast's control, by the name its heading, its id, its tests and its note go by. */
const TOAST = 'Toast';

/** The panel's control, by the name its heading, its id, its tests and its note go by. */
const PANEL = 'Panel under its button';

/**
 * A note after the lead of each control on the controls page whose errors are written into this
 * page, saying so and leading to the form design-kit clears one in.
 */
const ERROR_NOTE_WORDS: Readonly<Record<string, ReactNode>> = {
    'Checkbox field': (
        <>
            The error here is written into this page, so it stays while you check the box. To see
            design-kit clear one, try{' '}
            <a href={`${BEHAVIOR_PAGE}#a-refused-form`}>the first form on the Behavior page</a>.
        </>
    ),
};

/**
 * The notes, or a build that fails where a note names no control on the page, or a control a
 * pictured note or the toast's note already names, rather than a note that is never shown or one
 * that hides another.
 */
const errorNotes = (version: string) => {
    const names = CONTROLS.map(({ name }) => name);
    const keys = Object.keys(ERROR_NOTE_WORDS);
    const stray = keys.filter((name) => !names.includes(name));
    if (stray.length > 0) throw new Error(`an error note names no control: ${stray.join(', ')}`);
    const pictured = pictureNoteWords(version);
    const taken = keys.filter((name) => Object.hasOwn(pictured, name) || name === TOAST);
    if (taken.length > 0) throw new Error(`a control has two notes: ${taken.join(', ')}`);
    return ERROR_NOTE_WORDS;
};

/**
 * Each note on the controls page, after its control's lead: the ones that lead from a picture to
 * its working copy, the ones that say the errors under a control are written into this page, the
 * panel's, which says what a page adds to the code shown, and the toast's, which names the button
 * that shows one, says how long each kind stays and the key that reaches its action, and leads to
 * the toast in an app's frame.
 */
const controlNotes = (version: string) => ({
    ...picturedNotes(version),
    ...errorNotes(version),
    [PANEL]: (
        <>
            Clear works here by a script of this page&rsquo;s own. design-kit gives it no action, so
            your page turns the choices off. To close the panel as focus leaves it, attach its
            button with <code>attachPopover</code>, or <code>usePopover</code> in React, as the
            reference shows under{' '}
            <a
                href={`${SOURCE}/blob/design-kit-v${version}/packages/design-kit/REFERENCE.md#a-panel-under-its-button`}
            >
                A panel under its button
            </a>
            .
        </>
    ),
    [TOAST]: (
        <>
            Press Save round 3 to show one. A toast with Undo stays until you press Undo or close
            it, and F8 moves focus to Undo from anywhere on the page. Undo then shows a toast with
            no action, which leaves after five seconds, though not while the pointer is over it or
            focus is in it. The toast inside an app&rsquo;s frame is under{' '}
            <a href={`${APP_PIECES}#app-frame`}>App frame</a> on App pieces, in both themes.
        </>
    ),
});

/**
 * The button that shows the toast, in its live copy, hidden until `live-script.ts` attaches it,
 * since with no script it would do nothing.
 */
const TOAST_SHOW = {
    [TOAST]: (
        <button type="button" className="dk-button site-toast-show" hidden>
            Save round 3
        </button>
    ),
};

/**
 * How to see the other theme live, which every page whose look the theme changes says. Theme is
 * the name the switch in the site's header shows at any width and text size.
 */
const THEME_CHOICE = 'To see the other theme live, choose it from Theme at the top of the page.';

/** How a page of states shows each state, which it opens with unless it says so in its own words. */
const SHOWN_LIVE_AND_PREVIEW =
    'Each state is shown live in your theme, marked Live, and as a preview in the other theme.';

/**
 * How to read a page of states, which every one of them shares, closed after its lead and its list
 * of contents as the tests that check a section are closed under it, since a returning reader needs
 * it once and the pieces are what a reader comes for: how each state is shown, how to see the
 * other theme live, where the class or attribute that makes a state sits, and how to open and copy
 * its code. A page whose states are shown another way opens with its own words in place of the
 * first sentence, and a page with more to say, such as which states are pictures and why, says it
 * in a paragraph of its own after the shared one.
 */
const StatesIntro = ({
    opening = SHOWN_LIVE_AND_PREVIEW,
    own,
}: {
    readonly opening?: ReactNode;
    readonly own?: ReactNode;
}) => (
    <details className="site-reading">
        <summary className="dk-muted">How to read this page</summary>
        <p>
            {opening} {THEME_CHOICE} Each state&rsquo;s name is followed by the class or attribute
            that makes it. The code at the foot of each state holds its markup, with its CSS or
            React where it has them, and Copy copies the one in view.
        </p>
        {own === undefined ? null : <p>{own}</p>}
    </details>
);

/**
 * Each state of the controls, in the order a reader works with them: the buttons, fields, checkbox
 * fields, steppers, dialogs and panels under a button a page asks with, then the callouts, the
 * toast, the waits and progress it answers with, then the theme switch and the copy button, then
 * pills, badges, tabs and eyebrows.
 */
export const Controls = ({ build }: { readonly build: Build }) => (
    <Page
        build={build}
        current="controls/index.html"
        title="Controls"
        lead={
            <>
                Controls are what a visitor presses, fills in or reads. Each is here in every state
                it can be in.
            </>
        }
        intro={
            <StatesIntro
                own={
                    <>
                        A few states are pictures in both themes instead, since a live copy would
                        act as the page loads, need a script this page does not attach, or add a
                        second set of places to go. Each one&rsquo;s section says where to find a
                        live one or the script that makes one.
                    </>
                }
            />
        }
        sections={listed(CONTROLS.map(({ name }) => name))}
    >
        <Shown
            controls={CONTROLS}
            build={build}
            notes={controlNotes(build.version)}
            shownWith={TOAST_SHOW}
        />
    </Page>
);

/**
 * The controls, or a build that fails where a pictured state says nothing of what a screen reader
 * finds in it, or a live state says something of its own, rather than a picture a screen reader
 * passes over in silence or words that repeat what the live copy reads.
 */
const said = (controls: readonly Control[]) => {
    const states = controls.flatMap((control) =>
        control.states.map((state) => ({
            state,
            pictured: (control.pictured ?? state.pictured) === true,
        }))
    );
    const silent = states.filter(({ state, pictured }) => pictured && !state.says?.trim());
    if (silent.length > 0)
        throw new Error(
            `no words say what ${silent.map(({ state }) => state.name).join(', ')} holds`
        );
    const stray = states.filter(({ state, pictured }) => !pictured && state.says !== undefined);
    if (stray.length > 0)
        throw new Error(
            `a live state has words of its own: ${stray.map(({ state }) => state.name).join(', ')}`
        );
    return controls;
};

/**
 * The notes after the leads of the button grid, the rows and the remote screen, each saying how to
 * try it.
 */
const APP_NOTE_WORDS: Readonly<Record<string, ReactNode>> = {
    'Button grid': (
        <>
            To see a grid work by the arrow keys, tab to the cards on the Behavior page, under{' '}
            <a href={`${BEHAVIOR_PAGE}#arrow-keys-through-a-grid`}>Arrow keys through a grid</a>.
        </>
    ),
    Rows: (
        <>
            Press Bolt, the row that is off, and the page stays where it is. Press Acme or Crux and
            the page opens again with that brand in its query, shown in the line after the rows.
        </>
    ),
    // Its first sentence finishes the lead, which holds two sentences at most, in one paragraph.
    [REMOTE]: (
        <>
            design-kit draws the screen, shows whether you are in control and says how to give back
            control. Take control and type on a keyboard, and the latest keys the page would send to
            Office PC are listed after the screen. While you are in control, every key goes to
            Office PC, Tab included. The picture is a still one, since no computer is connected
            here. Press Stop the picture to see the screen when its stream stops, and Start the
            picture to bring it back.
        </>
    ),
};

/**
 * What the page shows two states with after them. The remote screen's live copy has a button that
 * stops its picture and starts it again, as a stream would, and the keys it would send, in a code
 * block after the screen and outside it, so a reader finds them in the page once control is given
 * back. The block is no live region, since a screen reader would read every key over what the
 * screen says as control changes. The row that is off has the address's query under it, for a
 * phone whose address bar hides it, drawn once the script can say it. `app-pieces-script.ts`
 * attaches both.
 */
const APP_AFTER = {
    [REMOTE_STATE]: (
        <>
            <p>
                <button type="button" className="dk-button site-picture">
                    Stop the picture
                </button>
            </p>
            <p className="dk-code-title" id="office-pc-keys-title">
                Latest keys for Office PC
            </p>
            <pre
                className="dk-code"
                role="region"
                aria-labelledby="office-pc-keys-title"
                tabIndex={0}
                translate="no"
            >
                <code className="site-remote-keys">No keys yet.</code>
            </pre>
        </>
    ),
    [OFF_ROW_STATE]: (
        <p className="site-query" hidden>
            Query: none
        </p>
    ),
};

/** The notes, or a build that fails where a note names no piece on the page. */
const appNotes = () => {
    const names = APP.map(({ name }) => name);
    const stray = Object.keys(APP_NOTE_WORDS).filter((name) => !names.includes(name));
    if (stray.length > 0) throw new Error(`a note names no app piece: ${stray.join(', ')}`);
    return APP_NOTE_WORDS;
};

/**
 * An app's frame and tab bar as pictures, each saying what a screen reader finds in it, and the
 * pieces a screen holds, live, in the order the screen reads.
 */
export const App = ({ build }: { readonly build: Build }) => (
    <Page
        build={build}
        current="app-pieces/index.html"
        title="App pieces"
        lead={
            <>
                App pieces build a page that works like a phone app: a frame that fills the screen,
                a tab bar, a raised panel, tiles, rows, a pinned table, button grids and a remote
                screen. Use them where a screen has one main job, with its main button and its
                places to go under the thumb.
            </>
        }
        intro={
            <StatesIntro
                own={
                    <>
                        The frame and the tab bar are pictures in both themes instead, since a live
                        copy would give this page a second main heading and a second set of places
                        to go. Under each picture&rsquo;s name, a sentence says what a screen reader
                        finds in it. The remote screen is shown live only, since it is dark in both
                        themes.
                    </>
                }
            />
        }
        sections={listed(APP.map(({ name }) => name))}
    >
        <Shown controls={said(APP)} build={build} notes={appNotes()} shownAfter={APP_AFTER} />
    </Page>
);

/** A tile in the raised panel: a piece of this page, leading to where it is shown alone. */
const ALONE = [
    {
        title: 'Raised panel',
        detail: 'The one thing to pick up again',
        href: `${APP_PIECES}#raised-panel`,
    },
    {
        title: 'Tiles',
        detail: 'Places to go, each in a color of its own',
        href: `${APP_PIECES}#tiles`,
    },
    { title: 'Tabs', detail: 'Pages or toggles in a row', href: `${CONTROLS_PAGE}#tabs` },
] as const;

/**
 * The newer pieces stacked as an app's home page stacks them, live, each leading to a page of the
 * site: a masthead with its row of tabs on its rule and a button that opens a dialog of the
 * grounds, a raised panel of tiles, and the site's pages as tiles in columns with their drawings.
 * The button waits hidden until `live-script.ts` attaches the dialog, so no control is dead
 * without it.
 */
export const Together = ({ build }: { readonly build: Build }) => (
    <Page
        build={build}
        current="together/index.html"
        title="The pieces together"
        lead={
            <>
                This page puts the design-kit pieces together the way an app&rsquo;s home page
                would. Each piece stands apart from what it sits on by its edge or by its ground,
                the background color it is drawn on.
            </>
        }
        intro={
            <p>
                A row of tabs sits over a raised panel of tiles, with more tiles in columns under
                it. Every piece is live and opens a page of this site. To see which ground each
                piece sits on, press The grounds. {THEME_CHOICE}
            </p>
        }
    >
        <section className="site-together">
            <div className="site-masthead">
                <div className="site-masthead-head">
                    <h2>Pieces</h2>
                    <button
                        type="button"
                        className="dk-button site-grounds-show"
                        aria-haspopup="dialog"
                        aria-controls="together-grounds"
                        hidden
                    >
                        <svg
                            className="dk-icon"
                            aria-hidden="true"
                            focusable="false"
                            viewBox="0 0 24 24"
                        >
                            <path d="M12 3 3 8l9 5 9-5-9-5Z" />
                            <path d="m3 13 9 5 9-5" />
                        </svg>
                        The grounds
                    </button>
                </div>
                <nav aria-label="Pieces">
                    <ul className="dk-tabs dk-tabs-on-rule" role="list">
                        <li>
                            <a className="dk-tab" href={TOGETHER} aria-current="page">
                                Together
                            </a>
                        </li>
                        <li>
                            <a className="dk-tab" href={CONTROLS_PAGE}>
                                Controls
                            </a>
                        </li>
                        <li>
                            <a className="dk-tab" href={APP_PIECES}>
                                App pieces
                            </a>
                        </li>
                    </ul>
                </nav>
            </div>
            <div className="dk-panel dk-panel-raised">
                <h3 className="dk-panel-title">Each piece here, shown alone</h3>
                <p>Each opens the piece on its own page, in every state and both themes.</p>
                <ul className="dk-rows dk-rows-tiles" role="list">
                    {ALONE.map(({ title, detail, href }) => (
                        <li key={href}>
                            <a className="dk-row" href={href}>
                                <span className="dk-row-text">
                                    <span className="dk-row-title">{title}</span>
                                    <span className="dk-visually-hidden">,</span>{' '}
                                    <span className="dk-row-detail">{detail}</span>
                                </span>
                                <span className="dk-row-sign" aria-hidden="true">
                                    ›
                                </span>
                            </a>
                        </li>
                    ))}
                </ul>
            </div>
            <PageTiles />
            <dialog
                className="dk-dialog"
                id="together-grounds"
                aria-labelledby="together-grounds-title"
            >
                <h2 className="dk-dialog-title" id="together-grounds-title" tabIndex={-1} autoFocus>
                    The grounds on this page
                </h2>
                <form className="dk-close" method="dialog">
                    <button
                        type="submit"
                        className="dk-button dk-button-text dk-button-quiet"
                        value="close"
                    >
                        <span aria-hidden="true">×</span>
                        <span className="dk-visually-hidden">Close</span>
                    </button>
                </form>
                <ul role="list">
                    <li>
                        The page, on <code>--dk-bg</code>.
                    </li>
                    <li>
                        The raised panel, on <code>--dk-raised</code>, drawn by its edge and shadow.
                    </li>
                    <li>
                        A tile on the raised panel, on <code>--dk-surface</code>.
                    </li>
                    <li>
                        A tile on the page, on <code>--dk-surface</code>, its drawing on{' '}
                        <code>--dk-bg</code>.
                    </li>
                    <li>
                        This dialog, on <code>--dk-raised</code> over the scrim.
                    </li>
                </ul>
            </dialog>
        </section>
    </Page>
);

/**
 * A content page, a picture beside its facts, bands with a hero and a group of sections as
 * pictures, each the column's full width, as a band runs the width of the screen, and a band that
 * stays dark, the stacks, split rows, notes and numerals, live, each in the order the layouts list
 * them, as the list of sections is.
 */
export const Layouts = ({ build }: { readonly build: Build }) => (
    <Page
        build={build}
        current="layouts/index.html"
        title="Layouts"
        lead={
            <>
                Layouts set out a page and the parts inside it: a content page for a page of words,
                a picture beside its facts for a page about one thing, bands with a hero for a
                landing page, groups of sections side by side, and the stacks, split rows, notes and
                numerals that go inside any of them. Each spaces what it holds, so a page needs no
                spacing rules of its own. A dark part changes only the colors, and keeps a band or
                another part dark on a light page.
            </>
        }
        intro={
            <StatesIntro
                own={
                    <>
                        Content page, Picture beside its facts, Bands and a hero, and Groups of
                        sections are shown as pictures in both themes instead, since a live copy
                        would give this page a second main heading. Each picture fits this column,
                        and so does the live dark band, though on a real page a band runs the full
                        width of the screen.
                    </>
                }
            />
        }
        sections={listed(LAYOUTS.map(({ name }) => name))}
    >
        {LAYOUTS.map((control) => (
            <Shown
                key={control.name}
                controls={[control]}
                build={build}
                wide={control.pictured === true}
            />
        ))}
    </Page>
);

/**
 * The skip link with its lead and its code, and each state of the strip, a site's header and the
 * footer, as pictures, each with its lead.
 */
export const Chrome = ({ build }: { readonly build: Build }) => (
    <Page
        build={build}
        current="page-chrome/index.html"
        title="Page chrome"
        lead={
            <>
                Page chrome is what sits around a demo&rsquo;s content: a skip link, a strip across
                the top that says whose demo it is, a header for a site&rsquo;s own pages and a
                footer. Every demo built with design-kit puts the same links in the same places. The
                strip links to Jason Poteet&rsquo;s portfolio, so it is meant for his demos. The
                footer links a demo&rsquo;s own source and license, and the skip link and the site
                header work on any site.
            </>
        }
        intro={
            <StatesIntro
                opening={
                    <>
                        The skip link and site header around this page are live design-kit pieces,
                        drawn in your theme, and its footer is this site&rsquo;s own, drawn in the
                        style shown under Footer. Each state of the strip, site header and footer is
                        a picture in both themes, since a live copy would add a second set of the
                        page&rsquo;s links.
                    </>
                }
            />
        }
        sections={listed([SKIP_LINK, ...CHROME].map(({ name }) => name))}
    >
        <section>
            <h2 id={idOf(SKIP_LINK.name)}>{SKIP_LINK.name}</h2>
            <Lead
                control={SKIP_LINK}
                note={
                    <>
                        It stays out of sight until then, so reload this page and press Tab, or
                        Option Tab in Safari, to see it.
                    </>
                }
            />
            <p>
                It leads to the element whose id it names, <code>main-content</code> unless{' '}
                <code>target</code> names a different id, and that element needs{' '}
                <code>tabindex="-1"</code> so it can take focus.
            </p>
            <StateCode
                state={skipLink}
                markup={markupFor(build.markup, SKIP_LINK, skipLink)}
                id={`${idOf(SKIP_LINK.name)}-${idOf(skipLink.name)}`}
                laidOut
            />
            <Tests group={groupOf(SKIP_LINK.name)} commit={build.commit} />
            <BackToContents />
        </section>
        <Shown controls={CHROME} build={build} wide />
    </Page>
);

/** An explainer's layout as a picture, and each piece it holds, live. */
export const Pieces = ({ build }: { readonly build: Build }) => (
    <Page
        build={build}
        current="explainer-pieces/index.html"
        title="Explainer pieces"
        lead={
            <>
                Explainer pieces build a demo&rsquo;s &ldquo;How it works&rdquo; page, the one its
                strip and footer link to: the layout, steps, panels, tables and code blocks. Use
                them to explain in plain words how a demo works, one numbered section at a time.
            </>
        }
        intro={
            <StatesIntro
                own={
                    <>
                        The layout of a How it works page is a picture in both themes instead, since
                        a live copy would give this page a second main heading. The steps, panels,
                        tables and code blocks are each shown inside that layout, at the sizes and
                        width it gives them.
                    </>
                }
            />
        }
        sections={listed(EXPLAINER.map(({ name }) => name))}
    >
        {EXPLAINER.map((control) => (
            <Shown
                key={control.name}
                controls={[control]}
                build={build}
                wide={isPictured(control)}
                explained={!isPictured(control)}
                notes={
                    isPictured(control)
                        ? {
                              [control.name]: (
                                  <>
                                      This site&rsquo;s own How it works page,{' '}
                                      <a href={ABOUT}>How design-kit works</a>, is a live one.
                                  </>
                              ),
                          }
                        : {}
                }
            />
        ))}
    </Page>
);

/**
 * The groups of the tokens page's sizes, type and motion, the spacing scale first, by the id each
 * heading carries and its name, which the list of sections names under that section and the
 * headings read.
 */
const SCALE_HEADINGS = [
    { id: 'spacing', name: 'Spacing' },
    ...SCALE_GROUPS,
] as const satisfies readonly Listed[];

/**
 * The tokens page's sections, by the id each heading carries and its name, which the list of
 * sections and the headings both read, so the two cannot drift. The ids are the ones the explainer
 * links to.
 */
const TOKEN_SECTIONS = [
    { id: 'color', name: 'Color' },
    { id: 'contrast', name: 'Contrast' },
    { id: 'scale', name: 'Sizes, type and motion', groups: SCALE_HEADINGS },
    { id: 'theme', name: 'How the theme is chosen' },
] as const satisfies readonly Listed[];

/** A section heading on the tokens page, named as the list of sections names it. */
const TokenHeading = ({ id }: { readonly id: (typeof TOKEN_SECTIONS)[number]['id'] }) => (
    <h2 id={id}>{TOKEN_SECTIONS.find((section) => section.id === id)?.name}</h2>
);

/** A heading of a group of sizes, type and motion, named as the list of sections names it. */
const ScaleHeading = ({ id }: { readonly id: (typeof SCALE_HEADINGS)[number]['id'] }) => (
    <h3 id={id}>{SCALE_HEADINGS.find((group) => group.id === id)?.name}</h3>
);

/**
 * The color roles in both themes, the contrast of every pairing, the sizes, type and motion, and
 * the theme.
 */
export const Tokens = ({ build }: { readonly build: Build }) => {
    const declared = declaredIn(build.sheets);
    return (
        <Page
            build={build}
            current="tokens/index.html"
            title="Tokens and theme"
            lead={
                <>
                    Tokens are the named colors, sizes and waits that every design-kit piece is
                    drawn from. Your own styles can use them too and match the pieces.
                </>
            }
            intro={
                <p>
                    Every name starts with <code>--dk-</code>, so it never clashes with your
                    page&rsquo;s own names. Use one as you would any custom property, such as{' '}
                    <code>padding: var(--dk-space-4)</code>. The properties design-kit leaves for a
                    page to set, such as <code>--dk-focus</code>, and the layer a page puts its own
                    rules in are on A page&rsquo;s own palette.
                </p>
            }
            sections={TOKEN_SECTIONS}
        >
            <section>
                <TokenHeading id="color" />
                <p>
                    Each color has a role, such as text or the page itself, and a value in each
                    theme, both shown whatever theme you are in. Choose by role, so text is{' '}
                    <code>--dk-fg</code> and a card is <code>--dk-surface</code>, and it stays right
                    in both themes. To change a role in every piece at once, set it again on your
                    page&rsquo;s root as one <code>light-dark()</code> that holds both themes, as{' '}
                    <a href={OWN_PALETTE}>A page&rsquo;s own palette</a> does.
                </p>
                <Colors declared={declared} />
                <Tests group="Color" commit={build.commit} />
                <BackToContents />
            </section>
            <section>
                <TokenHeading id="contrast" />
                <p>
                    Contrast is how far apart two colors are in brightness, written as a ratio.
                    WCAG, the web&rsquo;s accessibility guidelines, asks for 4.5 to 1 between text
                    and its background and 3 to 1 for the edge of a control. Every pairing here
                    meets that in both themes, so pair colors as they are paired here. In each
                    theme&rsquo;s grid the drawn color runs across the top and the ground it sits on
                    down the side, in one order for both themes with the least to spare first, and a
                    dash marks a pairing design-kit never makes. The page shows both themes&rsquo;
                    grids whatever theme you are in. The figures come from this version&rsquo;s
                    tokens and are rounded down, and tests check each one before a release.
                </p>
                <Contrast declared={declared} />
                <Tests group="Contrast" commit={build.commit} />
                <BackToContents />
            </section>
            <section>
                <TokenHeading id="scale" />
                <p>
                    This section holds every size, type step and wait, then the shadows, the stack
                    order, the scrim and the grounds. Sizes that should grow with the reader&rsquo;s
                    text size are in rem. Code inside a sentence is in em, so it matches the words
                    around it. Borders, the focus ring and shadows are in px, since they stay the
                    same size.
                </p>
                <ScaleHeading id="spacing" />
                <p>
                    Steps 1 to 3 space the parts inside a piece, such as a label and its field or
                    the buttons in a row. Steps 4 to 6 pad a piece and set pieces apart, such as the
                    inside of a card or the room above a page&rsquo;s title. Steps 6 to 8 set a
                    page&rsquo;s own sections apart, step 6 on an explainer and step 7 on a content
                    page, a band or a group of sections.
                </p>
                <Spaces declared={declared} />
                <ScaleHeading id="type" />
                <p>
                    <code>--dk-text-numeral</code> is for a score read from across a table.
                </p>
                <TypeScale declared={declared} />
                <Scale declared={declared} group="type" />
                <ScaleHeading id="radius" />
                <p>
                    The pill radius is set far larger than any tab or tag is tall, so their ends are
                    always fully round.
                </p>
                <Scale declared={declared} group="radius" />
                <ScaleHeading id="motion" />
                <p>
                    The durations set how long motion takes, such as a hover or a sheet arriving,
                    and a reader who turns on reduced motion gets none. <code>--dk-wait</code> is a
                    delay, not a motion. A piece waits that long before it shows something is busy,
                    such as a busy button turning gray or a loading line appearing, so a fast answer
                    shows nothing. Reduced motion and forced colors both keep it.
                </p>
                <Scale declared={declared} group="motion" />
                <ScaleHeading id="sizes" />
                <p>
                    These include the height of a field, the smallest target a thumb presses, and
                    the width of the page&rsquo;s column and of a line of reading. The sizes worked
                    out from other tokens or from the screen, such as the insets that keep a page
                    clear of a phone&rsquo;s edges, are folded under the table.
                </p>
                <Scale declared={declared} group="sizes" show="set" />
                <details className="site-worked">
                    <summary className="dk-muted">
                        Sizes worked out from other tokens or the screen
                    </summary>
                    <Scale declared={declared} group="sizes" show="worked" />
                </details>
                <ScaleHeading id="layers" />
                <p>
                    Shadows lift a piece off the page. The stack order sets what sits over what, the
                    bars under the toast and the skip link over everything. A ground is the
                    background a container such as a panel or a dialog sets for what it holds. The
                    layer a page puts its own rules in, and the properties it sets, are on{' '}
                    <a href={OWN_PALETTE}>A page&rsquo;s own palette</a>.
                </p>
                <Scale declared={declared} group="layers" />
                <Tests group="Sizes, type and motion" commit={build.commit} />
                <BackToContents />
            </section>
            <section>
                <TokenHeading id="theme" />
                <p>
                    The theme script runs before anything is drawn, so a page never flashes the
                    wrong theme. With scripts on, you choose Light, Dark or System from Theme at the
                    top of the page. Your choice is saved for every page on design-kit.dev and
                    reaches your other tabs. System, or no saved choice, follows your system&rsquo;s
                    setting. With scripts off, the page follows your system&rsquo;s setting and does
                    not use a saved choice.
                </p>
                <Tests group="How the theme is chosen" commit={build.commit} />
                <BackToContents />
            </section>
        </Page>
    );
};

/** A behavior's markup, or a build that fails, rather than a page that shows an empty block. */
const behaviorMarkup = (markup: Build['markup'], behavior: Behavior) => {
    const found = markup[behaviorKey(behavior)];
    if (found === undefined) throw new Error(`no markup was laid out for ${behaviorKey(behavior)}`);
    return found;
};

type BehaviorName = (typeof BEHAVIORS)[number]['name'];

/**
 * What each behavior's section says before it, and what only the site adds beside it, the words
 * a failed load puts in its alert.
 */
const BEHAVIOR_WORDS: Readonly<
    Record<BehaviorName, { readonly about: ReactNode; readonly beside?: ReactNode }>
> = {
    'A refused form': {
        about: (
            <p>
                Press Save rule with the fields empty, or with an address that is not one, and
                design-kit stops the submit, draws what is wrong in each field and moves focus to
                the first field in error. It says that field&rsquo;s name and error on the status
                line, and how many fields need attention where more are wrong. With both fields
                right, the page saves and says so.
            </p>
        ),
    },
    'A busy button': {
        about: (
            <p>
                Press Save the round. The button stops taking presses at once, so a second press
                does nothing, but keeps its look for <code>--dk-wait</code>, 400 milliseconds, so a
                fast save never flashes it gray. Once that wait has passed it turns gray and its
                words are said on the status line. The save here takes three seconds, then says it
                is done.
            </p>
        ),
    },
    'Arrow keys through a grid': {
        about: (
            <p>
                Tab to the cards, then move among them with the arrow keys, Home and End, since the
                grid is one stop for the Tab key. Press a card to choose it or put it back. The 10
                is unavailable, so it keeps its place and a press does nothing. The count of cards
                chosen waits for the presses to stop before it is said, so a quick run of presses is
                heard once.
            </p>
        ),
    },
    'Focus moved after a change': {
        about: (
            <p>
                Press Remove beside a player. The row goes, and the button that had focus with it,
                so focus moves to the next player&rsquo;s Remove, or to the one before when the last
                row goes, and to the list&rsquo;s heading once no player is left. A press of Put the
                players back brings the list back as it was.
            </p>
        ),
    },
    'Loading, and a failure': {
        about: (
            <>
                <p>
                    Press Load again. The product is marked busy while it waits, so a screen reader
                    holds off reading it half drawn, and its loading line shows once the wait
                    outlasts <code>--dk-wait</code>. Then the product comes back and the status line
                    says so.
                </p>
                <p>
                    Press Show the failure, and the same load fails. The alert reads what happened,
                    and focus stays where it was. Try again leaves with the failure, so focus moves
                    to the product&rsquo;s heading as it loads again.
                </p>
            </>
        ),
        beside: (
            <template id="product-failure-words">
                <kit.Callout tone="danger" actions={<kit.Button>Try again</kit.Button>}>
                    <p>
                        The product could not be loaded. Check your connection, then choose Try
                        again.
                    </p>
                </kit.Callout>
            </template>
        ),
    },
};

/**
 * Where each behavior's pieces are shown alone, in every state, on the controls page or the app
 * pieces page, as those pages lead here to see them working.
 */
const BEHAVIOR_ALONE: Readonly<Record<BehaviorName, ReactNode>> = {
    'A refused form': (
        <>
            The fields in each of their states, an error among them, are under{' '}
            <a href={`${CONTROLS_PAGE}#fields`}>Fields</a> on Controls.
        </>
    ),
    'A busy button': (
        <>
            The buttons in each of their states, busy among them, are under{' '}
            <a href={`${CONTROLS_PAGE}#buttons`}>Buttons</a> on Controls.
        </>
    ),
    'Arrow keys through a grid': (
        <>
            The grid in each of its states is under{' '}
            <a href={`${APP_PIECES}#button-grid`}>Button grid</a> on App pieces.
        </>
    ),
    'Focus moved after a change': (
        <>
            Rows with a button at their end, as the players stand in, are under{' '}
            <a href={`${APP_PIECES}#rows`}>Rows</a> on App pieces.
        </>
    ),
    'Loading, and a failure': (
        <>
            The loading line and the failure&rsquo;s callout in each of their states are under{' '}
            <a href={`${CONTROLS_PAGE}#loading-and-progress`}>Loading and progress</a> and{' '}
            <a href={`${CONTROLS_PAGE}#callouts`}>Callouts</a> on Controls.
        </>
    ),
};

/**
 * One behavior under its own heading: what to try, where its pieces are shown alone, the example
 * working, what its status line said last, out in the open, and its code, its markup and its
 * React, closed until a reader opens it.
 */
const BehaviorShown = ({
    behavior,
    markup,
}: {
    readonly behavior: (typeof BEHAVIORS)[number];
    readonly markup: Build['markup'];
}) => {
    const id = idOf(behavior.name);
    const { about, beside } = BEHAVIOR_WORDS[behavior.name];
    return (
        <section>
            <h2 id={id}>{behavior.name}</h2>
            {about}
            <p>{BEHAVIOR_ALONE[behavior.name]}</p>
            <div className="site-behavior">
                <div className="site-behavior-live dk-stack">
                    {behavior.draw(true)}
                    {beside}
                </div>
                <p className="site-said">
                    <span className="dk-muted">The status line said</span>{' '}
                    <span className="site-said-words">nothing yet.</span>
                </p>
                <details className="site-code" data-layout="laid-out">
                    <summary className="dk-muted">
                        <span aria-hidden="true">The code</span>
                        <span className="dk-visually-hidden">{`The code, ${behavior.name}`}</span>
                    </summary>
                    <CodeBlock
                        id={`${id}-markup`}
                        title="Markup"
                        of={behavior.name}
                        code={behaviorMarkup(markup, behavior)}
                    />
                    <CodeBlock
                        id={`${id}-react`}
                        title="React"
                        of={behavior.name}
                        code={behavior.react}
                    />
                </details>
            </div>
        </section>
    );
};

/** What design-kit does as a visitor uses a page, each example working, with its words and code. */
export const BehaviorPage = ({ build }: { readonly build: Build }) => (
    <Page
        build={build}
        current="behavior/index.html"
        title="Behavior"
        lead={
            <>
                What design-kit does as a visitor uses a page: a refused form, a busy button, the
                arrow keys through a grid, focus moved after a change and a part of the page that
                loads, each working.
            </>
        }
        intro={
            <>
                <p>
                    Nothing here acts until you press or type. Each example speaks on a status line
                    of its own, the line out of sight that a screen reader reads without moving
                    focus, and what it said last is shown under it. Under that is its code.{' '}
                    {THEME_CHOICE}
                </p>
                <noscript>
                    <p>With scripts on, each example here works as you press or type.</p>
                </noscript>
            </>
        }
        sections={listed(BEHAVIORS.map(({ name }) => name))}
    >
        {BEHAVIORS.map((behavior) => (
            <BehaviorShown key={behavior.name} behavior={behavior} markup={build.markup} />
        ))}
    </Page>
);

/**
 * What each property a page sets changes, by its name, or a build that fails for one the pinned
 * sheets add, rather than a row with nothing to say. A renamed property keeps its older name's words
 * for sheets from before the rename.
 */
const PROPERTY_WORDS: Readonly<Record<string, string>> = {
    '--dk-focus': 'The focus ring and a control’s edge under a pointer, the accent unless set',
    '--dk-button-shadow': 'A shadow under a button at rest, none unless set',
    '--dk-button-press':
        'How far a button moves while held, as a translate such as 0 2px, kept while a toggle is on or a button’s panel is open',
    '--dk-panel-shadow': 'The shadow under a raised panel, the resting shadow unless set',
    '--dk-tile-ground':
        'The ground under a tile, the card’s on a page and in a look and the page’s in a panel',
    '--dk-tile-gap': 'The gap between tiles, between rows and columns alike, 0.75rem unless set',
    '--dk-tile-shadow': 'A shadow under a tile, none unless set',
    '--dk-tile-least': 'The least width of a tile in columns, 15rem unless set',
    '--dk-tile-picture-height':
        'The height of a picture across a tile’s top in columns, the picture’s own shape unless set',
    '--dk-covered-radius':
        'The corners of a covered card that is not a tile, and of the area a press on it follows, square unless set',
    '--dk-row-picture-size':
        'The width of a picture at a row’s start, and its height where no ratio is set',
    '--dk-row-picture-ratio':
        'The width over the height of a picture at a row’s start, such as 2 / 1, a square unless set',
    '--dk-button-grid-columns': 'The columns a grid of buttons asks for, 3 unless set',
    '--dk-button-grid-least': 'The least width of a cell in a grid of buttons',
    '--dk-button-grid-span':
        'The columns a wide cell in a fixed grid of buttons draws across, 2 unless set',
    '--dk-table-ground': 'The ground under a table’s pinned column',
    '--dk-table-pinned-size': 'The width of a table’s pinned column, 8rem unless set',
    '--dk-field-measure':
        'The widest a field, a row of fields or a callout in its form grows in a page, a band or a stack, the measure unless set',
    '--dk-stepper-digits': 'The figures a stepper’s field keeps room for, 2 unless set',
    '--dk-fields-least':
        'The width each field in a row of fields starts from, so two share a line only where both fit, 10rem unless set',
    '--dk-band-room': 'The room above and below a band, inside its ground',
    '--dk-sections-least': 'The least width of a section in a group of sections, 20rem unless set',
    '--dk-hero-picture-size': 'The width of a hero’s picture beside its words',
    '--dk-band-hero-picture': 'The width of a hero’s picture beside its words',
    '--dk-subject-picture-size':
        'The widest a subject’s picture stands over its facts in one column, never past half the screen’s height, 28rem unless set',
    '--dk-subject-picture':
        'The widest a subject’s picture stands over its facts in one column, never past half the screen’s height, 28rem unless set',
    '--dk-tabs-rule-inset':
        'The padding a container keeps at its foot under a tab row on its rule, none unless set',
    '--dk-pill-font':
        'The face of a pill, a chip, a link or a removable chip, the face around it unless set',
    '--dk-badge-ground': 'The ground of a badge, the text color unless set',
    '--dk-badge-color':
        'The color of a badge’s text, at 4.5 to 1 on its ground, the page’s ground unless set',
    '--dk-badge-text':
        'The text of a badge, at 4.5 to 1 on its ground, the page’s ground unless set',
    '--dk-display-font':
        'The face of a page’s, an explainer’s and a band’s title, an h1 in a stack, a hero’s title and a band’s heading, a list that ends in a generic family, the face around it unless set',
    '--dk-display-weight':
        'The weight of those lines, one the face ships so the browser makes none up, the heading’s weight unless set',
    '--dk-page-title-size':
        'The size of a page’s, an explainer’s and a band’s title and an h1 in a stack, and a hero’s on a phone, a length or a clamp(), min() or max() of lengths, the display size unless set',
    '--dk-hero-title-size':
        'The size of a hero’s title at every width once set, a length or a clamp(), min() or max() of lengths, a page title’s on a phone and the larger of the hero size and a page title from 48rem unless set',
    '--dk-band-heading-size':
        'The size of a band’s heading, an h2 straight in a band or in a split band’s stack, the heading size unless set',
    '--dk-eyebrow-font':
        'The face of an eyebrow, a list that ends in a generic family, the face around it unless set',
    '--dk-eyebrow-color':
        'The color of an eyebrow, a text role that holds 4.5 to 1 on the design-kit grounds, the muted text unless set',
    '--dk-breadcrumb-font':
        'The face of a breadcrumb, a list that ends in a generic family, the face around it unless set',
};

/** What a property a page sets changes, or a build that fails for one with no words. */
const propertyWords = (name: string) => {
    const words = PROPERTY_WORDS[name];
    if (words === undefined) throw new Error(`the own palette page says nothing of ${name}`);
    return words;
};

/** The own palette page's sections, by the id each heading carries and its name. */
const OWN_SECTIONS = [
    { id: 'what-this-page-sets', name: 'What this page sets' },
    { id: 'its-palette', name: 'Its palette' },
    { id: 'its-column', name: 'Its column' },
    { id: 'its-layers', name: 'Its layers' },
    { id: 'properties', name: 'The properties a page sets' },
] as const satisfies readonly Listed[];

/** A section heading on the own palette page, named as the list of sections names it. */
const OwnHeading = ({ id }: { readonly id: (typeof OWN_SECTIONS)[number]['id'] }) => (
    <h2 id={id}>{OWN_SECTIONS.find((section) => section.id === id)?.name}</h2>
);

/**
 * A page drawn in its own palette and column, with its rules in a layer after the dk layer: the
 * sheet it sets them in, the design-kit pieces in that palette with the contrast of each pairing in
 * it, and every property a page sets.
 */
export const OwnPalette = ({ build }: { readonly build: Build }) => {
    const own = declaredIn(build.ownPalette);
    const declared = new Map([...declaredIn(build.sheets), ...own]);
    return (
        <Page
            build={build}
            current="own-palette/index.html"
            title="A page’s own palette"
            lead={
                <>
                    This page brings its own colors and a narrower column, and puts its rules in a
                    layer after the design-kit one, as a demo with a look of its own does. The
                    colors and sizes it starts from are on{' '}
                    <a href={TOKENS_PAGE}>Tokens and theme</a>.
                </>
            }
            intro={
                <p>
                    The sheet this page adds, under What this page sets, writes no rule over a{' '}
                    <code>dk-</code> class. Everything it changes, the header and the footer too, it
                    changes through the properties design-kit reads. The colors and the column of
                    this site&rsquo;s other pages are the defaults. {THEME_CHOICE}
                </p>
            }
            sections={OWN_SECTIONS}
        >
            <section>
                <OwnHeading id="what-this-page-sets" />
                <p>
                    This sheet is everything the page adds. It loads after the design-kit sheets and
                    after the site&rsquo;s own sheet, which every page of this site loads.
                </p>
                <div className="site-code site-sheet">
                    <CodeBlock id="own-palette-sheet" title="CSS" code={build.ownPalette.trim()} />
                </div>
                <BackToContents />
            </section>
            <section>
                <OwnHeading id="its-palette" />
                <p>
                    The page sets the accent, the text on it, the highlight and the focus ring, each
                    as one <code>light-dark()</code> that holds both themes. Every piece reads its
                    colors from those roles, so the markup is the same as on any other page. Press
                    Tab to see the focus ring in the page&rsquo;s own color.
                </p>
                <ul className="site-states" role="list">
                    {OWN_PIECES.states.map((state) => (
                        <StateShown
                            key={state.name}
                            state={state}
                            pictured={false}
                            markup={markupFor(build.markup, OWN_PIECES, state)}
                            id={`own-${idOf(state.name)}`}
                            laidOut
                            pieces={piecesOf(OWN_PIECES)}
                        />
                    ))}
                </ul>
                <p>
                    A page that sets its own palette answers for its own contrast. These are the
                    pairings the color roles are meant for, measured in this page&rsquo;s palette.
                    In each theme&rsquo;s grid the drawn color runs across the top and the ground it
                    sits on down the side, and a dash marks a pairing design-kit never makes.
                </p>
                <Contrast
                    declared={declared}
                    title={(theme) =>
                        `Contrast of this page’s palette in the ${theme} theme, each ratio to 1, the least to spare first`
                    }
                />
                <BackToContents />
            </section>
            <section>
                <OwnHeading id="its-column" />
                <p>
                    The header, the page and the footer line up on one column,{' '}
                    <code>--dk-column</code>, 72rem wide unless a page sets it. This page sets it to{' '}
                    {own.get('--dk-column')} on its root, where design-kit reads it, so on a wide
                    screen everything here stands in further from the sides than on the other pages.
                    A phone is narrower than either column, so it shows no change.
                </p>
                <BackToContents />
            </section>
            <section>
                <OwnHeading id="its-layers" />
                <p>
                    The design-kit rules sit in a layer named <code>dk</code>. The page names its
                    own layer after it, with <code>@layer dk, page;</code> before any rule of its
                    own, so whatever it sets in <code>page</code> wins over <code>dk</code>, however
                    little its selector weighs. A rule outside any layer wins over both, as the
                    site&rsquo;s own sheet does.
                </p>
                <BackToContents />
            </section>
            <section>
                <OwnHeading id="properties" />
                <p>
                    Beyond the color roles, these are the properties design-kit reads and leaves to
                    a page, each unset until a page sets it, on its root or on a piece by a class of
                    its own. This page sets <code>--dk-focus</code>, <code>--dk-button-shadow</code>{' '}
                    and <code>--dk-button-press</code>, so its buttons sit on a shadow and move as
                    they are pressed.
                </p>
                <Table
                    id="properties-title"
                    title="Every property a page sets"
                    columns={[{ name: 'Property' }, { name: 'What it sets' }]}
                >
                    {[...namedPropertiesIn(build.sheets)].map((name) => (
                        <tr key={name}>
                            <th scope="row">
                                <code>{name}</code>
                            </th>
                            <td>{propertyWords(name)}</td>
                        </tr>
                    ))}
                </Table>
                <BackToContents />
            </section>
        </Page>
    );
};

/**
 * What the site counts of a visit and how a browser turns the count off, in full, which the
 * footer's line on every page leads to. Its words are in `privacy.tsx`, a file of their own, so the
 * history the page links to holds only the changes to what it says.
 */
const Privacy = ({ build }: { readonly build: Build }) => (
    <Page build={build} current="privacy/index.html" title="Privacy" lead={PRIVACY_LEAD}>
        <PrivacyPolicy />
    </Page>
);

/**
 * A sentence from the changelog, each code span between backticks drawn as code and every other
 * character as text.
 */
const Sentence = ({ of }: { readonly of: string }) =>
    of
        .split('`')
        .map((part, index) =>
            index % 2 === 1 ? (
                <code key={index}>{part}</code>
            ) : (
                <Fragment key={index}>{part}</Fragment>
            )
        );

/**
 * A page of the kit's releases, by its number: each version on it under a heading that is its
 * number, with the first sentence of its changelog entry's opening and a link to its notes on
 * GitHub, then the kit's row of page numbers, written from `pageWindow` as the reference writes it:
 * each number a link drawn as the kit's button, the page's own marked as the current page, and a gap
 * for each run of pages left out, with its words for a screen reader. A list that fits on one page
 * draws no row, since one number leads nowhere. Each version's id is its tag, as its release is
 * named.
 */
export const Releases = ({ build, number }: { readonly build: Build; readonly number: number }) => {
    const page = build.releases[number - 1];
    if (page === undefined) throw new Error(`the releases have no page ${String(number)}`);
    return (
        <Page
            build={build}
            current={number === 1 ? 'releases/index.html' : undefined}
            title={page.heading}
            lead={page.lead}
        >
            {page.releases.map(({ version, tag, sentence }) => (
                <section key={tag}>
                    <h2 id={tag}>{version}</h2>
                    <p>
                        <Sentence of={sentence} />
                    </p>
                    <p>
                        <a href={`${SOURCE}/releases/tag/${tag}`}>
                            The notes for {version} on GitHub
                        </a>
                    </p>
                </section>
            ))}
            {page.total === 1 ? null : (
                <nav className="dk-page-numbers" aria-label="Release pages">
                    {pageWindow(number, page.total).map((shown) =>
                        typeof shown === 'number' ? (
                            <a
                                key={shown}
                                className="dk-button"
                                href={build.releases[shown - 1]?.path}
                                aria-label={`Page ${String(shown)}`}
                                aria-current={shown === number ? 'page' : undefined}
                            >
                                {shown}
                            </a>
                        ) : (
                            <span key={`gap-${String(shown[0])}`} className="dk-page-gap">
                                <span className="dk-visually-hidden">
                                    {shown[0] === shown[1]
                                        ? `Page ${String(shown[0])} skipped`
                                        : `Pages ${String(shown[0])} to ${String(shown[1])} skipped`}
                                </span>
                            </span>
                        )
                    )}
                </nav>
            )}
        </Page>
    );
};

/**
 * What GitHub Pages serves for an address the site has no page for: that it isn't there, then the
 * front page and the main parts of design-kit. It never sends the visitor on by itself, which
 * would hide that the link was wrong. GitHub Pages shows it at the address asked for, however many
 * folders down, so each address on it starts from the site's root, as the routes write them.
 */
const NotFound = ({ build }: { readonly build: Build }) => (
    <Page build={build} current="404.html">
        <div className="dk-band-hero">
            <div className="dk-stack">
                <p className="dk-eyebrow">Error 404</p>
                <h1>Page not found</h1>
                <p className="dk-lead">
                    There is no page at this address. The link might be out of date, or the address
                    might have a typo.
                </p>
                <p className="dk-actions">
                    <a className="dk-button dk-button-accent" href={BASE}>
                        Go to the front page
                    </a>
                </p>
            </div>
            <LooseTile />
        </div>
        <section>
            <h2 id="in-design-kit">What is in design-kit</h2>
            <p>design-kit is a design system for a web page or a small app.</p>
            <ul className="dk-rows dk-rows-tiles dk-rows-columns site-pages" role="list">
                {ROUTES.filter(isCarded).map((route) => (
                    <PageRow key={route.file} route={route} detail={route.card} />
                ))}
            </ul>
        </section>
    </Page>
);

/** What each page draws, by the HTML file it is built from. */
export const PAGES: Readonly<Record<Route['file'], (build: Build) => ReactElement>> = {
    'index.html': (build) => <Landing build={build} />,
    'tokens/index.html': (build) => <Tokens build={build} />,
    'controls/index.html': (build) => <Controls build={build} />,
    'app-pieces/index.html': (build) => <App build={build} />,
    'layouts/index.html': (build) => <Layouts build={build} />,
    'page-chrome/index.html': (build) => <Chrome build={build} />,
    'explainer-pieces/index.html': (build) => <Pieces build={build} />,
    'together/index.html': (build) => <Together build={build} />,
    'behavior/index.html': (build) => <BehaviorPage build={build} />,
    'own-palette/index.html': (build) => <OwnPalette build={build} />,
    'how-it-works/index.html': (build) => <Explainer build={build} />,
    'privacy/index.html': (build) => <Privacy build={build} />,
    'releases/index.html': (build) => <Releases build={build} number={1} />,
    '404.html': (build) => <NotFound build={build} />,
};
