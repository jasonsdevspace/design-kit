import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { plainOf, reactExporting } from '../examples/fences.js';
import { asWritten } from '../examples/pieces.js';
import { CONTROLS } from '../examples/states.js';
import * as kit from '../src/react.js';
import { bundle } from './bundle.js';
import { box, ORIGIN, servePage, tabKey } from './page.js';

/*
 * The code a reader copies for a piece that needs script, run as it is written: each of the site's
 * dialog states, and the reference's dialogs, toast, tabs, copy button, table, the stepper that
 * waits for a save, the error summary and the load said on the status line. The React is bundled
 * from its own text in React's development build and drawn under `StrictMode`, which attaches it
 * twice, and the plain JavaScript runs over the markup shown beside it. The dialogs run in WebKit
 * as well, since Safari gives a pressed button no focus to hand back to, so the press itself has to
 * reach what opens the dialog.
 */

/** An example as a reader copies it, in React and as markup with its plain JavaScript. */
interface Example {
    /** The component the React exports. */
    readonly component: string;
    readonly react: string;
    readonly html: string;
    readonly js: string;
}

/** A state of the site's, whose React exports the component. */
const fromSite = (component: string): Example => {
    const state = CONTROLS.flatMap(({ states }) => states).find(({ react }) =>
        react?.includes(`export const ${component} = `)
    );
    if (state?.react === undefined || state.js === undefined)
        throw new Error(`no state shows ${component} in React and in plain JavaScript`);
    const html = renderToStaticMarkup(state.draw(kit, asWritten));
    return { component, react: state.react, html, js: state.js };
};

/** A marked example of the reference's, whose React exports the component. */
const fromReference = (example: string, component: string): Example => ({
    component,
    react: reactExporting(component),
    ...plainOf(example),
});

/** The side panel, whose plain JavaScript the reference shows and whose React the site does. */
const REFERENCE_PANEL: Example = { ...fromSite('Filters'), ...plainOf('sidePanel') };

const WAYS = ['React', 'plain JavaScript'] as const;
type Way = (typeof WAYS)[number];
const PLAIN: readonly Way[] = ['plain JavaScript'];

/** Builds an example's React before the tests around the call, and returns what opens it. */
const opening = ({ component, react, html, js }: Example, css = '') => {
    let drawnByReact = '';
    test.beforeAll(async () => {
        test.setTimeout(120_000);
        drawnByReact = await bundle('./copied.tsx', {
            development: true,
            source: `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
${react}
createRoot(document.getElementById('root')).render(
    <StrictMode><${component} onEnd={() => window.endGame()} /></StrictMode>
);`,
        });
    });
    return (page: Page, way: Way) =>
        servePage(page, {
            title: 'Round 3',
            // What ending the game does is the page's own, which counts it here.
            head: '<script>window.ended = 0; window.endGame = () => { window.ended += 1; };</script>',
            css,
            body: way === 'React' ? '<div id="root"></div>' : html,
            script:
                way === 'React'
                    ? drawnByReact
                    : js.replace('@jasonsdevspace/design-kit/controls', './controls.js'),
        });
};

const ended = (page: Page) => page.evaluate(() => (window as unknown as { ended: number }).ended);

for (const [from, example] of [
    ["the site's", fromSite('EndGame')],
    ["the reference's", fromReference('dialog', 'EndGame')],
] as const)
    test.describe(`${from} question`, () => {
        const open = opening(example);
        for (const way of WAYS)
            test(`opens from its button on its first answer, and ends the game once, in ${way}`, async ({
                page,
            }) => {
                await open(page, way);
                const ask = page.getByRole('button', { name: 'End the game' }).first();
                const question = page.getByRole('dialog', { name: 'End the game now?' });
                await ask.click();
                await expect(question.getByRole('button', { name: 'Keep playing' })).toBeFocused();
                await question.getByRole('button', { name: 'End the game' }).click();
                await expect(question).toBeHidden();
                await expect(ask).toBeFocused();
                await expect.poll(() => ended(page)).toBe(1);
                // Closed with no answer, by a tap on the scrim, which keeps the last answer in
                // every engine, and then by Escape, which keeps it in Safari and clears it in
                // Chromium, so the tap comes first.
                await page.evaluate(() => {
                    const closes = { count: 0 };
                    Object.assign(window, { closes });
                    document.querySelector('dialog')?.addEventListener('close', () => {
                        closes.count += 1;
                    });
                });
                const closed = () =>
                    page.evaluate(
                        () => (window as unknown as { closes: { count: number } }).closes.count
                    );
                for (const [at, close] of [
                    () => page.mouse.click(5, 5),
                    () => page.keyboard.press('Escape'),
                ].entries()) {
                    await ask.click();
                    await expect(question).toBeVisible();
                    await close();
                    await expect.poll(closed).toBe(at + 1);
                    await expect(ask).toBeFocused();
                    expect(await ended(page)).toBe(1);
                }
            });
    });

