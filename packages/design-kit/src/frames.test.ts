import { afterEach, describe, expect, it, vi } from 'vitest';

import { seen } from './focus.js';

/*
 * Focus read and frames heard through a frame of another origin, on fake windows, since Node has
 * none. A window of another origin throws as its document is read, as a browser's does, and counts
 * each read, so a test knows how many windows the kit visited and how often the page was searched.
 */

/** Reads of the documents of the windows of another origin a test builds, each one a visit. */
let visits = 0;

/** A fake window, with the parent a browser gives it. */
type FakeWindow = Window & { parent: Window };

/** Gives each window given the parent given, as a browser does. */
const adopt = (parent: object, children: Window[]): void => {
    for (const child of children) (child as FakeWindow).parent = parent as Window;
};

/** A window of another origin holding the windows given. */
const foreign = (children: Window[]): Window => {
    const win = {
        ...children,
        length: children.length,
        get document(): Document {
            visits += 1;
            throw new DOMException('Blocked a frame of another origin', 'SecurityError');
        },
    };
    adopt(win, children);
    return win as unknown as Window;
};

/** Windows of another origin nested to the depth given, each holding the number given. */
const nested = (width: number, depth: number): Window[] =>
    depth === 0 ? [] : Array.from({ length: width }, () => foreign(nested(width, depth - 1)));

/** The documents of the page's origin the kit has heard, by the listeners added to them. */
const heardDocs = new Set<object>();

/** How many times the kit has asked a document of the page's origin whether it has focus. */
let asks = 0;

/** A fake document of the page's origin, with the listeners the kit adds to it. */
type FakeDocument = {
    focus: boolean;
    activeElement: object | null;
    defaultView: Window;
    listeners: Map<string, (event: object) => void>;
    hasFocus: () => boolean;
};

/** The document a window of the page's origin a test builds shows. */
const docOf = (win: Window): FakeDocument => win.document as unknown as FakeDocument;

/**
 * A window of the page's origin holding the windows given, whose document has focus on the frame
 * showing its first window, or on a control where it holds none, unless it is told it has no focus.
 */
const own = (children: Window[] = [], focus = true): Window => {
    const listeners = new Map<string, (event: object) => void>();
    const win = {
        ...children,
        length: children.length,
        listeners,
        addEventListener: (type: string, listener: (event: object) => void) =>
            listeners.set(type, listener),
        document: {},
    };
    adopt(win, children);
    return showNext(win as unknown as Window, focus);
};

/**
 * Gives a window of the page's origin a document of its own, as its first page or its next one,
 * with focus on the frame showing its first window, or on a control where it holds none.
 */
const showNext = (win: Window, focus = true): Window => {
    const doc: FakeDocument = {
        focus,
        activeElement: null,
        defaultView: win,
        listeners: new Map(),
        hasFocus: () => {
            asks += 1;
            return doc.focus;
        },
    };
    doc.activeElement = { contentWindow: win[0], ownerDocument: doc };
    if (!win[0]) doc.activeElement = { ownerDocument: doc };
    (doc as unknown as { addEventListener: unknown }).addEventListener = (
        type: string,
        listener: (event: object) => void
    ) => {
        heardDocs.add(doc);
        doc.listeners.set(type, listener);
    };
    (win as unknown as { document: unknown }).document = doc;
    return win;
};

/** Adds a window to the windows a window holds, as a page adds a frame. */
const addFrame = (parent: Window, child: Window): void => {
    const holder = parent as unknown as Record<number, Window> & { length: number };
    holder[holder.length] = child;
    holder.length += 1;
    adopt(parent, [child]);
};

/** A chain of windows of another origin the depth given, ending in the window given. */
const chain = (depth: number, end: Window): Window =>
    depth === 0 ? end : foreign([chain(depth - 1, end)]);

/**
 * A frame of another origin holding windows of another origin to the number given, then a window of
 * the page's origin holding the next such frame, for the number of crossings given, with each
 * window of the page's origin found in the list given, from the top down.
 */
