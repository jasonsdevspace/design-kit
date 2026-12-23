import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { command } from '../examples/examples.js';
import { CopyButton, ThemeSwitch } from '../src/react.js';
import { folding, KIT, style } from './page.js';

/*
 * The components on paper, where the browser drops backgrounds: a callout and a code block keep an
 * edge in the line color, a code block and a scrolling table show whole rather than cut at the
 * frame, and what does nothing on paper, the theme switch, the copy button, the skip link, a
 * strip's switches and a site header's tools and pages, does not print, while the header's brand
 * and a nav of the page's own in it do. A site that shows its header's pages on paper prints them,
 * and not their button, whether or not the header folds on a phone. A command prints whole in one
 * edge of the line color without its copy button, and a pinned site header prints where it is
 * written, at the top, after the page has scrolled.
 */

const LONG = 'const answer = '.repeat(20);

const PAGE = `<!doctype html><html lang="en" data-theme="light"><head><title>Print</title>
<style>${KIT} main { width: 320px; }</style></head><body>
<a class="dk-skip" href="#main-content">Skip to content</a>
<main id="main-content" tabindex="-1">
<div class="dk-callout"><div class="dk-callout-body">Saved.</div></div>
<pre class="dk-code"><code>${LONG}</code></pre>
<ol class="dk-steps"><li>The first step</li></ol>
<div class="dk-table-scroll"><table class="dk-table"><tbody><tr><td><code>${'--dk-'.repeat(40)}</code></td><td class="dk-table-number">1234567890</td></tr></tbody></table></div>
<div class="dk-strip"><section class="dk-strip-tools" aria-label="Settings"><button type="button" class="dk-button">Members</button></section></div>
<header class="dk-site-header"><a class="dk-site-brand" id="brand" href="/">Scorekeeper</a><section class="dk-site-header-tools" aria-label="Settings"></section>
<nav aria-label="Site" id="pages"><button type="button" class="dk-button dk-site-pages-button" popovertarget="site-pages">Pages</button>
<ul class="dk-pills" role="list" id="site-pages" popover=""><li><a class="dk-pill" href="/" aria-current="page">Home</a></li><li><a class="dk-pill" href="/about/">About</a></li></ul></nav></header>
<header class="dk-site-header"><a class="dk-site-brand" href="/">Scorekeeper</a><nav aria-label="Account" id="own"><ul class="dk-pills" role="list"><li><a class="dk-pill" id="own-pill" href="/sign-in/">Sign in</a></li></ul></nav></header>
<header class="dk-site-header"><a class="dk-site-brand" id="wrapped-brand" href="/">Scorekeeper</a><div><nav aria-label="Site" id="wrapped"><button type="button" class="dk-button dk-site-pages-button" id="wrapped-button" popovertarget="wrapped-pages">Pages</button>
<ul class="dk-pills" role="list" id="wrapped-pages" popover=""><li><a class="dk-pill" href="/">Home</a></li></ul></nav></div></header>
${renderToStaticMarkup(
    <>
        <ThemeSwitch id="theme" />
        <CopyButton name="install command" />
    </>
).replaceAll(' hidden=""', '')}
</main></body></html>`;

/** The first element the selector finds. */
const first = (page: Page, selector: string) => page.locator(selector).first();

/** The line color as the page resolves it, from an element asked to take it. */
const lineColor = (page: Page) =>
    page.evaluate(() => {
        const probe = document.createElement('span');
        probe.style.color = 'var(--dk-line)';
        document.body.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
    });

test('prints edges on a callout and a code block, in the line color', async ({ page }) => {
    await page.setContent(PAGE);
    await page.emulateMedia({ media: 'print' });
    const line = await lineColor(page);
    for (const selector of ['.dk-callout', '.dk-code']) {
        expect(
            await style(first(page, selector), 'border-top-style', 'border-top-color'),
            selector
        ).toEqual({ 'border-top-style': 'solid', 'border-top-color': line });
    }
});

test('prints a code block and a scrolling table whole, rather than cut at the frame', async ({
    page,
}) => {
    await page.setContent(PAGE);
    // On screen each scrolls inside its frame.
    for (const selector of ['.dk-code', '.dk-table-scroll']) {
        expect(await style(first(page, selector), 'overflow-x'), selector).toEqual({
            'overflow-x': 'auto',
        });
    }
    await page.emulateMedia({ media: 'print' });
    for (const selector of ['.dk-code', '.dk-table-scroll']) {
        expect(await style(first(page, selector), 'overflow-x'), selector).toEqual({
            'overflow-x': 'visible',
        });
    }
    expect(await style(first(page, '.dk-code'), 'white-space')).toEqual({
        'white-space': 'pre-wrap',
    });
    // Wrapped, neither the code nor the table is wider than its column.
    for (const selector of ['.dk-code', '.dk-table-scroll']) {
        const box = await page.locator(selector).evaluate((element) => ({
            scroll: element.scrollWidth,
            client: element.clientWidth,
        }));
        expect(box.scroll, selector).toBeLessThanOrEqual(box.client);
    }
});

