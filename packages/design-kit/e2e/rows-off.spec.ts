import { readFileSync } from 'node:fs';

import { expect, type Locator, type Page, test } from '@playwright/test';

import {
    box,
    colorOf,
    forceColors,
    frames,
    ORIGIN,
    ringByKeyboard,
    servePage,
    style,
    writePage,
} from './page.js';

/*
 * An off link row in a plain list and in a list of options is muted with the plain pointer, and
 * takes no underline under a pointer, a press or, in a list of options, the keyboard. The row the
 * reference writes with no href keeps its stop and the ring a live link row has. Off rows take the
 * system's gray in forced colors, and every off row's title, a link's or a button's, is at the
 * normal weight where a live one's is at the medium weight. The off link row the reference writes
 * now, which keeps its href, is passed by Safari's Tab as the live rows are and reached by every
 * other Tab, keeps focus as it turns off and on, and goes nowhere by any press the reference's
 * listener stops, a row drawn after it runs and a router of the page's own included.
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

/** The off row's list and the listener that stops its press, as the reference prints them. */
const OFF_ROW = (() => {
    const reference = readFileSync(new URL('../REFERENCE.md', import.meta.url), 'utf8');
    const section = reference.slice(reference.indexOf('#### A row that is off'));
    const html = /^```html\n([\s\S]*?)^```/m.exec(section)?.[1];
    const script = /^```js\n([\s\S]*?)^```/m.exec(section)?.[1];
    if (!html || !script)
        throw new Error("expected the reference to print an off row's list and its listener");
    return { html, script };
})();

/** A live link row, added after the reference's two. */
const CRUX = `<li><a class="dk-row" href="./crux/">${words('Crux')}</a></li>`;

/** The reference's list between two fields, with a live row and a button after it, served with its listener. */
const openReference = (page: Page): Promise<void> =>
    servePage(page, {
        title: 'Brands',
        body:
            '<main class="dk-page"><h1>Brands</h1><input aria-label="Search">' +
            OFF_ROW.html.replace('</ul>', `${CRUX}</ul>`) +
            '<button type="button" class="dk-button">Apply</button><input aria-label="Notes"></main>',
        script: OFF_ROW.script,
    });

/** The first word of what holds focus at each press of a key from the search field until the notes. */
const stops = async (page: Page, key: string): Promise<string[]> => {
    await page.getByRole('textbox', { name: 'Search' }).focus();
    const seen: string[] = [];
    for (let step = 0; step < 8; step++) {
        await page.keyboard.press(key);
        const at = await page.evaluate(
            () =>
                document.activeElement?.getAttribute('aria-label') ??
                document.activeElement?.textContent.trim() ??
                ''
        );
        if (at === 'Notes') return seen;
        seen.push(at.split(/\s+/)[0] ?? '');
    }
    throw new Error(`expected ${key} to reach the notes, it stopped at ${seen.join(', ')}`);
};

test("passes over the reference's off link row by Safari's Tab, as it passes the live rows, and stops on every row by Option+Tab", async ({
    page,
    browserName,
}) => {
    test.skip(
        browserName !== 'webkit' || process.platform !== 'darwin',
        "Safari's setting for Tab is the Mac's"
    );
    await openReference(page);
    expect(await stops(page, 'Tab'), 'by Tab').toEqual([]);
    expect(await stops(page, 'Alt+Tab'), 'by Option+Tab').toEqual([
        'Acme',
        'Bolt',
        'Crux',
        'Apply',
    ]);
});

test("stops Tab on the reference's off link row where Tab stops on the live rows", async ({
    page,
    browserName,
}) => {
    test.skip(browserName === 'webkit', "Safari's Tab passes over every row, as held above");
    await openReference(page);
    expect(await stops(page, 'Tab')).toEqual(['Acme', 'Bolt', 'Crux', 'Apply']);
});

test("keeps focus on a link row as it turns off and on, by the reference's steps", async ({
    page,
}) => {
    await openReference(page);
    const row = page.getByRole('link', { name: /^Bolt/ });
    await row.focus();
    for (const off of [false, true, false]) {
        await row.evaluate((element, turnOff) => {
            if (turnOff) element.setAttribute('aria-disabled', 'true');
            else element.removeAttribute('aria-disabled');
        }, off);
        // Past the frames a browser takes to drop focus from a control that can no longer hold it.
        await frames(page);
        await expect(row, off ? 'turned off' : 'turned on').toBeFocused();
    }
});

