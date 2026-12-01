import type { ReactElement } from 'react';

import type { Control, Kit, State } from './states.js';

/*
 * The page chrome, an app's pieces, the layouts and an explainer's pieces, named, with the attribute
 * that draws each, for a page that shows them one by one, as `states.tsx` holds the controls. The
 * chrome is drawn by the components passed in, and the pieces no component draws are written as a
 * page writes them by hand. The reference's blocks for the skip link, the footer, a site's header,
 * the steps, the panel, the table and the code block are drawn from here too, so the two never
 * differ.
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
export const SKIP_LINK: Control = { name: 'Skip link', laidOut: true, states: [skipLink] };

/**
 * A site's header: its brand with its mark and name, and its pages as pills in a nav named Site,
 * the current one marked.
 */
export const siteHeader: State = {
    name: "A site's header on a wide screen, its current page marked",
    attribute: 'class="dk-site-header"',
    draw: () => (
        <header className="dk-site-header">
            <a className="dk-site-brand" href="/">
                <svg
                    className="dk-site-mark"
                    aria-hidden="true"
                    focusable="false"
                    viewBox="0 0 32 32"
                >
                    <rect width="32" height="32" rx="8" fill="currentColor" />
                </svg>
                Scorekeeper
            </a>
            <nav aria-label="Site">
                <ul className="dk-pills" role="list">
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
    ),
};

/** The footer with a line of the demo's own after its text. */
export const footerAside: State = {
    name: "The footer with a line of the demo's own",
    attribute: 'class="dk-footer-aside"',
    react: `<DemoFooter
    name="Example"
    about="./about/"
    source="https://github.com/jasonsdevspace/example"
    aside="Built at commit abc1234."
/>`,
    draw: ({ DemoFooter }) => (
        <DemoFooter name="Example" about={ABOUT} source={SOURCE} aside="Built at commit abc1234." />
    ),
};

