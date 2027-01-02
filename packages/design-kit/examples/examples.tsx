import type { ReactElement } from 'react';

import { pageWindow } from '../src/controls.js';
import * as kit from '../src/react.js';
import {
    Button,
    Callout,
    CheckboxField,
    ChoiceField,
    CopyButton,
    CopyStatus,
    InputField,
    Progress,
    SelectField,
    SliderField,
    StatusLine,
    StepperField,
    TextareaField,
    ThemeSwitch,
    Toast,
    ValueField,
} from '../src/react.js';
import * as pieces from './pieces.js';
import * as states from './states.js';

export { SOURCE } from './pieces.js';

/*
 * The markup each piece of the kit draws, in one place, so the reference prints what the components
 * draw and the browser tests import it rather than keep copies. A piece is drawn by its component
 * where the block shows all of what the component draws, and written as a page without React
 * writes it otherwise. The skip link, the strip, the footer page, a site's header, and an
 * explainer's steps, panel, table and code block come from `pieces.tsx`, and the question dialog,
 * the sheet, the side panel and the theme pictures from `states.tsx`, which the site draws them
 * from too.
 * The reference prints each example in EXAMPLES as HTML, and a test fails when one of its blocks no
 * longer matches. It does not print `controlStates`, the states of each control the browser tests
 * draw. The site draws its own list of them from `states.tsx`.
 * The package ships none of this.
 */

/** The skip link, and the main content it leads to. */
export const skipLink: ReactElement = pieces.skipLink.draw(kit, pieces.asWritten);

/** The strip, with the theme switch in its section after the links, named Settings. */
export const strip: ReactElement = pieces.stripSwitches.draw(kit, pieces.asWritten);

/** The strip's section while the demo's switches are on their way, holding only their room. */
export const stripWaiting: ReactElement = (
    <section className="dk-strip-tools">
        <span className="dk-strip-room"></span>
    </section>
);

/** The footer, with a link of the demo's own, its notice and a line of its own. */
export const footer: ReactElement = (
    <kit.DemoFooter
        about="./about/"
        source={pieces.SOURCE}
        links={[{ href: './try/', children: 'Try it yourself' }]}
        privacy="./privacy/"
        notice="The demo counts visits without a cookie."
        aside="Built at commit abc1234."
    />
);

/** The footer holding the theme switch, marked to keep its room until a page attaches it. */
export const footerTools: ReactElement = (
    <kit.DemoFooter
        about="./about/"
        source={pieces.SOURCE}
        tools={<ThemeSwitch id="theme" name="theme" waits />}
    />
);

/** A short page whose footer stands at the foot of the screen, a column of its parts. */
export const footerPage: ReactElement = pieces.footerPage.draw(kit, pieces.asWritten);

/**
 * A site's header: its brand with its mark and name, and its pages as pills in a nav named Site,
 * behind a button at a large text size on a phone.
 */
export const siteHeader: ReactElement = pieces.siteHeaderPages.draw(kit, pieces.asWritten);

/** A site's header holding the theme switch in its tools, with the room copy that sizes them. */
export const siteHeaderTools: ReactElement = pieces.siteHeaderTools.draw(kit, pieces.asWritten);

/** A save that is running, its button busy and saying so in its own words. */
export const busyButton: ReactElement = (
    <Button accent busy="Saving the rule.">
        Save rule
    </Button>
);

/** A row of page numbers, each a link drawn as a button, the open one current. */
export const currentButton: ReactElement = (
    <nav className="dk-actions" aria-label="Article pages">
        <a className="dk-button" href="/articles/" aria-label="Page 1">
            1
        </a>
        <a className="dk-button" href="/articles/2/" aria-label="Page 2" aria-current="page">
            2
        </a>
        <a className="dk-button" href="/articles/3/" aria-label="Page 3">
            3
        </a>
    </nav>
);

/** The address of an article page, the first at the list's own. */
const articles = (page: number) => (page === 1 ? '/articles/' : `/articles/${String(page)}/`);

/**
 * A row of page numbers written from `pageWindow`, page 7 of 20 open: the first and the last, the
 * open page and one either side, each a link drawn as a button, and a gap for each run left out
 * with its words for a screen reader.
 */
