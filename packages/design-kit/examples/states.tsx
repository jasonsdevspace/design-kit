import {
    cloneElement,
    type HTMLAttributes,
    isValidElement,
    type ReactElement,
    type ReactNode,
} from 'react';

import type * as React from '../src/react.js';

/*
 * Each state of each control, named, with the attribute that draws it, for a page that shows them
 * one by one. The components are passed in rather than imported, so the site draws them from the
 * version of the kit it pins while the kit's own tests draw them from the sources, and this module
 * imports nothing from the kit but its types.
 */

type Components = Pick<
    typeof React,
    | 'Button'
    | 'Callout'
    | 'CheckboxField'
    | 'ChoiceField'
    | 'CopyButton'
    | 'DemoFooter'
    | 'InputField'
    | 'PortfolioStrip'
    | 'Progress'
    | 'SelectField'
    | 'SkipLink'
    | 'StatusLine'
    | 'StepperField'
    | 'TextareaField'
    | 'ThemeSwitch'
    | 'Toast'
    | 'ValueField'
>;

/**
 * A function that takes `Props`, checked both ways, so one that takes narrower props fits too. A
 * method's parameters are checked that way where a function type's are not, which is the point.
 */
type Bivariant<Props, Result> = { method(props: Props): Result }['method'];

/**
 * The components a state is drawn with, typed by the props the sources take. The version of the
 * kit the site pins may trail the sources by a release, so one whose props are narrower, from
 * before a prop took a new value or its optional props took undefined, fits too, since either
 * direction of the parameter check will do. A state that passes what the pinned version cannot
 * draw is caught by the site's test that each state draws its attribute, not by the types.
 */
export type Kit = {
    readonly [Name in keyof Components]: Bivariant<
        Parameters<Components[Name]>[0],
        ReturnType<Components[Name]>
    >;
};

/**
 * One state: what it is called, the attribute that draws it, a class among them, and how it is
 * drawn.
 */
export interface State {
    readonly name: string;
    readonly attribute: string;
    /**
     * The React a page writes for the state, where a component draws it: the element, or a module
     * whose exported component returns it where the page attaches something once it is drawn.
     */
    readonly react?: string;
    /**
     * The plain JavaScript a page without React writes to attach what the state's markup draws,
     * where the markup does nothing until it is attached.
     */
    readonly js?: string;
    /**
     * The rule a page writes for a class the state draws that no sheet of the kit holds, shown with
     * its markup, so the code a reader copies draws what the page shows.
     */
    readonly css?: string;
    /**
     * The state is a picture in both themes, where its control's other states are live, since a
     * live copy would act as the page loads, such as an alert read out or a part of the page busy
     * for good, would need a script the page does not attach to say what it shows, or would give
     * the page a second navigation beside its own.
     */
    readonly pictured?: true;
    /**
     * The state is pictured at the width of a phone, where its control runs the width of a page,
     * so a picture shows how it lays out on a phone as well as on a wide screen.
     */
    readonly phone?: true;
    /**
     * What a screen reader finds in the state, in a sentence a page shows beside a picture of it,
     * since the keyboard and a screen reader pass over a picture and would find nothing there.
     */
    readonly says?: string;
    /**
     * Draws the state. `id` turns a name into an id of this copy's own, so a page that draws a
     * state twice, once in each theme, never holds one id twice. `asset` turns a file's name, such
     * as a picture's, into the address the page serves it from, and leaves it as written unless a
     * page passes its own, so the code a reader copies names the file alone.
     */
    readonly draw: (
        kit: Kit,
        id: (name: string) => string,
        asset?: (name: string) => string
    ) => ReactElement;
    /**
     * Draws the state as an inert picture, where it differs from `draw`: the markup as the attach
     * function leaves it, for a state whose look comes from the attach and that no picture
     * attaches, such as a stepper's range error.
     */
    readonly picture?: (kit: Kit, id: (name: string) => string) => ReactElement;
}

/** Whether a node is a main element. */
const isMain = (node: ReactNode): node is ReactElement<HTMLAttributes<HTMLElement>> =>
    isValidElement(node) && node.type === 'main';

/**
 * A state as a page that shows it draws it: a page's main drawn as a div with the main's own
 * attributes but its id and its place in the focus order, so
 * the page it is shown on keeps the one main and the one target for its skip link it has. A main
 * inside the element that holds a whole page, such as a footer page or an app's frame, is drawn as
 * a div with all its attributes, since its id is the copy's own, so the page holds no main inside
 * its own. The code a reader copies keeps the main.
 */
export const asShown = (drawn: ReactElement): ReactElement => {
    if (isMain(drawn)) {
        const { id: _id, tabIndex: _tabIndex, ...rest } = drawn.props;
        return <div {...rest} />;
    }
    const { children } = drawn.props as { readonly children?: ReactNode };
    if (!Array.isArray(children) || !children.some(isMain)) return drawn;
    return cloneElement(
        drawn,
        {},
        ...children.map((child: ReactNode) =>
            isMain(child) ? <div key={child.key} {...child.props} /> : child
        )
    );
};

/** A control and its states, in the order a page shows them. */
export interface Control {
    readonly name: string;
    /**
     * A sentence or two under its heading on the page that shows it, saying what it is and when to
     * use it, in plain words a reader new to the kit follows.
     */
    readonly lead: string;
    readonly states: readonly State[];
    /**
     * Each state is a picture in both themes, which the keyboard and a screen reader pass over,
     * since a live copy would give the page a second of something it holds once, such as the
     * strip's navigation or an h1.
     */
    readonly pictured?: true;
    /**
     * Its one state is drawn once, live in the visitor's theme, with no copy in the other theme,
     * since it draws nothing until a script shows it, so a preview would be an empty box, or it is
     * dark in both themes and does nothing until a script attaches it, so a preview would draw the
     * same piece again, and a page holds one of it.
     */
    readonly alone?: true;
    /**
     * Its states' markup has no words beside a tag where a space would be read, so its layout may
     * put each element on a line of its own, as a page written by hand does. Without it, markup
     * breaks a line only where a space already is, so a state added later is laid out tightly
     * rather than wrongly, as the reference's blocks are.
     */
    readonly laidOut?: true;
}

/**
 * The terms linked from the line before the consent box. A page links its own terms page, as the
 * reference does with `/terms`, and the site has no terms page, so its line links the license the
 * kit is offered under.
 */
const TERMS = 'https://github.com/jasonsdevspace/design-kit/blob/main/LICENSE';

/**
 * The package a page imports the kit from, as the React shown names it. It is text the page shows,
 * written so no reader of this module's own imports takes it for one.
 */
const PACKAGE = ['@jasonsdevspace', 'design-kit'].join('/');

/** The games a list of tiles names, one of them marked as new by a badge. */
const BADGED: readonly {
    readonly name: string;
    readonly detail: string;
    readonly badge?: string;
}[] = [
    { name: 'Wizard', detail: '3 to 6 players', badge: 'New' },
    { name: 'Skyjo', detail: '2 to 8 players' },
];

/*
 * The three dialogs and the theme pictures the reference prints too, which `examples.tsx` draws
 * from here. They are not in `pieces.tsx`, since this module imports nothing but React and types.
 * Each dialog comes without its opening button. The site's names the dialog it opens, the
 * reference's has an id for its script to find, and the reference shows the sheet with none.
 */