const crossings = (count: number, beside: number, owns: Window[] = []): Window => {
    const inner = own(count === 1 ? [] : [crossings(count - 1, beside, owns)]);
    owns.unshift(inner);
    return foreign([...nested(beside, 1), inner]);
};

/**
 * Loads the state module afresh into a fake page whose window holds the windows given, as it loads
 * in a browser, with the listeners it adds to the page's window.
 */
const load = async (children: Window[]) => {
    const listeners = new Map<string, (event: object) => void>();
    const win = {
        ...children,
        length: children.length,
        document: {},
        parent: {},
        addEventListener: (type: string, listener: (event: object) => void) =>
            listeners.set(type, listener),
    };
    win.parent = win;
    const doc = {
        activeElement: null as unknown,
        defaultView: win,
        hasFocus: () => true,
        addEventListener: () => undefined,
    };
    win.document = doc;
    adopt(win, children);
    vi.stubGlobal('window', win);
    vi.stubGlobal('document', doc);
    vi.resetModules();
    heardDocs.clear();
    visits = 0;
    const state = await import('./state.js');
    return { state, win, doc, listeners };
};

/**
 * Loads a page holding the window given and puts focus on the frame that shows it, then reads
 * focus from the page down, counting the visits of that read alone.
 */
const readThrough = async (win: Window): Promise<unknown> => {
    const { state, doc } = await load([win]);
    const frame = { contentWindow: win, ownerDocument: doc };
    doc.activeElement = frame;
    visits = 0;
    asks = 0;
    const read: unknown = state.deepActive();
    return read === frame ? 'the frame' : read;
};

/** Puts focus on the control in the window of the page's origin given, through each frame above. */
const focusOn = (target: Window, owns: Window[]): object => {
    for (const win of owns) docOf(win).focus = false;
    const control = { ownerDocument: docOf(target) };
    docOf(target).activeElement = control;
    docOf(target).focus = true;
    let child = target;
    for (let win = (target as FakeWindow).parent; ; win = (win as FakeWindow).parent) {
        if (owns.includes(win)) {
            docOf(win).focus = true;
            docOf(win).activeElement = { contentWindow: child, ownerDocument: docOf(win) };
        }
        if ((win as FakeWindow).parent === win) break;
        child = win;
    }
    return control;
};

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('focus read through a frame of another origin', () => {
    it('visits only the frame it enters and asks at most the limit of documents', async () => {
        const windows = Array.from({ length: 64 }, () => own([], false));
        docOf(windows[40] as Window).focus = true;
        expect(await readThrough(foreign(windows))).toBe(
            docOf(windows[40] as Window).activeElement
        );
        expect(visits).toBe(1);
        expect(asks).toBeLessThanOrEqual(64);
    });

    it('walks the frame again within its limit where nothing listed has focus', async () => {
        // Over a thousand windows, none of the page's origin.
        expect(await readThrough(foreign(nested(3, 6)))).toBe('the frame');
        // The frame's own window, then the windows under it up to the limit.
        expect(visits).toBe(1 + 64);
    });

    it('walks the frame no more while the page itself has no focus', async () => {
        const embed = foreign(nested(3, 6));
        const { state, doc } = await load([embed]);
        const frame = { contentWindow: embed, ownerDocument: doc };
        doc.activeElement = frame;
        doc.hasFocus = () => false;
        visits = 0;
        expect(state.deepActive()).toBe(frame);
        expect(visits).toBe(1);
    });

    it('goes no deeper than its limit in a chain of frames', async () => {
        expect(await readThrough(chain(20, foreign([])))).toBe('the frame');
        expect(visits).toBe(1 + 8);
    });

    it('reads a frame of the page origin made since the last walk', async () => {
        const embed = foreign([]);
        const { state, doc } = await load([embed]);
        const made = own();
        addFrame(embed, made);
        doc.activeElement = { contentWindow: embed, ownerDocument: doc };
        expect(state.deepActive()).toBe(docOf(made).activeElement);
    });

    it('still finds a frame of the page origin at the deepest level it reaches', async () => {
        const deepest = own();
        expect(await readThrough(chain(8, deepest))).toBe(docOf(deepest).activeElement);
        expect(await readThrough(chain(9, own()))).toBe('the frame');
    });

    it('reads each level before the next, so a heavy first frame hides no later one', async () => {
        const later = own();
        // The first frame holds well over the limit of windows beneath it.
        const read = await readThrough(foreign([foreign(nested(2, 6)), later]));
        expect(read).toBe(docOf(later).activeElement);
    });

    it('visits nothing inside a frame of the page origin that has no focus', async () => {
        const target = own();
        const unfocused = own(nested(60, 1), false);
        const read = await readThrough(foreign([unfocused, chain(2, target)]));
        expect(read).toBe(docOf(target).activeElement);
        expect(visits).toBe(1);
        expect(asks).toBeLessThanOrEqual(64);
    });

    it('holds its limits over the whole embed, through frames of the page origin', async () => {
        // Each crossing visits windows of another origin beside a frame of the page's, which holds
        // the next crossing a level down.
        for (const [count, beside, found] of [
            [2, 30, true],
            [3, 30, false],
            [4, 0, true],
            [5, 0, false],
        ] as const) {
            const owns: Window[] = [];
            const read = await readThrough(crossings(count, beside, owns));
            const deepest = owns.at(-1) as Window;
            expect(read === docOf(deepest).activeElement).toBe(found);
        }
    });
});

