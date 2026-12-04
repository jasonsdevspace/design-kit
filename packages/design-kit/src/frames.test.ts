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
 * A fake page whose window holds the windows given, with the listeners added to the page's window,
 * and every module of the kit to be loaded afresh into it.
 */
const page = (children: Window[]) => {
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
    return { win, doc, listeners };
};

/**
 * Loads the module that hears presses afresh into a fake page whose window holds the windows given,
 * as it loads in a browser.
 */
const load = async (children: Window[]) => ({
    ...page(children),
    state: await import('./presses.js'),
});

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

describe('a piece attached in a frame before the presses load', () => {
    it('has its frame heard once they load, so a press there is noted', async () => {
        const { doc: top, win } = page([]);
        // A frame of the page's own origin, whose document notes the listeners added to it.
        const heard = new Map<string, (event: object) => void>();
        const frame = { ownerDocument: top };
        const inner = {
            parent: win,
            frameElement: frame,
            addEventListener: () => undefined,
            document: {} as object,
        };
        const doc = {
            activeElement: null,
            defaultView: inner,
            addEventListener: (type: string, listener: (event: object) => void) =>
                heard.set(type, listener),
        };
        inner.document = doc;
        // A status line touches nothing of its element until it says a message.
        const { attachStatus } = await import('./status.js');
        attachStatus({ ownerDocument: doc } as unknown as HTMLElement);
        expect(heard.size).toBe(0);
        const presses = await import('./presses.js');
        const button = {
            nodeType: 1,
            ownerDocument: doc,
            closest: (selector: string) => (selector.includes('tablist') ? null : button),
            getAttribute: () => null,
        };
        heard.get('click')?.({ type: 'click', composedPath: () => [button] });
        expect(presses.press.on).toBe(button);
    });
});
