/*
 * How the controls find a piece's parts: the root a node lives in, the element an id names there or
 * in a root around it, the ids an attribute names and the field a control stands for, whether an
 * element is drawn and whether a control is off or takes focus, the DOM's own properties read
 * through their getters, which a page's named elements never answer for, and the words that name a
 * field, shared by the parts of the controls and the kit's words for a failure. No entry of the
 * package exports this module, so a page never reaches it.
 */

/**
 * What a window gives by the name given, the document it shows or the frame that shows it, where
 * the window is of the page's own origin, else null, read in a try, since Firefox throws on a window
 * of another origin that a document its frame has left still gives. A frame is read only once the
 * document of the window's parent can be, which throws in a try where it cannot, since WebKit
 * reports a page error on reading the frame of a window whose parent is of another origin, though
 * it gives null there as the HTML standard does.
 */
export const readIn = <Name extends 'document' | 'frameElement'>(
    win: Window | null | undefined,
    name: Name
): Window[Name] | null => {
    try {
        return (name === 'document' || win?.parent.document) && win ? win[name] : null;
    } catch {
        return null;
    }
};

/**
 * The frame that shows a document, where the page can reach it, and null for any other node. The
 * node's type and the document's window are read as `own` reads them, since a document answers a
 * name with the element that carries it, and an iframe named `defaultView` answers with its own
 * window, whose frame is that iframe on the same page, so a walk out through frames would never
 * end.
 */
export const frameOf = (node: Node | null | undefined): Element | null =>
    node && nodeTypeOf(node) === 9 ? readIn(viewOf(node as Document), 'frameElement') : null;

/**
 * The root a node lives in: a shadow root where it sits in one, else the document it sits in, the
 * page's or a frame's, or the document itself where a document is given, told apart by node type
 * and host without the page's own `ShadowRoot`, which a frame's is not.
 */
export const rootOf = (node: Node | null | undefined): Document | ShadowRoot => {
    const root = node?.getRootNode();
    return (!!root && nodeTypeOf(root) === 9) || !!hostOf(root)
        ? (root as Document | ShadowRoot)
        : (node?.ownerDocument ?? document);
};

/**
 * The element an id names in the root a node lives in, so a piece inside a shadow root finds its
 * own parts and never an element of the page around it that shares the id.
 */
export const byId = (near: Node | null | undefined, id: string): Element | null =>
    rootOf(near).getElementById(id);

/**
 * The element an id names in the root a node lives in, else in each root around it, out through
 * the hosts to the document the node sits in, so a focus request asked from a widget's shadow root
 * finds the widget's own element first and one of the page around it after. An element found in a
 * root that left the page with its host is passed over, so the walk goes on out to the page's own.
 * The walk ends at the root that is no shadow root, told by its node type.
 */
export const byIdOutward = (near: Node | null | undefined, id: string): Element | null => {
    for (let root = rootOf(near); ; root = rootOf(hostOf(root))) {
        const found = root.getElementById(id);
        if ((found && isConnectedOf(found)) || root.nodeType !== 11) return found;
    }
};

export const CHOICE = 'input[type="checkbox"], input[type="radio"]';

/** The ids an element's attribute names, in order. */
export const idsOf = (element: Element, attribute: string): string[] =>
    (element.getAttribute(attribute) ?? '').split(/\s+/).filter(Boolean);

/**
 * Whether a fieldset holds one set of choices, as the kit's set of choices draws it or a page
 * writes one, rather than a section of a form with a choice standing alone in it.
 */
const holdsOneSet = (fieldset: Element): boolean => {
    if (fieldset.matches('.dk-choice-field')) return true;
    const controls = [...fieldset.querySelectorAll('input, select, textarea')];
    const choices = controls.filter((control) => control.matches(CHOICE));
    // Choices alone, whatever their names, or a group of one name with a field beside it, as an
    // Other box, while a section of fields with a box alone among them is no set.
    return (
        choices.length === controls.length ||
        (choices.length > 1 && new Set(choices.map((one) => one.getAttribute('name'))).size === 1)
    );
};

/**
 * A checkbox field: a field holding its one box's label, in a list of choices or straight in it,
 * which is no fieldset and no set of choices, since a set a page writes by hand may put its
 * choices' labels straight in its fieldset.
 */