/** The strip with a demo's switches, the kit's theme switch, in a section named Settings. */
export const stripSwitches: State = {
    name: "The strip with a demo's switches",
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
        laidOut: true,
        pictured: true,
        states: [
            {
                name: "The strip on a demo's page",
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
                name: "The strip on a demo's explainer",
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
        laidOut: true,
        pictured: true,
        states: [
            siteHeader,
            {
                ...siteHeader,
                name: "A site's header on a phone, its pages under its name",
                phone: true,
            },
        ],
    },
    {
        name: 'Footer',
        pictured: true,
        states: [
            {
                name: "The footer on a demo's page",
                attribute: 'class="dk-footer"',
                react: `<DemoFooter name="Example" about="./about/" source="https://github.com/jasonsdevspace/example" />`,
                draw: ({ DemoFooter }) => (
                    <DemoFooter name="Example" about={ABOUT} source={SOURCE} />
                ),
            },
            footerAside,
            {
                name: "The footer on a demo's explainer",
                attribute: 'aria-current="page"',
                react: `<DemoFooter
    name="Example"
    about="./about/"
    source="https://github.com/jasonsdevspace/example"
    current="about"
/>`,
                draw: ({ DemoFooter }) => (
                    <DemoFooter name="Example" about={ABOUT} source={SOURCE} current="about" />
                ),
            },
        ],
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
        </ol>
    ),
};

/** A panel set apart from the prose, with its title. */
export const panel: State = {
    name: 'A panel',
    attribute: 'class="dk-panel"',
    draw: () => (
        <div className="dk-panel">
            <p className="dk-panel-title">How the numbers were taken</p>
            <p>
                Each strategy ran three times on the same laptop with the same orders, and the table
                shows the middle run.
            </p>
        </div>
    ),
};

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
        pictured: true,
        states: [
            {
                name: "An explainer's opening and its first section",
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
    { name: 'Steps', laidOut: true, states: [steps] },
    { name: 'Panels', laidOut: true, states: [panel] },
    { name: 'Tables', laidOut: true, states: [table] },
    { name: 'Code blocks', laidOut: true, states: [code] },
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
                        Remove<span className="dk-visually-hidden"> {name}</span>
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
                                <span className="dk-visually-hidden">, </span>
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
 * A raised panel, the one thing to pick up again, as the reference writes it. Its link leads into
 * an app, so the site shows its own, below, whose link leads to a page of the site.
 */
export const panelRaised: State = {
    name: 'The game to pick up again',
    attribute: 'class="dk-panel dk-panel-raised"',
    draw: () => (
        <div className="dk-panel dk-panel-raised">
            <p className="dk-panel-title">Flip 7, round 4</p>
            <p>Ana is next to score.</p>
            <a className="dk-button dk-button-accent dk-button-tall" href="/game/?id=12">
                Continue the game
            </a>
        </div>
    ),
};

/**
 * A raised panel as the site shows it, live, the one place to go next above the rest, its button
 * leading to a page of the site where the reference's leads into an app.
 */
const panelRaisedLive: State = {
    name: 'The one place to go next',
    attribute: 'class="dk-panel dk-panel-raised"',
    draw: () => (
        <div className="dk-panel dk-panel-raised">
            <p className="dk-panel-title">The pieces together</p>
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
 * saying in words what a screen reader finds in it, and the pieces an app's screen holds, live.
 */
export const APP: readonly Control[] = [
    {
        name: 'App frame',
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
                says: 'A screen reader finds everything the screen with a bar, a body and a dock holds. As the toast comes, it hears “Round 3 saved. Undo is available.” once, between the main content and “Actions”. Then come an “Undo” button, which F8 reaches from anywhere on the screen, and a “Close” button.',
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
                                <p className="dk-visually-hidden dk-toast-status" role="status">
                                    Round 3 saved. Undo is available.
                                </p>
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
                name: 'A screen with a compact action beside its main one',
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
        pictured: true,
        laidOut: true,
        states: [
            {
                name: 'Places at the bottom of a screen, one the current place',
                attribute: 'class="dk-tabbar"',
                says: 'A screen reader finds a navigation named “Sections” with links to Play, Games and Stats. Play is marked as the current page.',
                draw: () => tabBar('dk-tabbar'),
            },
            {
                name: 'A page that scrolls whole and ends in a tab bar',
                attribute: 'class="dk-tabbar-page"',
                says: 'A screen reader finds the main content, with the heading “Games” and the line “Every game played, the newest first.” Then comes a navigation named “Sections” with Games marked as the current page.',
                draw: (_kit, id) => (
                    <div className="dk-tabbar-page">
                        <main id={id('games')}>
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
        name: 'Button grid',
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
                name: "Tall keys, pressed at arm's length",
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
        name: 'Raised panel',
        laidOut: true,
        states: [panelRaisedLive],
    },
    {
        name: 'Rows',
        laidOut: true,
        states: [
            {
                name: 'Rows that each lead to a page',
                attribute: 'class="dk-row-sign"',
                draw: () => pageRows('dk-rows', PAGES),
            },
            {
                name: 'Rows that each hold a button',
                attribute: 'class="dk-rows"',
                draw: (kit) => playerRows('dk-rows', kit),
            },
            {
                name: 'Rows ending in a figure',
                attribute: 'class="dk-row-figure"',
                draw: () => (
                    <ul className="dk-rows" role="list">
                        {SCORES.map(({ player, scores }) => (
                            <li key={player}>
                                <div className="dk-row">
                                    <span className="dk-row-text">
                                        <span className="dk-row-title">{player}</span>
                                    </span>
                                    <span className="dk-visually-hidden">, </span>
                                    <span className="dk-row-figure">
                                        {scores.reduce((sum, score) => sum + score, 0)}
                                        <span className="dk-visually-hidden"> points</span>
                                    </span>
                                </div>
                            </li>
                        ))}
                    </ul>
                ),
            },
            {
                name: "Tall rows, pressed at arm's length",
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
        name: 'Tiles',
        laidOut: true,
        states: [
            {
                name: 'Tiles, each on a ground the page sets',
                attribute: 'class="dk-rows dk-rows-tiles"',
                // No class of the kit sets a tile's ground, so the page's own rules are shown with
                // the markup.
                css: TILE_GROUNDS,
                draw: () => pageRows('dk-rows dk-rows-tiles', GROUNDED),
            },
        ],
    },
    {
        name: 'Pinned table',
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
];

/**
 * The rule a page writes for a band on a ground of its own: the card's ground, painted, with the
 * page's as the one a piece in it steps to, as a panel's are.
 */
const BAND_APART = `.band-apart {
    --dk-ground: var(--dk-surface);
    --dk-ground-step: var(--dk-bg);
    background: var(--dk-ground);
}`;

/**
 * A page's layouts: a content page, a landing page in bands with a hero and a group of sections,
 * as pictures, since a live copy would give the page a second main and a second h1, and the
 * stacks, the split row, the note and the numeral that work inside any of them, live. Each picture
 * is written in the main a page writes it in, which a page that shows it draws as a div.
 */
export const LAYOUTS: readonly Control[] = [
    {
        name: 'Content page',
        pictured: true,
        states: [
            {
                name: 'A title, its lead, its one action and its sections',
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
        name: 'Bands and a hero',
        pictured: true,
        states: [
            {
                name: 'A hero band over a band on a ground of its own',
                attribute: 'class="dk-band-hero"',
                // A band set apart takes a rule of the page's own, shown with the markup, since no
                // class of the kit sets a band's ground. The picture only sets a mood beside words
                // that say what the page is, so it says nothing.
                css: BAND_APART,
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
                        <section className="dk-band band-apart">
                            <h2>Pass it round</h2>
                            <p>One phone keeps the whole table&rsquo;s score.</p>
                        </section>
                    </main>
                ),
            },
        ],
    },
    {
        name: 'Groups of sections',
        pictured: true,
        states: [
            {
                name: 'Two ways to do one thing, side by side where they fit',
                attribute: 'class="dk-sections"',
                draw: (_kit, id) => (
                    <main id={id('main-content')} tabIndex={-1}>
                        <section className="dk-band">
                            <h2>Install it</h2>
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
        laidOut: true,
        states: [
            {
                name: "A player's name, round and score",
                attribute: 'class="dk-split"',
                draw: () => (
                    <div className="dk-stack dk-stack-pair">
                        <div className="dk-split">
                            <h4>Ana</h4>
                            <p className="dk-note">Round 4 of 10</p>
                        </div>
                        <p className="dk-numeral">
                            212<span className="dk-visually-hidden"> points</span>
                        </p>
                        <p className="dk-note">The first to 300 points wins.</p>
                    </div>
                ),
            },
        ],
    },
];
