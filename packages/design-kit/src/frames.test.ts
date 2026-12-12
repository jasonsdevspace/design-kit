import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';

import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Kept } from './teardown.js';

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
    /**
     * Makes a press, then moves focus onto a frame the page holds, showing the window given, and
     * gives the inputs counted since the press, so one or more leaves the press no longer standing.
     */
    const enter = async (inside: Window) => {
        const { state, win, doc, listeners } = await load([inside]);
        state.press.at = 1;
        state.press.inputs = state.inputs;
        doc.activeElement = { contentWindow: inside, ownerDocument: doc };
        listeners.get('blur')?.({ currentTarget: win });
        await new Promise((resolve) => setTimeout(resolve));
        return state.inputs - state.press.inputs;
    };

    it('is cleared where the frame holds nothing the page can hear', async () => {
        expect(await enter(foreign([foreign([])]))).toBe(1);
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
            nodeType: 9,
            activeElement: null,
            defaultView: inner,
            addEventListener: (type: string, listener: (event: object) => void) =>
                heard.set(type, listener),
        };
        inner.document = doc;
        // A status line reads only its role until it says a message, and listens to nothing.
        const { attachStatus } = await import('./status.js');
        attachStatus({
            ownerDocument: doc,
            getAttribute: () => 'log',
            hasAttribute: () => false,
        } as unknown as HTMLElement);
        expect(heard.size).toBe(0);
        const presses = await import('./presses.js');
        const button = {
            nodeType: 1,
            ownerDocument: doc,
            getRootNode: () => doc,
            closest: (selector: string) => (selector.includes('tablist') ? null : button),
            getAttribute: () => null,
        };
        heard.get('click')?.({ type: 'click', composedPath: () => [button] });
        expect(presses.press.on).toBe(button);
    });
});

/**
 * The engine's collector, which V8 gives a new context once the flag is set, so a test can find
 * whether anything still holds an object it let go of.
 */
const collect = (): (() => void) => {
    setFlagsFromString('--expose-gc');
    return runInNewContext('gc') as () => void;
};

describe('the frames held before the presses load', () => {
    it('keep nothing a page dropped without a takedown, a piece on the page or in a frame', async () => {
        const { doc: top, win } = page([]);
        const { keep, teardown } = await import('./teardown.js');
        // The pieces' own registry, which keeps a piece only while its element lives.
        const registry = new WeakMap<object, Kept<null>>();
        const attached = (() => {
            const frame = { ownerDocument: top };
            const inner = { parent: win, frameElement: frame, document: {} as object };
            const doc = { defaultView: inner };
            inner.document = doc;
            const onPage = { ownerDocument: top };
            const inFrame = { ownerDocument: doc };
            for (const element of [onPage, inFrame]) keep(registry, element, teardown(), null);
            return [onPage, inFrame, doc].map((held) => new WeakRef(held));
        })();
        // A weak reference holds its object until the task that made it ends.
        await new Promise((resolve) => setTimeout(resolve));
        collect()();
        expect(attached.map((ref) => ref.deref() === undefined)).toEqual([true, true, true]);
    });
});