const CHECKBOX_FIELD = '.dk-field:not(fieldset, .dk-choice-field)';

/**
 * The field a control stands for: a set's fieldset where the control is one of its choices, so a
 * set counts once, else the control itself, a box that stands alone in a section among them. A
 * checkbox field, a field holding its one box's label in a list of choices, or the label itself as
 * design-kit wrote it before, that is no set, is its own field wherever it stands, so a page's
 * section of settings never takes its boxes for one set.
 */
export const fieldOf = (marked: Element): Element => {
    if (!marked.matches(CHOICE)) return marked;
    const choice = marked.closest('.dk-choice');
    const label = choice && parentElementOf(choice);
    const holder = label?.matches('.dk-choices') ? parentElementOf(label) : label;
    if (holder?.matches(CHECKBOX_FIELD)) return marked;
    const set = marked.closest('fieldset');
    return set && holdsOneSet(set) ? set : marked;
};

/**
 * Whether a node or an event's target is an element, of the page's own window or of a frame's,
 * which an element of a frame the page drives is, so a check by the page's own `Element` would
 * refuse it.
 */
export const isElement = (node: unknown): node is Element =>
    (node as Partial<Node> | null | undefined)?.nodeType === 1;

/** Whether a node is an HTML element, of the page's own window or of a frame's, as `isElement`. */
export const isHtml = (node: unknown): node is HTMLElement =>
    isElement(node) && node.namespaceURI === 'http://www.w3.org/1999/xhtml';

/** Whether a node is a control a form checks, an input, a select or a text area, of any window. */
export const isChecked = (
    node: unknown
): node is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement =>
    isHtml(node) && ['input', 'select', 'textarea'].includes(node.localName);

/** Whether a control is marked off, kept in the tab order to say why rather than to act. */
export const isOff = (control: Element | undefined): boolean =>
    control?.getAttribute('aria-disabled') === 'true';

/**
 * Whether an element is drawn, by the browser's own check, or where `Element`'s prototype has none,
 * as under jsdom in a page's unit tests, by what needs no layout: the element on the page,
 * `display: none` on it or around it, as `hidden`, a closed dialog, React's hidden Activity and,
 * under a jsdom whose sheet hides one, a closed popover give it, `display: contents` on the element
 * itself, which gives it no box while its children still draw, `content-visibility: hidden` around
 * it, as `hidden="until-found"` gives it, a closed details around it past its summary, a host's
 * child no slot takes, and, where asked, its own `visibility`. The walk goes out through the slot
 * that draws an element and a shadow root's host. The method is read from `Element`'s prototype, so
 * a form's control named for it never answers, and a test that takes it from the prototype reads as
 * jsdom does. Styles are read through the element's own window, so an element of a frame reads its
 * own, and the element's own style is read once a call. A document with no window draws nothing, so
 * its elements read as out of sight, as an element off the page does. What is read off an element
 * or its document is read as `own` reads it, so a form's named controls or a document's named
 * elements never answer.
 */
export const isDrawn = (element: Element, visibilityProperty = false): boolean => {
    const check = checkOf(element);
    if (check) return check.call(element, { visibilityProperty });
    const view = viewOf(ownerDocumentOf(element));
    if (!isConnectedOf(element) || !view) return false;
    const style = view.getComputedStyle(element);
    if (style.display === 'contents') return false;
    for (let at: Element | null = element; at; at = outFrom(at))
        if (hides(at, at !== element, at === element ? style : view.getComputedStyle(at)))
            return false;
    return !visibilityProperty || style.visibility === 'visible';
};

/**
 * Whether an element on a walk out from one asked about keeps it from being drawn, with no layout:
 * by its display, by its `content-visibility` where it holds the one asked about, as a closed
 * details' content past its first summary, as a host's child no slot takes, or as a slot's own
 * content where something is slotted into it. A host's shadow root is read only where it is open.
 */
