import { existsSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { expect, type Page, test } from '@playwright/test';
import { build } from 'vite';

import { ORIGIN, servePage } from './page.js';

/*
 * A page whose first chunk imports the `./arrival-presses` entry and nothing else from the kit, and
 * which loads a view by `import()` as a press on its button asks, as a lazy route loads. The view
 * asks for focus on arrival for its heading, by `focusOnArrival` or by React's `useArrivalFocus`,
 * and takes it after a press by Enter with the focus ring showing, after a click with the ring
 * hidden, and after a tap in Chromium with the ring hidden, since the press that loaded it was
 * heard before the view's own code loaded.
 */

const SOURCES = fileURLToPath(new URL('../src/', import.meta.url));

/**
 * The React view as one module with React, importing each of the kit's modules from the path the
 * page serves it at, so the view reads the same presses as the page's first chunk.
 */
const reactView = async (): Promise<string> => {
    const output = await build({
        configFile: false,
        logLevel: 'silent',
        define: { 'process.env.NODE_ENV': JSON.stringify('production') },
        plugins: [
            {
                name: 'served-kit',
                // Ahead of Vite's own resolver, which would bundle a second copy of the presses.
                enforce: 'pre',
                resolveId(source, importer) {
                    if (!importer?.startsWith(SOURCES) || !/^\.\/[\w-]+\.js$/.test(source))
                        return null;
                    const file = join(dirname(importer), source.replace(/\.js$/, '.ts'));
                    return existsSync(file)
                        ? { id: `/${basename(source)}`, external: 'absolute' }
                        : null;
                },
            },
        ],
        build: {
            write: false,
            lib: {
                entry: fileURLToPath(new URL('arrival-presses-view.tsx', import.meta.url)),
                formats: ['es'],
                fileName: 'view',
            },
        },
    });
    const chunks = (Array.isArray(output) ? output : [output])
        .flatMap((result) => ('output' in result ? result.output : []))
        .filter((file) => file.type === 'chunk');
    const [only] = chunks;
    if (chunks.length !== 1 || !only) throw new Error('the view should build into one script');
    return only.code;
};

/** The view by the function, drawn by hand, its heading asking for focus as it is drawn. */
const PLAIN_VIEW = `import { focusOnArrival } from './controls.js';
export const show = () => {
    const view = document.querySelector('#view');
    view.innerHTML = '<h2 tabindex="-1">Round 2</h2>';
    focusOnArrival(view.querySelector('h2'));
};`;

/** The page's first chunk: the entry alone from the kit, and the press that loads the view. */
const SCRIPT = `import './arrival-presses.js';
document.querySelector('#open').addEventListener('click', () => {
    void import('./view.js').then(({ show }) => show());
});
window.ready = true;`;

const VIEWS: readonly { readonly by: string; readonly code: () => Promise<string> }[] = [
    { by: 'focusOnArrival', code: () => Promise.resolve(PLAIN_VIEW) },
    { by: 'useArrivalFocus', code: reactView },
];

/** Opens the page, serving the view given where its first chunk loads it from. */
const open = async (page: Page, view: string) => {
    await servePage(page.context(), {
        title: 'Arrival',
        body: '<main><button id="open">Open the round</button><div id="view"></div></main>',
        script: SCRIPT,
    });
    await page.route(`${ORIGIN}/view.js`, (route) =>
        route.fulfill({ body: view, contentType: 'text/javascript' })
    );
    await page.goto(`${ORIGIN}/`);
    await page.waitForFunction(() => 'ready' in window);
};

const heading = (page: Page) => page.getByRole('heading', { name: 'Round 2' });

const ringShown = (page: Page): Promise<boolean> =>
    heading(page).evaluate((element) => element.matches(':focus-visible'));

for (const { by, code } of VIEWS) {
    test.describe(`a view that calls ${by}, loaded after a press`, () => {
        let view = '';
        test.beforeAll(async () => {
            view = await code();
        });

        test('takes focus with the ring showing after Enter', async ({ page }) => {
            await open(page, view);
            await page.locator('#open').focus();
            await page.keyboard.press('Enter');
            await expect(heading(page)).toBeFocused();
            expect(await ringShown(page)).toBe(true);
        });

        test('takes focus with the ring hidden after a click', async ({ page }) => {
            await open(page, view);
            await page.locator('#open').click();
            await expect(heading(page)).toBeFocused();
            expect(await ringShown(page)).toBe(false);
        });

        test.describe('on a screen that takes taps', () => {
            test.use({ hasTouch: true });

            test('takes focus with the ring hidden after a tap', async ({ page, browserName }) => {
                test.skip(browserName !== 'chromium', 'touch is driven in Chromium');
                await open(page, view);
                await page.locator('#open').tap();
                await expect(heading(page)).toBeFocused();
                expect(await ringShown(page)).toBe(false);
            });
        });
    });
}