describe('the frames heard through a frame of another origin', () => {
    it('visits no more than the limit of windows inside it', async () => {
        await load([foreign(nested(3, 6))]);
        // The frame's own window, then the windows under it up to the limit.
        expect(visits).toBe(1 + 64);
    });

    it('gives each frame of another origin the page holds limits of its own', async () => {
        const inner = own();
        // The first embed holds well over the limit of windows, the second one frame of the page's.
        await load([foreign(nested(3, 6)), foreign([inner])]);
        expect(heardDocs.has(inner.document)).toBe(true);
        // Each embed's own window, then the windows under each, the first up to the limit.
        expect(visits).toBe(1 + 64 + 1);
    });

    it('visits no more than the limit of windows as a frame loads deep inside it', async () => {
        const loaded = own();
        const deep = own([foreign([loaded])]);
        await load([foreign([deep, ...nested(3, 6)])]);
        // The frame's next page, whose listeners are not yet added.
        heardDocs.delete(loaded.document);
        visits = 0;
        docOf(deep).listeners.get('load')?.({
            type: 'load',
            currentTarget: deep.document,
            target: { contentWindow: deep[0] },
        });
        // The loading frame's own window, then the embed walked again up to the limit, of whose 64
        // windows two are of the page's origin and cost no error.
        expect(visits).toBe(1 + 62);
        expect(heardDocs.has(loaded.document)).toBe(true);
    });

    it('hears an open root through an event with no current target', async () => {
        const { state } = await load([]);
        const event = { currentTarget: null, composedPath: () => [] };
        expect(() => state.hearOpen(event as unknown as Event)).not.toThrow();
    });

    it('hears a frame loading whose window has left the window tree', async () => {
        const holder = own();
        await load([foreign([holder])]);
        const gone = foreign([]);
        Object.assign(gone, { parent: null });
        expect(() =>
            docOf(holder).listeners.get('load')?.({
                type: 'load',
                currentTarget: holder.document,
                target: { contentWindow: gone },
            })
        ).not.toThrow();
    });

    it('walks the embed of a next page again without climbing to it', async () => {
        const frame = own();
        const between = foreign([frame]);
        await load([foreign([between])]);
        visits = 0;
        (frame as unknown as { listeners: Map<string, (event: object) => void> }).listeners.get(
            'pagehide'
        )?.({ currentTarget: frame });
        showNext(frame);
        await new Promise((resolve) => setTimeout(resolve));
        expect(heardDocs.has(frame.document)).toBe(true);
        // The embed walked again, whose one window of another origin is the frame between.
        expect(visits).toBe(1);
    });

    it('hears the next page of a frame inside it', async () => {
        const frame = own();
        await load([foreign([frame])]);
        const going = frame.document;
        (frame as unknown as { listeners: Map<string, (event: object) => void> }).listeners.get(
            'pagehide'
        )?.({ currentTarget: frame });
        showNext(frame);
        await new Promise((resolve) => setTimeout(resolve));
        expect(frame.document).not.toBe(going);
        expect(heardDocs.has(frame.document)).toBe(true);
    });

    it('hears again a document inside it written anew', async () => {
        const written = own();
        const holder = own([written]);
        await load([foreign([holder])]);
        // Writing a document anew takes its listeners away, and its frame's load follows.
        heardDocs.delete(written.document);
        docOf(written).listeners.clear();
        docOf(holder).listeners.get('load')?.({
            type: 'load',
            currentTarget: holder.document,
            target: { contentWindow: written },
        });
        expect(heardDocs.has(written.document)).toBe(true);
    });

    /**
     * Loads a page holding an embed with a listed frame of the page's origin, whose focus is in a
     * frame inside one of its shadow roots, showing the window given, which no walk of windows
     * reaches, and moves focus there from the page.
     */
    const shadowPage = async (shadowed: Window) => {
        const holder = own();
        const embed = foreign([holder]);
        const page = await load([embed]);
        const host = { ownerDocument: holder.document };
        const frame = {
            contentWindow: shadowed,
            ownerDocument: holder.document,
            getRootNode: () => ({ nodeType: 11, host }),
        };
        Object.assign(shadowed, { parent: holder, frameElement: frame });
        Object.assign(host, { shadowRoot: { activeElement: frame } });
        docOf(holder).activeElement = host;
        page.doc.activeElement = { contentWindow: embed, ownerDocument: page.doc };
        const blur = async () => {
            page.listeners.get('blur')?.({ currentTarget: page.win });
            await new Promise((resolve) => setTimeout(resolve));
        };
        await blur();
        return { ...page, blur };
    };

    it('hears a frame inside a shadow root of a listed document as focus enters it', async () => {
        const shadowed = own();
        const { state } = await shadowPage(shadowed);
        expect(heardDocs.has(shadowed.document)).toBe(true);
        expect(state.deepActive()).toBe(docOf(shadowed).activeElement);
    });

    it('hears and reads the frames inside a frame in a shadow root, through later walks', async () => {
        const inner = own();
        const shadowed = own([inner]);
        const { state, blur } = await shadowPage(shadowed);
        expect(heardDocs.has(inner.document)).toBe(true);
        expect(state.deepActive()).toBe(docOf(inner).activeElement);
        // The embed walked again, as focus moving into it again walks it.
        await blur();
        expect(state.deepActive()).toBe(docOf(inner).activeElement);
    });

    it('stops reading and hearing a frame a later walk no longer reaches', async () => {
        const later = own();
        const holder = own([later]);
        const embed = foreign([holder]);
        const { state, win, doc, listeners } = await load([embed]);
        // Windows of another origin come before the holder, so the next walk's limit ends beside it.
        const leaves = nested(63, 1);
        Object.assign(embed, { ...leaves, 63: holder, length: 64 });
        adopt(embed, leaves);
        state.press.at = 1;
        doc.activeElement = { contentWindow: embed, ownerDocument: doc };
        listeners.get('blur')?.({ currentTarget: win });
        await new Promise((resolve) => setTimeout(resolve));
        expect(state.deepActive()).toBe(docOf(holder).activeElement);
        expect(state.press.at).toBeNull();
        // A press inside the frame past the limit is not heard.
        const control = {
            nodeType: 1,
            closest: (selector: string) => (selector.includes('tablist') ? null : control),
            getAttribute: () => null,
        };
        docOf(later).listeners.get('click')?.({
            type: 'click',
            currentTarget: later.document,
            composedPath: () => [control],
        });
        expect(state.press.at).toBeNull();
        // Nor is one inside a shadow root there, or focus entering an open root there.
        const root = {
            nodeType: 11,
            mode: 'open',
            host: { ownerDocument: later.document },
            ownerDocument: later.document,
            addEventListener: vi.fn(),
        };
        state.heardInRoot({
            type: 'click',
            currentTarget: root,
            composedPath: () => [control, root],
        } as unknown as Event);
        expect(state.press.at).toBeNull();
        docOf(later).listeners.get('focusin')?.({
            type: 'focusin',
            currentTarget: later.document,
            composedPath: () => [control, root],
        });
        expect(root.addEventListener).not.toHaveBeenCalled();
    });

    it('still hears a frame of the page origin inside it', async () => {
        const inner = own();
        await load([chain(3, inner)]);
        expect(heardDocs.has(inner.document)).toBe(true);
    });

    it('holds its limits over a whole embed, through frames of the page origin', async () => {
        const owns: Window[] = [];
        await load([crossings(5, 0, owns)]);
        // Those at the first, third, fifth and seventh levels down.
        expect(owns.map((win) => heardDocs.has(win.document))).toEqual([
            true,
            true,
            true,
            true,
            false,
        ]);
    });

    it('never goes past the limits as frames load and focus moves inside the embed', async () => {
        // Frames of another origin and of the page's alternate, thirty levels down.
        const owns: Window[] = [];
        const embed = crossings(15, 0, owns);
        const { doc, win, listeners } = await load([embed]);
        // Focus on a control in the deepest frame heard, at the seventh level down.
        focusOn(owns[3] as Window, owns);
        doc.activeElement = { contentWindow: embed, ownerDocument: doc };
        for (let round = 0; round < 3; round += 1) {
            for (const inner of owns)
                if (heardDocs.has(inner.document))
                    docOf(inner).listeners.get('load')?.({
                        type: 'load',
                        currentTarget: inner.document,
                        target: { contentWindow: inner[0] },
                    });
            listeners.get('blur')?.({ currentTarget: win });
            await new Promise((resolve) => setTimeout(resolve));
        }
        expect(owns.map((inner) => heardDocs.has(inner.document))).toEqual(
            owns.map((_, index) => index < 4)
        );
    });
});

