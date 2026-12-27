import { readFileSync } from 'node:fs';

import { expect, type Page, type Response, test } from '@playwright/test';

import { BASE, NOT_FOUND, ROUTES } from '../src/routes.js';

/*
 * The page GitHub Pages serves for an address the site has no page for. Pages shows the file at the
 * address asked for, so the page is opened here as Pages serves it, the built file with status 404
 * at addresses one folder down and several folders down, where a relative address would lead
 * nowhere. The preview answers an unknown address its own way, so the test serves the file itself.
 * The audits, the reflow, the policy and the budgets are held with every other page's, by the
 * routes. The status the live site answers with is GitHub's, and no test here can see it.
 */

/** Addresses the site has no page for, by how far under the root each is. */
const MISSING = [
    ['one folder down', `${BASE}no-such-page/`],
    ['several folders down', `${BASE}no-such-part/of/the-site/here/`],
] as const;

/** The built file, read once the preview has built the site and before any test runs. */
let built = '';
test.beforeAll(() => {
    built = readFileSync(new URL('../dist/404.html', import.meta.url), 'utf8');
});

/** Opens an address as GitHub Pages answers one it can't find. */
const openMissing = async (page: Page, address: string) => {
    await page.route(
        (url) => url.pathname === address,
        (route) =>
            route.fulfill({ status: 404, contentType: 'text/html; charset=utf-8', body: built })
    );
    const response = await page.goto(address);
    expect(response?.status()).toBe(404);
};

/** The parts of design-kit the page leads to, those the site's navigation names. */
const PARTS = ROUTES.filter(({ nav }) => nav !== null).map(({ path }) => path);

for (const [where, address] of MISSING) {
    test(`an address ${where} shows the page with its sheet, its script and its icon`, async ({
        page,
    }) => {
        const answers: Response[] = [];
        page.on('response', (response) => answers.push(response));
        await openMissing(page, address);
        // The switch shows once the page's own script has run.
        await expect(page.locator('body > .dk-site-header .dk-theme-switch').first()).toBeVisible();
        // The button is drawn in the accent only by the sheet.
        const ground = await page
            .getByRole('main')
            .getByRole('link', { name: 'Go to the front page' })
            .evaluate((link) => getComputedStyle(link).backgroundColor);
        expect(ground).not.toBe('rgba(0, 0, 0, 0)');
        // The preview answers a file it does not have with a page, so each answer is held to its
        // kind as well as its status.
        const kinds = { stylesheet: 'text/css', script: 'text/javascript' } as const;
        for (const [kind, type] of Object.entries(kinds)) {
            const files = answers.filter((each) => each.request().resourceType() === kind);
            expect(files.length, kind).toBeGreaterThan(0);
            for (const file of files) {
                expect(file.status(), file.url()).toBe(200);
                expect(file.headers()['content-type'], file.url()).toContain(type);
            }
        }
        const icons = await page
            .locator('head link[rel~="icon"], head link[rel="apple-touch-icon"]')
            .evaluateAll((links) => links.map((link) => (link as HTMLLinkElement).href));
        expect(icons.length).toBeGreaterThan(0);
        for (const icon of icons) {
            const answer = await page.request.get(icon);
            expect(answer.status(), icon).toBe(200);
            expect(answer.headers()['content-type'], icon).toContain('image/');
        }
    });

    test(`an address ${where} gives links that lead to the site's own pages`, async ({ page }) => {
        await openMissing(page, address);
        const own = new URL(page.url()).origin;
        const pages: readonly string[] = ROUTES.map(({ path }) => path);
        const links = await page
            .locator('a[href]')
            .evaluateAll((all) => all.map((link) => (link as HTMLAnchorElement).href));
        expect(
            links
                .map((href) => new URL(href))
                // The skip link stays on the page, at whatever address it is shown.
                .filter((url) => url.origin === own && url.pathname !== address)
                .map((url) => url.pathname)
                .filter((path) => !pages.includes(path))
        ).toEqual([]);
        await page
            .getByRole('main')
            .getByRole('link', { name: /^Controls/ })
            .click();
        await expect(page).toHaveURL(`${BASE}controls/`);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Controls');
    });

    test.describe(() => {
        test.use({ javaScriptEnabled: false });

        test(`an address ${where} works by keyboard with script off`, async ({ page }) => {
            await openMissing(page, address);
            const main = page.getByRole('main');
            const front = main.getByRole('link', { name: 'Go to the front page' });
            await page.keyboard.press('Tab');
            await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
            await page.keyboard.press('Enter');
            await page.keyboard.press('Tab');
            await expect(front).toBeFocused();
            for (const path of PARTS) {
                await page.keyboard.press('Tab');
                await expect(main.locator(`a[href="${path}"]`)).toBeFocused();
            }
            await front.focus();
            await page.keyboard.press('Enter');
            await expect(page).toHaveURL(BASE);
        });
    });
}

test('says the page was not found, and leads to the front page and the main parts of design-kit', async ({
    page,
}) => {
    await page.goto(NOT_FOUND);
    await expect(page).toHaveTitle('Page not found · design-kit');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
    const links = await page
        .locator('main a')
        .evaluateAll((all) => all.map((link) => link.getAttribute('href')));
    expect(links).toEqual([BASE, ...PARTS]);
});

test("answers on a phone's first screen, before a drawing that is named and whole", async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await page.goto(NOT_FOUND);
    const main = page.getByRole('main');
    const front = main.getByRole('link', { name: 'Go to the front page' });
    await expect(main.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
    await expect(front).toBeInViewport({ ratio: 1 });
    const drawing = main.getByRole('img', { name: /tile marked 404/ });
    const spill = await drawing.evaluate((svg) => {
        const frame = svg.getBoundingClientRect();
        return [...svg.querySelectorAll('rect, path, circle, text')].filter((each) => {
            const box = each.getBoundingClientRect();
            return (
                box.left < frame.left ||
                box.right > frame.right ||
                box.top < frame.top ||
                box.bottom > frame.bottom
            );
        }).length;
    });
    expect(spill, "shapes past the drawing's frame").toBe(0);
    const [button, picture] = [await front.boundingBox(), await drawing.boundingBox()];
    expect((button?.y ?? 0) + (button?.height ?? 0)).toBeLessThan(picture?.y ?? 0);
});

test('starts the main parts of design-kit on the first screen of a tablet held upright', async ({
    page,
}) => {
    await page.setViewportSize({ width: 744, height: 1133 });
    await page.goto(NOT_FOUND);
    const parts = page.getByRole('heading', { name: 'What is in design-kit' });
    await expect(parts).toBeInViewport({ ratio: 1 });
});

test('asks search engines not to list it, claims no address as its own and sends no visitor on', async ({
    page,
}) => {
    await page.goto(NOT_FOUND);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    await expect(
        page.locator('link[rel="canonical"], meta[property^="og:"], meta[name^="twitter:"]')
    ).toHaveCount(0);
    await expect(page.locator('meta[http-equiv="refresh" i]')).toHaveCount(0);
});

test('starts every address on it from the site’s root', () => {
    const addresses = [...built.matchAll(/\s(?:href|src|srcset|poster|action)="([^"]*)"/g)].map(
        (match) => match[1] ?? ''
    );
    expect(addresses.length).toBeGreaterThan(0);
    // From the root, on another site, or a place on this page.
    expect(addresses.filter((each) => !/^(\/(?!\/)|https:\/\/|#)/.test(each))).toEqual([]);
});
