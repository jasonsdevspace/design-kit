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

/** A window of the page's origin whose document has focus on the control given. */
const own = (activeElement: object): Window =>
    ({ length: 0, document: { hasFocus: () => true, activeElement } }) as unknown as Window;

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