describe('a frame inside a frame of another origin', () => {
    it('is read with focus in it exactly when it is heard', async () => {
        for (const beside of [0, 10, 30]) {
            const owns: Window[] = [];
            const embed = crossings(8, beside, owns);
            const { state, doc } = await load([embed]);
            doc.activeElement = { contentWindow: embed, ownerDocument: doc };
            const heard = owns.map((inner) => heardDocs.has(inner.document));
            const read = owns.map((inner) => {
                const control = focusOn(inner, owns);
                return state.deepActive() === control;
            });
            expect(read).toEqual(heard);
            // Some are heard and some are past the limits.
            expect(heard).toContain(true);
            expect(heard).toContain(false);
        }
    });
});

describe('following focus into a frame inside a frame of another origin', () => {
    it('reads no frame around it where the document around it is of another origin', async () => {
        const inner = own();
        const embed = foreign([inner]);
        // WebKit throws on reading the frame of a window whose parent is of another origin.
        let reads = 0;
        Object.defineProperty(inner, 'frameElement', {
            get: () => {
                reads += 1;
                throw new DOMException('Blocked a frame of another origin', 'SecurityError');
            },
        });
        const { win, doc, listeners } = await load([embed]);
        doc.activeElement = { contentWindow: embed, ownerDocument: doc };
        listeners.get('blur')?.({ currentTarget: win });
        await new Promise((resolve) => setTimeout(resolve));
        expect(reads).toBe(0);
    });
});