export const pageNumbers: ReactElement = (
    <nav className="dk-page-numbers" aria-label="Article pages">
        {pageWindow(7, 20).map((shown) =>
            typeof shown === 'number' ? (
                <a
                    key={shown}
                    className="dk-button"
                    href={articles(shown)}
                    aria-label={`Page ${String(shown)}`}
                    aria-current={shown === 7 ? 'page' : undefined}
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
);

/**
 * An action, the one action a view leads with, a large button, a tall one, a text button, a toggle
 * that is on, and a button that is off, in a row of actions, with the text after it that says why
 * the last is off.
 */
export const buttons: ReactElement = (
    <>
        <div className="dk-actions">
            <Button>Filters</Button>
            <Button accent>Save rule</Button>
            <Button large>Try it with your own products</Button>
            <Button large tall accent>
                Save the round
            </Button>
            <Button text>Show the markup</Button>
            <Button text small>
                Show more
            </Button>
            <Button text quiet />
            <Button pressed>Members only</Button>
            <Button off aria-describedby="previous-why">
                Previous
            </Button>
        </div>
        <p id="previous-why" className="dk-field-hint">
            This is the first page.
        </p>
        <div className="dk-panel dk-panel-raised">
            <h3 className="dk-panel-title">Flip 7, round 4</h3>
            <Button full accent>
                Continue the game
            </Button>
        </div>
    </>
);

/** A field whose control has a button beside it, a search and the button that runs it. */
export const fieldAction: ReactElement = (
    <form className="dk-field" role="search">
        <label className="dk-field-label" htmlFor="search" id="search-label">
            Search the products
        </label>
        <div className="dk-field-action">
            <input className="dk-input" type="search" id="search" name="q" />
            <Button type="submit">Search</Button>
        </div>
    </form>
);

/**
 * A file field: a kit button, a label holding the native file input, under the field's label and
 * its hint, which the input is described by.
 */
export const fileField: ReactElement = (
    <div className="dk-field">
        <label className="dk-field-label" htmlFor="products">
            Products
        </label>
        <p className="dk-field-hint" id="products-hint">
            A CSV file with a row for each product
        </p>
        <label className="dk-button dk-file">
            <span className="dk-button-label">Choose a file</span>
            <input
                type="file"
                id="products"
                name="products"
                accept=".csv"
                aria-describedby="products-hint"
            />
        </label>
    </div>
);

/**
 * A zone a file can be dropped on, in a field so it keeps a field's measure, holding its words and a
 * file field, the way in without a drag.
 */
export const dropZone: ReactElement = (
    <div className="dk-field">
        <div className="dk-drop">
            <p>Drop a file here, or</p>
            <label className="dk-button dk-file">
                <span className="dk-button-label">Choose a file</span>
                <input type="file" name="upload" accept=".csv" />
            </label>
        </div>
    </div>
);

/** A stepper's field beside a text field, in a row that wraps them, as a bid beside a name. */
export const fieldsRow: ReactElement = (
    <div className="dk-fields">
        <StepperField id="bid" label="Bid" min={0} max={10} defaultValue={3} />
        <InputField id="player" label="Player" />
    </div>
);

/** A form where one field is required and one optional, each marked in words in its label. */
export const fieldMarks: ReactElement = (
    <>
        <InputField id="rule-name" label="Rule name" mark="required" required />
        <InputField id="rule-note" label="Note" mark="optional" />
    </>
);

/**
 * Values a visitor reads but cannot change: a value of words, a short figure in a text field, a
 * select whose chosen option's words are long, and a stepper, each read only.
 */
export const readOnlyFields: ReactElement = (
    <>
        <ValueField id="round" label="Round" defaultValue="Round 3 of 10" />
        <InputField id="score" label="Score" defaultValue="42" readOnly />
        <SelectField id="game" name="game" label="Game" defaultValue="wizard" readOnly>
            <option value="flip-7">Flip 7</option>
            <option value="wizard">Wizard, the card game of tricks and bids</option>
        </SelectField>
        <StepperField id="cards" label="Cards each" min={1} max={10} defaultValue={3} readOnly />
    </>
);

/** A value of words a visitor reads but cannot change, with a hint. */
export const valueField: ReactElement = (
    <ValueField
        id="dealer"
        label="Dealer"
        hint="Chosen for this round"
        defaultValue="Ana deals, and Ben keeps the score"
    />
);

/** A text field with a hint and an error, a select with neither, and a textarea with a hint. */
export const fields: ReactElement = (
    <>
        <InputField
            id="email"
            type="email"
            label="Email"
            hint="Where the receipt goes"
            error="Enter an email address"
        />
        <SelectField id="sort" label="Sort by">
            <option value="">Choose an order</option>
            <option value="price">Price</option>
        </SelectField>
        <TextareaField id="note" label="Note" hint="Shown to the picker" />
    </>
);

/** A textarea for code, a query a visitor types, with a hint that says what it takes. */
export const codeField: ReactElement = (
    <TextareaField
        id="query"
        label="Query"
        hint="One SQL statement"
        rows={4}
        code
        defaultValue="SELECT sku, held FROM reservations ORDER BY held DESC;"
    />
);

/** A set of radios with a hint, a gloss on one choice and an error, and a row of checkboxes. */
export const choiceField: ReactElement = (
    <>
        <ChoiceField
            id="rule"
            name="rule"
            label="What the rule does"
            hint="A rule applies to every search"
            error="Choose what the rule does"
            choices={[
                { value: 'pin', label: 'Pin', hint: 'to the top of the results' },
                { value: 'hide', label: 'Hide' },
            ]}
        />
        <ChoiceField
            id="facets"
            name="facets"
            type="checkbox"
            label="Show"
            row
            choices={[
                { value: 'brand', label: 'Brand', defaultChecked: true },
                { value: 'price', label: 'Price' },
            ]}
        />
    </>
);

/** A set of radios drawn as cards, each product with the stock left as its figure. */
export const choiceCards: ReactElement = (
    <ChoiceField
        id="product"
        name="product"
        label="Product"
        cards
        choices={[
            {
                value: 'DEMO-1',
                label: 'DEMO-1',
                figure: '5',
                hint: 'available of 5',
                defaultChecked: true,
            },
            { value: 'DEMO-2', label: 'DEMO-2', figure: '1', hint: 'available of 3' },
            { value: 'DEMO-3', label: 'DEMO-3', figure: '12', hint: 'available of 20' },
        ]}
    />
);

/**
 * One setting a visitor turns on or off, with a hint, and a box for consent a form refused, after
 * a sentence that links the terms it asks the visitor to agree to.
 */
export const checkboxField: ReactElement = (
    <>
        <CheckboxField
            id="sold-out"
            name="sold-out"
            label="Hide sold-out items"
            hint="They show again once restocked"
        />
        <p className="dk-field-intro">
            <a href="/terms">Read the terms</a> before you agree to them.
        </p>
        <CheckboxField
            id="terms"
            name="terms"
            label="I agree to the terms"
            required
            error="Select if you agree to the terms."
        />
    </>
);

/**
 * A list of categories to go to, each a link row with its count, and a list of rules to open, each
 * a button row with its summary under its name.
 */
export const rowsOptions: ReactElement = (
    <>
        <ul className="dk-rows dk-rows-options" role="list" aria-label="Categories">
            <li>
                <a className="dk-row" href="./books/">
                    <span className="dk-row-text">
                        <span className="dk-row-title">Books</span>
                    </span>
                    <span className="dk-visually-hidden">,</span>{' '}
                    <span className="dk-row-figure">
                        1,204 <span className="dk-visually-hidden">results</span>
                    </span>
                </a>
            </li>
        </ul>
        <ul className="dk-rows dk-rows-options" role="list" aria-label="Rules that apply">
            <li>
                <button type="button" className="dk-row">
                    <span className="dk-row-text">
                        <span className="dk-row-title">Boost new books</span>
                        <span className="dk-visually-hidden">,</span>{' '}
                        <span className="dk-row-detail">Raises books from this year by two</span>
                    </span>
                </button>
            </li>
        </ul>
    </>
);

/** A form with its error summary first inside it, empty and hidden until a submit fails. */
export const errorSummary: ReactElement = (
    <form id="invite">
        <div className="dk-callout dk-callout-danger dk-error-summary" id="invite-errors" hidden>
            <div className="dk-callout-body">
                <h2 className="dk-callout-title" tabIndex={-1}></h2>
                <ul className="dk-stack dk-stack-pair" role="list"></ul>
            </div>
        </div>
        <InputField id="invite-name" label="Name" name="name" required />
        <InputField id="invite-email" label="Email address" name="email" type="email" required />
        <div className="dk-actions">
            <Button type="submit">Send the invitation</Button>
        </div>
    </form>
);

/** A callout for something that went wrong, with a title, a disclosure and an action. */
export const callout: ReactElement = (
    <Callout
        tone="danger"
        title="The products could not be loaded"
        actions={<Button>Try again</Button>}
    >
        <p>Check the file, then load it again.</p>
        <details>
            <summary>What the store returned</summary>
            <p>The file has no column named Price.</p>
        </details>
    </Callout>
);

/**
 * A store's answer as a live status callout: the message read when the screen reader is next idle,
 * and what the store returned behind a disclosure in its detail, never read out.
 */
export const calloutDetail: ReactElement = (
    <Callout
        tone="danger"
        live="status"
        actions={<Button>Try again</Button>}
        detail={
            <details>
                <summary id="returned-title">What the store returned</summary>
                <pre
                    className="dk-code"
                    role="region"
                    aria-labelledby="returned-title"
                    tabIndex={0}
                    translate="no"
                >
                    <code>ERROR: quantity below one (SQLSTATE 23514)</code>
                </pre>
            </details>
        }
    >
        The store refused a quantity below one.
    </Callout>
);

/** A failure's callout as the page mounts it: live, read at once, and empty until the failure comes. */
export const tryAgain: ReactElement = <Callout tone="danger" live="alert" />;

/** Every state of each control, and a button and a field inside each callout tone. */
export const controlStates: ReactElement = (
    <>
        <div>
            <Button>Filters</Button>
            <Button accent>Save rule</Button>
            <Button pressed>Member</Button>
            <Button pressed={false}>Guest</Button>
            <Button off>Previous</Button>
            <button type="button" className="dk-button" disabled>
                Next
            </button>
            <Button>I</Button>
            <Button accent aria-expanded>
                Menu
            </Button>
            <Button pressed off>
                Locked on
            </Button>
            <Button pressed={false} off>
                Locked off
            </Button>
            <Button large>Try it</Button>
            <Button large accent>
                Open the demo
            </Button>
            <Button tall>Start the round</Button>
            <Button large tall accent>
                Save the round
            </Button>
            <Button text>Show the markup</Button>
            <Button text off>
                No markup
            </Button>
            <Button text aria-expanded>
                Hide the markup
            </Button>
        </div>
        <fieldset disabled>
            <legend>Closed</legend>
            <Button>Join</Button>
        </fieldset>
        <form>
            <InputField id="words" label="Search words" hint="Separate alternatives with commas" />
            <InputField
                id="state-email"
                label="Email"
                hint="Where the receipt goes"
                error="Enter an email address like name@example.com here."
            />
            <InputField id="off" label="Store" disabled defaultValue="Closed" />
            <SelectField id="state-sort" label="Sort by">
                <option value="">Choose an order</option>
                <option value="price">Price</option>
            </SelectField>
            <SelectField id="brand" label="Brand" error="Pick a brand">
                <option value="">Choose a brand</option>
            </SelectField>
            <SelectField id="tags" label="Tags" multiple>
                <option value="new">New</option>
                <option value="sale">Sale</option>
            </SelectField>
            <ChoiceField
                id="state-rule"
                name="state-rule"
                label="What the rule does"
                hint="A rule applies to every search"
                choices={[
                    { value: 'pin', label: 'Pin', hint: 'to the top of the results' },
                    { value: 'hide', label: 'Hide', defaultChecked: true },
                    { value: 'boost', label: 'Boost', disabled: true },
                ]}
            />
            <ChoiceField
                id="state-when"
                name="state-when"
                label="When"
                error="Choose when the rule runs"
                choices={[
                    { value: 'always', label: 'Always' },
                    { value: 'sale', label: 'During a sale' },
                ]}
            />
            <ChoiceField
                id="state-facets"
                name="state-facets"
                type="checkbox"
                label="Show"
                row
                choices={[
                    { value: 'brand', label: 'Brand', defaultChecked: true },
                    { value: 'price', label: 'Price' },
                    { value: 'color', label: 'Color' },
                ]}
            />
            <TextareaField id="note" label="Note" hint="Shown to the picker" />
            <TextareaField id="message" label="Message" error="Write a message" />
            <TextareaField id="closed-note" label="Closed note" disabled defaultValue="Closed" />
        </form>
        {(['info', 'success', 'warning', 'danger'] as const).map((tone) => (
            <Callout
                key={tone}
                tone={tone}
                title={`The ${tone} tone`}
                actions={<Button>Try again</Button>}
            >
                <p>
                    A message with <a href="#more">a link</a> in it.
                </p>
                <InputField id={`in-${tone}`} label={`Name in ${tone}`} hint="A hint" />
            </Callout>
        ))}
    </>
);

/** A content page: its title, its lead, its one action and its sections. */
export const contentPage: ReactElement = (
    <main id="main-content" tabIndex={-1} className="dk-page">
        <h1>Scorekeeper</h1>
        <p className="dk-lead">
            Keep score for any card game on one phone passed around the table.
        </p>
        <p>
            <a className="dk-button dk-button-accent" href="/app/">
                Start a game
            </a>
        </p>
        <section>
            <h2 id="how">How it works</h2>
            <p>...</p>
            <ul>
                <li>...</li>
            </ul>
        </section>
        <section>
            <h2 id="games">The games it knows</h2>
            ...
        </section>
    </main>
);

/**
 * A landing page in bands: a hero with its words and its one action in a stack beside its picture,
 * and a band with a group of sections. Only the band a visitor would jump to is named, since the
 * hero opens the main content and a group's sections are reached by their headings.
 */
export const bands: ReactElement = (
    <main id="main-content" tabIndex={-1}>
        <section className="dk-band">
            <div className="dk-band-hero">
                <div className="dk-stack">
                    <p className="dk-eyebrow">For game night</p>
                    <h1>Scorekeeper</h1>
                    <p className="dk-lead">Keep score for any card game on one phone.</p>
                    <p>
                        <a className="dk-button dk-button-accent" href="/app/">
                            Start a game
                        </a>
                    </p>
                </div>
                <img src="table.jpg" width="880" height="1008" alt="" />
            </div>
        </section>
        <section className="dk-band dk-band-apart" aria-labelledby="install">
            <h2 id="install">Install it</h2>
            <div className="dk-sections">
                <section>
                    <h3>On an iPhone</h3>
                    <p>...</p>
                </section>
                <section>
                    <h3>On an Android phone</h3>
                    <p>...</p>
                </section>
            </div>
        </section>
    </main>
);

/**
 * A hero with a third part after its picture, the command that installs design-kit with its copy
 * button, which stands after the picture on a phone and under the words beside it from 48rem.
 */
export const heroThird: ReactElement = (
    <div className="dk-band-hero">
        <div className="dk-stack">
            <h1>design-kit</h1>
            <p className="dk-lead">Tokens, sheets and controls for pages that work for everyone.</p>
            <p>
                <a className="dk-button dk-button-accent" href="/start/">
                    Get started
                </a>
            </p>
        </div>
        <img
            src="controls.png"
            width="880"
            height="660"
            alt="Buttons, fields and switches from design-kit in the light theme"
        />
        <div className="dk-command">
            <span id="hero-install-name" hidden>
                The install command
            </span>
            <pre
                className="dk-code"
                role="region"
                aria-labelledby="hero-install-name"
                tabIndex={0}
                translate="no"
            >
                <code>npm install @jasonsdevspace/design-kit</code>
            </pre>
            <CopyButton name="install command" waits />
        </div>
    </div>
);

/**
 * A hero with a drawing in place of a photo, its shape from its viewBox and its colors from the
 * tokens, so it follows the theme.
 */
export const heroDrawing: ReactElement = (
    <div className="dk-band-hero">
        <div className="dk-stack">
            <h1>Scorekeeper</h1>
            <p className="dk-lead">Keep score for any card game on one phone.</p>
        </div>
        <svg viewBox="0 0 320 240" role="img" aria-label="Three cards laid out on a table">
            <rect width="320" height="240" rx="12" fill="var(--dk-surface)" />
            <rect x="40" y="64" width="72" height="112" rx="8" fill="var(--dk-accent)" />
            <rect x="124" y="64" width="72" height="112" rx="8" fill="var(--dk-control)" />
            <rect x="208" y="64" width="72" height="112" rx="8" fill="var(--dk-success)" />
        </svg>
    </div>
);

/**
 * A hero of words alone, with no picture, whose words take the hero's whole width from 48rem, the
 * lead still held to the measure.
 */
export const heroWords: ReactElement = (
    <div className="dk-band-hero">
        <div className="dk-stack">
            <h1>Scorekeeper</h1>
            <p className="dk-lead">Keep score for any card game on one phone, with no account.</p>
            <p className="dk-actions">
                <a className="dk-button dk-button-accent" href="/app/">
                    Start a game
                </a>
                <a className="dk-button" href="/games/">
                    See the games
                </a>
            </p>
        </div>
    </div>
);

/**
 * A closing band: an eyebrow and a heading in a stack with a large button at the end of the row,
 * and the button under the heading where the two do not fit on one line.
 */
export const bandSplit: ReactElement = (
    <section className="dk-band" aria-labelledby="another">
        <div className="dk-band-split">
            <div className="dk-stack">
                <p className="dk-eyebrow">Another round?</p>
                <h2 id="another">Good company, great games</h2>
            </div>
            <p className="dk-actions">
                <a className="dk-button dk-button-accent dk-button-large" href="/app/">
                    Open the app
                </a>
            </p>
        </div>
    </section>
);

/**
 * A label drawn as a note a pair's step over its value, and a round's heading a heading's step over
 * the list of scores it heads, the list drawn as a stack with its role kept.
 */
export const stacks: ReactElement = (
    <>
        <div className="dk-stack dk-stack-pair">
            <p className="dk-note">Next to play</p>
            <p>Ana</p>
        </div>
        <div className="dk-stack dk-stack-heading">
            <h2>Round 3</h2>
            <ul className="dk-stack" role="list">
                <li>Ana, 42 points</li>
                <li>Ben, 37 points</li>
            </ul>
        </div>
    </>
);

/**
 * A player's score: their name and the round in a split row, the score as a large numeral with its
 * unit out of sight, and a note under it.
 */
export const splitRow: ReactElement = (
    <div className="dk-stack dk-stack-pair">
        <div className="dk-split">
            <h2>Ana</h2>
            <p className="dk-note dk-figures">Round 4 of 10</p>
        </div>
        <p className="dk-numeral">
            212 <span className="dk-visually-hidden">points</span>
        </p>
        <p className="dk-note">The first to 300 points wins.</p>
    </div>
);

/** A game's facts as a description list, each term over its descriptions, one with two. */
export const terms: ReactElement = (
    <dl className="dk-terms">
        <div>
            <dt>Players</dt>
            <dd>Three to six</dd>
        </div>
        <div>
            <dt>Rounds</dt>
            <dd>Ten, with one more card dealt each round</dd>
        </div>
        <div>
            <dt>Scoring</dt>
            <dd>Twenty points for a bid made, and ten for each trick taken</dd>
            <dd>Ten points off for each trick over or under the bid</dd>
        </div>
    </dl>
);

/**
 * A game's page: its picture, then its facts in a stack, its title, its lead, its facts as a
 * description list and its one action, side by side where the subject is wider than 48rem and the
 * picture over the facts where it is not.
 */
export const subject: ReactElement = (
    <div className="dk-subject">
        <img
            src="hearts.jpg"
            width="880"
            height="1008"
            alt="Four hands of cards fanned on a table"
        />
        <div className="dk-stack">
            <h1>Hearts</h1>
            <p className="dk-lead">
                A trick-taking game for four, where every heart counts against you.
            </p>
            <dl className="dk-terms">
                <div>
                    <dt>Players</dt>
                    <dd>4</dd>
                </div>
                <div>
                    <dt>A round takes</dt>
                    <dd>About 10 minutes</dd>
                </div>
            </dl>
            <p>
                <a className="dk-button dk-button-accent" href="/app/">
                    Start a game
                </a>
            </p>
        </div>
    </div>
);

/**
 * A product drawn rather than photographed, its shape from its viewBox, which a screen reader
 * skips, since its facts say all it shows.
 */
export const subjectDrawing: ReactElement = (
    <div className="dk-subject">
        <svg viewBox="0 0 4 3" aria-hidden="true">
            <rect width="3" height="3" fill="#2f4f4f" />
            <rect x="3" width="1" height="3" fill="#c9a227" />
        </svg>
        <div className="dk-stack">
            <h1>Trail jacket</h1>
            <p>$129</p>
            <p>Comes in slate and mustard.</p>
        </div>
    </div>
);

/** A subject with no picture, whose facts take the whole row. */
export const subjectFacts: ReactElement = (
    <div className="dk-subject">
        <div className="dk-stack">
            <h1>Trail jacket</h1>
            <p>$129</p>
        </div>
    </div>
);

/** An explainer page, with the parts a demo fills in left as an ellipsis. */
export const explainerPage: ReactElement = (
    <>
        <a className="dk-skip" href="#main-content">
            Skip to content
        </a>
        <div className="dk-strip">
            <nav className="dk-strip-links" aria-label="Portfolio">
                ...{' '}
                <a href="./" aria-current="page">
                    How it works
                </a>{' '}
                ...
            </nav>
        </div>
        <header className="dk-explainer-header">
            <a href="../">Example</a>
        </header>
        <main id="main-content" tabIndex={-1} className="dk-explainer">
            <h1>How Example works</h1>
            <p className="dk-explainer-lead">What the demo does, in a sentence or two.</p>
            <p>
                <a className="dk-button dk-button-accent" href="../">
                    Open the demo
                </a>
            </p>
            <section>
                <p className="dk-explainer-number" aria-hidden="true">
                    01
                </p>
                <h2 id="order">What happens when an order comes in</h2>
                <p>...</p>
                <h3>What usually goes wrong</h3>
                <p>...</p>
            </section>
        </main>
        <footer className="dk-footer">
            <p className="dk-footer-links">
                <a href="./" aria-current="page">
                    How it works
                </a>
                <span aria-hidden="true">{'\u00a0· '}</span>...
            </p>
        </footer>
    </>
);

/** The steps of a flow, each a title and a note, with an arrow from the step before. */
export const steps: ReactElement = pieces.steps.draw(kit, pieces.asWritten);

/** A panel set apart from the prose, with its title. */
export const panel: ReactElement = pieces.panel.draw(kit, pieces.asWritten);

/** A raised panel in an app's body: the one thing to pick up again, above the rest. */
export const panelRaised: ReactElement = pieces.panelRaised.draw(kit, pieces.asWritten);

/** A table of figures, titled, in a frame that scrolls inside itself. */
export const table: ReactElement = pieces.table.draw(kit, pieces.asWritten);

/** A table of scores that keeps each player's name in view while the rounds scroll sideways. */
export const pinnedTable: ReactElement = (
    <>
        <p className="dk-table-title" id="scores-title">
            Scores by round
        </p>
        <div className="dk-table-scroll" role="region" aria-labelledby="scores-title" tabIndex={0}>
            <table className="dk-table dk-table-pinned" aria-labelledby="scores-title">
                <thead>
                    <tr>
                        <th scope="col">Player</th>
                        <th scope="col" className="dk-table-number">
                            Round 1
                        </th>
                        <th scope="col" className="dk-table-number">
                            Round 2
                        </th>
                        <th scope="col" className="dk-table-number">
                            ...
                        </th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <th scope="row">Ana</th>
                        <td className="dk-table-number">24</td>
                        <td className="dk-table-number">31</td>
                        <td className="dk-table-number">...</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </>
);

/**
 * A pinned table with a detail under a header's words, a player's total and a round not yet
 * counted, and a cell that steps back.
 */
export const tableDetails: ReactElement = (
    <>
        <p className="dk-table-title" id="totals-title">
            Scores and totals
        </p>
        <div className="dk-table-scroll" role="region" aria-labelledby="totals-title" tabIndex={0}>
            <table className="dk-table dk-table-pinned" aria-labelledby="totals-title">
                <thead>
                    <tr>
                        <th scope="col">Player</th>
                        <th scope="col" className="dk-table-number">
                            Round 1
                        </th>
                        <th scope="col" className="dk-table-number">
                            Round 2
                        </th>
                        <th scope="col" className="dk-table-number">
                            Round 3<span className="dk-visually-hidden">,</span>{' '}
                            <div className="dk-note">not yet counted</div>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <th scope="row">
                            Ana<span className="dk-visually-hidden">,</span>{' '}
                            <div className="dk-note">
                                212 <span className="dk-visually-hidden">in all</span>
                            </div>
                        </th>
                        <td className="dk-table-number">104</td>
                        <td className="dk-table-number">108</td>
                        <td className="dk-table-number">30</td>
                    </tr>
                    <tr>
                        <th scope="row">
                            Ben<span className="dk-visually-hidden">,</span>{' '}
                            <div className="dk-note">
                                95 <span className="dk-visually-hidden">in all</span>
                            </div>
                        </th>
                        <td className="dk-table-number">95</td>
                        <td className="dk-table-number dk-muted">Out</td>
                        <td className="dk-table-number">41</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </>
);

/** A block of code, titled, that keeps its lines and scrolls inside itself. */
export const code: ReactElement = pieces.code.draw(kit, pieces.asWritten);

/** Pills: chips that name something, and a row of links among pages, the current one marked. */
export const pills: ReactElement = (
    <>
        <ul className="dk-pills" role="list">
            <li className="dk-pill">
                <span className="dk-pill-label">TypeScript</span>
            </li>
            <li className="dk-pill">
                <span className="dk-pill-label">React</span>
            </li>
        </ul>
        <nav aria-label="Pages">
            <ul className="dk-pills" role="list">
                <li>
                    <a className="dk-pill" href="./" aria-current="page">
                        <span className="dk-pill-label">Home</span>
                    </a>
                </li>
                <li>
                    <a className="dk-pill" href="./tokens/">
                        <span className="dk-pill-label">Tokens</span>
                    </a>
                </li>
            </ul>
        </nav>
    </>
);

/** A badge in a line of text, and one after a tile's title with a pause on each side of it. */
export const badge: ReactElement = (
    <>
        <p>
            Version 2.4.0 <span className="dk-badge">Latest</span>
        </p>
        <ul className="dk-rows dk-rows-tiles dk-rows-columns" role="list">
            <li>
                <a className="dk-row" href="/mugs/harbor/">
                    <span className="dk-row-text">
                        <span className="dk-row-title">Harbor mug</span>
                        <span className="dk-visually-hidden">,</span>{' '}
                        <span className="dk-badge">New</span>
                        <span className="dk-visually-hidden">,</span>{' '}
                        <span className="dk-row-detail">Holds 12 ounces</span>
                    </span>
                    <span className="dk-row-sign" aria-hidden="true">
                        ›
                    </span>
                </a>
            </li>
            <li>...</li>
        </ul>
    </>
);

/**
 * Removable chips: the filters that are on, each a button that takes its filter away, named by the
 * words written out of sight before it, then a text button that clears them all.
 */
export const removableChips: ReactElement = (
    <ul className="dk-pills" role="list" aria-label="Filters on" id="filters-on">
        <li>
            <button type="button" className="dk-pill">
                <span className="dk-visually-hidden">Remove brand</span>{' '}
                <span className="dk-pill-label">Acme</span>
                <span aria-hidden="true">×</span>
            </button>
        </li>
        <li>
            <button type="button" className="dk-pill">
                <span className="dk-visually-hidden">Remove price</span>{' '}
                <span className="dk-pill-label">Under $50</span>
                <span aria-hidden="true">×</span>
            </button>
        </li>
        <li>
            <button type="button" className="dk-button dk-button-text">
                <span className="dk-button-label">Clear all</span>
            </button>
        </li>
    </ul>
);

/**
 * Tabs: a row the page owns the roles and keys of, a row of links among pages, and a row of
 * toggles that is one choice, named as a group, the chosen one of each drawn alike.
 */
export const tabs: ReactElement = (
    <>
        <div className="dk-tabs" role="tablist" aria-label="Code">
            <button
                type="button"
                className="dk-tab"
                role="tab"
                id="markup-tab"
                aria-selected="true"
                aria-controls="markup"
            >
                <span className="dk-tab-label">Markup</span>
            </button>
            <button
                type="button"
                className="dk-tab"
                role="tab"
                id="react-tab"
                aria-selected="false"
                aria-controls="react"
                tabIndex={-1}
            >
                <span className="dk-tab-label">React</span>
            </button>
        </div>
        <div id="markup" role="tabpanel" aria-labelledby="markup-tab" tabIndex={0}>
            …
        </div>
        <div id="react" role="tabpanel" aria-labelledby="react-tab" tabIndex={0} hidden>
            …
        </div>
        <nav aria-label="Categories">
            <ul className="dk-tabs" role="list">
                <li>
                    <a className="dk-tab" href="./" aria-current="page">
                        <span className="dk-tab-label">All</span>
                    </a>
                </li>
                <li>
                    <a className="dk-tab" href="./books/">
                        <span className="dk-tab-label">Books</span>
                    </a>
                </li>
            </ul>
        </nav>
        <div className="dk-tabs" role="group" aria-label="Show">
            <button type="button" className="dk-tab" aria-pressed="true">
                <span className="dk-tab-label">Open</span>
            </button>
            <button type="button" className="dk-tab" aria-pressed="false">
                <span className="dk-tab-label">Closed</span>
            </button>
        </div>
    </>
);

/** A row of links among pages on a masthead's rule, its words on the column's edges. */
export const tabsFlush: ReactElement = (
    <header className="masthead">
        <h1>Shelf</h1>
        <nav aria-label="Categories">
            <ul className="dk-tabs dk-tabs-on-rule dk-tabs-flush" role="list">
                <li>
                    <a className="dk-tab" href="./" aria-current="page">
                        <span className="dk-tab-label">All</span>
                    </a>
                </li>
                <li>
                    <a className="dk-tab" href="./books/">
                        <span className="dk-tab-label">Books</span>
                    </a>
                </li>
            </ul>
        </nav>
    </header>
);

/** A button with an icon beside its words, and a toggle whose only face is a filled icon. */
export const icon: ReactElement = (
    <div className="dk-actions">
        <button type="button" className="dk-button">
            <svg className="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">
                <path d="M12 5v14M5 12h14" />
            </svg>
            <span className="dk-button-label">Add a player</span>
        </button>
        <button type="button" className="dk-button dk-button-icon" aria-pressed="false">
            <svg className="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">
                <path
                    fill="currentColor"
                    d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"
                />
            </svg>
            <span className="dk-visually-hidden">Favorite game</span>
        </button>
    </div>
);

/** An eyebrow over a heading, in caps, and one that keeps a version as written. */
export const eyebrow: ReactElement = (
    <>
        <p className="dk-eyebrow">Signed in as a guest</p>
        <h2>Your basket</h2>
        <p className="dk-eyebrow dk-eyebrow-as-written">Version 2.4.0</p>
        <h2>What changed</h2>
    </>
);

/**
 * A breadcrumb over a page's title, a nav the page names around an ordered list of links, the last
 * marked as the current page.
 */
export const breadcrumb: ReactElement = (
    <>
        <nav className="dk-breadcrumb" aria-label="Category">
            <ol role="list">
                <li>
                    <a href="/">All products</a>
                </li>
                <li>
                    <a href="/kitchen/">Kitchen</a>
                </li>
                <li>
                    <a href="/kitchen/toasters/" aria-current="page">
                        Toasters
                    </a>
                </li>
            </ol>
        </nav>
        <h1>Toasters</h1>
    </>
);

/** A screen in an app's frame, with the parts a screen fills in left as an ellipsis. */
export const appFrame: ReactElement = (
    <div className="dk-app">
        <header className="dk-app-bar">
            <h1 className="dk-app-title">Round 3</h1>
            <button type="button" className="dk-button dk-button-text">
                Scores
            </button>
        </header>
        <main id="main-content" tabIndex={0} className="dk-app-body">
            ...
        </main>
        <div className="dk-app-toast">
            <Toast />
        </div>
        <section className="dk-app-dock" aria-label="Actions">
            <button type="button" className="dk-button dk-button-accent dk-button-tall">
                Save the round
            </button>
        </section>
        <nav className="dk-app-tabs dk-tabbar" aria-label="Sections">
            ...
        </nav>
    </div>
);

/** A dock with a compact action beside its main one, on one row. */
export const dockInline: ReactElement = (
    <section className="dk-app-dock" aria-label="Actions">
        <div className="dk-app-dock-inline">
            <Button tall>Scores</Button>
            <Button accent tall>
                Save the round
            </Button>
        </div>
    </section>
);

/** A tab bar of three places, the first the one the visitor is in. */
export const tabBar: ReactElement = (
    <nav className="dk-tabbar" aria-label="Sections">
        <ul>
            <li>
                <a href="/" aria-current="page">
                    <svg
                        className="dk-icon"
                        aria-hidden="true"
                        focusable="false"
                        viewBox="0 0 24 24"
                    >
                        ...
                    </svg>
                    Play
                </a>
            </li>
            <li>
                <a href="/history/">
                    <svg
                        className="dk-icon"
                        aria-hidden="true"
                        focusable="false"
                        viewBox="0 0 24 24"
                    >
                        ...
                    </svg>
                    History
                </a>
            </li>
            <li>
                <a href="/players/">
                    <svg
                        className="dk-icon"
                        aria-hidden="true"
                        focusable="false"
                        viewBox="0 0 24 24"
                    >
                        ...
                    </svg>
                    Players
                </a>
            </li>
        </ul>
    </nav>
);

/**
 * A stepper for the number of players, its label beside it, before a page attaches it, required
 * since a game with no number of players means nothing.
 */
export const stepper: ReactElement = (
    <StepperField
        id="players"
        label="Players"
        subject="the number of players"
        min={2}
        max={8}
        defaultValue={4}
        required
        inline
        tall
    />
);

/**
 * A slider for a picture's quality, its starting words under its label and in its value text, as a
 * page writes them before its script runs.
 */
export const slider: ReactElement = (
    <SliderField
        id="quality"
        label="Picture quality"
        hint="A lower quality keeps the picture moving on a slow network."
        min={1}
        max={4}
        defaultValue={3}
        words="High"
    />
);

/**
 * A toast, as the component draws it before a page attaches it, with the button that shows it and
 * the count its Undo puts back.
 */
export const toast: ReactElement = (
    <>
        <p>
            Rounds saved: <span id="rounds-saved">2</span>
        </p>
        <button type="button" className="dk-button" id="save-round">
            Save the round
        </button>
        <Toast />
    </>
);

/**
 * A dialog that asks a question over the page, its answers in a form that closes it, and a sheet
 * of a round's options from the bottom of a phone.
 */
export const dialog: ReactElement = (
    <>
        <button
            type="button"
            className="dk-button"
            id="finish"
            aria-haspopup="dialog"
            aria-controls="end-game"
        >
            End the game
        </button>
        {states.questionDialog(kit, pieces.asWritten)}
        <button
            type="button"
            className="dk-button"
            id="show-options"
            aria-haspopup="dialog"
            aria-controls="round-options"
        >
            Round options
        </button>
        {states.sheetDialog(kit, pieces.asWritten)}
    </>
);

/**
 * A list of filters that opens from the side of the screen, its title first and a Close in its
 * corner, with a line of its own for what it says while it is open, and its actions at its foot.
 */
export const sidePanel: ReactElement = (
    <>
        <button
            type="button"
            className="dk-button"
            id="show-filters"
            aria-haspopup="dialog"
            aria-controls="filters"
        >
            Filters
        </button>
        {states.sideDialog(kit, pieces.asWritten)}
    </>
);

/**
 * A dialog and a panel with a quiet Close in the top corner: the dialog's first answer takes focus
 * as it opens, and its Close closes it with no script, and the panel's Close names what it closes.
 */
export const cornerClose: ReactElement = (
    <>
        <dialog
            className="dk-dialog"
            id="leave-game"
            aria-labelledby="leave-game-title"
            aria-describedby="leave-game-text"
        >
            <h2 className="dk-dialog-title" id="leave-game-title">
                Leave the game for now?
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
            <p id="leave-game-text">The scores are kept, and the game waits where you left it.</p>
            <form method="dialog" className="dk-dialog-actions">
                <button type="submit" className="dk-button" value="stay" autoFocus>
                    Keep playing
                </button>
                <button type="submit" className="dk-button dk-button-accent" value="leave">
                    Leave the game
                </button>
            </form>
        </dialog>
        <div className="dk-panel" id="round-tips">
            <h3 className="dk-panel-title">Round tips</h3>
            <div className="dk-close">
                <button type="button" className="dk-button dk-button-text dk-button-quiet">
                    <span aria-hidden="true">×</span>
                    <span className="dk-visually-hidden">Close round tips</span>
                </button>
            </div>
            <p>Ana deals first, and the cards go round to the left.</p>
        </div>
    </>
);

/**
 * A grid of toggles for the cards in a hand, one of them off, a pad of plain keys, and a number pad
 * in a fixed count of columns with a zero across two of them.
 */
export const buttonGrid: ReactElement = (
    <>
        <div className="dk-button-grid" role="group" aria-label="Cards in hand">
            <Button pressed>7</Button>
            <Button pressed={false}>8</Button>
            <Button pressed>9</Button>
            <Button pressed={false} off>
                10
            </Button>
        </div>
        <div className="dk-button-grid dk-button-grid-tall" role="group" aria-label="Score">
            <Button>1</Button>
            <Button>2</Button>
            <Button icon>
                <svg className="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">
                    <path d="M8 4h13v16H8l-6-8z" />
                    <path d="m11 9 6 6m0-6-6 6" />
                </svg>
                <span className="dk-visually-hidden">Delete</span>
            </Button>
        </div>
        <div
            className="dk-button-grid dk-button-grid-fixed"
            role="group"
            aria-label="Points scored"
        >
            <Button>1</Button>
            <Button>2</Button>
            <Button>3</Button>
            <Button>4</Button>
            <Button>5</Button>
            <Button>6</Button>
            <Button>7</Button>
            <Button>8</Button>
            <Button>9</Button>
            <Button className="dk-button-grid-span">0</Button>
            <Button icon>
                <svg className="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">
                    <path d="M8 4h13v16H8l-6-8z" />
                    <path d="m11 9 6 6m0-6-6 6" />
                </svg>
                <span className="dk-visually-hidden">Delete</span>
            </Button>
        </div>
    </>
);

/**
 * A list of games played, each row a link named by its words, title first, or a button that opens
 * a game still in play, and a list of players, each row with a button of its own at its end.
 */
export const rows: ReactElement = (
    <>
        <ul className="dk-rows" role="list">
            <li>
                <a className="dk-row" href="/games/12/">
                    <span className="dk-row-text">
                        <span className="dk-row-title">Flip 7</span>
                        <span className="dk-visually-hidden">,</span>{' '}
                        <span className="dk-row-detail">Four players, won by Ana</span>
                    </span>
                    <span className="dk-visually-hidden">,</span>{' '}
                    <span className="dk-row-figure">
                        212 <span className="dk-visually-hidden">points</span>
                    </span>
                    <span className="dk-row-sign" aria-hidden="true">
                        ›
                    </span>
                </a>
            </li>
            <li>
                <button type="button" className="dk-row">
                    <span className="dk-row-text">
                        <span className="dk-row-title">Skyjo</span>
                        <span className="dk-visually-hidden">,</span>{' '}
                        <span className="dk-row-detail">Three players, in play</span>
                    </span>
                    <span className="dk-row-sign" aria-hidden="true">
                        ›
                    </span>
                </button>
            </li>
            <li>...</li>
        </ul>
        <ul className="dk-rows" role="list">
            <li>
                <div className="dk-row">
                    <span className="dk-row-text">
                        <span className="dk-row-title">Ana</span>
                        <span className="dk-row-detail">Played 12 games</span>
                    </span>
                    <Button text>
                        Remove <span className="dk-visually-hidden">Ana</span>
                    </Button>
                </div>
            </li>
            <li>...</li>
        </ul>
    </>
);

/** An empty list of players, saying what is missing, with the first step. */
export const empty: ReactElement = (
    <div className="dk-empty">
        <p>No players yet.</p>
        <Button>Add a player</Button>
    </div>
);

/** A list of tiles, each link on a ground its page sets. */
export const rowTiles: ReactElement = (
    <ul className="dk-rows dk-rows-tiles" role="list">
        <li>
            <a className="dk-row game-flip-7" href="/new/?game=flip-7">
                <span className="dk-row-text">
                    <span className="dk-row-title">Flip 7</span>
                    <span className="dk-visually-hidden">,</span>{' '}
                    <span className="dk-row-detail">3 or more players</span>
                </span>
                <span className="dk-row-sign" aria-hidden="true">
                    ›
                </span>
            </a>
        </li>
        <li>...</li>
    </ul>
);

/** A list of seats, each row with a group of buttons at its end, the first seat's Up off. */
export const rowActions: ReactElement = (
    <ul className="dk-rows" role="list">
        <li>
            <div className="dk-row">
                <span className="dk-row-text">
                    <span className="dk-row-title">Ana</span>
                    <span className="dk-visually-hidden">,</span>{' '}
                    <span className="dk-row-detail">Seat 1</span>
                </span>
                <span className="dk-row-actions">
                    <button type="button" className="dk-button dk-button-icon" aria-disabled="true">
                        <svg
                            className="dk-icon"
                            aria-hidden="true"
                            focusable="false"
                            viewBox="0 0 24 24"
                        >
                            <path d="M12 19V5M6 11l6-6 6 6" />
                        </svg>
                        <span className="dk-visually-hidden">Move Ana up</span>
                    </button>
                    <button type="button" className="dk-button dk-button-icon">
                        <svg
                            className="dk-icon"
                            aria-hidden="true"
                            focusable="false"
                            viewBox="0 0 24 24"
                        >
                            <path d="M12 5v14M6 13l6 6 6-6" />
                        </svg>
                        <span className="dk-visually-hidden">Move Ana down</span>
                    </button>
                    <button type="button" className="dk-button dk-button-icon">
                        <svg
                            className="dk-icon"
                            aria-hidden="true"
                            focusable="false"
                            viewBox="0 0 24 24"
                        >
                            <path d="M6 6l12 12M18 6L6 18" />
                        </svg>
                        <span className="dk-visually-hidden">Remove Ana</span>
                    </button>
                </span>
            </div>
        </li>
        <li>...</li>
    </ul>
);

/** A list of players, each row a link with the player's picture at its start. */
export const rowPicture: ReactElement = (
    <ul className="dk-rows" role="list">
        <li>
            <a className="dk-row" href="/players/ana/">
                <img className="dk-row-picture" src="/players/ana.jpg" alt="" loading="lazy" />
                <span className="dk-row-text">
                    <span className="dk-row-title">Ana</span>
                    <span className="dk-visually-hidden">,</span>{' '}
                    <span className="dk-row-detail">Played 12 games</span>
                </span>
                <span className="dk-row-sign" aria-hidden="true">
                    ›
                </span>
            </a>
        </li>
        <li>...</li>
    </ul>
);

/** A list of tiles in columns, each a page with a picture of it across its top. */
export const tileColumns: ReactElement = (
    <ul className="dk-rows dk-rows-tiles dk-rows-columns" role="list">
        <li>
            <a className="dk-row" href="/design-kit/buttons/">
                <img
                    className="dk-row-picture"
                    src="/previews/buttons.png"
                    alt=""
                    width="480"
                    height="270"
                    loading="lazy"
                />
                <span className="dk-row-text">
                    <span className="dk-row-title">Buttons</span>
                    <span className="dk-visually-hidden">,</span>{' '}
                    <span className="dk-row-detail">Every kind and state</span>
                </span>
                <span className="dk-row-sign" aria-hidden="true">
                    ›
                </span>
            </a>
        </li>
        <li>...</li>
    </ul>
);

/** A list of tiles in columns, each a player with a small square picture at its start. */
export const tilePicturesBeside: ReactElement = (
    <ul className="dk-rows dk-rows-tiles dk-rows-columns dk-rows-pictures-beside" role="list">
        <li>
            <a className="dk-row" href="/players/ana/">
                <img
                    className="dk-row-picture"
                    src="/players/ana.jpg"
                    alt=""
                    width="64"
                    height="64"
                    loading="lazy"
                />
                <span className="dk-row-text">
                    <span className="dk-row-title">Ana</span>
                    <span className="dk-visually-hidden">,</span>{' '}
                    <span className="dk-row-detail">Played 12 games</span>
                </span>
                <span className="dk-row-sign" aria-hidden="true">
                    ›
                </span>
            </a>
        </li>
        <li>...</li>
    </ul>
);

/**
 * A list of tiles in columns, each picture to its tile's edges, one a photo and one a drawing that
 * fills the same box.
 */
export const tilePicturesFlush: ReactElement = (
    <ul className="dk-rows dk-rows-tiles dk-rows-columns dk-rows-pictures-flush prints" role="list">
        <li>
            <a className="dk-row" href="/prints/harbor/">
                <img
                    className="dk-row-picture"
                    src="/prints/harbor.jpg"
                    alt=""
                    width="480"
                    height="240"
                    loading="lazy"
                />
                <span className="dk-row-text">
                    <span className="dk-row-title">Harbor</span>
                    <span className="dk-visually-hidden">,</span>{' '}
                    <span className="dk-row-detail">Photograph</span>
                </span>
                <span className="dk-row-sign" aria-hidden="true">
                    ›
                </span>
            </a>
        </li>
        <li>
            <a className="dk-row" href="/prints/dunes/">
                <svg
                    className="dk-row-picture"
                    viewBox="0 0 2 1"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                >
                    <path fill="#f2b880" d="M0 0h2v1H0z" />
                    <path fill="#c8553d" d="M0 .7 2 .4V1H0z" />
                </svg>
                <span className="dk-row-text">
                    <span className="dk-row-title">Dunes</span>
                    <span className="dk-visually-hidden">,</span>{' '}
                    <span className="dk-row-detail">Screen print</span>
                </span>
                <span className="dk-row-sign" aria-hidden="true">
                    ›
                </span>
            </a>
        </li>
        <li>...</li>
    </ul>
);

/**
 * A list of cards that lead nowhere, in columns, each game's name a heading over its details under
 * the game's mark.
 */
export const tileCards: ReactElement = (
    <>
        <h2 id="games">The games it scores</h2>
        <ul className="dk-rows dk-rows-tiles dk-rows-columns" role="list" aria-labelledby="games">
            <li>
                <div className="dk-row game-flip-7">
                    <span className="dk-row-mark" aria-hidden="true">
                        <span>7</span>
                    </span>
                    <div className="dk-row-text">
                        <h3 className="dk-row-title">Flip 7</h3>
                        <p className="dk-row-detail">Push your luck to 200.</p>
                        <p className="dk-row-detail">3 or more players</p>
                    </div>
                </div>
            </li>
            <li>...</li>
        </ul>
    </>
);

/**
 * A list of tiles in columns, a tile with an address and its actions beside a link tile, its copy
 * button marked to keep its room before a page attaches it, and the page's status line after the
 * list.
 */
export const tileActions: ReactElement = (
    <>
        <ul className="dk-rows dk-rows-tiles dk-rows-columns" role="list">
            <li>
                <div className="dk-row">
                    <span className="dk-row-text">
                        <span className="dk-row-title">Email</span>
                        <span className="dk-visually-hidden">,</span>{' '}
                        <span className="dk-row-detail">name@example.com</span>
                    </span>
                    <span className="dk-row-actions">
                        <a className="dk-button" href="mailto:name@example.com">
                            Email me
                        </a>
                        <CopyButton name="email address" waits />
                    </span>
                </div>
            </li>
            <li>
                <a className="dk-row" href="https://github.com/jasonsdevspace">
                    <span className="dk-row-text">
                        <span className="dk-row-title">GitHub</span>
                        <span className="dk-visually-hidden">,</span>{' '}
                        <span className="dk-row-detail">github.com/jasonsdevspace</span>
                    </span>
                    <span className="dk-row-sign" aria-hidden="true">
                        ›
                    </span>
                </a>
            </li>
        </ul>
        <CopyStatus />
    </>
);

/**
 * A list of tiles in columns holding a card covered by its heading's link, with a link to its code
 * raised above the cover in a sentence of its detail.
 */
export const coveredCard: ReactElement = (
    <>
        <h2 id="projects">Projects</h2>
        <ul
            className="dk-rows dk-rows-tiles dk-rows-columns"
            role="list"
            aria-labelledby="projects"
        >
            <li>
                <div className="dk-row dk-covered">
                    <div className="dk-row-text">
                        <h3 className="dk-row-title">
                            <a className="dk-cover" href="https://jasonsdevspace.com/shelflens/">
                                ShelfLens
                            </a>
                        </h3>
                        <p className="dk-row-detail">
                            A product search that forgives typos and knows synonyms.
                        </p>
                        <p className="dk-row-detail">
                            Its code is on{' '}
                            <a
                                className="dk-above-cover"
                                href="https://github.com/jasonsdevspace/shelflens"
                            >
                                GitHub
                            </a>
                            .
                        </p>
                    </div>
                </div>
            </li>
            <li>...</li>
        </ul>
    </>
);

/**
 * Another computer's screen on a dark part, under the heading that names the computer. Its room
 * keeps two copies, a picture of the stream's shape and the longer of its two lines, so the room is
 * the taller of them from the first paint. Drawn at rest while it connects, it holds its
 * connecting line, and drawn in control, the picture has come in the line's place. The words of
 * both states are in the markup, and the sheet shows those of the state in force. The screen is
 * described by its room first, so a line in the room is read before the strip's words.
 */
const remoteScreen = (id: string, held: boolean): ReactElement => (
    <>
        <h2 id={`${id}-name`}>Office PC</h2>
        <div className="dk-remote dk-look dk-look-dark" {...(held ? { 'data-control': '' } : {})}>
            <div
                className="dk-remote-screen"
                tabIndex={0}
                role="application"
                aria-labelledby={`${id}-name ${id}-state`}
                aria-describedby={`${id}-room ${id}-how`}
            >
                <span className="dk-visually-hidden" id={`${id}-state`}>
                    <span className="dk-remote-rest">(not in control)</span>
                    <span className="dk-remote-held">(in control)</span>
                </span>
                <div className="dk-room dk-room-keep-copy" id={`${id}-room`}>
                    <div className="dk-room-copy" aria-hidden="true" inert>
                        <canvas className="dk-remote-picture" width={1920} height={1080} />
                    </div>
                    <div className="dk-room-copy" aria-hidden="true" inert>
                        <p className="dk-loading">
                            No picture from Office PC. Check that it is on.
                        </p>
                    </div>
                    {held ? (
                        <canvas className="dk-remote-picture" width={1920} height={1080} />
                    ) : (
                        <div className="dk-waiting" role="status">
                            <p className="dk-loading">Connecting to Office PC.</p>
                        </div>
                    )}
                </div>
            </div>
            <div className="dk-remote-strip">
                <p id={`${id}-how`}>
                    <span className="dk-remote-rest">
                        Press Enter, or select the screen, to take control of Office PC. To give
                        back control, press Control, Option and Shift together, then let go.
                    </span>
                    <span className="dk-remote-held">
                        In control of Office PC. To give back control, press Control, Option and
                        Shift together, then let go.
                    </span>
                </p>
                <button type="button" className="dk-button">
                    <span className="dk-remote-rest">Take control of Office PC</span>
                    <span className="dk-remote-held">Give back control</span>
                </button>
            </div>
        </div>
    </>
);

/** A remote screen at rest, connecting, with its waiting line over its two copies. */
export const remote: ReactElement = remoteScreen('pc', false);

/** The same screen in control, its picture come in place of the line and both copies kept. */
export const remoteHeld: ReactElement = remoteScreen('held', true);

/** A tool's button and the panel right after it, which closes with Done. */
const tool = (id: string, words: string, name: string, inner: ReactElement): ReactElement => (
    <>
        <button type="button" className="dk-button" popoverTarget={id}>
            {words}
        </button>
        <div
            className="dk-panel dk-popover"
            id={id}
            popover=""
            role="group"
            aria-label={name}
            tabIndex={-1}
        >
            {inner}
            <div className="dk-dialog-actions">
                <button
                    type="button"
                    className="dk-button"
                    popoverTarget={id}
                    popoverTargetAction="hide"
                >
                    Done
                </button>
            </div>
        </div>
    </>
);

/**
 * The tools for another computer in one row, with its state's words at the end. The tools are one
 * list, drawn in the row or opened from Tools as a sheet, and each tool that opens something has its
 * panel right after it. Full screen stays hidden until the page finds the browser can do it.
 */
export const toolbar: ReactElement = (
    <div className="dk-toolbar">
        <button type="button" className="dk-button dk-toolbar-fold" popoverTarget="pc-tools">
            Tools
        </button>
        <div
            className="dk-toolbar-tools"
            id="pc-tools"
            popover=""
            role="toolbar"
            aria-label="Tools for Office PC"
            tabIndex={-1}
        >
            <button type="button" className="dk-button" popoverTarget="pc-paste">
                Paste
            </button>
            <div
                className="dk-panel dk-popover"
                id="pc-paste"
                popover=""
                role="group"
                aria-label="Paste text"
                tabIndex={-1}
            >
                <div className="dk-field">
                    <label className="dk-field-label" htmlFor="pc-text">
                        Text to type
                    </label>
                    <textarea className="dk-input" id="pc-text" rows={3} />
                </div>
                <div className="dk-dialog-actions">
                    <button
                        type="button"
                        className="dk-button"
                        popoverTarget="pc-paste"
                        popoverTargetAction="hide"
                    >
                        Close
                    </button>
                    <button type="button" className="dk-button dk-button-accent" id="pc-type">
                        Type on Office PC
                    </button>
                </div>
            </div>
            {tool(
                'pc-keys',
                'Shortcuts',
                'Send a shortcut',
                <button type="button" className="dk-button">
                    Control, Alt, Delete
                </button>
            )}
            {tool('pc-drive', 'Drive', 'Drive', <p>No drive is connected to Office PC.</p>)}
            {tool(
                'pc-power',
                'Power',
                'Power',
                <button type="button" className="dk-button">
                    Restart Office PC
                </button>
            )}
            {tool(
                'pc-which',
                'Choose computer',
                'Choose computer',
                <fieldset className="dk-field dk-choice-field">
                    <legend className="dk-field-label">Computer</legend>
                    <div className="dk-choices">
                        <label className="dk-choice">
                            <input type="radio" name="pc" value="office" defaultChecked />
                            <span className="dk-choice-words">Office PC</span>
                        </label>
                        <label className="dk-choice">
                            <input type="radio" name="pc" value="lab" />
                            <span className="dk-choice-words">Lab server</span>
                        </label>
                    </div>
                </fieldset>
            )}
            <button type="button" className="dk-button" id="pc-full" aria-pressed="false" hidden>
                Full screen
            </button>
        </div>
        <p className="dk-toolbar-state">Good signal. No drive.</p>
    </div>
);

/** The theme switch, as the component draws it before a page attaches it. */
export const themeSwitch: ReactElement = <ThemeSwitch id="theme" />;

/**
 * A code block's head, its title with a copy button at its end, before the button is attached, the
 * button marked to keep its room until then.
 */
export const codeHead: ReactElement = (
    <>
        <div className="dk-code-head">
            <p className="dk-code-title" id="install-title">
                Install design-kit
            </p>
            <CopyButton name="install command" waits />
        </div>
        <pre
            className="dk-code"
            role="region"
            aria-labelledby="install-title"
            tabIndex={0}
            translate="no"
        >
            <code>npm install @jasonsdevspace/design-kit</code>
        </pre>
    </>
);

/**
 * A code block's head holding tabs between its title and its copy button, the panels sharing one
 * container after the head, each block a region named by the title and its tab.
 */
export const codeTabs: ReactElement = (
    <>
        <div className="dk-code-head">
            <p className="dk-code-title" id="counter-title">
                A counter
            </p>
            <div className="dk-tabs" role="tablist" aria-labelledby="counter-title">
                <button
                    type="button"
                    className="dk-tab"
                    role="tab"
                    id="counter-markup-tab"
                    aria-selected="true"
                    aria-controls="counter-markup"
                >
                    <span className="dk-tab-label">Markup</span>
                </button>
                <button
                    type="button"
                    className="dk-tab"
                    role="tab"
                    id="counter-react-tab"
                    aria-selected="false"
                    aria-controls="counter-react"
                    tabIndex={-1}
                >
                    <span className="dk-tab-label">React</span>
                </button>
            </div>
            <CopyButton name="counter code" waits />
        </div>
        <div>
            <div id="counter-markup" role="tabpanel" aria-labelledby="counter-markup-tab">
                <pre
                    className="dk-code"
                    role="region"
                    aria-labelledby="counter-title counter-markup-tab"
                    tabIndex={0}
                    translate="no"
                >
                    <code>…</code>
                </pre>
            </div>
            <div id="counter-react" role="tabpanel" aria-labelledby="counter-react-tab" hidden>
                <pre
                    className="dk-code"
                    role="region"
                    aria-labelledby="counter-title counter-react-tab"
                    tabIndex={0}
                    translate="no"
                >
                    <code>…</code>
                </pre>
            </div>
        </div>
    </>
);

/**
 * A command on one line with its copy button at its end, named by words hidden from the page, the
 * button marked to keep its room until a page attaches it.
 */
export const command: ReactElement = (
    <div className="dk-command">
        <span id="install-name" hidden>
            The install command
        </span>
        <pre
            className="dk-code"
            role="region"
            aria-labelledby="install-name"
            tabIndex={0}
            translate="no"
        >
            <code>npm install @jasonsdevspace/design-kit</code>
        </pre>
        <CopyButton name="install command" waits />
    </div>
);

/** A screen's own status line, out of sight, on the page from the start. */
export const statusLine: ReactElement = <StatusLine className="screen-status" />;

/** A part of the page waiting for its content, with the line that shows once the wait is long. */
export const loading: ReactElement = (
    <article aria-labelledby="product" aria-busy="true">
        <h2 id="product">Product</h2>
        <p className="dk-loading">Loading the product.</p>
    </article>
);

/**
 * A part of the page waiting for its content in a room kept by a copy of it, the line drawn over
 * the copy, so nothing below the part moves when the content comes.
 */
export const loadingRoom: ReactElement = (
    <article aria-labelledby="product-facts" aria-busy="true">
        <h2 id="product-facts">Product</h2>
        <div className="dk-room">
            <div className="dk-room-copy" aria-hidden="true" inert>
                <dl className="dk-terms">
                    <div>
                        <dt>Price</dt>
                        <dd>$24</dd>
                    </div>
                    <div>
                        <dt>Ships</dt>
                        <dd>In two days</dd>
                    </div>
                </dl>
            </div>
            <p className="dk-loading">Loading the product.</p>
        </div>
    </article>
);

/**
 * A part whose height depends on its data, waiting in a room that keeps its copy once the part
 * comes. The copy is written for the data most visitors have at the narrowest width and comes
 * first, and the part will be one element.
 */
export const keptRoom: ReactElement = (
    <section aria-labelledby="device-facts" aria-busy="true">
        <h2 id="device-facts">Device</h2>
        <div className="dk-room dk-room-keep-copy">
            <div className="dk-room-copy" aria-hidden="true" inert>
                <div className="dk-stack">
                    <p>Connected through the backup switch on the second rack.</p>
                    <dl className="dk-terms">
                        <div>
                            <dt>Host</dt>
                            <dd>kvm-backup-rack-2.example.net</dd>
                        </div>
                        <div>
                            <dt>Model</dt>
                            <dd>V4 Plus with HDMI capture</dd>
                        </div>
                    </dl>
                </div>
            </div>
            <p className="dk-loading">Loading the device.</p>
        </div>
    </section>
);

/**
 * The same room once the part comes, in place of the line, with the copy left where it is. The
 * part's wrapper carries the id the page reaches it by, and the copy carries none.
 */
export const keptRoomDrawn: ReactElement = (
    <section aria-labelledby="device-drawn">
        <h2 id="device-drawn">Device</h2>
        <div className="dk-room dk-room-keep-copy">
            <div className="dk-room-copy" aria-hidden="true" inert>
                <div className="dk-stack">
                    <p>Connected through the backup switch on the second rack.</p>
                    <dl className="dk-terms">
                        <div>
                            <dt>Host</dt>
                            <dd>kvm-backup-rack-2.example.net</dd>
                        </div>
                        <div>
                            <dt>Model</dt>
                            <dd>V4 Plus with HDMI capture</dd>
                        </div>
                    </dl>
                </div>
            </div>
            <div className="dk-stack" id="device-part">
                <p>Connected to the local network.</p>
                <dl className="dk-terms">
                    <div>
                        <dt>Host</dt>
                        <dd>kvm.example.net</dd>
                    </div>
                    <div>
                        <dt>Model</dt>
                        <dd>V4 Mini</dd>
                    </div>
                </dl>
            </div>
        </div>
    </section>
);

/**
 * A part of the page waiting for content whose title is not yet known, an article named by its
 * loading line for the wait, which a page can move focus to.
 */
export const loadingByLine: ReactElement = (
    <article aria-labelledby="product-loading" aria-busy="true" tabIndex={-1}>
        <p id="product-loading" className="dk-loading">
            Loading the product.
        </p>
    </article>
);

/**
 * The waiting lines a page writes in its first HTML, each a status of its own, a later one waiting
 * longer by a class of the page's, the last saying to reload, and the line for a browser with
 * scripts off.
 */
export const waiting: ReactElement = (
    <>
        <div className="dk-waiting" role="status">
            <p className="dk-loading">Preparing the store.</p>
        </div>
        <div className="dk-waiting first-visit" role="status">
            <p className="dk-loading">
                A first visit takes longer, while the store is set up in this browser.
            </p>
        </div>
        <div className="dk-waiting stalled" role="status">
            <p className="dk-loading">
                This is taking longer than it should. Reload the page to try again.
            </p>
        </div>
        <noscript>
            <p className="dk-muted">
                The store needs JavaScript. Turn it on in this browser and reload the page.
            </p>
        </noscript>
    </>
);

/**
 * The same waiting lines in a room kept by a copy of what the script draws, where they share one
 * place and the latest to show is in sight. The part takes no `aria-busy`, and the line for a
 * browser with scripts off follows the room.
 */
export const waitingRoom: ReactElement = (
    <section aria-labelledby="store-basket">
        <h2 id="store-basket">Basket</h2>
        <div className="dk-room">
            <div className="dk-room-copy" aria-hidden="true" inert>
                <dl className="dk-terms">
                    <div>
                        <dt>Items</dt>
                        <dd>None yet</dd>
                    </div>
                    <div>
                        <dt>Delivery</dt>
                        <dd>Free on orders over $40</dd>
                    </div>
                </dl>
            </div>
            <div className="dk-waiting" role="status">
                <p className="dk-loading">Preparing the store.</p>
            </div>
            <div className="dk-waiting first-visit" role="status">
                <p className="dk-loading">
                    A first visit takes longer, while the store is set up in this browser.
                </p>
            </div>
            <div className="dk-waiting stalled" role="status">
                <p className="dk-loading">
                    This is taking longer than it should. Reload the page to try again.
                </p>
            </div>
        </div>
        <noscript>
            <p className="dk-muted">
                The store needs JavaScript. Turn it on in this browser and reload the page.
            </p>
        </noscript>
    </section>
);

/** An import working through a file, its label, its bar and the words that say how far it has come. */
export const progress: ReactElement = (
    <Progress id="import" label="Importing products" value={12} max={40} words="12 of 40" />
);

/** A diagram drawn for each theme, each shown in its own theme alone. */
export const themePictures: ReactElement = states.themePictures(kit, pieces.asWritten);

/** A copy button, the block it copies and the page's status line, before a page attaches it. */
export const copyButton: ReactElement = (
    <>
        <pre
            className="dk-code"
            id="install"
            role="region"
            aria-label="The install command"
            tabIndex={0}
        >
            <code>npm install @jasonsdevspace/design-kit</code>
        </pre>
        <CopyButton name="install command" />
        <CopyStatus />
    </>
);

/** Every example by the name the reference's markers give it. */
export const EXAMPLES = {
    skipLink,
    strip,
    stripWaiting,
    footer,
    footerTools,
    footerPage,
    siteHeader,
    siteHeaderTools,
    buttons,
    busyButton,
    currentButton,
    pageNumbers,
    fields,
    fieldMarks,
    readOnlyFields,
    valueField,
    fieldAction,
    codeField,
    fileField,
    dropZone,
    fieldsRow,
    choiceField,
    choiceCards,
    checkboxField,
    rowsOptions,
    errorSummary,
    callout,
    calloutDetail,
    tryAgain,
    pills,
    removableChips,
    badge,
    tabs,
    tabsFlush,
    eyebrow,
    breadcrumb,
    themeSwitch,
    themePictures,
    copyButton,
    statusLine,
    loading,
    loadingRoom,
    keptRoom,
    keptRoomDrawn,
    loadingByLine,
    waiting,
    waitingRoom,
    progress,
    codeHead,
    codeTabs,
    command,
    contentPage,
    bands,
    heroThird,
    heroDrawing,
    heroWords,
    bandSplit,
    stacks,
    splitRow,
    terms,
    subject,
    subjectDrawing,
    subjectFacts,
    explainerPage,
    steps,
    panel,
    panelRaised,
    table,
    pinnedTable,
    tableDetails,
    code,
    appFrame,
    dockInline,
    tabBar,
    stepper,
    slider,
    toast,
    buttonGrid,
    icon,
    rows,
    empty,
    rowActions,
    rowPicture,
    rowTiles,
    tileColumns,
    tilePicturesBeside,
    tilePicturesFlush,
    tileCards,
    tileActions,
    coveredCard,
    remote,
    remoteHeld,
    toolbar,
    dialog,
    sidePanel,
    cornerClose,
} as const satisfies Readonly<Record<string, ReactElement>>;

export type ExampleName = keyof typeof EXAMPLES;
