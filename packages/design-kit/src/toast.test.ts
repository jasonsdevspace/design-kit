import { describe, expect, it } from 'vitest';

import { shownIn } from './toast.js';

/*
 * What a toast reads a frame of the page's own origin as showing, on fake documents, since jsdom
 * lays nothing out and cannot give the sizes an engine reports from inside a frame scaled by zoom.
 * Each frame's content box is 400 by 1200. The cases named for an engine hold the sizes that engine
 * gave, and the rest hold a classic scrollbar, a window with no visual viewport and a document with
 * no window.
 */

/** The sizes a document and its window report, across and down. */
type Reading = {
    readonly client: readonly [number, number];
    readonly viewport?: readonly [number, number];
    readonly window?: readonly [number, number];
};

/** A fake document that reports the sizes given, with a window where one is given. */
const documentOf = ({ client, viewport, window }: Reading): Document => {
    const element = { clientWidth: client[0], clientHeight: client[1] };
    const view = window && {
        innerWidth: window[0],
        innerHeight: window[1],
        visualViewport: viewport && { width: viewport[0], height: viewport[1] },
    };
    return {
        scrollingElement: element,
        documentElement: element,
        defaultView: view ?? null,
    } as unknown as Document;
};

describe('the toast', () => {
    it.each<[string, Reading, readonly [number, number]]>([
        [
            'Chromium and Firefox at zoom 0.6',
            { client: [400, 1200], viewport: [400, 1200], window: [400, 1200] },
            [400, 1200],
        ],
        [
            'WebKit 2388 at zoom 0.6, which scales the client size',
            { client: [240, 720], viewport: [400, 1200], window: [399, 1200] },
            [400, 1200],
        ],
        [
            'WebKit 2388 at zoom 1.5, which scales the client size',
            { client: [600, 1800], viewport: [400, 1200], window: [400, 1200] },
            [400, 1200],
        ],
        [
            'WebKit 2405 at zoom 0.6, which scales the visual viewport',
            { client: [400, 1200], viewport: [240, 720], window: [399, 1200] },
            [400, 1200],
        ],
        [
            'WebKit 2405 at zoom 1.5, which scales the visual viewport',
            { client: [400, 1200], viewport: [600, 1800], window: [400, 1200] },
            [400, 1200],
        ],
        [
            'a classic scrollbar 15 pixels thick at zoom 1',
            { client: [385, 1185], viewport: [385, 1185], window: [400, 1200] },
            [385, 1185],
        ],
        [
            'a window with no visual viewport',
            { client: [385, 1185], window: [400, 1200] },
            [385, 1185],
        ],
        ['a document with no window', { client: [385, 1185] }, [385, 1185]],
    ])(
        'reads what a frame shows as its content box less its scrollbars, from the sizes its engine gives: %s',
        (_, reading, shown) => {
            expect(shownIn(documentOf(reading))).toEqual(shown);
        }
    );
});
