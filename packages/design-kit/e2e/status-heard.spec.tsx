import { expect, test } from '@playwright/test';

import { SAID_FOR } from '../src/line.js';
import { PUT_IN_AFTER } from '../src/put-in.js';
import { bundle } from './bundle.js';
import { hear, heardWhereWritten, hearing, servePage, stillClock } from './page.js';

/*
 * A side panel of filters, drawn with React, whose count is said on a line of its own while the
 * panel is open as a modal dialog and on the page's line as it closes, each heard where it is
 * written, in every engine, since each engine makes the page behind a modal dialog inert itself.
 */

/** What the spec sets of a part that says its words by `useSaid`. */
type SaidPage = {
    heard: string[];
    inside: string[];
    said: Record<'panel', { words: (words: string) => void }>;
};

let app = '';
test.beforeAll(async () => {
    test.setTimeout(120_000);
    app = hearing('#outer > [role="log"]', { judge: true }) + (await bundle('status-page.tsx'));
});

const said = (page: import('@playwright/test').Page) =>
    page.evaluate(() => {
        const { heard, inside } = window as unknown as SaidPage;
        return { heard, inside };
    });

/** The page drawn and its panel opened, the panel's line heard under `inside`. */
const openPanel = async (page: import('@playwright/test').Page) => {
    await servePage(page, { title: 'Status', body: '<div id="root"></div>', script: app });
    // The first words leave the line two seconds after they are put in, as all words on a status
    // line do, so a first look that comes later, as from a worker still starting, finds it empty.
    // The words the line was given are kept by the hearing from the page's start, and read here.
    await expect.poll(async () => (await said(page)).heard).toEqual(['Loaded.']);
    await page.locator('#filters-button').click();
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
    await page.evaluate(hear, { line: '#filters > [role="log"]', into: 'inside', judge: true });
};

test("hears the panel's count where it is written and the page's as the panel closes", async ({
    page,
}) => {
    await openPanel(page);
    await page.locator('#in-stock').click();
    await expect(page.locator('#filters > [role="log"]')).toHaveText('3 results.');
    await page.locator('#show-results').click();
    await expect(page.locator('#outer > [role="log"]')).toHaveText('3 results.');
    expect(await said(page)).toEqual({ heard: ['Loaded.', '3 results.'], inside: ['3 results.'] });
    await heardWhereWritten(page, 'inside');
    await heardWhereWritten(page);
});

test("hears useSaid's words on the open panel's own line, under the panel's provider", async ({
    page,
}) => {
    await openPanel(page);
    await page.evaluate(() => {
        (window as unknown as SaidPage).said.panel.words('9 results.');
    });
    await expect(page.locator('#filters > [role="log"]')).toHaveText('9 results.');
    // The page's first words may have left its line by now, as words do after two seconds, so what
    // the line was given is read: nothing after them, the panel's words on the panel's line alone.
    expect(await said(page)).toEqual({ heard: ['Loaded.'], inside: ['9 results.'] });
    await heardWhereWritten(page, 'inside');
    await heardWhereWritten(page);
});

test("keeps the page's words on its line for as long as any words stay while the panel speaks", async ({
    page,
}) => {
    // On a clock that stands still, so the page's words are on its line when the panel speaks,
    // however slow the runner, and each read below falls at a time the test sets.
    await stillClock(page.clock);
    await servePage(page, { title: 'Status', body: '<div id="root"></div>', script: app });
    const line = page.locator('#outer > [role="log"]');
    // React may run the first effect, which says the page's words, in a task after the page loads,
    // so the clock steps a millisecond at a time until they are in, and counts from there.
    for (let waited = 0; waited < SAID_FOR && (await line.textContent()) !== 'Loaded.'; waited += 1)
        await page.clock.runFor(1);
    await expect(line).toHaveText('Loaded.');
    await page.locator('#filters-button').click();
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
    const panelLine = page.locator('#filters > [role="log"]');
    // How long the clock has run since the page's words went in.
    let since = 0;
    const step = async (ms: number) => {
        await page.clock.runFor(ms);
        since += ms;
    };
    await page.evaluate(() => {
        (window as unknown as SaidPage).said.panel.words('9 results.');
    });
    // Likewise until the panel's words are in, short of the page's time.
    await step(PUT_IN_AFTER);
    while (since < SAID_FOR - 1 && (await panelLine.textContent()) !== '9 results.') await step(1);
    await expect(panelLine).toHaveText('9 results.');
    await expect(line).toHaveText('Loaded.');
    // Still there a millisecond before the page's words have been in for SAID_FOR, and gone at it.
    await step(SAID_FOR - 1 - since);
    await expect(line).toHaveText('Loaded.');
    await step(1);
    await expect(line).toHaveText('');
});