describe('a press as focus enters a frame of another origin', () => {
    /** Makes a press, then moves focus onto a frame the page holds, showing the window given. */
    const enter = async (inside: Window) => {
        const { state, win, doc, listeners } = await load([inside]);
        state.press.at = 1;
        doc.activeElement = { contentWindow: inside, ownerDocument: doc };
        listeners.get('blur')?.({ currentTarget: win });
        await new Promise((resolve) => setTimeout(resolve));
        return state.press.at;
    };

    it('is cleared where the frame holds nothing the page can hear', async () => {
        expect(await enter(foreign([foreign([])]))).toBeNull();
    });

    it('is cleared once as focus enters an embed with nothing listed', async () => {
        const embed = foreign([foreign([])]);
        const { state, win, doc, listeners } = await load([embed]);
        state.press.at = 1;
        doc.activeElement = { contentWindow: embed, ownerDocument: doc };
        const before = state.inputs;
        listeners.get('blur')?.({ currentTarget: win });
        await new Promise((resolve) => setTimeout(resolve));
        expect(state.press.at).toBeNull();
        expect(state.inputs).toBe(before + 1);
    });

    it('is cleared where focus enters a frame unheard, though following it hears it', async () => {
        const holder = own();
        const embed = foreign([holder]);
        const { state, win, doc, listeners } = await load([embed]);
        state.press.at = 1;
        doc.activeElement = { contentWindow: embed, ownerDocument: doc };
        listeners.get('blur')?.({ currentTarget: win });
        // A frame made after the walk the blur began, which focus enters unheard.
        const made = own();
        addFrame(holder, made);
        docOf(holder).activeElement = { contentWindow: made, ownerDocument: holder.document };
        await new Promise((resolve) => setTimeout(resolve));
        expect(heardDocs.has(made.document)).toBe(true);
        expect(state.press.at).toBeNull();
    });

    it('is cleared where reading focus had to walk the embed again', async () => {
        const embed = foreign([]);
        const { state, win, doc, listeners } = await load([embed]);
        state.press.at = 1;
        doc.activeElement = { contentWindow: embed, ownerDocument: doc };
        listeners.get('blur')?.({ currentTarget: win });
        const made = own();
        addFrame(embed, made);
        await new Promise((resolve) => setTimeout(resolve));
        expect(state.deepActive()).toBe(docOf(made).activeElement);
        expect(state.press.at).toBeNull();
    });

    it('is cleared past a limit of the walk, where nothing is heard or read either', async () => {
        expect(await enter(chain(20, foreign([])))).toBeNull();
        expect(await enter(chain(9, own()))).toBeNull();
    });
});

