import { expect, type Page, test } from '@playwright/test';

import { expectNoFindings } from './audit.js';
import { writePage } from './page.js';

/*
 * The accessibility check the specs share, which fails on a page with a fault, naming the rule, the
 * element and what was measured, and only for a fault in the part it is asked to read, and passes on
 * a page with none.
 */

/** A page with a picture that has no words for it, or has them, beside a paragraph. */
const draw = (page: Page, alt = ''): Promise<void> =>
    writePage(page, {
        title: 'Mugs',
        body: `<main><h1>Mugs</h1><img id="mug" src="data:," width="40" height="40"${alt} /><p id="words">A mug.</p></main>`,
    });

/** What the check says as it fails, or nothing where it passes. */
const said = async (check: Promise<void>): Promise<string> =>
    check.then(
        () => '',
        (error: unknown) => String(error)
    );

test('fails on a fault with its rule and its element, and says which case failed', async ({
    page,
}) => {
    await draw(page);
    const failure = await said(expectNoFindings(page, { at: 'in the light theme' }));
    expect(failure).toContain('image-alt at #mug');
    expect(failure).toContain('in the light theme');
});

test('says the contrast it measured where words are too faint', async ({ page }) => {
    await draw(page, ' alt="A blue mug"');
    await page.addStyleTag({ content: '#words { color: #bbb; background: #fff; }' });
    const failure = await said(expectNoFindings(page));
    expect(failure).toContain('color-contrast at #words');
    expect(failure).toContain('insufficient color contrast of');
});

test('passes on a page with no fault', async ({ page }) => {
    await draw(page, ' alt="A blue mug"');
    await expectNoFindings(page);
});

test('reads only the part of the page it is asked to', async ({ page }) => {
    await draw(page);
    await expectNoFindings(page, { include: '#words' });
    expect(await said(expectNoFindings(page, { include: 'main' }))).toContain('image-alt at #mug');
});
