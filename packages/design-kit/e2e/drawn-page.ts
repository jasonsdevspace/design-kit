import { isDrawn } from '../src/find.js';

/*
 * The page drawn.spec.ts compares `isDrawn` in, from the source rather than the package, so the
 * package exports nothing more for it. Each case writes one markup of drawn.test.ts into the page,
 * with any step the test takes after it, and gives any element it took from the page, so the page
 * reads every element of each markup as the jsdom tests do, here with the browser's own check and
 * then with it taken away.
 */

/**
 * Writes a case's markup into the body and gives the elements to read besides the body's own, one
 * it took from the page, the root, or one of a document with no window.
 */
type Case = (body: HTMLElement) => readonly Element[];

/** Writes the markup given into the body, with no step after it. */
const markup =
    (html: string): Case =>
    (body) => {
        body.innerHTML = html;
        return [];
    };

/** The element the id names in the root given. */
const byId = (root: Document | ShadowRoot, id: string): HTMLElement => {
    const element = root.getElementById(id);
    if (!element) throw new Error(`no element ${id}`);
    return element;
};

/** A host of an open shadow root holding the markup given, after the host's own children given. */
const hosting = (inner: string, children = ''): { host: HTMLElement; root: ShadowRoot } => {
    document.body.innerHTML = `<div id="host">${children}</div>`;
    const host = byId(document, 'host');
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = inner;
    return { host, root };
};

/** A form whose controls are named for what a walk reads, in a section of the page's main. */
const NAMED_FORM =
    '<main><section><form id="form">' +
    [
        'shadowRoot',
        'assignedSlot',
        'parentElement',
        'parentNode',
        'matches',
        'ownerDocument',
        'isConnected',
    ]
        .map((name) => `<input name="${name}" aria-label="${name}">`)
        .join('') +
    '<button id="first">Save</button><button id="second">Undo</button></form></section></main>';

const DETAILS =
    '<details><summary id="summary">More</summary><p><a id="in" href="#">Go</a></p></details>';

const POPOVER = '<div id="list" popover><button id="in">Save</button></div>';

const CASES: Readonly<Record<string, Case>> = {
    'a hidden part': markup('<div hidden><button id="in">Save</button></div>'),
    'a closed dialog': markup('<dialog><button id="in">Save</button></dialog>'),
    'an open dialog': markup('<dialog open><button id="in">Save</button></dialog>'),
    'display none, as a hidden Activity gives it': markup(
        '<div style="display: none !important"><p><a id="in" href="#">Go</a></p></div>'
    ),
    'a shadow root whose host is displayed': () => {
        hosting('<p><button id="in">Save</button></p>');
        return [];
    },
    'a shadow root whose host is not displayed': () => {
        hosting('<p><button id="in">Save</button></p>').host.style.display = 'none';
        return [];
    },
    'a closed details': markup(DETAILS),
    'an open details': markup(DETAILS.replace('<details>', '<details open>')),
    'a closed details with a second summary': markup(
        '<details><summary id="first">More</summary><summary id="second">Again</summary></details>'
    ),
    "a slot's own content with nothing slotted": () => {
        hosting('<slot><button id="fallback">Default</button></slot>');
        return [];
    },
    "a slot's own content with something slotted": () => {
        hosting('<slot><button id="fallback">Default</button></slot>').host.append(
            document.createElement('p')
        );
        return [];
    },
    'visibility hidden around an element': markup(
        '<div style="visibility: hidden"><button id="in">Save</button></div>'
    ),
    'a paragraph': markup('<p id="in">Words</p>'),
    'an element in a paragraph in a part': markup(
        '<div><p><button id="in">Save</button></p></div>'
    ),
    'an element taken from the page': (body) => {
        body.innerHTML = '<p><button id="in">Save</button></p>';
        const taken = byId(document, 'in');
        taken.remove();
        return [taken];
    },
    'a part hidden until found': markup(
        '<div id="part" hidden="until-found"><p><a id="in" href="#">Go</a></p></div>'
    ),
    'slotted content and content no slot takes': () => {
        hosting(
            '<div id="wrap"><slot></slot></div>',
            '<button id="slotted">Save</button><button id="loose" slot="none">Skip</button>'
        );
        return [];
    },
    'slotted content in a slot that is not displayed': () => {
        byId(
            hosting(
                '<div id="wrap"><slot></slot></div>',
                '<button id="slotted">Save</button><button id="loose" slot="none">Skip</button>'
            ).root,
            'wrap'
        ).style.display = 'none';
        return [];
    },
    'a page whose form is named host': markup(
        '<form name="host"></form><p><button id="in">Save</button></p>'
    ),
    'a page whose image is named defaultView': markup(
        '<img name="defaultView" alt=""><p><button id="in">Save</button></p>'
    ),
    'a form whose controls are named for what the walk climbs by': markup(NAMED_FORM),
    'a hidden section holding that form': (body) => {
        body.innerHTML = NAMED_FORM;
        (body.querySelector('section') as HTMLElement).hidden = true;
        return [];
    },
    'a part focus is kept in': markup(
        '<h2 id="heading" tabindex="-1">Filters</h2><div id="part"><button id="blue">Blue</button></div>'
    ),
    'a hidden part focus is kept in': (body) => {
        body.innerHTML =
            '<h2 id="heading" tabindex="-1">Filters</h2><div id="part" hidden><button id="blue">Blue</button></div>';
        return [];
    },
    'a toolbar of cells': markup(
        '<div class="dk-button-grid" role="group" aria-label="Score">' +
            ['1', '2', '3']
                .map((label) => `<button class="dk-button" type="button">${label}</button>`)
                .join('') +
            '</div>'
    ),
    'display contents on an element': markup(
        '<div id="part" style="display: contents"><p id="words">Words <button id="in">Save</button></p></div>'
    ),
    'a closed popover': markup(POPOVER),
    'the root with display contents': (body) => {
        body.innerHTML =
            '<style>html { display: contents }</style><p><button id="in">Save</button></p>';
        return [document.documentElement];
    },
    'a document with no window': () => {
        const doc = document.implementation.createHTMLDocument();
        doc.body.innerHTML = '<p><button id="in">Save</button></p>';
        return [...doc.querySelectorAll('*')];
    },
    "a closed popover a page's sheet draws": markup(
        `<style>[popover] { display: block }</style>${POPOVER}`
    ),
};

