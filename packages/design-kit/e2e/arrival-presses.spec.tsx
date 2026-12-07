import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { expect, type Page, test } from '@playwright/test';
import ts from 'typescript';
import { build } from 'vite';

import { ORIGIN, servePage } from './page.js';

/*
 * A page whose first chunk imports the `./arrival-presses` entry and nothing else from the kit, and
 * which loads a view by `import()` as a press on its button asks, as a lazy route loads. The view
 * asks for focus on arrival for its heading, by `focusOnArrival` or by React's `useArrivalFocus`,
 * and takes it after a press by Enter with the focus ring showing, after a click with the ring
 * hidden, and after a tap in Chromium with the ring hidden, since the press that loaded it was
 * heard before the view's own code loaded. Every module of the kit is served at its own path, the
 * React ones too, so the view reads the presses the first chunk started, and React is served as
 * modules of its own that an import map names.
 */

const require = createRequire(import.meta.url);

/** A module written in TSX as a browser loads it, with its imports kept. */
const tsx = (url: URL): string =>
    ts.transpileModule(readFileSync(url, 'utf8'), {
        compilerOptions: {
            target: ts.ScriptTarget.ES2023,
            module: ts.ModuleKind.ESNext,
            jsx: ts.JsxEmit.ReactJSX,
        },
    }).outputText;

/** The kit's React modules, by the path a module beside them imports each from. */
const KIT_TSX: Readonly<Record<string, string>> = Object.fromEntries(
    readdirSync(new URL('../src/', import.meta.url))
        .filter((file) => /^[^.]+\.tsx$/.test(file))
        .map((file) => [
            `/${file.replace(/\.tsx$/, '.js')}`,
            tsx(new URL(`../src/${file}`, import.meta.url)),
        ])
);

/** The React view, importing the kit's modules from beside it, where the page serves them. */
const REACT_VIEW = tsx(new URL('arrival-presses-view.tsx', import.meta.url)).replaceAll(
    "'../src/",
    "'./"
);

/** The parts of React a page imports, by the path the page serves each at. */
const REACT_PARTS: Readonly<Record<string, string>> = {
    react: 'react',
    'jsx-runtime': 'react/jsx-runtime',
    'dom-client': 'react-dom/client',
};

/** The import map that names React's parts, for the page's head. */
const IMPORT_MAP = `<script type="importmap">${JSON.stringify({
    imports: Object.fromEntries(
        Object.entries(REACT_PARTS).map(([file, name]) => [name, `/vendor/${file}.js`])
    ),
})}</script>`;

/**
 * React's parts as modules a browser loads, built together so they share one React, by the path
 * the page serves each at, with the chunk they share.
 */
const reactModules = async (): Promise<Record<string, string>> => {
    const folder = mkdtempSync(join(tmpdir(), 'design-kit-react-parts-'));
    try {
        const entry: Record<string, string> = {};
        for (const [file, name] of Object.entries(REACT_PARTS)) {
            // Read in a process of its own, since loading React here would hold a copy in the
            // worker that the specs after this one, which load React themselves, would share.
            const names = (
                JSON.parse(
                    execFileSync(
                        process.execPath,
                        ['-p', `JSON.stringify(Object.keys(require(${JSON.stringify(name)})))`],
                        {
                            cwd: fileURLToPath(new URL('.', import.meta.url)),
                            env: { ...process.env, NODE_ENV: 'production' },
                            encoding: 'utf8',
                        }
                    )
                ) as string[]
            ).filter((key) => /^[A-Za-z_$][\w$]*$/.test(key));
            const path = join(folder, `${file}.js`);
            writeFileSync(
                path,
                `import all from ${JSON.stringify(require.resolve(name))};\n` +
                    `export const { ${names.join(', ')} } = all;\n`
            );
            entry[file] = path;
        }
        const output = await build({
            configFile: false,
            logLevel: 'silent',
            define: { 'process.env.NODE_ENV': JSON.stringify('production') },
            build: { write: false, lib: { entry, formats: ['es'] } },
        });
        return Object.fromEntries(
            (Array.isArray(output) ? output : [output])
                .flatMap((result) => ('output' in result ? result.output : []))
                .flatMap((file) =>
                    file.type === 'chunk' ? [[`/vendor/${file.fileName}`, file.code]] : []
                )
        );
    } finally {
        rmSync(folder, { recursive: true, force: true });
    }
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

const VIEWS = [
    { by: 'focusOnArrival', view: PLAIN_VIEW },
    { by: 'useArrivalFocus', view: REACT_VIEW },
] as const;

/** React's parts, built once for the spec's worker. */
let react: Record<string, string> = {};

test.beforeAll(async () => {
    test.setTimeout(120_000);
    react = await reactModules();
});

/**
 * Opens the page, serving the view given where its first chunk loads it from, beside the kit's
 * React modules and React's parts.
 */
const open = async (page: Page, view: string) => {
    await servePage(page.context(), {
        title: 'Arrival',
        head: IMPORT_MAP,
        body: '<main><button id="open">Open the round</button><div id="view"></div></main>',
        script: SCRIPT,
    });
    const files: Readonly<Record<string, string>> = { ...KIT_TSX, ...react, '/view.js': view };
    await page.route(`${ORIGIN}/**`, (route) => {
        const served = files[new URL(route.request().url()).pathname];
        return served === undefined
            ? route.fallback()
            : route.fulfill({ body: served, contentType: 'text/javascript' });
    });
    await page.goto(`${ORIGIN}/`);
    await page.waitForFunction(() => 'ready' in window);
};

const heading = (page: Page) => page.getByRole('heading', { name: 'Round 2' });

const ringShown = (page: Page): Promise<boolean> =>
    heading(page).evaluate((element) => element.matches(':focus-visible'));

for (const { by, view } of VIEWS) {
    test.describe(`a view that calls ${by}, loaded after a press`, () => {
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