/** The dialog that asks a question, without the button that opens it. */
export const questionDialog: State['draw'] = (_kit, id) => (
    <dialog
        className="dk-dialog"
        id={id('end-game')}
        aria-labelledby={id('end-game-title')}
        aria-describedby={id('end-game-text')}
    >
        <h2 className="dk-dialog-title" id={id('end-game-title')}>
            End the game now?
        </h2>
        <p id={id('end-game-text')}>The scores so far are kept in the history.</p>
        <form method="dialog" className="dk-dialog-actions">
            <button type="submit" className="dk-button" value="keep">
                Keep playing
            </button>
            <button type="submit" className="dk-button dk-button-accent" value="end">
                End the game
            </button>
        </form>
    </dialog>
);

/** The sheet of a round's options, without the button that opens it. */
export const sheetDialog: State['draw'] = ({ SelectField }, id) => (
    <dialog
        className="dk-dialog dk-dialog-sheet"
        id={id('round-options')}
        aria-labelledby={id('round-options-title')}
    >
        <h2 className="dk-dialog-title" id={id('round-options-title')} tabIndex={-1} autoFocus>
            Round options
        </h2>
        <SelectField id={id('dealt')} label="Cards dealt">
            <option value="10">Ten each</option>
            <option value="7">Seven each</option>
        </SelectField>
        <form method="dialog" className="dk-dialog-actions">
            <button type="submit" className="dk-button dk-button-accent">
                Done
            </button>
        </form>
    </dialog>
);

/** The panel of filters from the side, without the button that opens it. */
export const sideDialog: State['draw'] = ({ CheckboxField, SelectField, StatusLine }, id) => (
    <dialog
        className="dk-dialog dk-dialog-side"
        id={id('filters')}
        aria-labelledby={id('filters-title')}
    >
        <h2 className="dk-dialog-title" id={id('filters-title')} tabIndex={-1} autoFocus>
            Filters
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
        <StatusLine />
        <SelectField id={id('filter-sort')} label="Sort by">
            <option value="relevance">Relevance</option>
            <option value="price">Price, low to high</option>
        </SelectField>
        <CheckboxField id={id('filter-in-stock')} name="in-stock" label="In stock only" />
        <form method="dialog" className="dk-dialog-actions">
            <button type="button" className="dk-button">
                Clear
            </button>
            <button type="submit" className="dk-button dk-button-accent" value="show">
                Show results
            </button>
        </form>
    </dialog>
);

/** The picture drawn for each theme, each shown in its own theme alone. */
export const themePictures: State['draw'] = (_kit, _id, asset = (name) => name) => (
    <p>
        <img
            className="dk-only-light"
            src={asset('flow-light.svg')}
            width="640"
            height="320"
            alt="An order waits its turn behind any order for the same product."
        />
        <img
            className="dk-only-dark"
            src={asset('flow-dark.svg')}
            width="640"
            height="320"
            alt="An order waits its turn behind any order for the same product."
        />
    </p>
);