/** Every element of the root given and of each open shadow root inside it, in tree order. */
const everyElement = (root: ParentNode): Element[] =>
    [...root.querySelectorAll('*')].flatMap((element) => [
        element,
        ...(element.shadowRoot ? everyElement(element.shadowRoot) : []),
    ]);

/** An element's name in a report, by its id, or its tag and its place among the case's elements. */
const nameOf = (element: Element, place: number): string =>
    element.id ? `#${element.id}` : `${element.localName}[${String(place)}]`;

/** What the browser's check and `isDrawn` with no check answer for an element, asked each way. */
export type Answer = {
    readonly element: string;
    readonly visibilityProperty: boolean;
    readonly browser: boolean;
    readonly fallback: boolean;
};

/**
 * Writes each case into the page, records `checkVisibility` for each of its elements, with and
 * without `visibilityProperty`, then takes the method away, asks `isDrawn` of each and puts the
 * method back, giving every answer by case. Markup the page gives as well, such as a React piece
 * drawn to a string, is written as a case of its own.
 */
const compare = (extra: Readonly<Record<string, string>>): Record<string, Answer[]> => {
    const proto = Element.prototype as Partial<Element>;
    const check = Object.getOwnPropertyDescriptor(proto, 'checkVisibility');
    if (!check) throw new Error('the browser should have checkVisibility');
    const cases = {
        ...CASES,
        ...Object.fromEntries(Object.entries(extra).map(([piece, html]) => [piece, markup(html)])),
    };
    const answers: Record<string, Answer[]> = {};
    for (const [name, write] of Object.entries(cases)) {
        const taken = write(document.body);
        const elements = [...everyElement(document.body), ...taken];
        const asked = elements.flatMap((element) =>
            [false, true].map((visibilityProperty) => ({
                element,
                visibilityProperty,
                browser: element.checkVisibility({ visibilityProperty }),
            }))
        );
        delete proto.checkVisibility;
        try {
            answers[name] = asked.map(({ element, visibilityProperty, browser }) => {
                if ('checkVisibility' in element) throw new Error('the method should be gone');
                return {
                    element: nameOf(element, elements.indexOf(element)),
                    visibilityProperty,
                    browser,
                    fallback: isDrawn(element, visibilityProperty),
                };
            });
        } finally {
            Object.defineProperty(proto, 'checkVisibility', check);
        }
        document.body.innerHTML = '';
    }
    return answers;
};

Object.assign(window, { drawn: { compare } });
