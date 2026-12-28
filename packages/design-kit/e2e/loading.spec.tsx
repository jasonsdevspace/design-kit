import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { loading, loadingByLine } from '../examples/examples.js';
import { expectNoFindings } from './audit.js';
import { forceColors, sideways, style, writePage } from './page.js';
import { cutOff, SPACED } from './spacing.js';
import { textSize } from './text-size.js';

/*
 * A part of the page that is loading, as the reference draws it: its line out of sight until the
 * wait outlasts --dk-wait, so a fast answer shows nothing, the delay kept under reduced motion and
 * in forced colors, then shown in the muted text in both themes, whole under wider text spacing and
 * at 320px with twice the text size, with no audit findings. A part named by its line keeps that
 * name, read from Chromium's own tree, while the line waits out of the tree and once it shows, with
 * no audit findings, and takes its heading's name, its role and focus in the one change that takes
 * the line out. Outside a kept room, a busy part's line in an inline block keeps it as wide as the
 * line's words.
 */

const BODY = `<main><h1>Shop</h1>${renderToStaticMarkup(loading)}</main>`;

const line = (page: Page) => page.locator('.dk-loading');
const shown = async (page: Page) => (await style(line(page), 'visibility'))['visibility'];

/** Draws the page with a wait of the length given, in the theme given. */
const draw = (page: Page, wait: string, theme: 'light' | 'dark' = 'light', css = '') =>
    writePage(page, {
        title: 'Loading',
        body: BODY,
        theme,
        css: `:root { --dk-wait: ${wait}; }${css}`,
    });

for (const motion of ['no-preference', 'reduce'] as const) {
    test(`keeps the loading line out of sight for the wait, then shows it, with motion ${motion}`, async ({
        page,
    }) => {
        await page.emulateMedia({ reducedMotion: motion });
        // Ten seconds of wait, so the line's state before it ends is read with time to spare.
        await draw(page, '10s');
        expect(await shown(page)).toBe('hidden');
        await draw(page, '50ms');
        await expect.poll(() => shown(page)).toBe('visible');
    });
}

test('keeps the wait in forced colors', async ({ page }) => {
    await forceColors(page);
    await draw(page, '10s');
    expect(await shown(page)).toBe('hidden');
    await draw(page, '50ms');
    await expect.poll(() => shown(page)).toBe('visible');
});

for (const theme of ['light', 'dark'] as const) {
    test(`draws the line in the muted text, with no audit findings, in the ${theme} theme`, async ({
        page,
    }) => {
        await draw(page, '0s', theme);
        await expect.poll(() => shown(page)).toBe('visible');
        const muted = await page.evaluate(() => {
            const probe = document.createElement('span');
            probe.style.color = 'var(--dk-muted)';
            document.body.append(probe);
            const color = getComputedStyle(probe).color;
            probe.remove();
            return color;
        });
        expect((await style(line(page), 'color'))['color']).toBe(muted);
        // The region is no longer busy for the audit, as a page takes the mark away once drawn.
        await page.locator('[aria-busy]').evaluate((region) => {
            region.removeAttribute('aria-busy');
        });
        await expectNoFindings(page);
    });
}

test('keeps its words whole under wider spacing and at 320px with twice the text size', async ({
    page,
}) => {
    await draw(page, '0s', 'light', SPACED);
    await expect.poll(() => shown(page)).toBe('visible');
    expect(await cutOff(page, '.dk-loading')).toEqual([]);
    await textSize(page, 2);
    await writePage(page, { title: 'Loading', body: BODY, width: 320, height: 640 });
    await expect.poll(() => shown(page)).toBe('visible');
    expect(await sideways(page)).toBe(0);
    expect(await cutOff(page, '.dk-loading')).toEqual([]);
});

test('keeps a busy part in an inline block as wide as its line, outside a kept room', async ({
    page,
}) => {
    await writePage(page, {
        title: 'Loading',
        body: `<main><h1>Shop</h1><div id="holder" style="display: inline-block">${renderToStaticMarkup(loading)}</div></main>`,
    });
    const [holder, words] = await page.evaluate(() => {
        const line = document.querySelector('.dk-loading');
        const box = document.querySelector('#holder');
        if (!line || !box) throw new Error('expected the line in its holder');
        const range = document.createRange();
        range.selectNodeContents(line);
        return [box.getBoundingClientRect().width, range.getBoundingClientRect().width];
    });
    expect(words, 'the words of the line').toBeGreaterThan(0);
    expect(holder).toBeGreaterThanOrEqual(words - 0.5);
});

/** A band a visitor would jump to, named by its loading line while it waits. */
const BAND =
    '<section class="dk-band" aria-labelledby="install-loading" aria-busy="true">' +
    '<p id="install-loading" class="dk-loading">Loading the install steps.</p></section>';

