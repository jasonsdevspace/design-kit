import type { ReactElement } from 'react';

import type { Control, Kit, State } from './states.js';

/*
 * The page chrome, an app's pieces, the layouts and an explainer's pieces, named, with the attribute
 * that draws each, for a page that shows them one by one, as `states.tsx` holds the controls. The
 * chrome is drawn by the components passed in, and the pieces no component draws are written as a
 * page writes them by hand. The reference's blocks for the skip link, the footer page, a site's
 * header, the steps, the panel, the table and the code block are drawn from here too, so the two
 * never differ.
 */

/** A demo's repository and its explainer, as the examples name them. */
export const SOURCE = 'https://github.com/jasonsdevspace/example';
const ABOUT = './about/';

/**
 * The package a page imports the kit from, as the React shown names it. It is text the page shows,
 * written so no reader of this module's own imports takes it for one.
 */
const PACKAGE = ['@jasonsdevspace', 'design-kit'].join('/');

/** Each id a piece names, as written, for a page that draws one copy of it. */
export const asWritten = (name: string): string => name;

/**
 * The skip link and the main content it leads to, the code a page writes for them, which no copy
 * draws, since a skip link shows only when the keyboard reaches it.
 */
export const skipLink: State = {
    name: 'The skip link and the main content it leads to',
    attribute: 'tabindex="-1"',
    react: `<>
    <SkipLink />
    <main id="main-content" tabIndex={-1}>
        ...
    </main>
</>`,
    draw: ({ SkipLink }, id) => (
        <>
            <SkipLink target={id('main-content')} />
            <main id={id('main-content')} tabIndex={-1}>
                ...
            </main>
        </>
    ),
};

/** The skip link's code, under the name its section has. */
export const SKIP_LINK: Control = {
    name: 'Skip link',
    lead: 'The skip link lets someone on a keyboard pass the strip and the site’s own links and go straight to the page’s main content. Put it first on every page, so it is the first thing the keyboard reaches.',
    laidOut: true,
    states: [skipLink],
};

/** A site's brand, a link home with its mark and name. */
const siteBrand = (
    <a className="dk-site-brand" href="/">
        <svg className="dk-site-mark" aria-hidden="true" focusable="false" viewBox="0 0 32 32">
            <rect width="32" height="32" rx="8" fill="currentColor" />
        </svg>
        Scorekeeper
    </a>
);

/** A site's pages as pills, the current one marked. */
const sitePills = (
    <>
        <li>
            <a className="dk-pill" href="/" aria-current="page">
                Home
            </a>
        </li>
        <li>
            <a className="dk-pill" href="/about/">
                About
            </a>
        </li>
        <li>
            <a className="dk-pill" href="/app/">
                Open the app
            </a>
        </li>
    </>
);

/**
 * A site's pages as pills in a nav named Site, after a button that shows them in their place at a
 * large text size on a phone, the list its popover, by the id `list` names, which differs for each
 * header a page draws.
 */
const siteNav = (id: (name: string) => string, list = 'site-pages'): ReactElement => (
    <nav aria-label="Site">
        <button type="button" className="dk-button dk-site-pages-button" popoverTarget={id(list)}>
            Pages
        </button>
        <ul className="dk-pills" role="list" id={id(list)} popover="">
            {sitePills}
        </ul>
    </nav>
);

/**
 * A site's header as the kit's own site draws it on its page of chrome, its brand with its mark and
 * name, and its pages as pills in a nav named Site, behind a button at a large text size on a
 * phone. The page draws it on a wide screen and on a phone, so each list takes an id of its own.
 */
const siteHeaderAs =
    (list: string): State['draw'] =>
    (_kit, id) => (
        <header className="dk-site-header">
            {siteBrand}
            {siteNav(id, list)}
        </header>
    );

export const siteHeader: State = {
    name: 'A site’s header on a wide screen, its current page marked',
    attribute: 'class="dk-site-header"',
    draw: siteHeaderAs('wide-pages'),
};

/**
 * A site's header as the reference writes it: its brand with its mark and name, and its pages as
 * pills in a nav named Site, the current one marked, behind a button at a large text size on a
 * phone.
 */
export const siteHeaderPages: State = {
    name: 'A site’s header with its pages behind a button on a phone at a large text size',
    attribute: 'class="dk-site-pages-button"',
    draw: (_kit, id) => (
        <header className="dk-site-header">
            {siteBrand}
            {siteNav(id)}
        </header>
    ),
};

/**
 * A site's header holding its tools, the theme switch in a section named Settings before the nav,
 * collapsed to its name and one button. A room copy of the switch beside it, the word that draws
 * widest on the button and no choices, holds the section's width before the script and after it.
 */
export const siteHeaderTools: State = {
    name: 'A site’s header with its tools, the theme switch at its end',
    attribute: 'class="dk-site-header-tools"',
    draw: ({ ThemeSwitch }, id) => (
        <header className="dk-site-header">
            {siteBrand}
            <section className="dk-site-header-tools" aria-label="Settings">
                <ThemeSwitch id={id('header-theme')} name={id('header-theme')} noscript="" />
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
            {siteNav(id)}
        </header>
    ),
};

/** A link of the demo's own, as a footer's states pass it. */
const TRY = { href: './try/', children: 'Try it yourself' };

/** The demo's privacy notice and what it counts of a visit, as a footer's states pass them. */
const PRIVACY = './privacy/';
const NOTICE = 'The demo counts visits without a cookie.';

/** The footer with a line of the demo's own after its notice. */
export const footerAside: State = {
    name: 'The footer with a line of the demo’s own',
    attribute: 'class="dk-footer-aside"',
    react: `<DemoFooter
    about="./about/"
    source="https://github.com/jasonsdevspace/example"
    privacy="./privacy/"
    notice="${NOTICE}"
    aside="Built at commit abc1234."
/>`,
    draw: ({ DemoFooter }) => (
        <DemoFooter
            about={ABOUT}
            source={SOURCE}
            privacy={PRIVACY}
            notice={NOTICE}
            aside="Built at commit abc1234."
        />
    ),
};

/**
 * A short page whose footer stands at the foot of the screen: a site's header, a content page and
 * the footer, the parts of the column the class makes of the element that holds them.
 */
