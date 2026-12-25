import { expect, test } from '@playwright/test';

import { ABOUT, BASE } from '../src/routes.js';
import { PAGES } from './pages.js';
import { ownSwitch } from './parts.js';

/*
 * The site's explainer, How it works: marked as the current page, led to by every other page's
 * footer, and leading back to the site, with how to set design-kit up and who made it.
 */

test.describe('the explainer', () => {
    test('marks itself the current page, and leads back to the site', async ({ page }) => {
        await page.goto(ABOUT);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page.getByRole('link', { name: 'See every control' })).toHaveAttribute(
            'href',
            `${BASE}controls/`
        );
        await expect(
            page.getByRole('contentinfo').getByRole('link', { name: 'How it works' })
        ).toHaveAttribute('aria-current', 'page');
        await expect(page.getByRole('banner').locator('.dk-site-brand')).toHaveAttribute(
            'href',
            '/'
        );
        // The theme is chosen at the top of the page, as on every other page, so the footer holds
        // no switch of its own.
        await expect(ownSwitch(page)).toBeVisible();
        await expect(page.locator('body > .dk-footer .dk-theme-switch')).toHaveCount(0);
        const headings = page.locator('main.dk-explainer > section > h2');
        expect(await headings.count()).toBeGreaterThan(0);
        await expect(headings.and(page.locator(':not([id])'))).toHaveCount(0);
    });

    test("is where every other page's footer says how it works", async ({ page }) => {
        for (const path of PAGES.filter((each) => each !== ABOUT)) {
            await page.goto(path);
            // The page's own footer, not a picture of one on the page chrome page.
            const links = page
                .locator('body > .dk-footer')
                .getByRole('link', { name: 'How it works' });
            await expect(links, path).toHaveCount(1);
            await expect(links, path).toHaveAttribute('href', ABOUT);
        }
    });

    test('says how to set the kit up, before what happens as a page loads', async ({ page }) => {
        await page.goto(ABOUT);
        const headings = await page
            .locator('main.dk-explainer > section > h2')
            .evaluateAll((all) => all.map((heading) => heading.id));
        expect(headings.slice(0, 2)).toEqual(['setup', 'loading']);
        await expect(page.locator('section:has(> #setup) code').first()).toHaveText(
            'npm install --save-exact @jasonsdevspace/design-kit'
        );
    });

    test("says who made design-kit, with links to the maker's GitHub profile and the portfolio's page on it", async ({
        page,
    }) => {
        await page.goto(ABOUT);
        const section = page.locator('section:has(> #who)');
        await expect(section.getByRole('heading', { name: 'Who made it' })).toBeVisible();
        await expect(section.getByRole('link', { name: 'his GitHub profile' })).toHaveAttribute(
            'href',
            'https://github.com/jasonsdevspace'
        );
        await expect(
            section.getByRole('link', { name: 'his portfolio’s page on design-kit' })
        ).toHaveAttribute('href', 'https://jasonsdevspace.com/projects/design-kit/');
    });
});
