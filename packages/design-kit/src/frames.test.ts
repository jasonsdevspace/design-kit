import { afterEach, describe, expect, it, vi } from 'vitest';

import { seen } from './focus.js';
import { deepActive } from './state.js';

/*
 * Focus read through a frame of another origin, on fake windows, since Node has none. A window of
 * another origin throws as its document is read, as a browser's does, and counts each read, so a
 * test knows how many windows the reader visited and how often the page was searched.
 */

/** Reads of the documents of the windows a test builds, each one a visit by the reader. */
let visits = 0;

/** A window of another origin holding the windows given. */
const foreign = (children: Window[]): Window =>
    ({
        ...children,
        length: children.length,
        get document(): Document {
            visits += 1;
            throw new DOMException('Blocked a frame of another origin', 'SecurityError');
        },
    }) as unknown as Window;

/** Windows of another origin nested to the depth given, each holding the number given. */
const nested = (width: number, depth: number): Window[] =>
    depth === 0 ? [] : Array.from({ length: width }, () => foreign(nested(width, depth - 1)));

/** The documents of the page's origin the kit has heard, by the listeners added to them. */
const heardDocs = new Set<object>();

/** A window of the page's origin whose document has focus on the control given. */
const own = (activeElement: object = {}): Window => {
    const win = { length: 0, addEventListener: () => undefined, document: {} };
    const doc = {
        hasFocus: () => true,
        activeElement,
        defaultView: win,
        addEventListener: () => heardDocs.add(doc),
    };
    win.document = doc;
    return win as unknown as Window;
};

/** A chain of windows of another origin the depth given, ending in the window given. */
const chain = (depth: number, end: Window): Window =>
    depth === 0 ? end : foreign([chain(depth - 1, end)]);

/** Puts focus on a frame showing the window given, and reads focus from the page down. */
const readThrough = (win: Window): unknown => {
    const frame = { contentWindow: win };
    vi.stubGlobal('document', { activeElement: frame });
    visits = 0;
    const read: unknown = deepActive();
    return read === frame ? 'the frame' : read;
};

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('focus read through a frame of another origin', () => {
    it('visits no more than its limit of windows in a wide tree of frames', () => {
        // Over a thousand windows, none of the page's origin.
        expect(readThrough(foreign(nested(3, 6)))).toBe('the frame');
        // The frame's own window, then the windows under it up to the limit.
        expect(visits).toBe(1 + 64);
    });

    it('goes no deeper than its limit in a chain of frames', () => {
        expect(readThrough(chain(20, foreign([])))).toBe('the frame');
        expect(visits).toBe(1 + 8);
    });

    it('still finds a frame of the page origin at the deepest level it reaches', () => {
        const control = {};
        expect(readThrough(chain(8, own(control)))).toBe(control);
        expect(readThrough(chain(9, own(control)))).toBe('the frame');
    });

    it('reads each level before the next, so a heavy first frame does not hide a later one', () => {
        const control = {};
        // The first frame holds well over the limit of windows beneath it.
        expect(readThrough(foreign([foreign(nested(2, 6)), own(control)]))).toBe(control);
    });

    it('spends its limit only on windows it visits, not on empty slots', () => {
        const control = {};
        const slots = [...Array.from<Window>({ length: 100 }), own(control)];
        expect(readThrough(foreign(slots))).toBe(control);
    });
});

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
        addEventListener: (type: string, listener: (event: object) => void) =>
            listeners.set(type, listener),
    };
    const doc = {
        activeElement: null as unknown,
        defaultView: win,
        hasFocus: () => true,
        addEventListener: () => undefined,
    };
    win.document = doc;
    vi.stubGlobal('window', win);
    vi.stubGlobal('document', doc);
    vi.resetModules();
    visits = 0;
    const state = await import('./state.js');
    return { state, win, doc, listeners };
};

describe('the frames heard through a frame of another origin', () => {
    it('visits no more than the limit of windows inside it', async () => {
        await load([foreign(nested(3, 6))]);
        // The frame's own window, then the windows under it up to the limit.
        expect(visits).toBe(1 + 64);
    });

    it('still hears a frame of the page origin inside it', async () => {
        const inner = own();
        await load([chain(3, inner)]);
        expect(heardDocs.has(inner.document)).toBe(true);
    });
});

describe('a press as focus enters a frame of another origin', () => {
    /** Makes a press, then moves focus onto a frame showing the window given, from the page. */
    const enter = async (inside: Window) => {
        const { state, win, doc, listeners } = await load([]);
        state.press.at = 1;
        doc.activeElement = { contentWindow: inside, ownerDocument: doc };
        listeners.get('blur')?.({ currentTarget: win });
        await new Promise((resolve) => setTimeout(resolve));
        return state.press.at;
    };

    it('is cleared where the frame holds nothing the page can hear', async () => {
        expect(await enter(foreign([foreign([])]))).toBeNull();
    });

    it('stands where the walk inside the frame stopped at a limit', async () => {
        expect(await enter(chain(20, foreign([])))).toBe(1);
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
