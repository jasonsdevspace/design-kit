import { expect, type Locator, type Page, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { footer, siteHeader, strip } from '../examples/examples.js';
import { Toast } from '../src/react.js';
import { box, lengthOf, sideways, writePage } from './page.js';
import { doubled } from './text-size.js';

/** Where an element ends, down the page. */
const bottom = (drawn: { y: number; height: number }): number => drawn.y + drawn.height;

/*
 * A page that ends in a footer, its strip, site header, content page and footer the parts of a
 * column at least the screen's height whose main grows: the class on the body, or on the element a
 * script draws into, standing a short page's footer at the screen's foot and leaving a long page's
 * footer a step under its content with nothing pinned and every part where it stood without the
 * class, a plain main's last margin folded into the footer's step as in block flow, as tall as what
 * it holds in a picture and on paper, the footer clear of a shown toast on either mount, and a link
 * hidden until focus at its own width once shown.
 */

const SHORT = '<main id="main-content" class="dk-page"><h1>About</h1></main>';
const LONG_MAIN = `<main id="main-content" class="dk-page"><h1>About</h1>${'<p>One phone passed around the table keeps the score for every player, round after round.</p>'.repeat(30)}</main>`;

/** Where the column's class goes: on the body, or on a script's root inside it. */
type Mount = 'body' | 'root';

/** The column's parts, the content given among them and anything else after the footer. */
const parts = (main: string, after = ''): string =>
    renderToStaticMarkup(strip) +
    renderToStaticMarkup(siteHeader) +
    main +
    renderToStaticMarkup(footer) +
    after;

/** The page with its column, on the body or a script's root, with the class or without it. */
const openColumn = async (
    page: Page,
    {
        mount,
        main = SHORT,
        after = '',
        width = 1280,
        height = 800,
        classes = 'dk-footer-page',
    }: {
        readonly mount: Mount;
        readonly main?: string;
        readonly after?: string;
        readonly width?: number;
        readonly height?: number;
        readonly classes?: string;
    }
): Promise<Locator> => {
    const inner = parts(main, after);
    await writePage(page, {
        width,
        height,
        title: 'About',
        body: mount === 'root' ? `<div class="${classes}" id="root">${inner}</div>` : inner,
    });
    if (mount === 'body' && classes)
        await page.evaluate((names) => {
            document.body.className = names;
        }, classes);
    return page.locator(mount === 'root' ? '#root' : 'body');
};

/** How tall the document is, to compare with the screen's height. */
const pageLength = (page: Page): Promise<number> =>
    page.evaluate(() => document.documentElement.scrollHeight);

/** Where the footer ends, down the screen, to the pixel. */
const footerFoot = async (page: Page): Promise<number> =>
    Math.round(bottom(await box(page.locator('.dk-footer'), 'the footer')));

/** The room between the content's end and the footer's top, to the pixel. */
const roomBeforeFooter = async (page: Page): Promise<number> =>
    Math.round(
        (await box(page.locator('.dk-footer'), 'the footer')).y -
            bottom(await box(page.locator('main'), 'the main content'))
    );

/**
 * Checks the page given is short: drawn in plain block flow, without the column's class, its
 * footer ends above the screen's foot, so the footer's place at the foot is the column's doing.
 */
const expectShort = async (
    page: Page,
    browserName: string,
    {
        mount,
        width = 1280,
        height = 800,
        double = false,
    }: {
        readonly mount: Mount;
        readonly width?: number;
        readonly height?: number;
        readonly double?: boolean;
    }
): Promise<void> => {
    await openColumn(page, { mount, width, height, classes: '' });
    if (double) await doubled(page, browserName);
    expect(
        await footerFoot(page),
        "the short page's footer ends above the screen's foot"
    ).toBeLessThan(height);
};

for (const mount of ['body', 'root'] as const) {
    for (const [width, height] of [
        [320, 640],
        [1280, 800],
    ] as const) {
        test(`stands a short page's footer at the screen's foot, the class on the ${mount}, at ${String(width)} by ${String(height)}`, async ({
            page,
            browserName,
        }) => {
            await expectShort(page, browserName, { mount, width, height });
            await openColumn(page, { mount, width, height });
            expect(await footerFoot(page)).toBe(height);
            expect(await pageLength(page)).toBe(height);
            expect(await sideways(page)).toBe(0);
        });

        test(`leaves a long page's footer a step under its content with nothing pinned, the class on the ${mount}, at ${String(width)} by ${String(height)}`, async ({
            page,
        }) => {
            const column = await openColumn(page, { mount, main: LONG_MAIN, width, height });
            await expect(column).toHaveCSS('display', 'flex');
            expect(await roomBeforeFooter(page)).toBe(await lengthOf(page, 'var(--dk-space-6)'));
            expect(await pageLength(page)).toBeGreaterThan(height);
            expect(
                await column.evaluate((element) =>
                    [element, ...element.querySelectorAll('*')]
                        .map((part) => getComputedStyle(part).position)
                        .filter((position) => position === 'fixed' || position === 'sticky')
                )
            ).toEqual([]);
        });
    }

    test(`puts each part of a long page where it stands without the class, the class on the ${mount}`, async ({
        page,
    }) => {
        const tops = async (classes: string): Promise<number[]> => {
            const column = await openColumn(page, { mount, main: LONG_MAIN, classes });
            return column.evaluate((element) =>
                [...element.children].map((part) => part.getBoundingClientRect().top)
            );
        };
        const without = await tops('');
        expect(await tops('dk-footer-page')).toEqual(without);
        await expect(page.locator(mount === 'root' ? '#root' : 'body')).toHaveCSS(
            'display',
            'flex'
        );
    });

    test(`keeps a shown toast clear of a short page's footer, the class on the ${mount}`, async ({
        page,
    }) => {
        await openColumn(page, { mount, after: renderToStaticMarkup(createElement(Toast)) });
        await page.locator('.dk-toast').evaluate((toast) => {
            toast.setAttribute('data-shown', '');
        });
        const room = Number.parseFloat(
            await page.evaluate(() => getComputedStyle(document.body).paddingBottom)
        );
        expect(room).toBeGreaterThan(0);
        // The column is shorter by the body's room on either mount, so the footer rises clear of
        // the toast and nothing scrolls.
        expect(await footerFoot(page)).toBe(800 - Math.round(room));
        expect(await pageLength(page)).toBe(800);
    });

    test(`leaves a plain main's last margin folded into the footer's step, as in block flow, the class on the ${mount}`, async ({
        page,
    }) => {
        // A screen shorter than the page, so the column's height moves nothing.
        const places = async (classes: string) => {
            await openColumn(page, {
                mount,
                height: 100,
                main: '<main><p id="plain">It keeps the score.</p></main>',
                classes,
            });
            const plain = await box(page.locator('#plain'), 'the paragraph');
            const rule = await box(page.locator('.dk-footer'), 'the footer');
            return { top: Math.round(plain.y), footer: Math.round(rule.y) };
        };
        const flow = await places('');
        expect(await places('dk-footer-page')).toEqual(flow);
    });

    test(`stands a short page's footer at the foot at twice the text size, and after the content once it outgrows the screen, the class on the ${mount}`, async ({
        page,
        browserName,
    }) => {
        await expectShort(page, browserName, { mount, double: true });
        await openColumn(page, { mount });
        await doubled(page, browserName);
        expect(await footerFoot(page)).toBe(800);
        await openColumn(page, { mount, main: LONG_MAIN, width: 320, height: 640 });
        await doubled(page, browserName);
        expect(await pageLength(page)).toBeGreaterThan(640);
        expect(await roomBeforeFooter(page)).toBe(await lengthOf(page, 'var(--dk-space-6)'));
        expect(await sideways(page)).toBe(0);
    });
}

test("draws a footer page as tall as what it holds in a picture, where the page's own is the screen's height", async ({
    page,
}) => {
    const live = await openColumn(page, { mount: 'root' });
    expect(Math.round((await box(live)).height)).toBe(800);
    const pictured = await openColumn(page, {
        mount: 'root',
        classes: 'dk-footer-page dk-picture',
    });
    const drawn = await box(pictured);
    expect(drawn.height).toBeLessThan(800);
    expect(await footerFoot(page)).toBe(Math.round(bottom(drawn)));
});

test('prints a footer page as long as what it holds, a column on screen and a block on paper', async ({
    page,
}) => {
    const column = await openColumn(page, { mount: 'root' });
    await expect(column).toHaveCSS('display', 'flex');
    await page.emulateMedia({ media: 'print' });
    await expect(column).toHaveCSS('display', 'block');
    const drawn = await box(column);
    expect(drawn.height).toBeLessThan(800);
    expect(await footerFoot(page)).toBe(Math.round(bottom(drawn)));
});

for (const mount of ['body', 'root'] as const)
    test(`shows a link hidden until focus in a footer page at its words' width, not across the column, the class on the ${mount}`, async ({
        page,
    }) => {
        const column = await openColumn(page, {
            mount,
            width: 400,
            main: `<a class="dk-hidden-until-focus" href="#main-content" id="jump">Skip to the scores</a>${SHORT}`,
        });
        await expect(column).toHaveCSS('display', 'flex');
        const link = page.locator('#jump');
        await link.focus();
        await expect(link).toBeFocused();
        const [width, words] = await link.evaluate((element) => {
            const range = document.createRange();
            range.selectNodeContents(element);
            const { paddingLeft, paddingRight } = getComputedStyle(element);
            return [
                element.getBoundingClientRect().width,
                range.getBoundingClientRect().width +
                    Number.parseFloat(paddingLeft) +
                    Number.parseFloat(paddingRight),
            ];
        });
        expect(width).toBeLessThanOrEqual(Math.ceil(words) + 1);
        expect(width).toBeLessThan((await box(column)).width / 2);
    });