export const footerPage: State = {
    name: 'A short page with its footer at the foot of the screen',
    attribute: 'class="dk-footer-page"',
    says: 'A screen reader finds the strip’s links, then the site’s header, then the main content, with the heading “Scorekeeper” and the line “Keep score for any card game on one phone.” Then comes the footer.',
    react: `<div className="dk-footer-page">
    <PortfolioStrip about="./about/" source="https://github.com/jasonsdevspace/example" />
    <header className="dk-site-header">
        <a className="dk-site-brand" href="/">
            <svg className="dk-site-mark" aria-hidden="true" focusable="false" viewBox="0 0 32 32">
                <rect width="32" height="32" rx="8" fill="currentColor" />
            </svg>
            Scorekeeper
        </a>
        <nav aria-label="Site">
            <button
                type="button"
                className="dk-button dk-site-pages-button"
                popoverTarget="site-pages"
            >
                Pages
            </button>
            <ul className="dk-pills" role="list" id="site-pages" popover="">
                <li>
                    <a className="dk-pill" href="/" aria-current="page">
                        Home
                    </a>
                </li>
                <li>
                    <a className="dk-pill" href="/about/">
                        About
                    </a>
                </li>
                <li>
                    <a className="dk-pill" href="/app/">
                        Open the app
                    </a>
                </li>
            </ul>
        </nav>
    </header>
    <main id="main-content" tabIndex={-1} className="dk-page">
        <h1>Scorekeeper</h1>
        <p>Keep score for any card game on one phone.</p>
    </main>
    <DemoFooter about="./about/" source="https://github.com/jasonsdevspace/example" />
</div>`,
    draw: (kit, id) => (
        <div className="dk-footer-page">
            <kit.PortfolioStrip about={ABOUT} source={SOURCE} />
            <header className="dk-site-header">
                {siteBrand}
                {siteNav(id)}
            </header>
            <main id={id('main-content')} tabIndex={-1} className="dk-page">
                <h1>Scorekeeper</h1>
                <p>Keep score for any card game on one phone.</p>
            </main>
            <kit.DemoFooter about={ABOUT} source={SOURCE} />
        </div>
    ),
};

/** The strip with a demo's switches, the kit's theme switch, in a section named Settings. */
export const stripSwitches: State = {
    name: 'The strip with a demo’s switches',
    attribute: 'aria-label="Settings"',
    // The switch draws nothing until it is attached, so the React attaches it once it is drawn,
    // which the picture leaves undone, since the site's script shows a picture by hand.
    react: `import { useEffect, useRef } from 'react';

import { attachThemeSwitch } from '${PACKAGE}/controls';
import { PortfolioStrip, ThemeSwitch } from '${PACKAGE}/react';

export const Strip = () => {
    const theme = useRef<HTMLDivElement>(null);
    useEffect(() => (theme.current ? attachThemeSwitch(theme.current) : undefined), []);
    return (
        <PortfolioStrip
            about="./about/"
            source="https://github.com/jasonsdevspace/example"
            tools={<ThemeSwitch id="theme" name="theme" ref={theme} />}
            toolsLabel="Settings"
        />
    );
};`,
    draw: ({ PortfolioStrip, ThemeSwitch }, id) => (
        <PortfolioStrip
            about={ABOUT}
            source={SOURCE}
            tools={<ThemeSwitch id={id('theme')} name={id('theme')} />}
            toolsLabel="Settings"
        />
    ),
};

export const CHROME: readonly Control[] = [
    {
        name: 'Strip',
        lead: 'The strip runs across the top of every page of a demo, with the author’s name and links to how the demo works and to its source. A demo with switches of its own, such as a theme switch, puts them after the links.',
        laidOut: true,
        pictured: true,
        states: [
            {
                name: 'The strip on a demo’s page',
                attribute: 'class="dk-strip"',
                react: `<PortfolioStrip about="./about/" source="https://github.com/jasonsdevspace/example" />`,
                draw: ({ PortfolioStrip }) => <PortfolioStrip about={ABOUT} source={SOURCE} />,
            },
            stripSwitches,
            {
                name: 'The strip keeping room for switches that load later',
                attribute: 'class="dk-strip-room"',
                react: `<PortfolioStrip about="./about/" source="https://github.com/jasonsdevspace/example" toolsWaiting />`,
                draw: ({ PortfolioStrip }) => (
                    <PortfolioStrip about={ABOUT} source={SOURCE} toolsWaiting />
                ),
            },
            {
                name: 'The strip on a demo’s How it works page',
                attribute: 'aria-current="page"',
                react: `<PortfolioStrip
    about="./about/"
    source="https://github.com/jasonsdevspace/example"
    current="about"
/>`,
                draw: ({ PortfolioStrip }) => (
                    <PortfolioStrip about={ABOUT} source={SOURCE} current="about" />
                ),
            },
        ],
    },
    {
        name: 'Site header',
        lead: 'The site header sits under the strip on a site’s own pages, such as a landing page and an about page, with a link home and the site’s pages as a row of links. It is markup alone, with no React component, since each site links its pages through its own router.',
        laidOut: true,
        pictured: true,
        states: [
            siteHeader,
            {
                ...siteHeader,
                name: 'A site’s header on a phone, its pages under its name',
                phone: true,
                draw: siteHeaderAs('phone-pages'),
            },
        ],
    },
    {
        name: 'Footer',
        lead: 'The footer ends every page of a demo with a line of links, how it works, its source, its license and any of its own, then a line on what the demo counts of a visit, ending in a link to its privacy notice.',
        pictured: true,
        states: [
            {
                name: 'The footer on a demo’s page',
                attribute: 'class="dk-footer"',
                react: `<DemoFooter
    about="./about/"
    source="https://github.com/jasonsdevspace/example"
    links={[{ href: './try/', children: 'Try it yourself' }]}
    privacy="./privacy/"
    notice="${NOTICE}"
/>`,
                draw: ({ DemoFooter }) => (
                    <DemoFooter
                        about={ABOUT}
                        source={SOURCE}
                        links={[TRY]}
                        privacy={PRIVACY}
                        notice={NOTICE}
                    />
                ),
            },
            {
                name: 'The footer on a demo’s How it works page',
                attribute: 'aria-current="page"',
                react: `<DemoFooter
    about="./about/"
    source="https://github.com/jasonsdevspace/example"
    privacy="./privacy/"
    notice="${NOTICE}"
    current="about"
/>`,
                draw: ({ DemoFooter }) => (
                    <DemoFooter
                        about={ABOUT}
                        source={SOURCE}
                        privacy={PRIVACY}
                        notice={NOTICE}
                        current="about"
                    />
                ),
            },
            {
                name: 'The footer on a demo’s privacy page',
                attribute: 'aria-current="page"',
                react: `<DemoFooter
    about="./about/"
    source="https://github.com/jasonsdevspace/example"
    privacy="./privacy/"
    notice="${NOTICE}"
    current="privacy"
/>`,
                draw: ({ DemoFooter }) => (
                    <DemoFooter
                        about={ABOUT}
                        source={SOURCE}
                        privacy={PRIVACY}
                        notice={NOTICE}
                        current="privacy"
                    />
                ),
            },
            footerAside,
        ],
    },
    {
        name: 'Footer page',
        lead: 'The footer page holds a short page’s footer at the foot of the screen, while a long page’s footer follows its content. Put it on the body, or on the element a script draws the page into, around the strip, the header, the main content and the footer.',
        laidOut: true,
        pictured: true,
        states: [footerPage],
    },
];

/** The steps of a flow, each a title and a note, with an arrow from the step before. */
export const steps: State = {
    name: 'The steps of a flow',
    attribute: 'class="dk-steps"',
    draw: () => (
        <ol className="dk-steps" role="list">
            <li>
                <strong className="dk-steps-title">The order names a product.</strong>{' '}
                <span className="dk-steps-note">It says how many it wants.</span>
            </li>
            <li>
                <span className="dk-steps-arrow" aria-hidden="true">
                    ↓
                </span>
                <strong className="dk-steps-title">It waits its turn.</strong>{' '}
                <span className="dk-steps-note">Behind any order for the same product.</span>
            </li>
            <li>
                <span className="dk-steps-arrow" aria-hidden="true">
                    ↓
                </span>
                <strong className="dk-steps-title">
                    Someone approves it. <span className="dk-badge">By hand</span>
                </strong>{' '}
                <span className="dk-steps-note">Nothing ships until they do.</span>
            </li>
        </ol>
    ),
};

