import { afterEach, describe, expect, it, vi } from 'vitest';

/*
 * A press as focus enters a frame of another origin, on fake windows, since Node has none. A window
 * of another origin throws as its document is read, as a browser's does.
 */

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
            throw new DOMException('Blocked a frame of another origin', 'SecurityError');
        },
    };
    adopt(win, children);
    return win as unknown as Window;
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
    const state = await import('./state.js');
    return { state, win, doc, listeners };
};

afterEach(() => {
    vi.unstubAllGlobals();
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
});