test('prints none of the controls that do nothing on paper', async ({ page }) => {
    await page.setContent(PAGE);
    await page.emulateMedia({ media: 'print' });
    for (const selector of [
        '.dk-theme-switch',
        '.dk-copy',
        '.dk-skip',
        '.dk-strip-tools',
        '.dk-site-header-tools',
        '#pages',
        '#wrapped',
    ]) {
        expect(await style(first(page, selector), 'display'), selector).toEqual({
            display: 'none',
        });
    }
    // The pages go at any depth in the header, while its brand and a nav of the page's own, pills
    // of its own included, print.
    for (const selector of ['#site-pages', '#wrapped-pages'])
        await expect(page.locator(selector), selector).toBeHidden();
    for (const selector of ['#brand', '#wrapped-brand', '#own', '#own-pill'])
        await expect(page.locator(selector), selector).toBeVisible();
});

for (const { width, fold } of [
    { width: 300, fold: false },
    { width: 390, fold: true },
])
    test(`prints a site header's brand and a nav of the page's own, and not its pages with their list open, at ${String(width)} wide${fold ? ' where the header folds' : ''}`, async ({
        page,
    }) => {
        await page.setContent(fold ? folding(PAGE) : PAGE);
        // The pages wait behind the Pages button, here with their list open.
        await page.setViewportSize({ width, height: 640 });
        await expect(page.locator('.dk-site-pages-button').first()).toBeVisible();
        await expect(page.locator('#wrapped-button')).toBeVisible();
        await page.locator('.dk-site-pages-button').first().click();
        await expect(page.locator('#site-pages')).toBeVisible();
        await page.emulateMedia({ media: 'print' });
        await expect(page.locator('#brand')).toBeVisible();
        for (const selector of [
            '#pages',
            '.dk-site-pages-button',
            '#wrapped-button',
            '#site-pages',
            '#site-pages .dk-pill',
        ])
            await expect(page.locator(selector).first(), selector).toBeHidden();
        await expect(page.locator('#own')).toBeVisible();
        await expect(page.locator('#own-pill')).toBeVisible();
    });

for (const opened of [false, true])
    test(`prints the pages of a header that folds as one without the class does, where the site shows its nav on paper, with its list ${opened ? 'open' : 'closed'}`, async ({
        page,
    }) => {
        // Letter with an inch on each side is 624 wide, under the 40rem the class folds a screen at.
        const printed = async (body: string, width: number) => {
            await page.emulateMedia({ media: 'screen' });
            await page.setViewportSize({ width, height: 864 });
            await page.setContent(
                body.replace('</style>', '@media print { #pages { display: block; } }</style>')
            );
            if (opened) await page.locator('.dk-site-pages-button').first().click();
            await page.emulateMedia({ media: 'print' });
            await page.setViewportSize({ width: 624, height: 864 });
            // The button leads nowhere on paper, and each page is there to read.
            await expect(page.locator('.dk-site-pages-button').first()).toBeHidden();
            const pills = page.locator('#site-pages .dk-pill');
            await expect(pills).toHaveCount(2);
            const boxes = [];
            for (const part of [first(page, '.dk-site-header'), ...(await pills.all())]) {
                await expect(part).toBeVisible();
                boxes.push(await part.boundingBox());
            }
            return boxes;
        };
        expect(await printed(folding(PAGE), 390)).toEqual(await printed(PAGE, 300));
    });

test('prints a command whole, wrapping its line, in one edge of the line color, with its waiting copy button gone', async ({
    page,
}) => {
    await page.setContent(
        `<!doctype html><html lang="en" data-theme="light"><head><title>Print</title>` +
            `<style>${KIT} main { width: 320px; }</style></head><body><main>` +
            `${renderToStaticMarkup(command)}</main></body></html>`
    );
    const block = page.locator('.dk-command > .dk-code');
    const fits = () => block.evaluate((element) => element.scrollWidth <= element.clientWidth);
    // On screen the copy button keeps its room and the command scrolls.
    expect(await style(page.locator('.dk-copy'), 'display')).not.toEqual({ display: 'none' });
    expect(await fits()).toBe(false);
    await page.emulateMedia({ media: 'print' });
    expect(await style(page.locator('.dk-copy'), 'display')).toEqual({ display: 'none' });
    expect(await style(block, 'white-space')).toEqual({ 'white-space': 'pre-wrap' });
    expect(await fits()).toBe(true);
    // One edge, the frame's, in the line color, where paper drops the ground.
    expect(
        await style(
            page.locator('.dk-command'),
            'border-top-style',
            'border-top-width',
            'border-top-color'
        )
    ).toEqual({
        'border-top-style': 'solid',
        'border-top-width': '1px',
        'border-top-color': await lineColor(page),
    });
    expect(await style(block, 'border-top-style')).toEqual({ 'border-top-style': 'none' });
});

test('prints a pinned site header where it is written, at the top, after the page has scrolled', async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 600 });
    await page.setContent(
        `<!doctype html><html lang="en" data-theme="light"><head><title>Print</title>
<style>${KIT}</style></head><body>
<header class="dk-site-header dk-site-header-pinned"><a class="dk-site-brand" href="/">Scorekeeper</a></header>
<main id="main-content" tabindex="-1">${'<p>A round of the game.</p>'.repeat(80)}</main></body></html>`
    );
    const header = page.locator('.dk-site-header');
    await expect(header).toHaveCSS('position', 'sticky');
    await page.evaluate(() => {
        window.scrollTo(0, 1500);
    });
    await page.emulateMedia({ media: 'print' });
    await expect(header).toHaveCSS('position', 'static');
    // Drawn at the top of the document, whatever the screen had scrolled to.
    expect(
        await header.evaluate((element) => element.getBoundingClientRect().top + window.scrollY)
    ).toBe(0);
});