/** A panel set apart from the prose, its title a heading of the level given. */
const titledPanel = (Title: 'h3' | 'h4') => (
    <div className="dk-panel">
        <Title className="dk-panel-title">How the numbers were taken</Title>
        <p>
            Each strategy ran three times on the same laptop with the same orders, and the table
            shows the middle run.
        </p>
    </div>
);

/**
 * A panel as the reference writes it, its title an h3 under the explainer section's h2, since it
 * starts a part of the section.
 */
export const panel: State = {
    name: 'A panel with a title',
    attribute: 'class="dk-panel"',
    draw: () => titledPanel('h3'),
};

/** The same panel as the site shows it, its title a heading under the state's own. */
const panelLive: State = { ...panel, draw: () => titledPanel('h4') };

/** A table of figures, titled, in a frame that scrolls inside itself. */
export const table: State = {
    name: 'A table of figures',
    attribute: 'class="dk-table"',
    draw: (_kit, id) => (
        <>
            <p className="dk-table-title" id={id('bench-title')}>
                Orders a second under each strategy
            </p>
            <div
                className="dk-table-scroll"
                role="region"
                aria-labelledby={id('bench-title')}
                tabIndex={0}
            >
                <table className="dk-table" aria-labelledby={id('bench-title')}>
                    <thead>
                        <tr>
                            <th scope="col">Scenario</th>
                            <th scope="col" className="dk-table-number">
                                Orders a second
                            </th>
                            <th scope="col" className="dk-table-number">
                                Slowest 1%, ms
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <th scope="row">Hot product, row lock</th>
                            <td className="dk-table-number">700</td>
                            <td className="dk-table-number">48.5</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </>
    ),
};

/** A block of code, titled, that keeps its lines and scrolls inside itself. */
export const code: State = {
    name: 'A block of code',
    attribute: 'class="dk-code"',
    draw: (_kit, id) => (
        <>
            <p className="dk-code-title" id={id('lock-title')}>
                The statement that holds the stock
            </p>
            <pre
                className="dk-code"
                role="region"
                aria-labelledby={id('lock-title')}
                tabIndex={0}
                translate="no"
            >
                <code>
                    {'UPDATE stock SET held = held + 1\nWHERE product_id = $1 AND held < on_hand;'}
                </code>
            </pre>
        </>
    ),
};

export const EXPLAINER: readonly Control[] = [
    {
        name: 'The layout',
        lead: 'The layout is a whole How it works page: a link back to the demo, the title, a short lead, one button that opens the demo, then numbered sections. Keep each section heading’s id when you reword it, since other pages link to it.',
        pictured: true,
        states: [
            {
                name: 'The opening of a How it works page and its first section',
                attribute: 'class="dk-explainer"',
                // A div rather than main, and a picture, since the page it is shown on has its own
                // main content and its own h1.
                draw: () => (
                    <>
                        <div className="dk-explainer-header">
                            <a href="../">Example</a>
                        </div>
                        <div className="dk-explainer">
                            <h1>How Example works</h1>
                            <p className="dk-explainer-lead">
                                Example holds stock for each order, so two customers never buy the
                                same last unit.
                            </p>
                            <p>
                                <a className="dk-button dk-button-accent" href="../">
                                    Open the demo
                                </a>
                            </p>
                            <section>
                                <p className="dk-explainer-number" aria-hidden="true">
                                    01
                                </p>
                                <h2>What happens when an order comes in</h2>
                                <p>
                                    An order names a product and how many it wants, then waits its
                                    turn behind any other order for the same product.
                                </p>
                                <h3>What usually goes wrong</h3>
                                <p>
                                    Two orders for the last unit arrive at once, and only the first
                                    to hold it goes through.
                                </p>
                            </section>
                        </div>
                    </>
                ),
            },
        ],
    },
    {
        name: 'Steps',
        lead: 'Steps show what happens in order, each a short title with a note under it, joined by arrows. Use them for a flow a reader follows one stage at a time.',
        laidOut: true,
        states: [steps],
    },
    {
        name: 'Panels',
        lead: 'A panel sets part of a section apart under a title of its own, such as how a set of numbers was taken. It has no tone or alert of its own, so a warning belongs in a callout instead.',
        laidOut: true,
        states: [panelLive],
    },
    {
        name: 'Tables',
        lead: 'A table sets out figures under a title, in a frame that scrolls sideways on a narrow screen while the page stays put. Use one for numbers a reader compares, with each column of numbers lined up on the right.',
        laidOut: true,
        states: [table],
    },
    {
        name: 'Code blocks',
        lead: 'A code block shows code under a title that says what it is for. It keeps its lines as written and scrolls sideways inside its frame rather than wrapping.',
        laidOut: true,
        states: [code],
    },
];

/** The places an app's tab bar leads to, each with its mark. */
const PLACES = [
    { name: 'Play', mark: 'M8 5v14l11-7z' },
    { name: 'Games', mark: 'M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z' },
    { name: 'Stats', mark: 'M5 13h3v6H5zm5.5-6h3v12h-3zM16 4h3v15h-3z' },
] as const;

/** A tab bar of the app's places, as a page writes it by hand, the current place marked. */
const tabBar = (className: string, current = 'Play') => (
    <nav className={className} aria-label="Sections">
        <ul>
            {PLACES.map(({ name, mark }) => (
                <li key={name}>
                    <a href="./" aria-current={name === current ? 'page' : undefined}>
                        <svg aria-hidden="true" viewBox="0 0 24 24">
                            <path d={mark} fill="currentColor" />
                        </svg>
                        {name}
                    </a>
                </li>
            ))}
        </ul>
    </nav>
);

/**
 * A screen in an app's frame, its toast's place holding what `toast` draws there, its body what
 * `content` draws, a line of the game's standing unless a screen says otherwise, and its dock what
 * `dock` draws, the main action alone unless a screen says otherwise.
 */
const screen = (
    { Button }: Kit,
    id: (name: string) => string,
    {
        body,
        toast,
        content = <p>Ana leads by twelve points, with two rounds to play.</p>,
        dock = (
            <Button accent tall>
                Save the round
            </Button>
        ),
    }: {
        readonly body: string;
        readonly toast: ReactElement;
        readonly content?: ReactElement;
        readonly dock?: ReactElement;
    }
) => (
    <div className="dk-app">
        <header className="dk-app-bar">
            <h1 className="dk-app-title">Round 3</h1>
            <Button text>Scores</Button>
        </header>
        <main id={id(body)} tabIndex={0} className="dk-app-body">
            {content}
        </main>
        <div className="dk-app-toast">{toast}</div>
        <section className="dk-app-dock" aria-label="Actions">
            {dock}
        </section>
        {tabBar('dk-app-tabs dk-tabbar')}
    </div>
);

/** The site's own pages, for the rows that each lead to a page. */
const PAGES = [
    { title: 'Tokens and theme', detail: 'Colors, their contrast and sizes', href: '../tokens/' },
    { title: 'Controls', detail: 'Buttons, fields and dialogs', href: '../controls/' },
] as const;

