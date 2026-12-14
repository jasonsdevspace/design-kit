import { expect, test } from '@playwright/test';

import { bundle } from './bundle.js';
import { hear, heardWhereWritten, hearing, servePage } from './page.js';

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

/** The page drawn and its panel opened, the panel's line heard under `inside`. */
const openPanel = async (page: import('@playwright/test').Page) => {
    await servePage(page, { title: 'Status', body: '<div id="root"></div>', script: app });
    await expect(page.locator('#outer > [role="log"]')).toHaveText('Loaded.');
    await page.locator('#filters-button').click();
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
    await page.evaluate(hear, { line: '#filters > [role="log"]', into: 'inside', judge: true });
};

const said = (page: import('@playwright/test').Page) =>
    page.evaluate(() => {
        const { heard, inside } = window as unknown as SaidPage;
        return { heard, inside };
    });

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
    await expect(page.locator('#outer > [role="log"]')).toHaveText('Loaded.');
    expect(await said(page)).toEqual({ heard: ['Loaded.'], inside: ['9 results.'] });
    await heardWhereWritten(page, 'inside');
    await heardWhereWritten(page);
});