const hides = (at: Element, holding: boolean, style: CSSStyleDeclaration | undefined): boolean => {
    const parent = parentOf(at) as Element | null;
    return (
        style?.display === 'none' ||
        (holding && style?.contentVisibility === 'hidden') ||
        matchesOf(at, 'details:not([open]) > :not(summary:first-of-type)') ||
        (parent?.nodeType === 1 &&
            (shadowOf(parent)
                ? !slotOf(at)
                : matchesOf(parent, 'slot') &&
                  (parent as HTMLSlotElement).assignedNodes().length > 0))
    );
};

/**
 * The properties of the DOM's own that `own` reads, by the interface whose prototype the getter is
 * read from, so a name outside them, or one under an interface that does not have it, fails the
 * type check.
 */
type Guarded = {
    Node: 'nodeType' | 'isConnected' | 'parentNode' | 'parentElement';
    Element:
        | 'ownerDocument'
        | 'assignedSlot'
        | 'shadowRoot'
        | 'nextElementSibling'
        | 'matches'
        | 'checkVisibility';
    Document: 'defaultView';
};

/** The interfaces of the DOM's own that a property is read through. */
type Dom = keyof Guarded;

/** A node of the interface named, as the page's own types have it. */
type DomNode<D extends Dom> = (typeof globalThis)[D]['prototype'];

/**
 * The prototype of the DOM's own that a property is read through, or none where there is no DOM, as
 * in plain Node, where a node is read as it is. It is read at each call, not as the module loads,
 * since the kit's modules also load where there is no DOM, as React renders on a server.
 */
const domOf = (dom: Dom): object | undefined =>
    (globalThis as Partial<Record<Dom, { prototype: object }>>)[dom]?.prototype;

/**
 * Reads a property of the DOM's own through the getter on the prototype of the interface named, so
 * a form's control named for it, which the form gives in place of its own property, or an element a
 * document names so, never answers for it. The getter takes a node of a frame of the page's origin
 * as well as the page's own.
 */
export const own =
    <D extends Dom, Name extends Guarded[D] & keyof DomNode<D>>(dom: D, name: Name) =>
    (node: Node): DomNode<D>[Name] =>
        Reflect.get(domOf(dom) ?? node, name, node);

/** A node's type, read as `own` reads it. */
export const nodeTypeOf = own('Node', 'nodeType');

/** The document a node belongs to, read as `own` reads it. */
const ownerDocumentOf = own('Element', 'ownerDocument');

/** Whether a node is on its document's page, read as `own` reads it. */
const isConnectedOf = own('Node', 'isConnected');

/** The window a document shows in, read as `own` reads it. */
const defaultViewOf = own('Document', 'defaultView');

/**
 * The window a document shows in, or null for anything else the DOM's getter refuses, as the
 * control or the list of controls a form gives for its `ownerDocument`, where a plain read of
 * `defaultView` would give nothing rather than throw.
 */
export const viewOf = (doc: Node): ReturnType<typeof defaultViewOf> => {
    try {
        return defaultViewOf(doc);
    } catch {
        return null;
    }
};

/** A node's parent, read as `own` reads it. */
export const parentOf = own('Node', 'parentNode');

/** A node's parent element, read as `own` reads it. */
export const parentElementOf: (node: Node) => Element | null = own('Node', 'parentElement');

/** The slot an element is drawn in, read as `own` reads it. */
export const slotOf = own('Element', 'assignedSlot');

/** The open shadow root an element hosts, read as `own` reads it. */
export const shadowOf = own('Element', 'shadowRoot');

/** The element after an element among its parent's children, read as `own` reads it. */
export const nextElementOf = own('Element', 'nextElementSibling');

/** The browser's own check of whether an element is drawn, or none where it has none, as jsdom. */
const checkOf = own('Element', 'checkVisibility') as (
    node: Node
) => Element['checkVisibility'] | undefined;

/** The DOM's own `matches`, read as `own` reads a property. */
const matchesFrom = own('Element', 'matches');

/** Whether an element matches a selector, by the DOM's own method, as `own` reads a property. */
export const matchesOf = (element: Element, selector: string): boolean =>
    matchesFrom(element).call(element, selector);

/**
 * The host of a shadow root, read from a node of type 11 alone, so a document, which an element
 * named host answers for, and a plain fragment, which has no host, give null.
 */