for (const { from, example, title, done, ways } of [
    {
        from: "the site's",
        example: fromSite('RoundOptions'),
        title: 'Round options',
        done: 'Done',
        ways: WAYS,
    },
    {
        from: "the reference's",
        example: fromReference('dialog', 'EndGame'),
        title: 'Round options',
        done: 'Done',
        ways: PLAIN,
    },
    {
        from: "the site's",
        example: fromSite('Filters'),
        title: 'Filters',
        done: 'Show results',
        ways: WAYS,
    },
    {
        from: "the reference's",
        example: REFERENCE_PANEL,
        title: 'Filters',
        done: 'Show results',
        ways: PLAIN,
    },
])
    test.describe(`${from} ${title}`, () => {
        const open = opening(example);
        for (const way of ways)
            test(`opens from its button on its title, and gives focus back, in ${way}`, async ({
                page,
            }) => {
                await open(page, way);
                const opener = page.getByRole('button', { name: title });
                const dialog = page.getByRole('dialog', { name: title });
                await opener.click();
                await expect(dialog.getByRole('heading', { name: title })).toBeFocused();
                await dialog.getByRole('button', { name: done }).click();
                await expect(dialog).toBeHidden();
                await expect(opener).toBeFocused();
            });
    });

for (const { from, example, ways } of [
    { from: "the site's", example: fromSite('Filters'), ways: WAYS },
    { from: "the reference's", example: REFERENCE_PANEL, ways: PLAIN },
])
    test.describe(`${from} side panel's Clear`, () => {
        const open = opening(example);
        for (const way of ways)
            test(
                `clears the choices and says so in the panel, in ${way}`,
                { tag: '@no-webkit' },
                async ({ page }) => {
                    await open(page, way);
                    await page.getByRole('button', { name: 'Filters' }).click();
                    const panel = page.getByRole('dialog', { name: 'Filters' });
                    const sort = panel.getByRole('combobox', { name: 'Sort by' });
                    const inStock = panel.getByRole('checkbox', { name: 'In stock only' });
                    await sort.selectOption('price');
                    await inStock.check();
                    await panel.getByRole('button', { name: 'Clear' }).click();
                    await expect(sort).toHaveValue('relevance');
                    await expect(inStock).not.toBeChecked();
                    await expect(panel.getByRole('log')).toHaveText('Filters cleared.');
                    await expect(panel).toBeVisible();
                }
            );
    });

test.describe("the reference's toast", () => {
    const open = opening(fromReference('toast', 'Rounds'));
    for (const way of WAYS)
        test(
            `puts the count back on Undo, with focus back on Save, in ${way}`,
            { tag: '@no-webkit' },
            async ({ page }) => {
                await open(page, way);
                const save = page.getByRole('button', { name: 'Save the round' });
                const said = page.locator('.dk-toast-status');
                await save.focus();
                await page.keyboard.press('Enter');
                await expect(page.getByText('Rounds saved: 3')).toBeVisible();
                await expect(said).toHaveText('Round 3 saved. Undo is available.');
                await page.getByRole('button', { name: 'Undo' }).click();
                await expect(page.getByText('Rounds saved: 2')).toBeVisible();
                await expect(save).toBeFocused();
                await expect(said).toContainText('Round 3 is no longer saved.');
            }
        );
});