describe('the frame found across a frame of another origin', () => {
    /**
     * A page holding a frame of another origin, which holds a window of the page's origin with a
     * control in it, and a count of the searches of the page's frames.
     */
    const page = () => {
        const searches = { count: 0 };
        const top = { parent: undefined as unknown, document: undefined as unknown };
        top.parent = top;
        const middle = {
            parent: top,
            get document() {
                throw new DOMException('', 'SecurityError');
            },
        };
        const frame = {
            isConnected: true,
            contentWindow: middle as unknown,
            ownerDocument: undefined as unknown,
        };
        const doc = {
            defaultView: top,
            querySelectorAll: (selector: string) => {
                if (selector === '*') return [];
                searches.count += 1;
                return [frame];
            },
        };
        top.document = doc;
        frame.ownerDocument = doc;
        const inner = { parent: middle, frameElement: null };
        const control = { ownerDocument: { defaultView: inner } };
        return {
            searches,
            frame,
            control,
            read: () => seen(control as unknown as Element, doc as unknown as Document),
        };
    };

    it('is kept, so a second read does not search the page again', () => {
        const { searches, frame, read } = page();
        expect(read()).toBe(frame);
        expect(read()).toBe(frame);
        expect(searches.count).toBe(1);
    });

    it('is searched for again once it leaves the page or shows another window', () => {
        const { searches, frame, control, read } = page();
        read();
        frame.isConnected = false;
        expect(read()).toBe(frame);
        expect(searches.count).toBe(2);
        frame.isConnected = true;
        // A frame that shows another window no longer holds the control, which reads as itself.
        frame.contentWindow = {};
        expect(read()).toBe(control);
        expect(searches.count).toBe(3);
    });
});