export const CONTROLS: readonly Control[] = [
    {
        name: 'Buttons',
        lead: 'A button does one thing when pressed, and the accent color fills the one action a view leads with. A toggle keeps one label whether it is on or off, and its look shows which.',
        laidOut: true,
        states: [
            {
                name: 'An action',
                attribute: 'class="dk-button"',
                react: `<Button>Filters</Button>`,
                draw: ({ Button }) => <Button>Filters</Button>,
            },
            {
                name: 'The one action a view leads with',
                attribute: 'class="dk-button dk-button-accent"',
                react: `<Button accent>Save rule</Button>`,
                draw: ({ Button }) => <Button accent>Save rule</Button>,
            },
            {
                name: 'A toggle, starting on',
                attribute: 'aria-pressed="true"',
                react: `<Button pressed>Members only</Button>`,
                draw: ({ Button }) => <Button pressed>Members only</Button>,
            },
            {
                name: 'A toggle, starting off',
                attribute: 'aria-pressed="false"',
                react: `<Button pressed={false}>Members only</Button>`,
                draw: ({ Button }) => <Button pressed={false}>Members only</Button>,
            },
            {
                name: 'A button whose panel starts open',
                attribute: 'aria-expanded="true"',
                react: `<div className="dk-stack">
    <Button aria-expanded aria-controls="filters-panel">
        Filters
    </Button>
    <div id="filters-panel" className="dk-panel">
        <p>Brand, size and color.</p>
    </div>
</div>`,
                draw: ({ Button }, id) => (
                    <div className="dk-stack">
                        <Button aria-expanded aria-controls={id('filters-panel')}>
                            Filters
                        </Button>
                        <div id={id('filters-panel')} className="dk-panel">
                            <p>Brand, size and color.</p>
                        </div>
                    </div>
                ),
            },
            {
                name: 'A panel closed by the Close button in its corner',
                attribute: 'class="dk-close"',
                react: `<div className="dk-stack">
    <Button aria-expanded aria-controls="round-tips">
        Tips
    </Button>
    <div id="round-tips" className="dk-panel">
        <h4 className="dk-panel-title">Tips</h4>
        <div className="dk-close">
            <Button text quiet>
                <span aria-hidden="true">×</span>
                <span className="dk-visually-hidden">Close tips</span>
            </Button>
        </div>
        <p>Ana deals first, and the cards go round to the left.</p>
    </div>
</div>`,
                draw: ({ Button }, id) => (
                    <div className="dk-stack">
                        <Button aria-expanded aria-controls={id('round-tips')}>
                            Tips
                        </Button>
                        <div id={id('round-tips')} className="dk-panel">
                            <h4 className="dk-panel-title">Tips</h4>
                            <div className="dk-close">
                                <Button text quiet>
                                    <span aria-hidden="true">×</span>
                                    <span className="dk-visually-hidden">Close tips</span>
                                </Button>
                            </div>
                            <p>Ana deals first, and the cards go round to the left.</p>
                        </div>
                    </div>
                ),
            },
            {
                name: 'Page numbers, one the current page',
                attribute: 'class="dk-page-numbers"',
                pictured: true,
                says: 'A screen reader finds a navigation named “Article pages” with links to Page 1, Page 6, Page 7, Page 8 and Page 20, with “Pages 2 to 5 skipped” after Page 1 and “Pages 9 to 19 skipped” after Page 8. Page 7 is marked as the current page.',
                react: `<nav className="dk-page-numbers" aria-label="Article pages">
    <a className="dk-button" href="/articles/" aria-label="Page 1">
        1
    </a>
    <span className="dk-page-gap">
        <span className="dk-visually-hidden">Pages 2 to 5 skipped</span>
    </span>
    <a className="dk-button" href="/articles/6/" aria-label="Page 6">
        6
    </a>
    <a className="dk-button" href="/articles/7/" aria-label="Page 7" aria-current="page">
        7
    </a>
    <a className="dk-button" href="/articles/8/" aria-label="Page 8">
        8
    </a>
    <span className="dk-page-gap">
        <span className="dk-visually-hidden">Pages 9 to 19 skipped</span>
    </span>
    <a className="dk-button" href="/articles/20/" aria-label="Page 20">
        20
    </a>
</nav>`,
                draw: () => (
                    <nav className="dk-page-numbers" aria-label="Article pages">
                        <a className="dk-button" href="/articles/" aria-label="Page 1">
                            1
                        </a>
                        <span className="dk-page-gap">
                            <span className="dk-visually-hidden">Pages 2 to 5 skipped</span>
                        </span>
                        <a className="dk-button" href="/articles/6/" aria-label="Page 6">
                            6
                        </a>
                        <a
                            className="dk-button"
                            href="/articles/7/"
                            aria-label="Page 7"
                            aria-current="page"
                        >
                            7
                        </a>
                        <a className="dk-button" href="/articles/8/" aria-label="Page 8">
                            8
                        </a>
                        <span className="dk-page-gap">
                            <span className="dk-visually-hidden">Pages 9 to 19 skipped</span>
                        </span>
                        <a className="dk-button" href="/articles/20/" aria-label="Page 20">
                            20
                        </a>
                    </nav>
                ),
            },
            {
                name: 'A button that is unavailable',
                attribute: 'aria-disabled="true"',
                react: `<>
    <Button off aria-describedby="previous-why">
        Previous
    </Button>
    <p id="previous-why" className="dk-field-hint">
        This is the first page.
    </p>
</>`,
                draw: ({ Button }, id) => (
                    <>
                        <Button off aria-describedby={id('previous-why')}>
                            Previous
                        </Button>
                        <p id={id('previous-why')} className="dk-field-hint">
                            This is the first page.
                        </p>
                    </>
                ),
            },
            {
                name: 'A busy button, gray with dots once a short wait has passed',
                attribute: 'data-busy="Saving the rule."',
                pictured: true,
                react: `<Button accent busy="Saving the rule.">
    Save rule
</Button>`,
                draw: ({ Button }) => (
                    <Button accent busy="Saving the rule.">
                        Save rule
                    </Button>
                ),
            },
            {
                name: 'A larger target, for the one thing a page asks first',
                attribute: 'class="dk-button dk-button-large"',
                react: `<Button large>Try it with your own products</Button>`,
                draw: ({ Button }) => <Button large>Try it with your own products</Button>,
            },
            {
                name: 'A tall button, pressed at arm’s length',
                attribute: 'class="dk-button dk-button-tall"',
                react: `<Button tall>Save the round</Button>`,
                draw: ({ Button }) => <Button tall>Save the round</Button>,
            },
            {
                name: 'A button whose face is an icon alone',
                attribute: 'class="dk-button dk-button-icon"',
                react: `<Button icon>
    <svg className="dk-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">
        <path d="M12 19V5M6 11l6-6 6 6" />
    </svg>
    <span className="dk-visually-hidden">Move Ana up</span>
</Button>`,
                draw: ({ Button }) => (
                    <Button icon>
                        <svg
                            className="dk-icon"
                            aria-hidden="true"
                            focusable="false"
                            viewBox="0 0 24 24"
                        >
                            <path d="M12 19V5M6 11l6-6 6 6" />
                        </svg>
                        <span className="dk-visually-hidden">Move Ana up</span>
                    </Button>
                ),
            },
            {
                name: 'A button that looks like a link, for an action such as Show the markup',
                attribute: 'class="dk-button dk-button-text"',
                react: `<Button text>Show the markup</Button>`,
                draw: ({ Button }) => <Button text>Show the markup</Button>,
            },
        ],
    },
    {
        name: 'Fields',
        lead: 'A field is a label over its control, with a hint and an error between them where it has them. Use one for anything a visitor types or picks from a list.',
        laidOut: true,
        states: [
            {
                name: 'A field with a hint',
                attribute: 'class="dk-field-hint"',
                react: `<InputField id="email" label="Email" hint="Where the receipt goes" />`,
                draw: ({ InputField }, id) => (
                    <InputField id={id('email')} label="Email" hint="Where the receipt goes" />
                ),
            },
            {
                name: 'A field with an error',
                attribute: 'aria-invalid="true"',
                react: `<InputField
    id="email-wrong"
    label="Email"
    hint="Where the receipt goes"
    error="Enter an email address"
/>`,
                draw: ({ InputField }, id) => (
                    <InputField
                        id={id('email-wrong')}
                        label="Email"
                        hint="Where the receipt goes"
                        error="Enter an email address"
                    />
                ),
            },
            {
                name: 'A field that is unavailable',
                attribute: 'disabled',
                react: `<InputField
    id="store"
    label="Store"
    hint="Orders open again at nine tomorrow."
    disabled
    defaultValue="Closed"
/>`,
                draw: ({ InputField }, id) => (
                    <InputField
                        id={id('store')}
                        label="Store"
                        hint="Orders open again at nine tomorrow."
                        disabled
                        defaultValue="Closed"
                    />
                ),
            },
            {
                name: 'A required field and an optional one',
                attribute: 'class="dk-field-mark"',
                react: `<>
    <InputField id="rule-name" label="Rule name" mark="required" required />
    <InputField id="rule-note" label="Note" mark="optional" />
</>`,
                draw: ({ InputField }, id) => (
                    <>
                        <InputField
                            id={id('rule-name')}
                            label="Rule name"
                            mark="required"
                            required
                        />
                        <InputField id={id('rule-note')} label="Note" mark="optional" />
                    </>
                ),
            },
            {
                name: 'Values to read but not change',
                attribute: 'readonly',
                // The stepper keeps its buttons hidden until it is attached, so the React attaches
                // it once it is drawn, as it does each stepper below.
                react: `import { useEffect, useRef } from 'react';

import { attachStepper } from '${PACKAGE}/controls';
import {
    InputField,
    SelectField,
    StepperField,
    ValueField,
} from '${PACKAGE}/react';

export const Values = () => {
    const cards = useRef<HTMLInputElement>(null);
    useEffect(() => (cards.current ? attachStepper(cards.current) : undefined), []);
    return (
        <>
            <ValueField id="round" label="Round" defaultValue="Round 3 of 10" />
            <InputField id="score" label="Score" defaultValue="42" readOnly />
            <SelectField id="game" name="game" label="Game" defaultValue="wizard" readOnly>
                <option value="flip-7">Flip 7</option>
                <option value="wizard">Wizard</option>
            </SelectField>
            <StepperField
                id="cards"
                label="Cards each"
                min={1}
                max={10}
                defaultValue={3}
                readOnly
                ref={cards}
            />
        </>
    );
};`,
                draw: ({ InputField, SelectField, StepperField, ValueField }, id) => (
                    <>
                        <ValueField id={id('round')} label="Round" defaultValue="Round 3 of 10" />
                        <InputField id={id('score')} label="Score" defaultValue="42" readOnly />
                        <SelectField
                            id={id('game')}
                            name={id('game')}
                            label="Game"
                            defaultValue="wizard"
                            readOnly
                        >
                            <option value="flip-7">Flip 7</option>
                            <option value="wizard">Wizard</option>
                        </SelectField>
                        <StepperField
                            id={id('cards')}
                            label="Cards each"
                            min={1}
                            max={10}
                            defaultValue={3}
                            readOnly
                        />
                    </>
                ),
            },
            {
                name: 'A field with a button beside its control',
                attribute: 'class="dk-field-action"',
                react: `<InputField
    id="search"
    type="search"
    label="Search the games"
    action={<Button type="submit">Search</Button>}
/>`,
                draw: ({ InputField, Button }, id) => (
                    <InputField
                        id={id('search')}
                        type="search"
                        label="Search the games"
                        action={<Button type="submit">Search</Button>}
                    />
                ),
            },
            {
                name: 'A short field that keeps its button beside it',
                attribute: 'class="dk-field dk-field-short"',
                react: `<div className="dk-stack">
    <InputField
        id="game-code"
        label="Game code"
        measure="short"
        action={<Button type="submit">Join</Button>}
    />
</div>`,
                draw: ({ InputField, Button }, id) => (
                    <div className="dk-stack">
                        <InputField
                            id={id('game-code')}
                            label="Game code"
                            measure="short"
                            action={<Button type="submit">Join</Button>}
                        />
                    </div>
                ),
            },
            {
                name: 'A file field, a button that opens the chooser',
                attribute: 'class="dk-button dk-file"',
                draw: (_kit, id) => (
                    <div className="dk-field">
                        <label className="dk-field-label" htmlFor={id('photos')}>
                            Photos
                        </label>
                        <p className="dk-field-hint" id={id('photos-hint')}>
                            A picture of the box, front or back
                        </p>
                        <label className="dk-button dk-file">
                            <span className="dk-button-label">Choose a file</span>
                            <input
                                type="file"
                                id={id('photos')}
                                name={id('photos')}
                                accept="image/*"
                                aria-describedby={id('photos-hint')}
                            />
                        </label>
                    </div>
                ),
            },
            {
                name: 'A file field that is unavailable',
                attribute: 'disabled',
                draw: (_kit, id) => (
                    <div className="dk-field">
                        <label className="dk-field-label" htmlFor={id('scores')}>
                            Scores
                        </label>
                        <p className="dk-field-hint" id={id('scores-hint')}>
                            Scores open once the game ends.
                        </p>
                        <label className="dk-button dk-file">
                            <span className="dk-button-label">Choose a file</span>
                            <input
                                type="file"
                                id={id('scores')}
                                aria-describedby={id('scores-hint')}
                                disabled
                            />
                        </label>
                    </div>
                ),
            },
            {
                name: 'A drop zone, with a file field for a visitor who cannot drag',
                attribute: 'class="dk-drop"',
                pictured: true,
                draw: (_kit, id) => (
                    <div className="dk-field">
                        <div className="dk-drop">
                            <p>Drop a file here, or</p>
                            <label className="dk-button dk-file">
                                <span className="dk-button-label">Choose a file</span>
                                <input type="file" name={id('upload')} accept=".csv" />
                            </label>
                        </div>
                    </div>
                ),
            },
            {
                name: 'A drop zone with a file dragged over it',
                attribute: 'data-over',
                pictured: true,
                draw: (_kit, id) => (
                    <div className="dk-field">
                        <div className="dk-drop" data-over="">
                            <p>Drop a file here, or</p>
                            <label className="dk-button dk-file">
                                <span className="dk-button-label">Choose a file</span>
                                <input type="file" name={id('upload')} accept=".csv" />
                            </label>
                        </div>
                    </div>
                ),
            },
            {
                name: 'A drop-down waiting for a choice',
                attribute: 'class="dk-select"',
                react: `<SelectField id="sort" label="Sort by">
    <option value="">Choose an order</option>
    <option value="price">Price</option>
</SelectField>`,
                draw: ({ SelectField }, id) => (
                    <SelectField id={id('sort')} label="Sort by">
                        <option value="">Choose an order</option>
                        <option value="price">Price</option>
                    </SelectField>
                ),
            },
            {
                name: 'A note that grows with its text',
                attribute: 'class="dk-textarea"',
                react: `<TextareaField id="note" label="Note" hint="Shown to the picker" />`,
                draw: ({ TextareaField }, id) => (
                    <TextareaField id={id('note')} label="Note" hint="Shown to the picker" />
                ),
            },
            {
                name: 'A field for code, such as a query',
                attribute: 'class="dk-textarea dk-textarea-code"',
                react: `<TextareaField
    id="query"
    label="Query"
    hint="One SQL statement"
    rows={4}
    code
    defaultValue={'SELECT player, score\\nFROM rounds;'}
/>`,
                draw: ({ TextareaField }, id) => (
                    <TextareaField
                        id={id('query')}
                        label="Query"
                        hint="One SQL statement"
                        rows={4}
                        code
                        defaultValue={'SELECT player, score\nFROM rounds;'}
                    />
                ),
            },
            {
                name: 'One choice among a few',
                attribute: 'role="radiogroup"',
                react: `<ChoiceField
    id="rule"
    name="rule"
    label="What the rule does"
    hint="A rule applies to every search"
    choices={[
        { value: 'pin', label: 'Pin', hint: 'to the top of the results' },
        { value: 'hide', label: 'Hide', defaultChecked: true },
    ]}
/>`,
                draw: ({ ChoiceField }, id) => (
                    <ChoiceField
                        id={id('rule')}
                        name={id('rule')}
                        label="What the rule does"
                        hint="A rule applies to every search"
                        choices={[
                            { value: 'pin', label: 'Pin', hint: 'to the top of the results' },
                            { value: 'hide', label: 'Hide', defaultChecked: true },
                        ]}
                    />
                ),
            },
            {
                name: 'A set of choices with an error',
                attribute: 'class="dk-field dk-choice-field"',
                react: `<ChoiceField
    id="when"
    name="when"
    label="When"
    error="Choose when the rule runs"
    choices={[
        { value: 'always', label: 'Always' },
        { value: 'sale', label: 'During a sale' },
    ]}
/>`,
                draw: ({ ChoiceField }, id) => (
                    <ChoiceField
                        id={id('when')}
                        name={id('when')}
                        label="When"
                        error="Choose when the rule runs"
                        choices={[
                            { value: 'always', label: 'Always' },
                            { value: 'sale', label: 'During a sale' },
                        ]}
                    />
                ),
            },
            {
                name: 'Any number of choices, in a row',
                attribute: 'class="dk-choices dk-choices-row"',
                react: `<ChoiceField
    id="facets"
    name="facets"
    type="checkbox"
    label="Show"
    row
    choices={[
        { value: 'brand', label: 'Brand', defaultChecked: true },
        { value: 'price', label: 'Price' },
        { value: 'color', label: 'Color' },
    ]}
/>`,
                draw: ({ ChoiceField }, id) => (
                    <ChoiceField
                        id={id('facets')}
                        name={id('facets')}
                        type="checkbox"
                        label="Show"
                        row
                        choices={[
                            { value: 'brand', label: 'Brand', defaultChecked: true },
                            { value: 'price', label: 'Price' },
                            { value: 'color', label: 'Color' },
                        ]}
                    />
                ),
            },
        ],
    },
    {
        name: 'Checkbox field',
        lead: 'A checkbox field turns one setting on or off, its words beside the box. A required one is for a visitor’s consent, such as agreeing to terms.',
        laidOut: true,
        states: [
            {
                name: 'A setting turned on or off',
                attribute: 'class="dk-choice"',
                react: `<CheckboxField id="sale" name="sale" label="Show sale prices" />`,
                draw: ({ CheckboxField }, id) => (
                    <CheckboxField id={id('sale')} name={id('sale')} label="Show sale prices" />
                ),
            },
            {
                name: 'A setting with a hint',
                attribute: 'class="dk-field-hint"',
                react: `<CheckboxField
    id="sold-out"
    name="sold-out"
    label="Hide sold-out items"
    hint="They show again once restocked"
    defaultChecked
/>`,
                draw: ({ CheckboxField }, id) => (
                    <CheckboxField
                        id={id('sold-out')}
                        name={id('sold-out')}
                        label="Hide sold-out items"
                        hint="They show again once restocked"
                        defaultChecked
                    />
                ),
            },
            {
                name: 'A required box left empty, with its error',
                attribute: 'aria-invalid="true"',
                react: `<>
    <p className="dk-field-intro">
        <a href="${TERMS}">
            Read the design-kit license
        </a>
        , the terms it is offered under.
    </p>
    <CheckboxField
        id="terms"
        name="terms"
        label="I agree to the terms"
        mark="required"
        error="Select if you agree to the terms."
        required
    />
</>`,
                draw: ({ CheckboxField }, id) => (
                    <>
                        <p className="dk-field-intro">
                            <a href={TERMS}>Read the design-kit license</a>, the terms it is offered
                            under.
                        </p>
                        <CheckboxField
                            id={id('terms')}
                            name={id('terms')}
                            label="I agree to the terms"
                            mark="required"
                            error="Select if you agree to the terms."
                            required
                        />
                    </>
                ),
            },
            {
                name: 'A setting to read but not change',
                attribute: 'readonly',
                react: `<>
    <CheckboxField id="sounds" name="sounds" label="Sounds" readOnly defaultChecked />
    <CheckboxField id="vibration" name="vibration" label="Vibration" readOnly />
</>`,
                draw: ({ CheckboxField }, id) => (
                    <>
                        <CheckboxField
                            id={id('sounds')}
                            name={id('sounds')}
                            label="Sounds"
                            readOnly
                            defaultChecked
                        />
                        <CheckboxField
                            id={id('vibration')}
                            name={id('vibration')}
                            label="Vibration"
                            readOnly
                        />
                    </>
                ),
            },
        ],
    },
    {
        name: 'Stepper',
        lead: 'A stepper is a field for a small whole number, such as a bid, that is quicker to step than to type on a phone.',
        laidOut: true,
        states: [
            {
                name: 'A number stepped up or down',
                attribute: 'class="dk-stepper"',
                // The buttons are hidden until the stepper is attached, so the React attaches it
                // once it is drawn.
                react: `import { useEffect, useRef } from 'react';

import { attachStepper } from '${PACKAGE}/controls';
import { StepperField } from '${PACKAGE}/react';

export const Guests = () => {
    const guests = useRef<HTMLInputElement>(null);
    useEffect(() => (guests.current ? attachStepper(guests.current) : undefined), []);
    return (
        <StepperField id="guests" label="Guests" min={1} max={8} defaultValue={2} ref={guests} />
    );
};`,
                draw: ({ StepperField }, id) => (
                    <StepperField
                        id={id('guests')}
                        label="Guests"
                        min={1}
                        max={8}
                        defaultValue={2}
                    />
                ),
            },
            {
                name: 'A stepper with its label beside it',
                attribute: 'class="dk-field dk-stepper-inline"',
                react: `import { useEffect, useRef } from 'react';

import { attachStepper } from '${PACKAGE}/controls';
import { StepperField } from '${PACKAGE}/react';

export const Players = () => {
    const players = useRef<HTMLInputElement>(null);
    useEffect(() => (players.current ? attachStepper(players.current) : undefined), []);
    return (
        <StepperField
            id="players"
            label="Players"
            subject="the number of players"
            min={2}
            max={8}
            defaultValue={4}
            inline
            ref={players}
        />
    );
};`,
                draw: ({ StepperField }, id) => (
                    <StepperField
                        id={id('players')}
                        label="Players"
                        subject="the number of players"
                        min={2}
                        max={8}
                        defaultValue={4}
                        inline
                    />
                ),
            },
            {
                name: 'A tall stepper, for a count read across a table',
                attribute: 'class="dk-stepper dk-stepper-tall"',
                react: `import { useEffect, useRef } from 'react';

import { attachStepper } from '${PACKAGE}/controls';
import { StepperField } from '${PACKAGE}/react';

export const Bid = () => {
    const bid = useRef<HTMLInputElement>(null);
    useEffect(() => (bid.current ? attachStepper(bid.current) : undefined), []);
    return <StepperField id="bid" label="Bid" min={0} max={10} defaultValue={3} tall ref={bid} />;
};`,
                draw: ({ StepperField }, id) => (
                    <StepperField
                        id={id('bid')}
                        label="Bid"
                        min={0}
                        max={10}
                        defaultValue={3}
                        tall
                    />
                ),
            },
            {
                name: 'A stepper given a number past its limit',
                attribute: 'class="dk-field-error dk-stepper-range"',
                // The error for a number past the limit shows as the stepper is attached.
                react: `import { useEffect, useRef } from 'react';

import { attachStepper } from '${PACKAGE}/controls';
import { StepperField } from '${PACKAGE}/react';

export const Tricks = () => {
    const tricks = useRef<HTMLInputElement>(null);
    useEffect(() => (tricks.current ? attachStepper(tricks.current) : undefined), []);
    return (
        <StepperField
            id="tricks"
            label="Tricks taken"
            min={0}
            max={10}
            defaultValue={11}
            rangeError="Enter a whole number from 0 to 10."
            ref={tricks}
        />
    );
};`,
                draw: ({ StepperField }, id) => (
                    <StepperField
                        id={id('tricks')}
                        label="Tricks taken"
                        min={0}
                        max={10}
                        defaultValue={11}
                        rangeError="Enter a whole number from 0 to 10."
                    />
                ),
                // The field as `attachStepper` leaves it: the error shown and describing the
                // field, which is marked invalid, and the button past the limit marked off.
                picture: (_kit, id) => {
                    const field = id('tricks');
                    return (
                        <div className="dk-field">
                            <label className="dk-field-label" htmlFor={field} id={`${field}-label`}>
                                Tricks taken
                            </label>
                            <p className="dk-field-error dk-stepper-range" id={`${field}-range`}>
                                <span className="dk-visually-hidden">Error:</span> Enter a whole
                                number from 0 to 10.
                            </p>
                            <div
                                className="dk-stepper"
                                role="group"
                                aria-labelledby={`${field}-label`}
                            >
                                <button
                                    type="button"
                                    className="dk-button dk-stepper-down"
                                    aria-controls={field}
                                >
                                    <span aria-hidden="true">−</span>
                                    <span className="dk-visually-hidden">Lower Tricks taken</span>
                                </button>
                                <input
                                    className="dk-input dk-stepper-value"
                                    type="number"
                                    inputMode="numeric"
                                    min={0}
                                    max={10}
                                    step={1}
                                    id={field}
                                    defaultValue={11}
                                    aria-describedby={`${field}-range`}
                                    aria-invalid="true"
                                />
                                <button
                                    type="button"
                                    className="dk-button dk-stepper-up"
                                    aria-controls={field}
                                    aria-disabled="true"
                                >
                                    <span aria-hidden="true">+</span>
                                    <span className="dk-visually-hidden">Raise Tricks taken</span>
                                </button>
                                <span
                                    className="dk-visually-hidden dk-stepper-limits"
                                    id={`${field}-limits`}
                                >
                                    From 0 to 10.
                                </span>
                            </div>
                        </div>
                    );
                },
            },
        ],
    },
    {
        name: 'Dialog',
        lead: 'A dialog asks a question over the page, its sheet form opens a panel from the bottom of a phone, and its side form a full-height panel from the side. Use one for a question a visitor answers or closes before going on, since the browser keeps focus inside it and closes it on Escape.',
        laidOut: true,
        states: [
            {
                name: 'A question over the page',
                attribute: 'class="dk-dialog"',
                // The button opens nothing until the dialog is attached, so each dialog's code
                // attaches it and keeps what opens it for the button to call.
                react: `import { useEffect, useRef } from 'react';

import { attachDialog, type OpenDialog } from '${PACKAGE}/controls';

export const EndGame = ({ onEnd }: { readonly onEnd: () => void }) => {
    const dialog = useRef<HTMLDialogElement>(null);
    const open = useRef<OpenDialog>(null);
    useEffect(() => {
        if (!dialog.current) return undefined;
        const attached = new AbortController();
        open.current = attachDialog(dialog.current, { signal: attached.signal });
        return () => {
            attached.abort();
        };
    }, []);
    return (
        <>
            <button
                type="button"
                className="dk-button"
                aria-haspopup="dialog"
                aria-controls="end-game"
                onClick={(event) => {
                    // Closed with no answer, a dialog can keep the last one.
                    if (dialog.current) dialog.current.returnValue = '';
                    open.current?.(event);
                }}
            >
                End the game
            </button>
            <dialog
                className="dk-dialog"
                id="end-game"
                aria-labelledby="end-game-title"
                aria-describedby="end-game-text"
                ref={dialog}
                onClose={(event) => {
                    if (event.currentTarget.returnValue === 'end') onEnd();
                }}
            >
                <h2 className="dk-dialog-title" id="end-game-title">
                    End the game now?
                </h2>
                <p id="end-game-text">The scores so far are kept in the history.</p>
                <form method="dialog" className="dk-dialog-actions">
                    <button type="submit" className="dk-button" value="keep">
                        Keep playing
                    </button>
                    <button type="submit" className="dk-button dk-button-accent" value="end">
                        End the game
                    </button>
                </form>
            </dialog>
        </>
    );
};`,
                js: `import { attachDialog } from '${PACKAGE}/controls';

const dialog = document.querySelector('#end-game');
const open = attachDialog(dialog);
document.querySelector('[aria-controls="end-game"]').addEventListener('click', (event) => {
    // Closed with no answer, a dialog can keep the last one.
    dialog.returnValue = '';
    open(event);
});
dialog.addEventListener('close', () => {
    // The page's own function, which ends the game.
    if (dialog.returnValue === 'end') endGame();
});`,
                draw: (kit, id) => (
                    <>
                        <button
                            type="button"
                            className="dk-button"
                            aria-haspopup="dialog"
                            aria-controls={id('end-game')}
                        >
                            End the game
                        </button>
                        {questionDialog(kit, id)}
                    </>
                ),
            },
            {
                name: 'A sheet from the bottom of the screen',
                attribute: 'class="dk-dialog dk-dialog-sheet"',
                react: `import { useEffect, useRef } from 'react';

import { attachDialog, type OpenDialog } from '${PACKAGE}/controls';
import { SelectField } from '${PACKAGE}/react';

export const RoundOptions = () => {
    const dialog = useRef<HTMLDialogElement>(null);
    const open = useRef<OpenDialog>(null);
    useEffect(() => {
        if (!dialog.current) return undefined;
        const attached = new AbortController();
        open.current = attachDialog(dialog.current, { signal: attached.signal });
        return () => {
            attached.abort();
        };
    }, []);
    return (
        <>
            <button
                type="button"
                className="dk-button"
                aria-haspopup="dialog"
                aria-controls="round-options"
                onClick={(event) => {
                    open.current?.(event);
                }}
            >
                Round options
            </button>
            <dialog
                className="dk-dialog dk-dialog-sheet"
                id="round-options"
                aria-labelledby="round-options-title"
                ref={dialog}
            >
                <h2 className="dk-dialog-title" id="round-options-title" tabIndex={-1} autoFocus>
                    Round options
                </h2>
                <SelectField id="dealt" label="Cards dealt">
                    <option value="10">Ten each</option>
                    <option value="7">Seven each</option>
                </SelectField>
                <form method="dialog" className="dk-dialog-actions">
                    <button type="submit" className="dk-button dk-button-accent">
                        Done
                    </button>
                </form>
            </dialog>
        </>
    );
};`,
                js: `import { attachDialog } from '${PACKAGE}/controls';

const open = attachDialog(document.querySelector('#round-options'));
document.querySelector('[aria-controls="round-options"]').addEventListener('click', open);`,
                draw: (kit, id) => (
                    <>
                        <button
                            type="button"
                            className="dk-button"
                            aria-haspopup="dialog"
                            aria-controls={id('round-options')}
                        >
                            Round options
                        </button>
                        {sheetDialog(kit, id)}
                    </>
                ),
            },
            {
                name: 'A panel from the side',
                attribute: 'class="dk-dialog dk-dialog-side"',
                // Clear changes choices away from where focus is, so the panel's own line says so.
                react: `import { useEffect, useRef } from 'react';

import {
    attachDialog,
    attachStatus,
    type OpenDialog,
    type Say,
} from '${PACKAGE}/controls';
import { CheckboxField, SelectField, StatusLine } from '${PACKAGE}/react';

export const Filters = () => {
    const dialog = useRef<HTMLDialogElement>(null);
    const line = useRef<HTMLDivElement>(null);
    const sort = useRef<HTMLSelectElement>(null);
    const inStock = useRef<HTMLInputElement>(null);
    const open = useRef<OpenDialog>(null);
    const say = useRef<Say>(null);
    useEffect(() => {
        if (!dialog.current || !line.current) return undefined;
        const attached = new AbortController();
        open.current = attachDialog(dialog.current, { signal: attached.signal });
        say.current = attachStatus(line.current, { signal: attached.signal });
        return () => {
            attached.abort();
        };
    }, []);
    const clear = () => {
        if (sort.current) sort.current.selectedIndex = 0;
        if (inStock.current) inStock.current.checked = false;
        say.current?.('Filters cleared.');
    };
    return (
        <>
            <button
                type="button"
                className="dk-button"
                aria-haspopup="dialog"
                aria-controls="filters"
                onClick={(event) => {
                    open.current?.(event);
                }}
            >
                Filters
            </button>
            <dialog
                className="dk-dialog dk-dialog-side"
                id="filters"
                aria-labelledby="filters-title"
                ref={dialog}
            >
                <h2 className="dk-dialog-title" id="filters-title" tabIndex={-1} autoFocus>
                    Filters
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
                <StatusLine ref={line} />
                <SelectField id="filter-sort" label="Sort by" ref={sort}>
                    <option value="relevance">Relevance</option>
                    <option value="price">Price, low to high</option>
                </SelectField>
                <CheckboxField
                    id="filter-in-stock"
                    name="in-stock"
                    label="In stock only"
                    ref={inStock}
                />
                <form method="dialog" className="dk-dialog-actions">
                    <button type="button" className="dk-button" onClick={clear}>
                        Clear
                    </button>
                    <button type="submit" className="dk-button dk-button-accent" value="show">
                        Show results
                    </button>
                </form>
            </dialog>
        </>
    );
};`,
                js: `import { attachDialog, attachStatus } from '${PACKAGE}/controls';

const filters = document.querySelector('#filters');
const open = attachDialog(filters);
document.querySelector('[aria-controls="filters"]').addEventListener('click', open);
const say = attachStatus(filters.querySelector('[role="log"]'));
filters.querySelector('.dk-dialog-actions [type="button"]').addEventListener('click', () => {
    filters.querySelector('#filter-sort').selectedIndex = 0;
    filters.querySelector('#filter-in-stock').checked = false;
    say('Filters cleared.');
});`,
                draw: (kit, id) => (
                    <>
                        <button
                            type="button"
                            className="dk-button"
                            aria-haspopup="dialog"
                            aria-controls={id('filters')}
                        >
                            Filters
                        </button>
                        {sideDialog(kit, id)}
                    </>
                ),
            },
        ],
    },
    {
        name: 'Panel under its button',
        lead: 'A panel under its button opens over the page, such as one filter’s choices, and leaves the page usable beside it until Escape or a press outside closes it. Use a dialog instead for a question a visitor must answer before going on.',
        laidOut: true,
        states: [
            {
                name: 'A filter’s choices, with Clear and Done',
                attribute: 'class="dk-panel dk-popover"',
                // The button is attached once it is drawn, so the panel closes as focus leaves it.
                react: `import { Button, ChoiceField, usePopover } from '${PACKAGE}/react';

export const ColorFilter = () => {
    const button = usePopover();
    return (
        <>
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
                        { value: 'rust', label: 'Rust', defaultChecked: true },
                        { value: 'blue', label: 'Blue' },
                        { value: 'sand', label: 'Sand' },
                    ]}
                />
                <div className="dk-dialog-actions">
                    <Button text>Clear</Button>
                    <Button popoverTarget="color" popoverTargetAction="hide">
                        Done
                    </Button>
                </div>
            </div>
        </>
    );
};`,
                draw: ({ Button, ChoiceField }, id) => (
                    <>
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
                                    { value: 'rust', label: 'Rust', defaultChecked: true },
                                    { value: 'blue', label: 'Blue' },
                                    { value: 'sand', label: 'Sand' },
                                ]}
                            />
                            <div className="dk-dialog-actions">
                                <Button text>Clear</Button>
                                <Button popoverTarget={id('color')} popoverTargetAction="hide">
                                    Done
                                </Button>
                            </div>
                        </div>
                    </>
                ),
            },
        ],
    },
    {
        name: 'Callouts',
        lead: 'A callout is a message set apart from the page: something to know, something that went right, something that went wrong or something that could. A success, warning or danger callout opens with a word only a screen reader hears, so its tone is never told by color alone.',
        laidOut: true,
        states: [
            {
                name: 'Something to know',
                attribute: 'class="dk-callout"',
                react: `<Callout title="The catalog was updated">
    <p>New products are in the results.</p>
</Callout>`,
                draw: ({ Callout }) => (
                    <Callout title="The catalog was updated">
                        <p>New products are in the results.</p>
                    </Callout>
                ),
            },
            {
                name: 'Something that went right',
                attribute: 'class="dk-callout dk-callout-success"',
                react: `<Callout tone="success" title="The rule was saved">
    <p>It applies to the next search.</p>
</Callout>`,
                draw: ({ Callout }) => (
                    <Callout tone="success" title="The rule was saved">
                        <p>It applies to the next search.</p>
                    </Callout>
                ),
            },
            {
                name: 'Something that went wrong',
                attribute: 'class="dk-callout dk-callout-danger"',
                react: `<Callout
    tone="danger"
    title="The products could not be loaded"
    actions={<Button>Try again</Button>}
>
    <p>Check the file, then load it again.</p>
</Callout>`,
                draw: ({ Button, Callout }) => (
                    <Callout
                        tone="danger"
                        title="The products could not be loaded"
                        actions={<Button>Try again</Button>}
                    >
                        <p>Check the file, then load it again.</p>
                    </Callout>
                ),
            },
            {
                name: 'A failure announced as it happens, with Try again',
                attribute: 'role="alert"',
                pictured: true,
                react: `<Callout
    tone="danger"
    live="alert"
    title="The products could not be loaded"
    actions={<Button>Try again</Button>}
>
    <p>Check your connection.</p>
</Callout>`,
                draw: ({ Button, Callout }) => (
                    <Callout
                        tone="danger"
                        live="alert"
                        title="The products could not be loaded"
                        actions={<Button>Try again</Button>}
                    >
                        <p>Check your connection.</p>
                    </Callout>
                ),
            },
            {
                name: 'Something that could go wrong',
                attribute: 'class="dk-callout dk-callout-warning"',
                react: `<Callout tone="warning" title="Three products are running low">
    <p>Each has fewer than five left.</p>
</Callout>`,
                draw: ({ Callout }) => (
                    <Callout tone="warning" title="Three products are running low">
                        <p>Each has fewer than five left.</p>
                    </Callout>
                ),
            },
        ],
    },
    {
        name: 'Toast',
        lead: 'A toast says what just happened, at the foot of the screen, and can offer one action, such as Undo, in place of asking first.',
        alone: true,
        laidOut: true,
        states: [
            {
                name: 'A message that says what just happened, with Undo',
                attribute: 'class="dk-toast"',
                // The toast draws nothing until it is attached, so the React attaches it once it is
                // drawn and shows the message the live copy's button shows, taking it down when it
                // goes, since attaching it returns what shows a message rather than what takes it
                // down.
                react: `import { useEffect, useRef } from 'react';

import { attachToast } from '${PACKAGE}/controls';
import { Toast } from '${PACKAGE}/react';

export const Saved = () => {
    const toast = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!toast.current) return undefined;
        const attached = new AbortController();
        const show = attachToast(toast.current, { signal: attached.signal });
        show('Round 3 saved.', {
            label: 'Undo',
            onAction: () => show('Round 3 is back as it was.'),
        });
        return () => {
            attached.abort();
        };
    }, []);
    return <Toast ref={toast} />;
};`,
                draw: ({ Toast }) => <Toast />,
            },
        ],
    },
    {
        name: 'Loading and progress',
        lead: 'A part of the page that is waiting shows a line of words once the wait outlasts a short delay, so a fast load shows nothing. Progress shows how far a known amount has come, such as an import.',
        laidOut: true,
        states: [
            {
                name: 'A part of the page that is loading',
                attribute: 'class="dk-loading"',
                pictured: true,
                draw: (_kit, id) => (
                    <article aria-labelledby={id('product')} aria-busy="true">
                        <h4 id={id('product')}>Product</h4>
                        <p className="dk-loading">Loading the product.</p>
                    </article>
                ),
            },
            {
                name: 'Progress through a known amount',
                attribute: 'class="dk-progress"',
                react: `<Progress id="import" label="Importing products" value={12} max={40} words="12 of 40" />`,
                draw: ({ Progress }, id) => (
                    <Progress
                        id={id('import')}
                        label="Importing products"
                        value={12}
                        max={40}
                        words="12 of 40"
                    />
                ),
            },
        ],
    },
    {
        name: 'Theme switch',
        lead: 'The theme switch lets a visitor choose the light, dark or system theme, and saves the choice for every page of the site. A picture drawn in a light and a dark version shows each in its own theme as the choice changes.',
        laidOut: true,
        states: [
            {
                name: 'The choice of theme, saved for every page',
                attribute: 'class="dk-theme-switch"',
                // The switch draws nothing until it is attached, so the React attaches it once it
                // is drawn, as the strip's does.
                react: `import { useEffect, useRef } from 'react';

import { attachThemeSwitch } from '${PACKAGE}/controls';
import { ThemeSwitch } from '${PACKAGE}/react';

export const Settings = () => {
    const theme = useRef<HTMLDivElement>(null);
    useEffect(() => (theme.current ? attachThemeSwitch(theme.current) : undefined), []);
    return (
        <ThemeSwitch
            id="theme"
            name="theme"
            note="Your choice is saved for every page on jasonsdevspace.com."
            ref={theme}
        />
    );
};`,
                draw: ({ ThemeSwitch }, id) => (
                    <ThemeSwitch
                        id={id('theme')}
                        name={id('theme')}
                        note="Your choice is saved for every page on jasonsdevspace.com."
                    />
                ),
            },
            {
                name: 'A picture for each theme, each shown in its own',
                attribute: 'class="dk-only-light"',
                react: `<p>
    <img
        className="dk-only-light"
        src="flow-light.svg"
        width="640"
        height="320"
        alt="An order waits its turn behind any order for the same product."
    />
    <img
        className="dk-only-dark"
        src="flow-dark.svg"
        width="640"
        height="320"
        alt="An order waits its turn behind any order for the same product."
    />
</p>`,
                draw: themePictures,
            },
        ],
    },
    {
        name: 'Copy button',
        lead: 'A copy button copies the text of a block, such as an install command, and says Copied once it has. Where the browser blocks the clipboard, it selects the text instead.',
        laidOut: true,
        states: [
            {
                name: 'A button that copies a block',
                attribute: 'class="dk-button dk-copy"',
                // The button is hidden until it is attached, so the React attaches it once it is
                // drawn, with the block it copies and the status line that says it copied.
                react: `import { useEffect, useRef } from 'react';

import { attachCopyButton } from '${PACKAGE}/controls';
import { CopyButton, StatusLine } from '${PACKAGE}/react';

export const Install = () => {
    const block = useRef<HTMLPreElement>(null);
    const button = useRef<HTMLButtonElement>(null);
    const status = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const source = block.current;
        if (!source || !button.current || !status.current) return undefined;
        return attachCopyButton(button.current, { source: () => source, status: status.current });
    }, []);
    return (
        <>
            <pre
                className="dk-code"
                id="install"
                role="region"
                aria-label="The install command"
                tabIndex={0}
                ref={block}
            >
                <code>npm install @jasonsdevspace/design-kit</code>
            </pre>
            <CopyButton name="install command" ref={button} />
            <StatusLine ref={status} />
        </>
    );
};`,
                draw: ({ CopyButton, StatusLine }, id) => (
                    <>
                        <pre
                            className="dk-code"
                            id={id('install')}
                            role="region"
                            aria-label="The install command"
                            tabIndex={0}
                        >
                            <code>npm install @jasonsdevspace/design-kit</code>
                        </pre>
                        <CopyButton name="install command" />
                        <StatusLine />
                    </>
                ),
            },
        ],
    },
    {
        name: 'Pills',
        lead: 'A pill names something, such as TypeScript. A row of them can also link a site’s pages, the current one highlighted.',
        laidOut: true,
        states: [
            {
                name: 'Pills that only name something',
                attribute: 'class="dk-pill"',
                react: `<ul className="dk-pills" role="list">
    <li className="dk-pill">TypeScript</li>
    <li className="dk-pill">React</li>
</ul>`,
                draw: () => (
                    <ul className="dk-pills" role="list">
                        <li className="dk-pill">TypeScript</li>
                        <li className="dk-pill">React</li>
                    </ul>
                ),
            },
            {
                name: 'Links among pages, one the current page',
                attribute: 'aria-current="page"',
                pictured: true,
                react: `<nav aria-label="Pages" id="pages">
    <ul className="dk-pills" role="list">
        <li>
            <a className="dk-pill" href="#pages" aria-current="page">
                Home
            </a>
        </li>
        <li>
            <a className="dk-pill" href="#pages">
                Tokens
            </a>
        </li>
    </ul>
</nav>`,
                draw: (_kit, id) => (
                    <nav aria-label="Pages" id={id('pages')}>
                        <ul className="dk-pills" role="list">
                            <li>
                                <a className="dk-pill" href={`#${id('pages')}`} aria-current="page">
                                    Home
                                </a>
                            </li>
                            <li>
                                <a className="dk-pill" href={`#${id('pages')}`}>
                                    Tokens
                                </a>
                            </li>
                        </ul>
                    </nav>
                ),
            },
        ],
    },
    {
        name: 'Badges',
        lead: 'A badge marks one thing with a word or two, such as New, in a line of text or on a tile. Use a pill instead for a set of names, a link among others or a filter that can be removed.',
        laidOut: true,
        states: [
            {
                name: 'A badge in a line of text',
                attribute: 'class="dk-badge"',
                react: `<p>
    Version 2.4.0 <span className="dk-badge">Latest</span>
</p>`,
                draw: () => (
                    <p>
                        Version 2.4.0 <span className="dk-badge">Latest</span>
                    </p>
                ),
            },
            {
                name: 'A badge on a tile that leads nowhere',
                attribute: 'class="dk-badge"',
                // Each title is a heading a level under the state's own, and the badge is on a line
                // of its own, so it needs no hidden comma, as the title and the detail are read
                // apart from it.
                draw: () => (
                    <ul className="dk-rows dk-rows-tiles dk-rows-columns" role="list">
                        {BADGED.map(({ name, detail, badge }) => (
                            <li key={name}>
                                <div className="dk-row">
                                    <div className="dk-row-text">
                                        <h4 className="dk-row-title">{name}</h4>
                                        {badge === undefined ? null : (
                                            <span className="dk-badge">{badge}</span>
                                        )}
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
        name: 'Tabs',
        lead: 'Tabs switch what one part of a page shows. A row of them can also link pages or act as toggles, the chosen one underlined.',
        laidOut: true,
        states: [
            {
                name: 'Links in a row, the current page underlined',
                attribute: 'class="dk-tab"',
                pictured: true,
                react: `<nav aria-label="Categories" id="categories">
    <ul className="dk-tabs" role="list">
        <li>
            <a className="dk-tab" href="#categories" aria-current="page">
                All
            </a>
        </li>
        <li>
            <a className="dk-tab" href="#categories">
                Books
            </a>
        </li>
    </ul>
</nav>`,
                draw: (_kit, id) => (
                    <nav aria-label="Categories" id={id('categories')}>
                        <ul className="dk-tabs" role="list">
                            <li>
                                <a
                                    className="dk-tab"
                                    href={`#${id('categories')}`}
                                    aria-current="page"
                                >
                                    All
                                </a>
                            </li>
                            <li>
                                <a className="dk-tab" href={`#${id('categories')}`}>
                                    Books
                                </a>
                            </li>
                        </ul>
                    </nav>
                ),
            },
            {
                name: 'Toggles in a row, one on',
                attribute: 'aria-pressed="true"',
                react: `<div className="dk-tabs" role="group" aria-label="Show">
    <button type="button" className="dk-tab" aria-pressed="true">
        Open
    </button>
    <button type="button" className="dk-tab" aria-pressed="false">
        Closed
    </button>
</div>`,
                draw: () => (
                    <div className="dk-tabs" role="group" aria-label="Show">
                        <button type="button" className="dk-tab" aria-pressed="true">
                            Open
                        </button>
                        <button type="button" className="dk-tab" aria-pressed="false">
                            Closed
                        </button>
                    </div>
                ),
            },
        ],
    },
    {
        name: 'Eyebrows',
        lead: 'An eyebrow is a small label in caps over a heading, such as a list’s name, or in the words as written where their case matters, such as a version. It is text, not a heading, so it adds nothing to the page’s outline.',
        laidOut: true,
        states: [
            {
                name: 'A caps label over a heading',
                attribute: 'class="dk-eyebrow"',
                react: `<>
    <p className="dk-eyebrow">Signed in as a guest</p>
    <h4>Your basket</h4>
</>`,
                draw: () => (
                    <>
                        <p className="dk-eyebrow">Signed in as a guest</p>
                        <h4>Your basket</h4>
                    </>
                ),
            },
            {
                name: 'A label that keeps its words as written, such as a version',
                attribute: 'class="dk-eyebrow dk-eyebrow-as-written"',
                react: `<>
    <p className="dk-eyebrow dk-eyebrow-as-written">Version 2.4.0</p>
    <h4>What changed</h4>
</>`,
                draw: () => (
                    <>
                        <p className="dk-eyebrow dk-eyebrow-as-written">Version 2.4.0</p>
                        <h4>What changed</h4>
                    </>
                ),
            },
        ],
    },
];