test.describe("the reference's tabs", () => {
    const open = opening(fromReference('tabs', 'Code'));
    for (const way of WAYS)
        test(
            `choose by a click and by an arrow, and refuse a tab marked off, in ${way}`,
            { tag: '@no-webkit' },
            async ({ page }) => {
                await open(page, way);
                const markup = page.getByRole('tab', { name: 'Markup' });
                const react = page.getByRole('tab', { name: 'React' });
                /** The one tab chosen, and the one panel shown, by the tab that names it. */
                const chosen = async (name: string) => {
                    await expect(page.getByRole('tab', { selected: true })).toHaveText(name);
                    await expect(page.getByRole('tabpanel')).toHaveAccessibleName(name);
                };
                await chosen('Markup');
                await react.click();
                await chosen('React');
                await page.keyboard.press('ArrowLeft');
                await expect(markup).toBeFocused();
                await chosen('Markup');
                await react.evaluate((tab) => {
                    tab.setAttribute('aria-disabled', 'true');
                });
                await page.keyboard.press('ArrowRight');
                await expect(react).toBeFocused();
                await chosen('Markup');
                // Playwright waits for a tab marked off to be on, so the press is made by force.
                await react.click({ force: true });
                await chosen('Markup');
            }
        );
});

test.describe("the reference's copy button", () => {
    const open = opening(fromReference('copyButton', 'Install'));
    for (const way of WAYS)
        test(
            `shows, copies its block and says so, in ${way}`,
            { tag: '@no-webkit' },
            async ({ page, context }) => {
                await context.grantPermissions(['clipboard-read', 'clipboard-write'], {
                    origin: ORIGIN,
                });
                await open(page, way);
                await page.getByRole('button', { name: 'Copy install command' }).click();
                await expect(page.getByRole('log')).toHaveText('Copied.');
                expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
                    'npm install @jasonsdevspace/design-kit'
                );
            }
        );
});

test.describe("the reference's copy button on a provider's line", () => {
    const open = opening({
        component: 'InstallScreen',
        react: reactExporting('InstallScreen'),
        html: '',
        js: '',
    });
    test(
        'shows, copies its block and says so, in React',
        { tag: '@no-webkit' },
        async ({ page, context }) => {
            await context.grantPermissions(['clipboard-read', 'clipboard-write'], {
                origin: ORIGIN,
            });
            await open(page, 'React');
            await page.getByRole('button', { name: 'Copy install command' }).click();
            await expect(page.getByRole('log')).toHaveText('Copied.');
            expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
                'npm install @jasonsdevspace/design-kit'
            );
        }
    );
});

test.describe("the reference's table", () => {
    const example = fromReference('table', 'Strategies');
    // The plain markup holds no link, so one is put in the cell the React has it in, and the table
    // is written twice, since the plain JavaScript attaches every frame.
    const linked = example.html.replace(
        'Hot product, row lock',
        '<a href="/strategies/row-lock">Hot product, row lock</a>'
    );
    const open = opening(
        { ...example, html: linked + linked.replaceAll('bench-title', 'again-title') },
        // A frame too narrow for the table, whose link keeps to one line, so its start can be cut.
        '.dk-table-scroll { max-inline-size: 15rem; } a { white-space: nowrap; }'
    );
    for (const way of WAYS)
        test(
            `brings a link its frame cuts into view as Tab reaches it, in ${way}`,
            { tag: '@no-webkit' },
            async ({ page, browserName }) => {
                await open(page, way);
                const frames = page.locator('.dk-table-scroll');
                await expect(frames).toHaveCount(way === 'React' ? 1 : 2);
                for (const frame of await frames.all()) {
                    const link = frame.getByRole('link');
                    /** How far the link's start stands inside the frame's, below 0 where cut. */
                    const inside = async () =>
                        (await box(link, 'the link')).x - (await box(frame, 'the frame')).x;
                    await frame.focus();
                    await frame.evaluate((element) => {
                        element.scrollLeft = 50;
                    });
                    expect(await inside()).toBeLessThan(0);
                    await page.keyboard.press(tabKey(browserName));
                    await expect(link).toBeFocused();
                    await expect.poll(inside).toBeGreaterThanOrEqual(0);
                }
            }
        );
});