describe('a press as a frame of the page origin moves on to another origin', () => {
    type Page = Awaited<ReturnType<typeof load>>;

    /**
     * Makes a press, with focus in the frame given or not, which the page holds through the window
     * given, then moves the frame on to a page of another origin, and returns the press. A test
     * changes the page before the frame's page goes, or once it has gone, before the read.
     */
    const moveOn = async (
        held: Window,
        frame: Window,
        {
            focused = true,
            before = (_: Page) => undefined,
            after = (_: Page) => undefined,
        }: { focused?: boolean; before?: (page: Page) => void; after?: (page: Page) => void } = {}
    ) => {
        const page = await load([held]);
        page.state.press.at = 1;
        page.doc.activeElement = { contentWindow: held, ownerDocument: page.doc };
        docOf(frame).focus = focused;
        before(page);
        (frame as unknown as { listeners: Map<string, (event: object) => void> }).listeners.get(
            'pagehide'
        )?.({ currentTarget: frame });
        // The page it goes from no longer has focus, and the next one shows the page nothing.
        docOf(frame).focus = false;
        Object.defineProperty(frame, 'document', {
            get: () => {
                throw new DOMException('Blocked a frame of another origin', 'SecurityError');
            },
        });
        after(page);
        await new Promise((resolve) => setTimeout(resolve));
        return page.state.press.at;
    };

    it('is cleared where the page holds the frame', async () => {
        const frame = own();
        expect(await moveOn(frame, frame)).toBeNull();
    });

    it('is cleared where the frame sits inside a frame of another origin', async () => {
        const frame = own();
        expect(await moveOn(foreign([frame]), frame)).toBeNull();
    });

    it('is cleared where a frame of another origin sits between it and a listed frame', async () => {
        const frame = own();
        expect(await moveOn(foreign([own([foreign([frame])])]), frame)).toBeNull();
    });

    it('is cleared where the frame sits in a listed document that has focus', async () => {
        const frame = own();
        expect(await moveOn(foreign([own([frame])]), frame)).toBeNull();
    });

    it('stands where focus is elsewhere in that frame of another origin', async () => {
        const frame = own([], false);
        const other = own();
        expect(await moveOn(foreign([frame, other]), frame, { focused: false })).toBe(1);
    });

    it('is cleared where the document the frame left still says it has focus, as in Firefox', async () => {
        const frame = own();
        const left = docOf(frame);
        const stillFocused = () => {
            left.focus = true;
        };
        expect(await moveOn(foreign([frame]), frame, { after: stillFocused })).toBeNull();
    });

    it('is cleared where focus reads as a frame the page holds once it went, though it had none', async () => {
        const frame = own([], false);
        expect(await moveOn(frame, frame, { focused: false })).toBeNull();
    });

    it('stands where the frame had no focus as its page went', async () => {
        const frame = own([], false);
        expect(await moveOn(foreign([frame]), frame, { focused: false })).toBe(1);
    });

    it('stands where focus is in a frame of another origin the embed holds', async () => {
        const frame = own([], false);
        expect(await moveOn(foreign([frame, foreign([])]), frame, { focused: false })).toBe(1);
    });

    it('stands where focus has left the frame once its page has gone', async () => {
        const frame = own();
        const toPage = ({ doc }: Page) => {
            doc.activeElement = { ownerDocument: doc };
        };
        expect(await moveOn(frame, frame, { after: toPage })).toBe(1);
    });

    it('stands where focus reads as a frame of another origin outside the frame and those around it', async () => {
        const frame = own();
        const elsewhere = foreign([]);
        const toElsewhere = ({ doc }: Page) => {
            doc.activeElement = { contentWindow: elsewhere, ownerDocument: doc };
        };
        expect(await moveOn(frame, frame, { after: toElsewhere })).toBe(1);
    });

    it('stands while the page itself has no focus', async () => {
        const frame = own();
        const away = ({ doc }: Page) => {
            doc.hasFocus = () => false;
        };
        expect(await moveOn(frame, frame, { before: away })).toBe(1);
    });

    it('stands where the frame has left the page', async () => {
        const frame = own();
        const close = () => {
            Object.assign(frame, { closed: true });
        };
        expect(await moveOn(frame, frame, { after: close })).toBe(1);
    });
});
