import { expect, type Locator, type Page, test } from '@playwright/test';

import { box, colorOf, forceColors, ringByKeyboard, style, writePage } from './page.js';

/*
 * A row that is off, a link or a button, in a plain list and in a list of options: a link row
 * marked aria-disabled in the muted color with the plain pointer and no underline under a pointer,
 * a press or, in a list of options, the keyboard, the off link row the reference writes with no href keeping its stop and the ring a
 * live link row has, both in the system's gray in forced colors, and every off row's title at the
 * normal weight where a live one's is at the medium weight.
 */

/** A row's words, a title alone, as a plain list or a list of options writes them. */
const words = (title: string): string =>
    `<span class="dk-row-text"><span class="dk-row-title">${title}</span></span>`;

/** A live link row, a link row marked off with its href and with none, and two off button rows. */
const rowsOf = (name: string): string =>
    `<li><a class="dk-row" href="#${name}-live">${words(`${name}, live link`)}</a></li>` +
    `<li><a class="dk-row" href="#${name}-off" aria-disabled="true">${words(`${name}, off link`)}</a></li>` +
    `<li><a class="dk-row" role="link" aria-disabled="true" tabindex="0">${words(`${name}, off link with no address`)}</a></li>` +
    `<li><button type="button" class="dk-row">${words(`${name}, live button`)}</button></li>` +
    `<li><button type="button" class="dk-row" disabled>${words(`${name}, disabled button`)}</button></li>` +
    `<li><button type="button" class="dk-row" aria-disabled="true">${words(`${name}, off button`)}</button></li>`;

const open = (page: Page) =>
    writePage(page, {
        title: 'Filters',
        body:
            '<main class="dk-page"><h1>Filters</h1>' +
            `<ul class="dk-rows" role="list" aria-label="Plain">${rowsOf('Plain')}</ul>` +
            `<ul class="dk-rows dk-rows-options" role="list" aria-label="Options">${rowsOf('Options')}</ul>` +
            '</main>',
    });

/** The off link rows of both lists, with an address and with none. */
const offLinks = (page: Page): Promise<Locator[]> =>
    page.locator('a.dk-row[aria-disabled="true"]').all();

/** A weight a token holds, as the browser resolves it. */
const weightOf = (page: Page, token: string): Promise<string> =>
    page.evaluate((name) => {
        const probe = document.createElement('span');
        probe.style.fontWeight = `var(${name})`;
        document.body.append(probe);
        const resolved = getComputedStyle(probe).fontWeight;
        probe.remove();
        return resolved;
    }, token);

test('draws a link row that is off as an off button row is, with no underline under a pointer or a press', async ({
    page,
}) => {
    await open(page);
    const muted = await colorOf(page, 'var(--dk-muted)');
    const links = await offLinks(page);
    expect(links).toHaveLength(4);
    for (const row of links) {
        const name = (await row.textContent()) ?? '';
        await expect(row, name).toHaveCSS('color', muted);
        await expect(row, name).toHaveCSS('cursor', 'default');
        const title = row.locator('.dk-row-title');
        const drawn = await box(row, name);
        await page.mouse.move(drawn.x + 20, drawn.y + drawn.height / 2);
        await expect(title, `${name}, under a pointer`).toHaveCSS('text-decoration-line', 'none');
        await expect(row, `${name}, under a pointer`).toHaveCSS('cursor', 'default');
        await page.mouse.down();
        await expect(title, `${name}, pressed`).toHaveCSS('text-decoration-line', 'none');
        await page.mouse.up();
    }
});

test('draws no underline on an off link row in a list of options after the keyboard, where a live one takes it', async ({
    page,
    browserName,
}) => {
    await open(page);
    const options = page.getByRole('list', { name: 'Options' });
    const live = options.getByRole('link', { name: 'Options, live link' });
    await ringByKeyboard(live, browserName);
    await expect(live.locator('.dk-row-title')).toHaveCSS('text-decoration-line', 'underline');
    for (const name of ['Options, off link', 'Options, off link with no address']) {
        const row = options.getByRole('link', { name, exact: true });
        await ringByKeyboard(row, browserName);
        await expect(row.locator('.dk-row-title'), name).toHaveCSS('text-decoration-line', 'none');
    }
});

test('keeps an off link row with no address a stop, ringed as a live link row is', async ({
    page,
    browserName,
}) => {
    await open(page);
    const ring = (row: Locator) =>
        style(row, 'outline-style', 'outline-width', 'outline-color', 'outline-offset');
    for (const name of ['Plain', 'Options']) {
        const list = page.getByRole('list', { name });
        const live = list.getByRole('link', { name: `${name}, live link` });
        const off = list.getByRole('link', { name: `${name}, off link with no address` });
        await expect(off).toHaveAttribute('aria-disabled', 'true');
        await ringByKeyboard(live, browserName);
        const drawn = await ring(live);
        expect(drawn['outline-style'], `${name}, a live link row's ring`).toBe('solid');
        await ringByKeyboard(off, browserName);
        expect(await ring(off), `${name}, the off row's ring`).toEqual(drawn);
        await expect(off, name).toHaveCSS('cursor', 'default');
    }
});

test(
    'draws an off link row in the system gray in forced colors',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await forceColors(page);
        await open(page);
        const gray = await colorOf(page, 'GrayText');
        for (const row of await offLinks(page))
            await expect(row, (await row.textContent()) ?? '').toHaveCSS('color', gray);
        await expect(page.locator('a.dk-row:not([aria-disabled])').first()).not.toHaveCSS(
            'color',
            gray
        );
    }
);

test("draws an off row's title at the normal weight and a live one's at the medium weight, in a plain list and a list of options", async ({
    page,
}) => {
    await open(page);
    const normal = await weightOf(page, '--dk-weight-normal');
    const medium = await weightOf(page, '--dk-weight-medium');
    expect(Number(normal)).toBeLessThan(Number(medium));
    for (const row of await page.locator('.dk-row').all()) {
        const name = (await row.textContent()) ?? '';
        const off = /off|disabled/.test(name);
        await expect(row.locator('.dk-row-title'), name).toHaveCSS(
            'font-weight',
            off ? normal : medium
        );
    }
});