/** The parts named by their line, each by the element that is named. */
const NAMED = [
    {
        part: 'an article',
        body: renderToStaticMarkup(loadingByLine),
        selector: 'article',
        role: 'article',
        name: 'Loading the product.',
    },
    {
        part: 'a band',
        body: BAND,
        selector: 'section',
        role: 'region',
        name: 'Loading the install steps.',
    },
] as const;

/** What Chromium's own accessibility tree holds for an element. */
interface Read {
    readonly ignored: boolean;
    readonly role: unknown;
    readonly name: unknown;
    readonly focused: boolean;
}

/**
 * Reads the element the selector finds from Chromium's own accessibility tree, through the
 * DevTools protocol, rather than from a name the test works out itself. Chromium brings its style,
 * layout and tree up to date before it answers, so a read straight after a change sees the change.
 */
const tree = async (page: Page, selector: string): Promise<Read> => {
    const session = await page.context().newCDPSession(page);
    try {
        const { result } = await session.send('Runtime.evaluate', {
            expression: `document.querySelector(${JSON.stringify(selector)})`,
        });
        const { objectId } = result;
        if (objectId === undefined) throw new Error(`no element at ${selector}`);
        const { nodes } = await session.send('Accessibility.getPartialAXTree', {
            objectId,
            fetchRelatives: false,
        });
        const [node] = nodes;
        if (node === undefined) throw new Error(`no node in the tree for ${selector}`);
        return {
            ignored: node.ignored,
            role: node.role?.value,
            name: node.name?.value ?? '',
            focused:
                node.properties?.some(({ name, value }) => name === 'focused' && value.value) ??
                false,
        };
    } finally {
        await session.detach();
    }
};

/** Draws a part named by its line with a wait of the length given. */
const drawNamed = (page: Page, body: string, wait: string) =>
    writePage(page, {
        title: 'Loading',
        body: `<main><h1>Shop</h1>${body}</main>`,
        css: `:root { --dk-wait: ${wait}; }`,
    });

test.describe('a part named by its loading line, in the tree Chromium builds', () => {
    test.skip(({ browserName }) => browserName !== 'chromium', 'the tree is read through Chromium');

    for (const { part, body, selector, role, name } of NAMED) {
        test(`names ${part} by its line while the line waits out of the tree`, async ({ page }) => {
            // Ten seconds of wait, so the tree is read while the line is still out of sight.
            await drawNamed(page, body, '10s');
            expect(await shown(page)).toBe('hidden');
            expect((await tree(page, '.dk-loading')).ignored, 'the line').toBe(true);
            expect(await tree(page, selector)).toMatchObject({ ignored: false, role, name });
        });

        test(`keeps the name of ${part} once its line shows`, async ({ page }) => {
            await drawNamed(page, body, '50ms');
            await expect.poll(() => shown(page)).toBe('visible');
            expect((await tree(page, '.dk-loading')).ignored, 'the line').toBe(false);
            expect(await tree(page, selector)).toMatchObject({ ignored: false, role, name });
        });

        test(`draws ${part} named by its line with no audit findings`, async ({ page }) => {
            await drawNamed(page, body, '0s');
            await expect.poll(() => shown(page)).toBe('visible');
            // The part is no longer busy for the audit, as a page takes the mark away once drawn.
            await page.locator('[aria-busy]').evaluate((region) => {
                region.removeAttribute('aria-busy');
            });
            await expectNoFindings(page);
        });
    }

    test('leaves a band with no name and no region where the line goes and the name stays', async ({
        page,
    }) => {
        await drawNamed(page, BAND, '10s');
        expect(await tree(page, 'section')).toMatchObject({ role: 'region' });
        await page.locator('section').evaluate((band) => {
            band.querySelector('.dk-loading')?.remove();
            band.removeAttribute('aria-busy');
        });
        const read = await tree(page, 'section');
        expect(read.name).toBe('');
        expect(read.role).not.toBe('region');
    });

    test('names the part by its heading and moves focus to it in the change that takes the line out', async ({
        page,
    }) => {
        await drawNamed(page, renderToStaticMarkup(loadingByLine), '10s');
        // Focus landed on the part while it waited, as on a view a link has just opened.
        await page.locator('article').evaluate((article: HTMLElement) => {
            article.focus();
        });
        expect(await tree(page, 'article')).toMatchObject({
            name: 'Loading the product.',
            focused: true,
        });
        await page.locator('article').evaluate((article) => {
            const heading = document.createElement('h2');
            heading.id = 'product';
            heading.tabIndex = -1;
            heading.textContent = 'Ceramic mug';
            const hadFocus = document.activeElement === article;
            article.querySelector('.dk-loading')?.replaceWith(heading);
            article.setAttribute('aria-labelledby', 'product');
            article.removeAttribute('aria-busy');
            if (hadFocus) heading.focus();
        });
        // Read once, with no wait, so a name or a role that follows a step later fails.
        expect(await tree(page, 'article')).toMatchObject({
            ignored: false,
            role: 'article',
            name: 'Ceramic mug',
        });
        expect(await tree(page, 'h2')).toMatchObject({ name: 'Ceramic mug', focused: true });
    });
});