/** The off row a case presses: the reference's own, or one the page draws once its listener has run. */
type Row = 'Bolt' | 'Dune';

/** Each press a visitor or a script can give a row, with the row it is given to. */
interface Press {
    readonly name: string;
    readonly row: Row;
    /** Whether a router of the page's own listens for the press on the html element. */
    readonly router?: boolean;
    readonly press: (row: Locator, page: Page) => Promise<void>;
}

const PRESSES: readonly Press[] = [
    ...(
        [
            ['a click', {}],
            ['a Shift click', { modifiers: ['Shift'] }],
            ['a Cmd or Ctrl click', { modifiers: ['ControlOrMeta'] }],
            ['a middle click', { button: 'middle' }],
        ] satisfies [string, Parameters<Locator['click']>[0]][]
    ).map(([name, options]) => ({
        name,
        row: 'Bolt' as const,
        press: (row: Locator) => row.click({ ...options, force: true }),
    })),
    ...(['Enter', 'Shift+Enter', 'ControlOrMeta+Enter'] as const).map((key) => ({
        name: key.replace('ControlOrMeta', 'Cmd or Ctrl'),
        row: 'Bolt' as const,
        press: async (row: Locator, page: Page) => {
            await row.focus();
            await page.keyboard.press(key);
        },
    })),
    {
        name: "a script's click(), as a reader's activation sends",
        row: 'Bolt',
        press: (row) => row.evaluate((element: HTMLElement) => element.click()),
    },
    {
        name: 'a click on an off row drawn after the listener ran',
        row: 'Dune',
        press: (row) => row.click({ force: true }),
    },
    {
        name: "a click, under a router of the page's own on the html element",
        row: 'Bolt',
        router: true,
        press: (row) => row.click({ force: true }),
    },
];

/** The addresses of the off rows, the reference's and the one drawn later. */
const OFF_PATHS = new Set(['/bolt/', '/dune/']);

/** Long enough for a press that got through to ask for its page or open a tab, in every engine. */
const SETTLE = 1000;

for (const { name, row, router = false, press } of PRESSES) {
    test(`goes nowhere from the reference's off link row by ${name}, where the live row goes`, async ({
        page,
        context,
    }) => {
        await openReference(page);
        if (row === 'Dune')
            await page
                .getByRole('list', { name: 'Brands' })
                .evaluate((list) =>
                    list.insertAdjacentHTML(
                        'beforeend',
                        '<li><a class="dk-row" href="./dune/" aria-disabled="true">' +
                            '<span class="dk-row-text"><span class="dk-row-title">Dune</span></span></a></li>'
                    )
                );
        if (router)
            // A router routes a press on a link in the bubble phase unless the press was stopped.
            await page.evaluate(() => {
                document.documentElement.addEventListener('click', (event) => {
                    const link =
                        event.target instanceof Element ? event.target.closest('a[href]') : null;
                    if (!(link instanceof HTMLAnchorElement) || event.defaultPrevented) return;
                    event.preventDefault();
                    history.pushState(null, '', link.href);
                });
            });
        const through: string[] = [];
        context.on('request', (request) => {
            if (OFF_PATHS.has(new URL(request.url()).pathname))
                through.push(`a request for ${request.url()}`);
        });
        context.on('page', (other) => through.push(`a page at ${other.url()}`));
        await press(page.getByRole('link', { name: new RegExp(`^${row}`) }), page);
        expect(page.url(), 'the address just after the press').toBe(`${ORIGIN}/`);
        await page.waitForTimeout(SETTLE);
        expect(through, 'what the press asked for').toEqual([]);
        expect(page.url(), 'the address once the press has settled').toBe(`${ORIGIN}/`);
        await page.getByRole('link', { name: 'Acme', exact: true }).click();
        await expect(page).toHaveURL(`${ORIGIN}/acme/`);
    });
}