/** The players a row with a button of its own names. */
const PLAYERS = [
    { name: 'Ana', detail: 'Played 12 games' },
    { name: 'Ben', detail: 'Played 9 games' },
] as const;

/** A list of players, each row with a button of its own at its end. */
const playerRows = (className: string, { Button }: Kit) => (
    <ul className={className} role="list">
        {PLAYERS.map(({ name, detail }) => (
            <li key={name}>
                <div className="dk-row">
                    <span className="dk-row-text">
                        <span className="dk-row-title">{name}</span>
                        <span className="dk-row-detail">{detail}</span>
                    </span>
                    <Button text>
                        Remove <span className="dk-visually-hidden">{name}</span>
                    </Button>
                </div>
            </li>
        ))}
    </ul>
);

/** The site's pages a list of tiles leads to, each on a ground the page sets by a class. */
const GROUNDED = [
    { ...PAGES[0], ground: 'ground-peach' },
    { ...PAGES[1], ground: 'ground-sky' },
    {
        title: 'Page chrome',
        detail: 'The strip, the footer and the skip link',
        href: '../page-chrome/',
        ground: 'ground-leaf',
    },
] as const;

/**
 * The rules a page writes for its tiles' grounds, each a light and a dark color the tile's words
 * and sign keep their contrast on.
 */
const TILE_GROUNDS = `.ground-peach {
    --dk-tile-ground: light-dark(rgb(255 236 214), rgb(74 46 20));
}

.ground-sky {
    --dk-tile-ground: light-dark(rgb(220 240 255), rgb(20 46 74));
}

.ground-leaf {
    --dk-tile-ground: light-dark(rgb(232 245 222), rgb(30 56 20));
}`;

/** The games a list of cards that lead nowhere names, each on a ground the page sets by a class. */
const SCORED = [
    {
        name: 'Flip 7',
        rule: 'Push your luck to 200.',
        players: '3 or more players',
        ground: 'ground-peach',
    },
    {
        name: 'Skyjo',
        rule: 'The lowest score wins.',
        players: '2 to 8 players',
        ground: 'ground-sky',
    },
    {
        name: 'Wizard',
        rule: 'Call the tricks you take.',
        players: '3 to 6 players',
        ground: 'ground-leaf',
    },
] as const;

/** The prints a list of tiles with pictures to their edges names, each a drawing of two fields. */
const PRINTS = [
    {
        name: 'Dunes',
        detail: 'Screen print',
        sky: '#f2b880',
        land: '#c8553d',
        line: 'M0 .7 2 .4V1H0z',
    },
    {
        name: 'Harbor',
        detail: 'Woodcut',
        sky: '#a9cfe0',
        land: '#1f5673',
        line: 'M0 .55h2V1H0z',
    },
    {
        name: 'Ridge',
        detail: 'Linocut',
        sky: '#f4e3b2',
        land: '#3c6e47',
        line: 'M0 .8 .7 .3 1.2 .6 2 .2V1H0z',
    },
] as const;

/** The rule a page writes for its list of prints: a picture's height, and the gap between tiles. */
const PRINTS_SHEET = `.prints {
    --dk-tile-picture-height: 6rem;
    --dk-tile-gap: var(--dk-space-5);
}`;

/**
 * The rule a page writes for its dark part's ground, the page's own ground where something of the
 * page's opens from the part on a light page.
 */
const MASTHEAD_SHEET = `.masthead {
    --dk-ground: light-dark(var(--dk-bg), #171812);
}`;

/**
 * A list of rows that each lead to a page, as plain rows or, given `dk-rows-tiles`, as tiles, a
 * page's own ground class on each row that has one, and each page's detail under its title unless
 * `details` is false.
 */
