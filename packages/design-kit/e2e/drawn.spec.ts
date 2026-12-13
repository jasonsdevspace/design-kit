import { expect, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { siteHeaderTools } from '../examples/examples.js';
import { Toast } from '../src/react.js';
import { bundle } from './bundle.js';
import type { Answer } from './drawn-page.js';
import { KIT } from './page.js';

/*
 * The fallback `isDrawn` reads where an element has no `checkVisibility`, as under jsdom in a page's
 * unit tests, held to the browser's own check. Each markup drawn.test.ts writes is written into the
 * page, the browser's answer for each of its elements is recorded with and without
 * `visibilityProperty`, then the method is taken away and the fallback asked the same, and every
 * answer matches. It runs with no sheet, as the jsdom tests do, and with the kit's sheets, which
 * draw some closed popovers. A document with no window is left out, since the browser draws nothing
 * of it while the fallback, with no styles to read, reads its elements as drawn.
 */

/**
 * The rule jsdom's own sheet hides a noscript by where scripts run, as they do in a page's unit
 * tests. Chromium gives a noscript no box there with no rule, its computed display left inline, so
 * the page carries jsdom's rule for the fallback to read the styles it reads under jsdom.
 */
const JSDOM_NOSCRIPT = '@media (scripting) { noscript { display: none !important } }';

/** The model the page puts on the window. */
type Model = {
    compare: (extra: Readonly<Record<string, string>>) => Record<string, Answer[]>;
};

/** The pieces drawn.test.ts draws with React, as the markup it writes. */
const PIECES: Readonly<Record<string, string>> = {
    'the toast': renderToStaticMarkup(createElement(Toast)),
    "the site header's tools": renderToStaticMarkup(siteHeaderTools),
};

let model = '';
test.beforeAll(async () => {
    test.setTimeout(120_000);
    model = await bundle('drawn-page.ts');
});

for (const [sheets, css] of [
    ['no sheet', ''],
    ["the kit's sheets", KIT],
] as const) {
    test(`reads every element as checkVisibility does once the method is taken away, with ${sheets}`, async ({
        page,
    }) => {
        await page.setContent(
            `<!doctype html><html lang="en"><head><title>Drawn</title><style>${JSDOM_NOSCRIPT}${css}</style></head><body></body></html>`
        );
        await page.addScriptTag({ content: model, type: 'module' });
        await page.waitForFunction(() => 'drawn' in window);
        const answers = await page.evaluate(
            (extra) => (window as unknown as { drawn: Model }).drawn.compare(extra),
            PIECES
        );
        const all = Object.values(answers).flat();
        // Both answers come up, so a fallback that read everything one way would fail here.
        expect(new Set(all.map(({ browser }) => browser))).toEqual(new Set([true, false]));
        // The two the fallback once read as drawn, which the browser reads as not.
        const browserOf = (name: string, element: string) =>
            answers[name]?.find((answer) => answer.element === element)?.browser;
        expect(browserOf('display contents on an element', '#part')).toBe(false);
        expect(browserOf('a closed popover', '#in')).toBe(false);
        const differing = Object.entries(answers).flatMap(([name, list]) =>
            list
                .filter(({ browser, fallback }) => browser !== fallback)
                .map(
                    ({ element, visibilityProperty, browser }) =>
                        `${name}: ${element}${visibilityProperty ? ' with visibilityProperty' : ''} is ${browser ? 'drawn' : 'not drawn'}`
                )
        );
        expect(differing).toEqual([]);
    });
}