/** Builds a component of the reference's that says its words on the page's status line. */
const drawnUnderStatus = (component: string, props: string) =>
    bundle('./copied.tsx', {
        development: true,
        source: `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { StatusProvider } from '@jasonsdevspace/design-kit/react';
${reactExporting(component)}
createRoot(document.getElementById('root')).render(
    <StrictMode><StatusProvider><${component} ${props} /></StatusProvider></StrictMode>
);`,
    });

test.describe("the reference's stepper that waits for a save", () => {
    let drawn = '';
    test.beforeAll(async () => {
        test.setTimeout(120_000);
        drawn = await drawnUnderStatus('Bid', 'saving={window.saving}');
    });
    test(
        'refuses a press and says why while the save is under way, and steps once it ends',
        { tag: '@no-webkit' },
        async ({ page }) => {
            await servePage(page, {
                title: 'Round 3',
                head: '<script>window.saving = { current: true };</script>',
                body: '<div id="root"></div>',
                script: drawn,
            });
            const bid = page.getByRole('spinbutton', { name: 'Bid' });
            const raise = page.getByRole('button', { name: 'Raise Bid' });
            await bid.fill('2');
            await raise.click();
            await expect(page.getByText('Wait for the save to finish.')).toBeAttached();
            await expect(bid).toHaveValue('2');
            await page.evaluate(() => {
                (window as unknown as { saving: { current: boolean } }).saving.current = false;
            });
            await raise.click();
            await expect(bid).toHaveValue('3');
        }
    );
});

test.describe("the reference's error summary", () => {
    let drawn = '';
    test.beforeAll(async () => {
        test.setTimeout(120_000);
        drawn = await drawnUnderStatus('InviteForm', '');
    });
    for (const way of WAYS)
        test(
            `takes focus on its heading, and a line in it moves focus to its field, in ${way}`,
            { tag: '@no-webkit' },
            async ({ page }) => {
                const { html, js } = plainOf('errorSummary');
                await servePage(page, {
                    title: 'Invite a player',
                    body: way === 'React' ? '<div id="root"></div>' : html,
                    script:
                        way === 'React'
                            ? drawn
                            : js.replace('@jasonsdevspace/design-kit/controls', './controls.js'),
                });
                await page.getByRole('button', { name: 'Send the invitation' }).click();
                await expect(
                    page.getByRole('heading', { name: 'Error: 2 fields need attention' })
                ).toBeFocused();
                await page.getByRole('link', { name: 'Email address: Enter a value.' }).click();
                await expect(page.getByLabel('Email address')).toBeFocused();
            }
        );
});

test.describe("the reference's load said on the status line", () => {
    let drawn = '';
    test.beforeAll(async () => {
        test.setTimeout(120_000);
        drawn = await drawnUnderStatus('SortProducts', 'load={window.load}');
    });
    test(
        "says a wait that lasts, then the newest choice's result alone",
        { tag: '@no-webkit' },
        async ({ page }) => {
            await servePage(page, {
                title: 'Products',
                // Each load ends when the test says so.
                head: `<script>
window.ends = {};
window.load = (by) => new Promise((end) => { window.ends[by] = () => end('Sorted by ' + by + '.'); });
</script>`,
                body: '<div id="root"></div>',
                script: drawn,
            });
            const end = (by: string) =>
                page.evaluate((name) => {
                    (window as unknown as { ends: Record<string, () => void> }).ends[name]?.();
                }, by);
            const sort = page.getByRole('combobox', { name: 'Sort by' });
            await sort.selectOption('price');
            await sort.selectOption('relevance');
            await end('price');
            // The older load has ended, and the newer one is still waited for.
            await expect(page.getByText('Loading the products.')).toBeAttached();
            await expect(page.getByText('Sorted by price.')).not.toBeAttached();
            await end('relevance');
            await expect(page.getByText('Sorted by relevance.')).toBeAttached();
        }
    );
});