const pageRows = (
    className: string,
    pages: readonly {
        readonly title: string;
        readonly detail: string;
        readonly href: string;
        readonly ground?: string;
    }[],
    details = true
) => (
    <ul className={className} role="list">
        {pages.map(({ title, detail, href, ground }) => (
            <li key={href}>
                <a className={ground === undefined ? 'dk-row' : `dk-row ${ground}`} href={href}>
                    <span className="dk-row-text">
                        <span className="dk-row-title">{title}</span>
                        {details ? (
                            <>
                                <span className="dk-visually-hidden">,</span>{' '}
                                <span className="dk-row-detail">{detail}</span>
                            </>
                        ) : null}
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
 * A raised panel, the one thing to pick up again, as the reference writes it, its title a heading
 * at the level under the screen's h1. Its link leads into an app, so the site shows its own,
 * below, whose link leads to a page of the site.
 */
export const panelRaised: State = {
    name: 'The game to pick up again',
    attribute: 'class="dk-panel dk-panel-raised"',
    draw: () => (
        <div className="dk-panel dk-panel-raised">
            <h2 className="dk-panel-title">Flip 7, round 4</h2>
            <p>Ana is next to score.</p>
            <a className="dk-button dk-button-accent dk-button-tall" href="/game/?id=12">
                Continue the game
            </a>
        </div>
    ),
};

/**
 * A raised panel as the site shows it, live, the one place to go next above the rest, its button
 * leading to a page of the site where the reference's leads into an app, and its title a heading
 * under the state's own.
 */
const panelRaisedLive: State = {
    name: 'The one place to go next',
    attribute: 'class="dk-panel dk-panel-raised"',
    draw: () => (
        <div className="dk-panel dk-panel-raised">
            <h4 className="dk-panel-title">The pieces together</h4>
            <p>A raised panel, tiles and tabs, stacked as an app&rsquo;s home page stacks them.</p>
            <a className="dk-button dk-button-accent dk-button-tall" href="../together/">
                See the pieces together
            </a>
        </div>
    ),
};

/** The rounds a table of scores holds, each player's score in each. */
const ROUNDS = [1, 2, 3, 4, 5, 6] as const;
const SCORES = [
    { player: 'Ana', scores: [24, 31, 18, 27, 22, 30] },
    { player: 'Ben', scores: [19, 26, 33, 21, 25, 17] },
] as const;

/**
 * An app's frame and tab bar, as pictures, since a live copy would give the page a second main
 * content, a second h1 and a navigation that says the visitor is somewhere they are not, each
 * saying in words what a screen reader finds in it, and the pieces an app's screen holds, live, in
 * the order a screen reads from its top down: the raised panel over the tiles and rows of a home
 * screen, then the table and the grid of a screen deeper in.
 */
export const APP: readonly Control[] = [
    {
        name: 'App frame',
        lead: 'A frame fills the screen with a bar at the top that says where you are, a body that scrolls and a dock at the bottom for the screen’s main button. Use it as the page’s whole content, with only a skip link before it.',
        pictured: true,
        laidOut: true,
        states: [
            {
                name: 'A screen with a bar, a body and a dock',
                attribute: 'class="dk-app"',
                says: 'A screen reader finds the heading “Round 3” and a “Scores” button. The main content says “Ana leads by twelve points, with two rounds to play.” Then comes a section named “Actions” that holds “Save the round”, and a navigation named “Sections” with Play marked as the current page.',
                draw: (kit, id) => screen(kit, id, { body: 'round-3', toast: <kit.Toast /> }),
            },
            {
                name: 'A screen with a toast above its dock',
                attribute: 'data-shown',
                says: 'A screen reader finds everything the screen with a bar, a body and a dock holds. When the toast appears, the screen reader hears “Round 3 saved. Undo is available.” once, between the main content and “Actions”. Then come an “Undo” button, which F8 reaches from anywhere on the screen, and a “Close” button.',
                // Drawn as the kit draws a shown toast, since a picture is never attached: marked
                // shown by data-shown, the attribute the kit draws a shown toast from, its buttons
                // in the tab order and its action reached by F8, as the kit's toast has them.
                draw: (kit, id) =>
                    screen(kit, id, {
                        body: 'round-3-saved',
                        toast: (
                            <div className="dk-toast" data-shown="">
                                <p className="dk-toast-message" aria-hidden="true">
                                    Round 3 saved.
                                </p>
                                <div
                                    className="dk-visually-hidden dk-toast-status"
                                    role="log"
                                    aria-relevant="additions"
                                >
                                    <span>Round 3 saved. Undo is available.</span>
                                </div>
                                <div className="dk-toast-buttons">
                                    <button
                                        type="button"
                                        tabIndex={0}
                                        className="dk-button dk-button-text dk-toast-action"
                                        aria-keyshortcuts="F8"
                                    >
                                        Undo
                                    </button>
                                    <button
                                        type="button"
                                        tabIndex={0}
                                        className="dk-button dk-button-text dk-button-quiet dk-toast-close"
                                    >
                                        <span aria-hidden="true">×</span>
                                        <span className="dk-visually-hidden">Close</span>
                                    </button>
                                </div>
                            </div>
                        ),
                    }),
            },
            {
                name: 'A screen with a smaller button beside its main one',
                attribute: 'class="dk-app-dock-inline"',
                says: 'A screen reader finds everything the screen with a bar, a body and a dock holds, with “Undo” before “Save the round” in the section named “Actions”.',
                draw: (kit, id) =>
                    screen(kit, id, {
                        body: 'round-3-undo',
                        toast: <kit.Toast />,
                        dock: (
                            <div className="dk-app-dock-inline">
                                <kit.Button tall>Undo</kit.Button>
                                <kit.Button accent tall>
                                    Save the round
                                </kit.Button>
                            </div>
                        ),
                    }),
            },
        ],
    },
    {
        name: 'Tab bar',
        lead: 'A tab bar holds an app’s main places at the bottom of the screen, under the thumb, two to five links with the current one marked. Use it as the frame’s last part, or at the end of a page that scrolls.',
        pictured: true,
        laidOut: true,
        states: [
            {
                name: 'Links at the bottom of a screen, the current one marked',
                attribute: 'class="dk-tabbar"',
                says: 'A screen reader finds a navigation named “Sections” with links to Play, Games and Stats. Play is marked as the current page.',
                draw: () => tabBar('dk-tabbar'),
            },
            {
                name: 'A scrolling page that ends in a tab bar',
                attribute: 'class="dk-tabbar-page"',
                says: 'A screen reader finds the main content, with the heading “Games” and the line “Every game played, the newest first.” Then comes a navigation named “Sections” with Games marked as the current page.',
                draw: (_kit, id) => (
                    <div className="dk-tabbar-page">
                        <main className="dk-app-body" id={id('main-content')} tabIndex={-1}>
                            <h1>Games</h1>
                            <p>Every game played, the newest first.</p>
                        </main>
                        {tabBar('dk-tabbar', 'Games')}
                    </div>
                ),
            },
        ],
    },
    {
        name: 'Raised panel',
        lead: 'A raised panel sits a step above the cards on a page, for the one thing to pick up again above a list, such as a game in play above the games to start. It belongs on a page or in an app’s body.',
        laidOut: true,
        states: [panelRaisedLive],
    },
    {
        name: 'Tiles',
        lead: 'Tiles are rows for a few places to go, such as the games to start, each on a background color the page chooses. A card that leads nowhere, such as a game an app scores, sits on the same kind of background with no arrow.',
        laidOut: true,
        states: [
            {
                name: 'Tiles, each on a background color the page chooses',
                attribute: 'class="dk-rows dk-rows-tiles"',
                // No class of the kit sets a tile's ground, so the page's own rules are shown with
                // the markup.
                css: TILE_GROUNDS,
                draw: () => pageRows('dk-rows dk-rows-tiles', GROUNDED),
            },
            {
                name: 'Cards that lead nowhere, in columns',
                attribute: 'class="dk-rows dk-rows-tiles dk-rows-columns"',
                css: TILE_GROUNDS,
                // Each card's name is a heading a level under the state's own.
                draw: () => (
                    <ul
                        className="dk-rows dk-rows-tiles dk-rows-columns"
                        role="list"
                        aria-label="The games it scores"
                    >
                        {SCORED.map(({ name, rule, players, ground }) => (
                            <li key={name}>
                                <div className={`dk-row ${ground}`}>
                                    <div className="dk-row-text">
                                        <h4 className="dk-row-title">{name}</h4>
                                        <p className="dk-row-detail">{rule}</p>
                                        <p className="dk-row-detail">{players}</p>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                ),
            },
            {
                name: 'Pictures that reach each tile’s top and sides, with a wider gap between tiles',
                attribute:
                    'class="dk-rows dk-rows-tiles dk-rows-columns dk-rows-pictures-flush prints"',
                css: PRINTS_SHEET,
                draw: () => (
                    <ul
                        className="dk-rows dk-rows-tiles dk-rows-columns dk-rows-pictures-flush prints"
                        role="list"
                        aria-label="Prints"
                    >
                        {PRINTS.map(({ name, detail, sky, land, line }) => (
                            <li key={name}>
                                <div className="dk-row">
                                    <svg
                                        className="dk-row-picture"
                                        viewBox="0 0 2 1"
                                        preserveAspectRatio="none"
                                        aria-hidden="true"
                                    >
                                        <path fill={sky} d="M0 0h2v1H0z" />
                                        <path fill={land} d={line} />
                                    </svg>
                                    <div className="dk-row-text">
                                        <h4 className="dk-row-title">{name}</h4>
                                        <p className="dk-row-detail">{detail}</p>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                ),
            },
        ],
    },
    {
        name: 'Rows',
        lead: 'Rows list things such as players or games played, each with a title, a line of detail and room at its end for a number, a tag or a button. A list with nothing in it yet says what is missing and offers the next step as a button.',
        laidOut: true,
        states: [
            {
                name: 'Rows that each lead to a page',
                attribute: 'class="dk-row-sign"',
                draw: () => pageRows('dk-rows', PAGES),
            },
            {
                name: 'A row that is off',
                attribute: 'aria-disabled="true"',
                js: `for (const type of ['click', 'auxclick']) {
    document.addEventListener(
        type,
        (event) => {
            if (
                event.target instanceof Element &&
                event.target.closest('a.dk-row[aria-disabled="true"]')
            ) {
                event.preventDefault();
            }
        },
        true
    );
}`,
                // Each row leads to this page with its brand in the query, back at the rows, so a
                // press on a live row is seen to go there, and a press on the off row that got
                // through would be too.
                draw: (_kit, id) => (
                    <ul className="dk-rows" role="list" aria-label="Brands" id={id('brands')}>
                        <li>
                            <a className="dk-row" href={`?brand=acme#${id('brands')}`}>
                                <span className="dk-row-text">
                                    <span className="dk-row-title">Acme</span>
                                </span>
                                <span className="dk-row-sign" aria-hidden="true">
                                    ›
                                </span>
                            </a>
                        </li>
                        <li>
                            <a
                                className="dk-row"
                                href={`?brand=bolt#${id('brands')}`}
                                aria-disabled="true"
                            >
                                <span className="dk-row-text">
                                    <span className="dk-row-title">Bolt</span>
                                    <span className="dk-visually-hidden">,</span>{' '}
                                    <span className="dk-row-detail">None with Acme</span>
                                </span>
                                <span className="dk-row-sign" aria-hidden="true">
                                    ›
                                </span>
                            </a>
                        </li>
                        <li>
                            <a className="dk-row" href={`?brand=crux#${id('brands')}`}>
                                <span className="dk-row-text">
                                    <span className="dk-row-title">Crux</span>
                                </span>
                                <span className="dk-row-sign" aria-hidden="true">
                                    ›
                                </span>
                            </a>
                        </li>
                    </ul>
                ),
            },
            {
                name: 'Rows that each hold a button',
                attribute: 'class="dk-rows"',
                draw: (kit) => playerRows('dk-rows', kit),
            },
            {
                name: 'Rows ending in a number',
                attribute: 'class="dk-row-figure"',
                draw: () => (
                    <ul className="dk-rows" role="list">
                        {SCORES.map(({ player, scores }) => (
                            <li key={player}>
                                <div className="dk-row">
                                    <span className="dk-row-text">
                                        <span className="dk-row-title">{player}</span>
                                    </span>
                                    <span className="dk-visually-hidden">,</span>{' '}
                                    <span className="dk-row-figure">
                                        {scores.reduce((sum, score) => sum + score, 0)}{' '}
                                        <span className="dk-visually-hidden">points</span>
                                    </span>
                                </div>
                            </li>
                        ))}
                    </ul>
                ),
            },
            {
                name: 'Tall rows, pressed at arm’s length',
                attribute: 'class="dk-rows dk-rows-tall"',
                // Titles alone, each row one link pressed whole, so each stands at the larger target
                // where a plain one stands at the target, as neither a second line nor a button at
                // its end would let it.
                draw: () => pageRows('dk-rows dk-rows-tall', PAGES, false),
            },
            {
                name: 'A list with nothing in it yet',
                attribute: 'class="dk-empty"',
                react: `<div className="dk-empty">
    <p>No players yet.</p>
    <Button>Add a player</Button>
</div>`,
                draw: ({ Button }) => (
                    <div className="dk-empty">
                        <p>No players yet.</p>
                        <Button>Add a player</Button>
                    </div>
                ),
            },
        ],
    },
    {
        name: 'Pinned table',
        lead: 'A pinned table keeps its first column in view while the rest scrolls sideways, so a reader deep in a wide table, such as every player’s score in every round, still sees whose row it is.',
        laidOut: true,
        states: [
            {
                name: 'A table whose first column stays in view',
                attribute: 'class="dk-table dk-table-pinned"',
                draw: (_kit, id) => (
                    <>
                        <p className="dk-table-title" id={id('scores-title')}>
                            Scores by round
                        </p>
                        <div
                            className="dk-table-scroll"
                            role="region"
                            aria-labelledby={id('scores-title')}
                            tabIndex={0}
                        >
                            <table
                                className="dk-table dk-table-pinned"
                                aria-labelledby={id('scores-title')}
                            >
                                <thead>
                                    <tr>
                                        <th scope="col">Player</th>
                                        {ROUNDS.map((round) => (
                                            <th key={round} scope="col" className="dk-table-number">
                                                Round {round}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {SCORES.map(({ player, scores }) => (
                                        <tr key={player}>
                                            <th scope="row">{player}</th>
                                            {scores.map((score, index) => (
                                                <td key={ROUNDS[index]} className="dk-table-number">
                                                    {score}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                ),
            },
        ],
    },
    {
        name: 'Button grid',
        lead: 'A button grid sets buttons out in even rows, as a set to pick from, such as the cards in a hand, or as keys that act when pressed, such as a number pad. Its tall form is for keys pressed at arm’s length, and its fixed form keeps the rows of a keyboard or a number pad at every width, with wide keys across two or more columns.',
        laidOut: true,
        states: [
            {
                name: 'Cards in a hand, two picked',
                attribute: 'aria-pressed="true"',
                react: `<div className="dk-button-grid" role="group" aria-label="Cards in hand">
    <Button pressed>7</Button>
    <Button pressed={false}>8</Button>
    <Button pressed>9</Button>
    <Button pressed={false}>10</Button>
    <Button pressed={false}>11</Button>
    <Button pressed={false}>12</Button>
</div>`,
                draw: ({ Button }) => (
                    <div className="dk-button-grid" role="group" aria-label="Cards in hand">
                        <Button pressed>7</Button>
                        <Button pressed={false}>8</Button>
                        <Button pressed>9</Button>
                        <Button pressed={false}>10</Button>
                        <Button pressed={false}>11</Button>
                        <Button pressed={false}>12</Button>
                    </div>
                ),
            },
            {
                name: 'A pad of keys',
                attribute: 'class="dk-button-grid"',
                react: `<div className="dk-stack">
    <div className="dk-split">
        <div className="dk-stack dk-stack-pair">
            <p className="dk-note">
                <label htmlFor="to-add">Points to add</label>
            </p>
            <p className="dk-numeral">
                <output id="to-add" name="entry">
                    0
                </output>
            </p>
        </div>
        <div className="dk-stack dk-stack-pair">
            <p className="dk-note">
                <label htmlFor="score-total">Total</label>
            </p>
            <p className="dk-numeral">
                <output id="score-total" name="total">
                    0
                </output>
            </p>
        </div>
    </div>
    <div className="dk-button-grid" role="group" aria-label="Score">
        <Button>1</Button>
        <Button>2</Button>
        <Button>3</Button>
        <Button icon>
            <svg className="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">
                <path d="M8 4h13v16H8l-6-8z" />
                <path d="m11 9 6 6m0-6-6 6" />
            </svg>
            <span className="dk-visually-hidden">Delete</span>
        </Button>
        <Button>0</Button>
        <Button accent>Add</Button>
    </div>
</div>`,
                draw: ({ Button }, id) => (
                    <div className="dk-stack">
                        <div className="dk-split">
                            <div className="dk-stack dk-stack-pair">
                                <p className="dk-note">
                                    <label htmlFor={id('to-add')}>Points to add</label>
                                </p>
                                <p className="dk-numeral">
                                    <output id={id('to-add')} name="entry">
                                        0
                                    </output>
                                </p>
                            </div>
                            <div className="dk-stack dk-stack-pair">
                                <p className="dk-note">
                                    <label htmlFor={id('score-total')}>Total</label>
                                </p>
                                <p className="dk-numeral">
                                    <output id={id('score-total')} name="total">
                                        0
                                    </output>
                                </p>
                            </div>
                        </div>
                        <div className="dk-button-grid" role="group" aria-label="Score">
                            <Button>1</Button>
                            <Button>2</Button>
                            <Button>3</Button>
                            <Button icon>
                                <svg
                                    className="dk-icon"
                                    aria-hidden="true"
                                    focusable="false"
                                    viewBox="0 0 24 24"
                                >
                                    <path d="M8 4h13v16H8l-6-8z" />
                                    <path d="m11 9 6 6m0-6-6 6" />
                                </svg>
                                <span className="dk-visually-hidden">Delete</span>
                            </Button>
                            <Button>0</Button>
                            <Button accent>Add</Button>
                        </div>
                    </div>
                ),
            },
            {
                name: 'Tall keys, pressed at arm’s length',
                attribute: 'class="dk-button-grid dk-button-grid-tall"',
                react: `<div className="dk-stack">
    <div className="dk-stack dk-stack-pair">
        <p className="dk-note">
            <label htmlFor="points-total">Total</label>
        </p>
        <p className="dk-numeral">
            <output id="points-total" name="total">
                0
            </output>
        </p>
    </div>
    <div className="dk-button-grid dk-button-grid-tall" role="group" aria-label="Points">
        <Button>+1</Button>
        <Button>+5</Button>
        <Button>+10</Button>
    </div>
</div>`,
                draw: ({ Button }, id) => (
                    <div className="dk-stack">
                        <div className="dk-stack dk-stack-pair">
                            <p className="dk-note">
                                <label htmlFor={id('points-total')}>Total</label>
                            </p>
                            <p className="dk-numeral">
                                <output id={id('points-total')} name="total">
                                    0
                                </output>
                            </p>
                        </div>
                        <div
                            className="dk-button-grid dk-button-grid-tall"
                            role="group"
                            aria-label="Points"
                        >
                            <Button>+1</Button>
                            <Button>+5</Button>
                            <Button>+10</Button>
                        </div>
                    </div>
                ),
            },
        ],
    },
    {
        name: 'Remote screen',
        lead: 'A remote screen shows another computer’s screen, as a remote desktop or a KVM switch does, and takes the keyboard for that computer while you are in control. The page brings the picture and sends the keys.',
        laidOut: true,
        // Drawn once, live, since it is a dark part in both themes, so a preview in the other theme
        // would draw the same screen again, and it takes no key until it is attached.
        alone: true,
        states: [
            {
                name: 'A screen to take control of',
                attribute: 'class="dk-remote-screen"',
                js: `import { attachRemoteScreen } from '${PACKAGE}/controls';

const remote = attachRemoteScreen(document.querySelector('.dk-remote'), {
    onKey: sendKey,
    status: document.querySelector('.screen-status'),
});
// As the stream's first frame is drawn.
remote.picture(true);`,
                // At rest with its picture come, a still one in place of a stream, in the place of
                // the connecting line, with both copies kept so the room's height holds as a
                // stream's picture comes and goes.
                draw: (_kit, id, asset = asWritten) => (
                    <>
                        <h4 id={id('office-pc-name')}>Office PC</h4>
                        <div className="dk-remote dk-look dk-look-dark">
                            <div
                                className="dk-remote-screen"
                                tabIndex={0}
                                role="application"
                                aria-labelledby={`${id('office-pc-name')} ${id('office-pc-state')}`}
                                aria-describedby={`${id('office-pc-room')} ${id('office-pc-how')}`}
                            >
                                <span className="dk-visually-hidden" id={id('office-pc-state')}>
                                    <span className="dk-remote-rest">(not in control)</span>
                                    <span className="dk-remote-held">(in control)</span>
                                </span>
                                <div
                                    className="dk-room dk-room-keep-copy"
                                    id={id('office-pc-room')}
                                >
                                    <div className="dk-room-copy" aria-hidden="true" inert>
                                        <canvas
                                            className="dk-remote-picture"
                                            width={1920}
                                            height={1080}
                                        />
                                    </div>
                                    <div className="dk-room-copy" aria-hidden="true" inert>
                                        <p className="dk-loading">
                                            No picture from Office PC. Check that it is on.
                                        </p>
                                    </div>
                                    <img
                                        className="dk-remote-picture"
                                        src={asset('office-pc.svg')}
                                        width="1920"
                                        height="1080"
                                        alt=""
                                    />
                                </div>
                            </div>
                            <div className="dk-remote-strip">
                                <p id={id('office-pc-how')}>
                                    <span className="dk-remote-rest">
                                        Press Enter, or select the screen, to take control of Office
                                        PC. To give back control, press Control, Option and Shift
                                        together, then let go.
                                    </span>
                                    <span className="dk-remote-held">
                                        In control of Office PC. To give back control, press
                                        Control, Option and Shift together, then let go.
                                    </span>
                                </p>
                                <button type="button" className="dk-button">
                                    <span className="dk-remote-rest">
                                        Take control of Office PC
                                    </span>
                                    <span className="dk-remote-held">Give back control</span>
                                </button>
                            </div>
                        </div>
                    </>
                ),
            },
        ],
    },
];

/**
 * A game's page that opens with its picture and then its facts. The picture is described, since it
 * shows the thing the page is about.
 */
export const subjectPage: State = {
    name: 'A game’s page on a wide screen, its picture beside its facts',
    attribute: 'class="dk-subject"',
    draw: (_kit, id, asset = asWritten) => (
        <main id={id('main-content')} tabIndex={-1} className="dk-page">
            <div className="dk-subject">
                <img
                    src={asset('hero.svg')}
                    width="880"
                    height="1008"
                    alt="Three cards, a 7, a 9 and a 12, fanned above a phone"
                />
                <div className="dk-stack">
                    <h1>Skyjo</h1>
                    <p className="dk-lead">Turn over your cards and swap the high ones away.</p>
                    <dl className="dk-terms">
                        <div>
                            <dt>Players</dt>
                            <dd>2 to 8</dd>
                        </div>
                        <div>
                            <dt>A game takes</dt>
                            <dd>30 to 45 minutes</dd>
                        </div>
                    </dl>
                    <p>
                        <a className="dk-button dk-button-accent" href="../">
                            Start a game
                        </a>
                    </p>
                </div>
            </div>
        </main>
    ),
};

/**
 * A page's layouts: a content page, a picture beside its facts, a landing page in bands with a hero
 * and a group of sections, as pictures, since a live copy would give the page a second main and a
 * second h1, and a band that stays dark, the stacks, the split row, the note and the numeral, live.
 * Each picture is written in the main a page writes it in, which a page that shows it draws as a
 * div.
 */
export const LAYOUTS: readonly Control[] = [
    {
        name: 'Content page',
        lead: 'A content page is for a page that is mostly words, such as an about page. It spaces a title, a lead, one main action and the sections under them, and keeps the text to a width that reads well.',
        pictured: true,
        states: [
            {
                name: 'A title, a lead, a main action and sections',
                attribute: 'class="dk-page"',
                draw: (_kit, id) => (
                    <main id={id('main-content')} tabIndex={-1} className="dk-page">
                        <h1>Scorekeeper</h1>
                        <p className="dk-lead">
                            Keep score for any card game on one phone passed around the table.
                        </p>
                        <p>
                            <a className="dk-button dk-button-accent" href="../">
                                Start a game
                            </a>
                        </p>
                        <section>
                            <h2>How it works</h2>
                            <p>Each player adds their points as the round ends.</p>
                        </section>
                        <section>
                            <h2>The games it knows</h2>
                            <ul>
                                <li>Flip 7</li>
                                <li>Skyjo</li>
                                <li>Wizard</li>
                            </ul>
                        </section>
                    </main>
                ),
            },
        ],
    },
    {
        name: 'Picture beside its facts',
        lead: 'A page about one thing, such as a product, a game or a place, opens with its picture and then its facts. The two sit side by side where there is room, with the picture above the facts on a phone.',
        pictured: true,
        laidOut: true,
        states: [
            subjectPage,
            {
                ...subjectPage,
                name: 'The same page on a phone, its picture above its facts',
                phone: true,
            },
        ],
    },
    {
        name: 'Bands and a hero',
        lead: 'Bands are full-width stripes that make up a landing page, each on a background the page chooses. A hero opens the page, its words beside a picture on a wide screen and above it on a phone.',
        pictured: true,
        states: [
            {
                name: 'A hero over a band with a background of its own',
                attribute: 'class="dk-band-hero"',
                // The picture only sets a mood beside words that say what the page is, so it says
                // nothing.
                draw: (_kit, id, asset = asWritten) => (
                    <main id={id('main-content')} tabIndex={-1}>
                        <section className="dk-band">
                            <div className="dk-band-hero">
                                <div className="dk-stack">
                                    <p className="dk-eyebrow">For game night</p>
                                    <h1>Scorekeeper</h1>
                                    <p className="dk-lead">
                                        Keep score for any card game on one phone.
                                    </p>
                                    <p>
                                        <a className="dk-button dk-button-accent" href="../">
                                            Start a game
                                        </a>
                                    </p>
                                </div>
                                <img src={asset('hero.svg')} width="880" height="1008" alt="" />
                            </div>
                        </section>
                        <section className="dk-band dk-band-apart">
                            <h2>Pass it around</h2>
                            <p>One phone keeps the whole table&rsquo;s score.</p>
                        </section>
                    </main>
                ),
            },
        ],
    },
    {
        name: 'Dark part',
        lead: 'A dark part stays dark on a light page, such as a band across its top, and every piece in it draws in its dark colors. What opens from it, such as a panel or a dialog, draws in the page’s own colors.',
        laidOut: true,
        states: [
            {
                name: 'A dark band with a search field and a panel',
                attribute: 'class="dk-band dk-look dk-look-dark masthead"',
                css: MASTHEAD_SHEET,
                // The button is attached once it is drawn, so the panel closes as focus leaves it.
                react: `import { Button, ChoiceField, InputField, usePopover } from '${PACKAGE}/react';

export const Masthead = () => {
    const button = usePopover();
    return (
        <section className="dk-band dk-look dk-look-dark masthead">
            <InputField id="search" label="Search the products" type="search" name="q" />
            <Button ref={button} popoverTarget="color">
                Color
            </Button>
            <div
                className="dk-panel dk-popover"
                id="color"
                popover=""
                role="group"
                aria-label="Filter by color"
                tabIndex={-1}
            >
                <ChoiceField
                    id="color-choices"
                    name="color"
                    type="checkbox"
                    label="Color"
                    choices={[
                        { value: 'rust', label: 'Rust' },
                        { value: 'blue', label: 'Blue' },
                    ]}
                />
                <div className="dk-dialog-actions">
                    <Button popoverTarget="color" popoverTargetAction="hide">
                        Done
                    </Button>
                </div>
            </div>
        </section>
    );
};`,
                draw: ({ Button, ChoiceField, InputField }, id) => (
                    <section className="dk-band dk-look dk-look-dark masthead">
                        <InputField
                            id={id('search')}
                            label="Search the products"
                            type="search"
                            name="q"
                        />
                        <Button popoverTarget={id('color')}>Color</Button>
                        <div
                            className="dk-panel dk-popover"
                            id={id('color')}
                            popover=""
                            role="group"
                            aria-label="Filter by color"
                            tabIndex={-1}
                        >
                            <ChoiceField
                                id={id('color-choices')}
                                name={id('color')}
                                type="checkbox"
                                label="Color"
                                choices={[
                                    { value: 'rust', label: 'Rust' },
                                    { value: 'blue', label: 'Blue' },
                                ]}
                            />
                            <div className="dk-dialog-actions">
                                <Button popoverTarget={id('color')} popoverTargetAction="hide">
                                    Done
                                </Button>
                            </div>
                        </div>
                    </section>
                ),
            },
        ],
    },
    {
        name: 'Groups of sections',
        lead: 'A group sets sections side by side, such as two ways to do one thing, as many to a row as fit and one to a row on a phone. Use it in a band or a content page.',
        pictured: true,
        states: [
            {
                name: 'Two ways to do one thing, side by side where they fit',
                attribute: 'class="dk-sections"',
                draw: (_kit, id) => (
                    <main id={id('main-content')} tabIndex={-1}>
                        <section className="dk-band" aria-labelledby={id('install')}>
                            <h2 id={id('install')}>Install it</h2>
                            <div className="dk-sections">
                                <section>
                                    <h3>On an iPhone</h3>
                                    <p>Open it in Safari, then Add to Home Screen.</p>
                                </section>
                                <section>
                                    <h3>On an Android phone</h3>
                                    <p>Open it in Chrome, then Install app.</p>
                                </section>
                            </div>
                        </section>
                    </main>
                ),
            },
        ],
    },
    {
        name: 'Stacks',
        lead: 'A stack is a column of small pieces inside a bigger one, such as a label over its value or a heading over its list, set closer for a pair than for a heading. It works the same in a page, a band, a panel, a dialog or an app’s screen.',
        laidOut: true,
        states: [
            {
                name: 'A label over its value, 0.5rem apart',
                attribute: 'class="dk-stack dk-stack-pair"',
                draw: () => (
                    <div className="dk-stack dk-stack-pair">
                        <p className="dk-note">Next to play</p>
                        <p>Ana</p>
                    </div>
                ),
            },
            {
                name: 'A heading over the list it heads, 0.75rem apart',
                attribute: 'class="dk-stack dk-stack-heading"',
                draw: () => (
                    <div className="dk-stack dk-stack-heading">
                        <h4>Round 3</h4>
                        <ul className="dk-stack" role="list">
                            <li>Ana, 42 points</li>
                            <li>Ben, 37 points</li>
                        </ul>
                    </div>
                ),
            },
        ],
    },
    {
        name: 'Split rows, notes and numerals',
        lead: 'A split row puts a title at the start of a line and a number or a control at its end, and moves the end under the start where the two do not fit. A note is small, muted text, such as the round beside a name, and a numeral is a large number read from across a table, such as a score.',
        laidOut: true,
        states: [
            {
                name: 'A player’s name, round and score',
                attribute: 'class="dk-split"',
                draw: () => (
                    <div className="dk-stack dk-stack-pair">
                        <div className="dk-split">
                            <h4>Ana</h4>
                            <p className="dk-note">Round 4 of 10</p>
                        </div>
                        <p className="dk-numeral">
                            212 <span className="dk-visually-hidden">points</span>
                        </p>
                        <p className="dk-note">The first to 300 points wins.</p>
                    </div>
                ),
            },
        ],
    },
];