export const hostOf = ((node: Node | null | undefined): Element | null => {
    if (!node || nodeTypeOf(node) !== 11) return null;
    // eslint-disable-next-line no-restricted-properties -- the one read of a host, from type 11
    return (node as Partial<ShadowRoot>).host ?? null;
}) as {
    (root: ShadowRoot): Element;
    (node: Node | null | undefined): Element | null;
};

/** The next element out from one as it is drawn: the slot that draws it, its parent or a host. */
export const outFrom = (at: Element): Element | null =>
    slotOf(at) ?? parentElementOf(at) ?? hostOf(parentOf(at));

/** Whether a control can take focus: enabled, not inert, and in sight. */
export const takesFocus = (control: Element): control is HTMLElement =>
    isHtml(control) &&
    !control.matches(':disabled') &&
    !control.closest('[inert]') &&
    isDrawn(control);

/**
 * The words of the shown elements an element's attribute names by id, in order, as a screen reader
 * reads them, such as its description, or only those of the parts a check keeps.
 */
export const namedText = (
    element: Element,
    attribute: string,
    wanted: (part: HTMLElement) => boolean = () => true
): string =>
    idsOf(element, attribute)
        .map((id) => byId(element, id))
        .filter((part): part is HTMLElement => isHtml(part) && !part.hidden && wanted(part))
        .map((part) => part.textContent.trim())
        .join(' ');

/**
 * An element's words without those it hides from a screen reader, such as a required mark, or those
 * inside a control it holds, such as the options of a select a label wraps.
 */
const shownText = (element: Element | null | undefined): string | undefined => {
    if (!element) return undefined;
    const copy = element.cloneNode(true) as Element;
    for (const left of copy.querySelectorAll(
        '[aria-hidden="true"], select, textarea, button, datalist'
    ))
        left.remove();
    return copy.textContent;
};

/**
 * A field's name, from its set's legend or its control's label, to say before an error, without
 * the words the legend or label hides from a screen reader or those of a control inside it.
 */
export const fieldName = (field: Element): string => {
    const named =
        shownText(field.querySelector(':scope > legend')) ??
        (isChecked(field) ? shownText(field.labels?.[0]) : null) ??
        field.getAttribute('aria-label') ??
        '';
    return named.replace(/\s+/g, ' ').trim();
};

/**
 * What a press can land on that takes focus, so a press inside a button finds the button, with
 * `*|href` matching an SVG link's `xlink:href` too.
 */
export const FOCUSABLE = 'a[*|href], button, input, select, textarea, summary, [tabindex]';

/**
 * Where a node is drawn: the slot it is assigned to, its parent, the host of the shadow root it sits
 * at the top of, a closed one included, or for a document's root element the frame that shows it,
 * where the page can reach that frame.
 */
const drawnParent = (node: Node): Node | null => {
    const slot = nodeTypeOf(node) === 1 ? slotOf(node) : null;
    if (slot) return slot;
    const parent = parentOf(node);
    const type = parent && nodeTypeOf(parent);
    if (type === 11) return hostOf(parent);
    if (type === 9) return frameOf(parent);
    return parent;
};

/** The node and each node it is drawn in, out to the page, the page's first. */
const drawnPath = (node: Node): Node[] => {
    const path: Node[] = [];
    for (let at: Node | null = node; at; at = drawnParent(at)) path.unshift(at);
    return path;
};

/**
 * Whether one node comes before another as the page draws them, through slots, shadow roots and
 * frames of the page's origin, compared where the two are first drawn apart: a node before what is
 * drawn inside it, what a shadow root holds before a host's children no slot draws, and otherwise
 * by their order in the tree they share, since the browser orders nodes of different trees as it
 * chooses.
 */
export const drawnBefore = (one: Node, other: Node): boolean => {
    const mine = drawnPath(one);
    const theirs = drawnPath(other);
    if (mine[0] !== theirs[0]) return false;
    let at = 0;
    while (at < mine.length && at < theirs.length && mine[at] === theirs[at]) at += 1;
    const a = mine[at];
    const b = theirs[at];
    if (!a) return b !== undefined;
    if (!b) return false;
    const inA = a.getRootNode();
    const inB = b.getRootNode();
    if (inA !== inB) return hostOf(inA) === mine[at - 1];
    return !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
};
