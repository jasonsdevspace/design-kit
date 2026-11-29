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
    const win = {
        ...children,
        length: children.length,
        addEventListener: () => undefined,
        document: {},
    };
    const doc: FakeDocument = {
        focus,
        activeElement: null,
        defaultView: win as unknown as Window,
        listeners: new Map(),
        hasFocus: () => doc.focus,
    };
    doc.activeElement = { contentWindow: children[0], ownerDocument: doc };
    if (!children[0]) doc.activeElement = { ownerDocument: doc };
    (doc as unknown as { addEventListener: unknown }).addEventListener = (
        type: string,
        listener: (event: object) => void
    ) => {
        heardDocs.add(doc);
        doc.listeners.set(type, listener);
    };
    win.document = doc;
    adopt(win, children);
    return win as unknown as Window;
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
    const read: unknown = state.deepActive();
    return read === frame ? 'the frame' : read;
};

/** Puts focus on the control in the window of the page's origin given, through each frame above it. */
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
    it('visits no more than its limit of windows in a wide tree of frames', async () => {
        // Over a thousand windows, none of the page's origin.
        expect(await readThrough(foreign(nested(3, 6)))).toBe('the frame');
        // The frame's own window, then the windows under it up to the limit.
        expect(visits).toBe(1 + 64);
    });

    it('goes no deeper than its limit in a chain of frames', async () => {
        expect(await readThrough(chain(20, foreign([])))).toBe('the frame');
        expect(visits).toBe(1 + 8);
    });

    it('still finds a frame of the page origin at the deepest level it reaches', async () => {
        const deepest = own();
        expect(await readThrough(chain(8, deepest))).toBe(docOf(deepest).activeElement);
        expect(await readThrough(chain(9, own()))).toBe('the frame');
    });

    it('reads each level before the next, so a heavy first frame does not hide a later one', async () => {
        const later = own();
        // The first frame holds well over the limit of windows beneath it.
        const read = await readThrough(foreign([foreign(nested(2, 6)), later]));
        expect(read).toBe(docOf(later).activeElement);
    });

    it('spends nothing inside a frame of the page origin that has no focus', async () => {
        const target = own();
        const unfocused = own(nested(60, 1), false);
        const read = await readThrough(foreign([unfocused, chain(2, target)]));
        expect(read).toBe(docOf(target).activeElement);
        // The frame's own window and the two frames of another origin above the one with focus.
        expect(visits).toBe(1 + 2);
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
