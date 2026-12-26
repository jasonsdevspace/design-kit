import { expect, type Locator, type Page, test } from '@playwright/test';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
    siteHeader,
    siteHeaderTools,
    SOURCE,
    strip as stripExample,
} from '../examples/examples.js';
import { Button, DemoFooter, PortfolioStrip, SkipLink, ThemeSwitch } from '../src/react.js';
import { THEME_KEY } from '../src/theme.js';
import { expectNoFindings } from './audit.js';
import {
    box,
    capture,
    colorOf,
    contrast,
    folding,
    forceColors,
    KIT,
    quietThenPressed,
    ringByKeyboard,
    servePage,
    SIDES,
    SIDES_CSS,
    sideways,
    style,
    switchPlaces,
    tabKey,
    writePage,
} from './page.js';
import { cutOff, SPACED } from './spacing.js';
import { textSize } from './text-size.js';

/*
 * The page chrome as a browser lays it out, from the markup the components draw and the kit's own
 * sheets: the strip one row over its rule on a wide screen and rows of links on a phone, whatever
 * font the machine running the test has, the demo's switches beside the links wherever they fit and
 * below them under 40rem or where they do not, the room of switches on their way holding the strip
 * at the height they give it, at twice the text size too where the room holds the switches unseen,
 * the room and the switches at the width a demo names on a wide screen, keeping to the strip's
 * right edge and wrapping alike before and after they come, and the row's width on a phone, the
 * skip link out of sight until the keyboard reaches it and then within the strip's first row at the
 * column's inset with its ring clear of the rule, at 320 wide and twice the text size too, one
 * inside a positioned box down the page out of sight and out of the way of a click until it takes
 * focus and then at the top of its box, the footer's rule the width of the page with its text in
 * the column, the link to the current page on an explainer drawn apart from the others by its
 * weight in each theme and in forced colors with the strip laid out as on the demo, and no audit
 * findings in either theme, the room and the explainer's chrome included. A demo's footer holding a
 * switch marked to keep its room holds every part still as the switch arrives, on a short page and
 * a long one, and keeps no room without script or on paper. A site's header holding its tools keeps
 * its brand, its pages and the text below still as the switch arrives, whatever the choice, at 320
 * wide and twice the text size too, with the tools on a row of their own on a phone, nothing cut
 * off, no audit findings, and without script the room copy gone and the line for that visitor in
 * its place. The same markup is drawn again from an origin of its own under `style-src 'self'`,
 * where any inline style would be refused. What a site's header does with its pages behind their
 * button under 20rem it does under 40rem with `dk-site-header-fold`, as cases of one test.
 */

/**
 * The demo's switches as a demo draws them, plain buttons or the kit's own, which stand as tall as
 * the room the strip keeps for them while they are on their way, or none yet, with the room holding
 * nothing, the kit's buttons unseen, or a copy of the collapsed switch's name and button.
 */
type Tools = 'none' | 'plain' | 'kit' | 'switch' | 'waiting' | 'room' | 'switchRoom' | 'switchCopy';

const SWITCHES: Readonly<Record<Tools, ReactNode>> = {
    none: null,
    waiting: null,
    room: null,
    switchRoom: null,
    switchCopy: null,
    plain: (
        <>
            <button type="button">Shopping as a guest</button>
            <button type="button">Tour</button>
        </>
    ),
    kit: (
        <>
            <Button>Shopping as a guest</Button>
            <Button pressed={false}>Tour</Button>
        </>
    ),
    switch: <ThemeSwitch />,
};

/** What the room holds unseen while the switches are on their way: the kit's buttons, or its switch. */
const ROOMS: Readonly<Partial<Record<Tools, ReactNode>>> = {
    room: SWITCHES.kit,
    switchRoom: SWITCHES.switch,
    // The collapsed switch as a page copies it, the word that draws widest on its button.
    switchCopy: (
        <div className="dk-theme-switch">
            <span className="dk-theme-switch-name">Theme</span>
            <button type="button" className="dk-theme-switch-button">
                System
            </button>
        </div>
    ),
};

/** What a demo counts of a visit, as its footer's notice says it. */
const NOTICE =
    'The site counts visits with Plausible, without a cookie, and never counts a browser that sends Global Privacy Control.';

/** Where the chrome sits: on a demo, or on its explainer, where it marks the explainer's link. */
type Where = 'demo' | 'about';

/**
 * The chrome around a main column, as a demo or its explainer draws it, with the demo's switches if
 * asked, or the room for them while they are on their way.
 */
const chrome = (tools: Tools, where: Where = 'demo', aside = false) => {
    const about = where === 'about' ? './' : './about/';
    const current = where === 'about' ? { current: 'about' as const } : {};
    const switches = SWITCHES[tools];
    return renderToStaticMarkup(
        <>
            <SkipLink />
            <PortfolioStrip
                about={about}
                source={SOURCE}
                {...(switches === undefined ? {} : { tools: switches, toolsLabel: 'Settings' })}
                toolsWaiting={['waiting', 'room', 'switchRoom', 'switchCopy'].includes(tools)}
                toolsRoom={ROOMS[tools]}
                {...current}
            />
            <main id="main-content" tabIndex={-1}>
                <h1>Example</h1>
                <p>A demo.</p>
            </main>
            <DemoFooter
                about={about}
                source={SOURCE}
                aside={aside && 'Version 1.0.0, built at commit abc1234.'}
                {...current}
            />
        </>
    );
};

/** A demo page with the chrome, at the width given, in the theme given. */
const open = async (
    page: Page,
    {
        width,
        theme = 'light',
        tools = 'none',
        where = 'demo',
        css = '',
        aside = false,
    }: {
        width: number;
        theme?: 'light' | 'dark';
        tools?: Tools;
        where?: Where;
        css?: string;
        aside?: boolean;
    }
) => {
    await writePage(page, {
        width,
        height: 800,
        theme,
        css,
        title: 'Example',
        body: chrome(tools, where, aside),
    });
};

/** Where the strip's links sit, and how tall the strip is, as the screen draws it. */
const stripLayout = async (page: Page) => {
    const strip = page.locator('.dk-strip');
    const links = await Promise.all(
        (await page.getByRole('navigation', { name: 'Portfolio' }).getByRole('link').all()).map(
            (link, i) => box(link, `link ${String(i + 1)}`)
        )
    );
    const drawnStrip = await box(strip, 'the strip');
    const top = drawnStrip.y;
    const first = links[0];
    if (!first) throw new Error('expected the strip to have links');
    return {
        height: Math.round(drawnStrip.height),
        inset: Math.round(first.x),
        starts: links.map((link) => Math.round(link.x)),
        tops: links.map((link) => Math.round(link.y - top)),
        // Between links on one row, so a link that wrapped is told by its top, not its gap.
        gaps: links.slice(1).flatMap((link, i) => {
            const before = links[i];
            if (before?.y !== link.y) return [];
            return [Math.round(link.x - (before.x + before.width))];
        }),
    };
};

test('draws the strip on a wide screen in one row over its rule, its links in the column', async ({
    page,
}) => {
    // The explainer's link to the current page is drawn heavier, and the strip holds its row.
    for (const where of ['demo', 'about'] as const) {
        await open(page, { width: 1280, where });
        // The column is 72rem wide and centered, and the links start at its inset.
        expect(await stripLayout(page)).toMatchObject({
            height: 41,
            inset: (1280 - 1152) / 2 + 16,
            tops: [0, 0, 0],
            gaps: [24, 24],
        });
    }
});

test('draws the strip on a phone in rows of links 16px apart', async ({ page }) => {
    // Where the links wrap depends on the font, so what is held is what any font gives: links on
    // one row 16px apart, each row a link's height below the last, and a link that wraps starting
    // at the row's inset.
    for (const width of [412, 360]) {
        for (const where of ['demo', 'about'] as const) {
            await open(page, { width, where });
            const { inset, starts, tops, gaps } = await stripLayout(page);
            expect(inset).toBe(16);
            expect(gaps.every((gap) => gap === 16)).toBe(true);
            expect(tops.every((top) => top % 40 === 0)).toBe(true);
            tops.forEach((top, i) => {
                if (i > 0 && top !== tops[i - 1]) expect(starts[i]).toBe(inset);
            });
        }
    }
});

test("puts the demo's switches beside the links on a wide screen and below them on a phone", async ({
    page,
}) => {
    await open(page, { width: 1280, tools: 'plain' });
    const tools = page.getByRole('region', { name: 'Settings' });
    const links = page.getByRole('navigation', { name: 'Portfolio' });
    const [wideTools, wideLinks] = [
        await box(tools, 'the switches'),
        await box(links, 'the links'),
    ];
    expect(Math.round(wideTools.y)).toBe(Math.round(wideLinks.y));
    expect(wideTools.x).toBeGreaterThan(wideLinks.x + wideLinks.width);
    expect(await stripLayout(page)).toMatchObject({ height: 41 });

    // On a tablet the links and the switches fit one row, so the switches stay beside the links.
    for (const kind of ['plain', 'kit', 'switch'] as const) {
        await open(page, { width: 768, tools: kind });
        await page.locator('.dk-theme-switch').evaluateAll((groups: HTMLElement[]) => {
            for (const group of groups) group.hidden = false;
        });
        const section = page.locator('.dk-strip-tools');
        const [tabletTools, tabletLinks] = [
            await box(section, `the ${kind} switches`),
            await box(links, 'the links'),
        ];
        expect(tabletTools.y, kind).toBeLessThan(tabletLinks.y + tabletLinks.height);
        expect(tabletTools.x, kind).toBeGreaterThan(tabletLinks.x + tabletLinks.width);
    }
    // Under 40rem, wide enough for both on one row, the switches still take a row of their own.
    await open(page, { width: 630, tools: 'plain' });
    const [phoneTools, phoneLinks] = [
        await box(tools, 'the switches'),
        await box(links, 'the links'),
    ];
    expect(phoneTools.y).toBeGreaterThanOrEqual(phoneLinks.y + phoneLinks.height);
    expect(Math.round(phoneTools.x)).toBe(16);
});

test('puts the switches on a row below the links wherever the names do not fit beside them', async ({
    page,
}) => {
    for (const scale of [1, 1.5, 2]) {
        await textSize(page, scale);
        for (const width of [320, 412, 700, 768, 1024, 1280]) {
            await open(page, { width, tools: 'kit' });
            const where = `${String(width)}px at text ${String(scale)}`;
            const fit = await page.evaluate(() => {
                const rect = (selector: string) => {
                    const found = document.querySelector(selector);
                    if (!found) throw new Error(`expected ${selector}`);
                    return found.getBoundingClientRect();
                };
                const links = rect('.dk-strip-links');
                const tools = rect('.dk-strip-tools');
                const strip = document.querySelector('.dk-strip');
                if (!strip) throw new Error('expected the strip');
                const end =
                    strip.getBoundingClientRect().right -
                    parseFloat(getComputedStyle(strip).paddingRight);
                const page = document.documentElement;
                return {
                    beside: tools.top < links.bottom && tools.left >= links.right,
                    below: tools.top >= links.bottom - 0.5,
                    inside: tools.right <= end + 0.5,
                    sideways: page.scrollWidth > page.clientWidth,
                };
            });
            // Beside the links or on a row below them, never over them or past the strip's edge.
            expect(fit.beside || fit.below, where).toBe(true);
            expect({ inside: fit.inside, sideways: fit.sideways }, where).toEqual({
                inside: true,
                sideways: false,
            });
            // Under 40rem the switches always take a row of their own.
            if (width / scale < 40 * 16) expect(fit.below, where).toBe(true);
        }
    }
});

test('tells a visitor without script what the room is for, whole, inside the section', async ({
    browser,
}) => {
    const scripted = await browser.newContext();
    const plain = await browser.newContext({ javaScriptEnabled: false });
    try {
        for (const width of [320, 768, 1280]) {
            // A room holding the switches unseen is, without script, the room holding nothing.
            const room = await plain.newPage();
            await open(room, { width, tools: 'room' });
            await expect(room.locator('.dk-strip-noscript')).toBeVisible();
            const withScript = await scripted.newPage();
            await open(withScript, { width, tools: 'waiting' });
            const withoutScript = await plain.newPage();
            await open(withoutScript, { width, tools: 'waiting' });
            const line = withoutScript.locator('.dk-strip-noscript');
            await expect(line).toHaveText("With scripts on, the demo's switches sit here.");
            await expect(line).toBeVisible();
            await expect(withScript.locator('.dk-strip-noscript')).toHaveCount(0);
            // The line sits inside the section, whole, wrapping where it must rather than cut off
            // and scrolled out of a keyboard's reach, and the page never scrolls sideways for it.
            const fit = await line.evaluate((element) => {
                const section = element.closest('.dk-strip-tools')?.getBoundingClientRect();
                const own = element.getBoundingClientRect();
                const page = document.documentElement;
                return {
                    inside:
                        section !== undefined &&
                        own.top >= section.top - 0.5 &&
                        own.bottom <= section.bottom + 0.5 &&
                        own.right <= section.right + 0.5,
                    cut: element.scrollWidth > element.clientWidth + 1,
                    sideways: page.scrollWidth > page.clientWidth,
                };
            });
            expect(fit, `${String(width)}px`).toEqual({
                inside: true,
                cut: false,
                sideways: false,
            });
            // Where the line fits one row, the strip is as tall as with script, so a wide screen
            // holds its place either way.
            if (width === 1280) {
                expect(await stripLayout(withoutScript)).toEqual(await stripLayout(withScript));
            }
            expect(await stripLayout(room), `${String(width)}px`).toEqual(
                await stripLayout(withoutScript)
            );
            await room.close();
            await withScript.close();
            await withoutScript.close();
        }
    } finally {
        await scripted.close();
        await plain.close();
    }
});

test('keeps the room of switches on their way, so nothing below the strip moves when they come', async ({
    page,
}) => {
    for (const width of [1280, 768, 412, 360]) {
        await open(page, { width, tools: 'waiting' });
        const waiting = await box(page.locator('.dk-strip'), 'the waiting strip');
        // From 40rem the room sits beside the links, so the strip stays one row tall, as tall as
        // the switches that fill it, a thumb's target and the gap kept around it on a screen of
        // 48rem or less.
        if (width >= 640) {
            const room = await box(page.locator('.dk-strip-tools'), 'the room');
            const links = await box(page.locator('.dk-strip-links'), 'the links');
            expect(room.y, `the room at ${String(width)}px`).toBeLessThan(links.y + links.height);
            expect(Math.round(waiting.height), `the strip at ${String(width)}px`).toBe(
                width > 768 ? 41 : 53
            );
        }
        const main = await box(page.locator('main'), 'the content');
        // The room is no landmark and says nothing, so a screen reader finds the links alone.
        await expect(page.getByRole('region')).toHaveCount(0);
        await expect(page.locator('.dk-strip')).toHaveText(
            'Jason PoteetHow it worksSource on GitHub'
        );
        await open(page, { width, tools: 'kit' });
        const arrived = await box(page.locator('.dk-strip'), 'the strip with its switches');
        expect(Math.round(waiting.height), `the strip at ${String(width)}px`).toBe(
            Math.round(arrived.height)
        );
        expect(Math.round((await box(page.locator('main'), 'the content')).y)).toBe(
            Math.round(main.y)
        );
    }
});

test('keeps the room of switches on their way as tall as they come, at any text size', async ({
    page,
    browserName,
}) => {
    /** The strip's height and where the content starts, the switch shown as attaching shows it. */
    const drawn = async (width: number, tools: Tools, css: string, scale: number) => {
        await open(page, { width, tools, css });
        await page
            .locator('.dk-strip-tools .dk-theme-switch')
            .evaluateAll((groups: HTMLElement[]) => {
                for (const group of groups)
                    if (!group.closest('.dk-strip-room')) group.hidden = false;
            });
        // The page is drawn at the size asked for, so the heights are never both at 16px.
        expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe(
            `${String(16 * scale)}px`
        );
        return {
            strip: Math.round((await box(page.locator('.dk-strip'), `the ${tools} strip`)).height),
            main: Math.round((await box(page.locator('main'), 'the content')).y),
        };
    };
    // Every engine at the usual size, and Chromium, which takes the setting, at twice it too.
    for (const scale of browserName === 'chromium' ? [1, 2] : [1]) {
        await textSize(page, scale);
        for (const width of [320, 375, 768, 1280]) {
            // On a wide screen with a width named too, which a phone's row leaves aside.
            for (const css of width === 1280 ? ['', ':root { --dk-strip-tools: 20em; }'] : ['']) {
                // The kit's buttons, and its switch, which waits hidden until it is attached, so
                // the room holds a control's height of its own on a phone.
                for (const [room, come] of [
                    ['room', 'kit'],
                    ['switchRoom', 'switch'],
                ] as const) {
                    const where = `${room} at ${String(width)}px at text ${String(scale)} ${css}`;
                    const waiting = await drawn(width, room, css, scale);
                    // The room is no landmark and says nothing, nor takes focus or a press.
                    await expect(page.getByRole('region')).toHaveCount(0);
                    await expect(page.getByRole('button')).toHaveCount(0);
                    await expect(page.getByRole('radio')).toHaveCount(0);
                    expect(await drawn(width, come, css, scale), where).toEqual(waiting);
                }
            }
        }
    }
});

test("keeps the room as tall as its switches under a page's own box-sizing reset", async ({
    page,
}) => {
    const drawn = async (width: number, tools: Tools) => {
        await open(page, { width, tools, css: '* { box-sizing: border-box; }' });
        return Math.round((await box(page.locator('main'), 'the content')).y);
    };
    for (const width of [320, 390, 700, 768])
        expect(await drawn(width, 'kit'), `${String(width)}px`).toBe(await drawn(width, 'waiting'));
});

test("keeps the room's switches out of sight against a page's own rules", async ({ page }) => {
    // A page that shows its buttons outright, and gives every div a box, still shows nothing of
    // the switches in the room, nor moves it.
    const css = '.dk-button { visibility: visible; } div { display: block; }';
    for (const width of [320, 1280]) {
        await open(page, { width, tools: 'room', css });
        const waiting = await box(page.locator('.dk-strip'), 'the waiting strip');
        const shown = await page
            .locator('.dk-strip-room *')
            .evaluateAll(
                (parts) =>
                    parts.filter((part) => getComputedStyle(part).visibility !== 'hidden').length
            );
        expect(shown, `${String(width)}px`).toBe(0);
        await open(page, { width, tools: 'kit', css });
        const arrived = await box(page.locator('.dk-strip'), 'the strip with its switches');
        expect(Math.round(arrived.height), `${String(width)}px`).toBe(Math.round(waiting.height));
    }
});

test("keeps the strip's height and the content's place as the kit's own switch comes, at any width and text size", async ({
    page,
}) => {
    for (const scale of [1, 1.5, 2]) {
        await textSize(page, scale);
        for (const width of [1280, 760, 412, 360, 320]) {
            await open(page, { width, tools: 'waiting' });
            const waiting = await box(page.locator('.dk-strip'), 'the waiting strip');
            const main = await box(page.locator('main'), 'the content');
            await open(page, { width, tools: 'switch' });
            // Shown as the attach function shows it, since the page runs no script.
            await page.locator('.dk-theme-switch').evaluate((group: HTMLElement) => {
                group.hidden = false;
            });
            const where = `${String(width)}px at text ${String(scale)}`;
            const arrived = await box(page.locator('.dk-strip'), 'the strip with its switch');
            expect(Math.round(arrived.height), where).toBe(Math.round(waiting.height));
            expect(Math.round((await box(page.locator('main'), 'the content')).y), where).toBe(
                Math.round(main.y)
            );
            // Collapsed or not, every part of the switch sits inside the page.
            const inside = await page.locator('.dk-theme-switch').evaluate((group) => {
                const page = document.documentElement.clientWidth;
                return [...group.querySelectorAll('*')]
                    .map((part) => part.getBoundingClientRect())
                    .filter((box) => box.width > 0)
                    .every((box) => box.left >= 0 && box.right <= page + 0.5);
            });
            expect(inside, where).toBe(true);
        }
    }
});

test("holds the switches' room and the switches to the width a demo names, on a wide screen", async ({
    page,
}) => {
    const css = ':root { --dk-strip-tools: 20em; }';
    for (const tools of ['waiting', 'kit'] as const) {
        await open(page, { width: 1280, tools, css });
        const section = page.locator('.dk-strip-tools');
        const em = await section.evaluate((element) =>
            parseFloat(getComputedStyle(element).fontSize)
        );
        expect(Math.round((await box(section, `the ${tools} section`)).width)).toBe(
            Math.round(20 * em)
        );
    }
    // On a phone the switches take a row of their own, the width a demo names left aside.
    await open(page, { width: 360, tools: 'kit', css });
    const row = await box(page.locator('.dk-strip-tools'), 'the switches on a phone');
    expect(Math.round(row.width)).toBe(360 - 32);
    // A demo that names no width keeps the section as wide as its switches and the gaps between.
    await open(page, { width: 1280, tools: 'kit' });
    const fit = await page.locator('.dk-strip-tools').evaluate((element) => {
        const gap = parseFloat(getComputedStyle(element).columnGap);
        const children = [...element.children].map((child) => child.getBoundingClientRect().width);
        const content =
            children.reduce((sum, width) => sum + width, 0) + gap * (children.length - 1);
        return Math.round(element.getBoundingClientRect().width - content);
    });
    expect(fit).toBe(0);
});

test('wraps a strip too narrow for its links and named switches the same before and after', async ({
    page,
}) => {
    // Over the phone's breakpoint, a named width too wide to sit beside the links.
    const css = ':root { --dk-strip-tools: 28em; }';
    for (const width of [700, 790]) {
        const at = async (tools: 'waiting' | 'kit') => {
            await open(page, { width, tools, css });
            const strip = await box(page.locator('.dk-strip'), `the ${tools} strip`);
            const section = await box(page.locator('.dk-strip-tools'), `the ${tools} section`);
            return {
                height: Math.round(strip.height),
                right: Math.round(section.x + section.width),
            };
        };
        const waiting = await at('waiting');
        const arrived = await at('kit');
        // It does wrap, onto a second row below the links' 2.5rem row.
        expect(waiting.height).toBeGreaterThan(40);
        expect(arrived.height).toBe(waiting.height);
        // Wrapped onto a row of its own, the section keeps to the strip's right edge, at the inset.
        expect(waiting.right).toBe(width - (await stripLayout(page)).inset);
        expect(arrived.right).toBe(waiting.right);
    }
});

test('spaces a row of switches a step from the links wherever they wrap, and clear of the rule under them up to 48rem', async ({
    page,
}) => {
    // Wrapped by a named width too wide beside the links, over 40rem and on a wide screen, and on
    // a phone, where the switches always take a row of their own.
    const spacing = async (width: number, css: string) => {
        await open(page, { width, tools: 'kit', css });
        const links = await box(page.locator('.dk-strip-links'), 'the links');
        // The row the switches stand in, the section's box inside whatever padding it keeps.
        const tools = await page.locator('.dk-strip-tools').evaluate((section) => {
            const shown = section.getBoundingClientRect();
            const style = getComputedStyle(section);
            return {
                top: shown.top + parseFloat(style.paddingTop),
                bottom: shown.bottom - parseFloat(style.paddingBottom),
            };
        });
        const strip = await box(page.locator('.dk-strip'), 'the strip');
        return {
            above: Math.round(tools.top - (links.y + links.height)),
            below: Math.round(strip.y + strip.height - 1 - tools.bottom),
        };
    };
    expect(await spacing(360, ''), '360px').toEqual({ above: 8, below: 8 });
    // Beside the links or wrapped below them, the same rule keeps the gap on both sides.
    const between = await spacing(700, ':root { --dk-strip-tools: 28em; }');
    expect(between, '700px').toEqual({ above: 8 + 4, below: 4 });
    expect(await spacing(1280, ':root { --dk-strip-tools: 60em; }'), '1280px').toEqual({
        above: 8,
        below: 0,
    });
});

/** A select among the switches, as a demo's guest menu is. */
const GUEST =
    '<div class="dk-strip"><nav class="dk-strip-links" aria-label="Portfolio"><a href="/">Jason Poteet</a>' +
    '<a href="/about/">How it works</a><a href="/source/">Source on GitHub</a></nav>' +
    '<section class="dk-strip-tools" aria-label="Settings"><select class="dk-select" aria-label="Shopper">' +
    '<option>Guest</option></select></section></div><main><h1>Example</h1></main>';

test('keeps a select among the switches clear of the edges of the strip, and of the links above it, up to 48rem, in the page and in a shadow root', async ({
    page,
}) => {
    for (const scale of [1, 2]) {
        await textSize(page, scale);
        for (const width of [320, 390, 700, 768])
            for (const shadow of [false, true]) {
                await writePage(page, {
                    width,
                    height: 800,
                    title: 'Example',
                    body: shadow ? '<div id="host"></div>' : GUEST,
                });
                if (shadow)
                    await page.evaluate((body) => {
                        const root = document
                            .querySelector('#host')
                            ?.attachShadow({ mode: 'open' });
                        const sheet = document.querySelector('style');
                        if (!root || !sheet) throw new Error('expected the host and the sheet');
                        root.append(sheet.cloneNode(true));
                        root.append(document.createRange().createContextualFragment(body));
                    }, GUEST);
                const where = `${String(width)}px at text ${String(scale)}${shadow ? ', in a shadow root' : ''}`;
                const strip = await box(page.locator('.dk-strip'), 'the strip');
                const select = await box(page.locator('.dk-select'), 'the select');
                const links = await box(page.locator('.dk-strip-links'), 'the links');
                const beside = select.y < links.y + links.height;
                expect(
                    strip.y + strip.height - 1 - (select.y + select.height),
                    where
                ).toBeGreaterThanOrEqual(4);
                expect(
                    select.y - (beside ? strip.y : links.y + links.height),
                    where
                ).toBeGreaterThanOrEqual(4);
            }
    }
});

test('keeps the skip link out of sight until the keyboard reaches it, and lands on the content', async ({
    page,
}) => {
    await open(page, { width: 1280 });
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).not.toBeInViewport();
    // Waiting over the strip, it takes no click meant for the strip's first link.
    const first = await box(
        page
            .getByRole('navigation', { name: 'Portfolio' })
            .getByRole('link', { name: 'Jason Poteet', exact: true }),
        "the strip's first link"
    );
    const under = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.textContent, {
        x: first.x + 4,
        y: first.y + first.height / 2,
    });
    expect(under).toBe('Jason Poteet');
    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    // At the column's inset, where the strip's links start, rather than at the edge of the page.
    expect(Math.round((await box(skip, 'the skip link')).x)).toBe((await stripLayout(page)).inset);
    await skip.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();
});

test('lets a page answer its skip links itself, landing where each does, its address and history unchanged', async ({
    page,
    browserName,
}) => {
    // As the reference writes it.
    const answer = `document.addEventListener('click', (event) => {
    const link = event.target.closest('.dk-skip');
    const target = link && document.getElementById(link.getAttribute('href').slice(1));
    if (!target) return;
    event.preventDefault();
    target.focus({ preventScroll: true });
    target.scrollIntoView();
});
`;
    // Each target is out of sight and taller than the screen, so focus alone would center it. One id
    // has an accent, which an address writes in another form.
    const open = (script: string) =>
        servePage(page, {
            title: 'Rounds',
            head: '<meta charset="utf-8">',
            css: '.tall { height: 200vh; }',
            body:
                '<a class="dk-skip" href="#main-content">Skip to content</a><div class="tall"></div>' +
                '<main id="main-content" tabindex="-1"><a href="#" id="first">Notes</a>' +
                '<div class="tall"></div><a class="dk-skip" href="#résultats">Skip to results</a>' +
                '<section id="résultats" tabindex="-1" aria-label="Results"><a href="#" id="found">Azul</a>' +
                '<div class="tall"></div></section></main>',
            script: `${script}window.ready = true;`,
        });
    const place = () => page.evaluate(() => [location.href, history.length]);
    for (const [name, id, next] of [
        ['Skip to content', 'main-content', 'first'],
        ['Skip to results', 'résultats', 'found'],
    ] as const) {
        const tops: number[] = [];
        for (const script of ['', answer]) {
            await open(script);
            await page.waitForFunction(() => 'ready' in window);
            const before = await place();
            await page.getByRole('link', { name }).focus();
            await page.keyboard.press('Enter');
            const target = page.locator(`#${id}`);
            await expect(target, name).toBeFocused();
            tops.push((await box(target, name)).y);
            if (script) expect(await place(), name).toEqual(before);
            await page.keyboard.press(tabKey(browserName));
            await expect(page.locator(`#${next}`), name).toBeFocused();
        }
        const [own, answered] = tops;
        expect(answered, name).toBeCloseTo(own ?? NaN, 0);
    }
});

/** Where the focused skip link and its ring sit against the strip's first row and its rule. */
const skipInRow = async (page: Page) =>
    page.evaluate(() => {
        const skip = document.querySelector('.dk-skip');
        const strip = document.querySelector('.dk-strip');
        const first = document.querySelector('.dk-strip-links a');
        if (!skip || !strip || !first) throw new Error('expected the skip link and the strip');
        const shown = skip.getBoundingClientRect();
        const style = getComputedStyle(skip);
        const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
        // The first row is as tall as the tallest of what stands in it, the first link's line and
        // the switches where they sit beside it.
        const link = first.getBoundingClientRect();
        const tools = document.querySelector('.dk-strip-tools')?.getBoundingClientRect();
        const beside = tools && tools.top < link.bottom;
        const row = {
            top: beside ? Math.min(link.top, tools.top) : link.top,
            bottom: beside ? Math.max(link.bottom, tools.bottom) : link.bottom,
        };
        const rule =
            strip.getBoundingClientRect().bottom -
            parseFloat(getComputedStyle(strip).borderBottomWidth);
        const page = document.documentElement;
        return {
            ring: ring > 0,
            inRow: shown.top - ring >= row.top - 0.5 && shown.bottom + ring <= row.bottom + 0.5,
            clearOfRule: shown.bottom + ring <= rule + 0.5,
            onScreen: shown.left >= 0 && shown.right <= page.clientWidth + 0.5,
            sideways: page.scrollWidth > page.clientWidth,
        };
    });

for (const theme of ['light', 'dark'] as const)
    test(`draws the focused skip link within the strip's first row, its ring clear of the rule, in the ${theme} theme`, async ({
        page,
    }) => {
        for (const width of [1280, 768, 360]) {
            await open(page, { width, theme, tools: 'plain' });
            await page.keyboard.press('Tab');
            const skip = page.getByRole('link', { name: 'Skip to content' });
            await expect(skip).toBeFocused();
            expect(await skipInRow(page), `${String(width)}px`).toEqual({
                ring: true,
                inRow: true,
                clearOfRule: true,
                onScreen: true,
                sideways: false,
            });
            // Its words hold their contrast on its fill, and its fill against the strip's ground.
            const drawn = await style(skip, 'color', 'background-color');
            const ground = (await style(page.locator('body'), 'background-color'))[
                'background-color'
            ];
            expect(
                contrast(drawn['color'] ?? '', drawn['background-color'] ?? '')
            ).toBeGreaterThanOrEqual(4.5);
            expect(contrast(drawn['background-color'] ?? '', ground ?? '')).toBeGreaterThanOrEqual(
                3
            );
        }
    });

test("keeps the focused skip link within the strip's first row at twice the text size where it fits", async ({
    page,
}) => {
    await textSize(page, 2);
    await open(page, { width: 1280, tools: 'plain' });
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
    expect(await skipInRow(page)).toMatchObject({ ring: true, inRow: true, clearOfRule: true });
});

test('keeps the focused skip link within the screen at 320 wide and twice the text size, wrapping where it must', async ({
    page,
}) => {
    await textSize(page, 2);
    // The usual words, and words longer than the screen holds on one row in any font.
    for (const words of ['Skip to content', 'Skip past the filters to the results']) {
        await writePage(page, {
            width: 320,
            height: 800,
            title: 'Example',
            body: renderToStaticMarkup(
                <>
                    <SkipLink>{words}</SkipLink>
                    <PortfolioStrip about="./about/" source={SOURCE} />
                    <main id="main-content" tabIndex={-1}>
                        <h1>Example</h1>
                    </main>
                </>
            ),
        });
        await page.keyboard.press('Tab');
        await expect(page.getByRole('link', { name: words })).toBeFocused();
        const fit = await skipInRow(page);
        expect({ onScreen: fit.onScreen, sideways: fit.sideways }, words).toEqual({
            onScreen: true,
            sideways: false,
        });
        // Its words keep the strip's inset at the screen's far side too.
        const right = await page
            .locator('.dk-skip')
            .evaluate(
                (link) => document.documentElement.clientWidth - link.getBoundingClientRect().right
            );
        const inset = await page
            .locator('.dk-strip')
            .evaluate((strip) => Number.parseFloat(getComputedStyle(strip).paddingRight));
        expect(inset, "the strip's inset").toBeGreaterThan(0);
        expect(right, words).toBeGreaterThanOrEqual(inset - 0.5);
        // Wrapped, it covers the strip's links at most, its ring above the rule and the heading.
        expect(fit.clearOfRule, words).toBe(true);
        const heading = await box(page.getByRole('heading', { name: 'Example' }), 'the heading');
        const link = await box(page.locator('.dk-skip'), 'the skip link');
        expect(link.y + link.height, words).toBeLessThan(heading.y);
    }
});

test('keeps the lines of a focused skip link apart at a larger font a page sets on it', async ({
    page,
}) => {
    await writePage(page, {
        width: 360,
        height: 800,
        css: '.dk-skip { font-size: 2.5rem; }',
        title: 'Example',
        body: renderToStaticMarkup(
            <>
                <SkipLink>Skip past the filters to the results</SkipLink>
                <PortfolioStrip about="./about/" source={SOURCE} />
                <main id="main-content" tabIndex={-1}>
                    <h1>Example</h1>
                </main>
            </>
        ),
    });
    await page.keyboard.press('Tab');
    const lines = await page.locator('.dk-skip').evaluate((link) => {
        const range = document.createRange();
        range.selectNodeContents(link);
        const rows = [...range.getClientRects()];
        const shown = link.getBoundingClientRect();
        const style = getComputedStyle(link);
        return {
            wraps: new Set(rows.map((row) => Math.round(row.top))).size > 1,
            leading: parseFloat(style.lineHeight) >= parseFloat(style.fontSize),
            inside: rows.every(
                (row) => row.top >= shown.top - 0.5 && row.bottom <= shown.bottom + 0.5
            ),
        };
    });
    expect(lines).toEqual({ wraps: true, leading: true, inside: true });
});

test("draws the focused skip link as a box in forced colors, by an edge in the link's color", async ({
    page,
}) => {
    await open(page, { width: 1280 });
    const skip = page.getByRole('link', { name: 'Skip to content' });
    const look = () =>
        skip.evaluate((link) => {
            const style = getComputedStyle(link);
            return {
                edge: style.borderTopStyle,
                edgeColor: style.borderTopColor,
                color: style.color,
                ground: style.backgroundColor,
            };
        });
    await forceColors(page);
    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    // The system draws the edge in the color it gives the link's words, which its ground is not.
    const forced = await look();
    expect(forced.edge).toBe('solid');
    expect(forced.edgeColor).toBe(forced.color);
    expect(forced.edgeColor).not.toBe(forced.ground);
    // Outside forced colors the edge is transparent and the box is the size it was.
    await forceColors(page, false);
    expect((await look()).edgeColor).toBe('rgba(0, 0, 0, 0)');
    // The same size as a link drawn with the same room as padding alone and no edge.
    const shown = await box(skip, 'the skip link');
    const before = await page.evaluate(() => {
        const probe = document.createElement('a');
        probe.className = 'dk-skip';
        probe.href = '#main-content';
        probe.textContent = 'Skip to content';
        // Positioned as the link is, so both are blocks, and hidden rather than moved.
        probe.style.cssText =
            'visibility: hidden; width: auto; height: auto; overflow: visible; clip-path: none;' +
            ' padding: 0 var(--dk-space-4); border: 0;' +
            ' line-height: calc(var(--dk-strip) - 2 * var(--dk-space-2));';
        document.body.append(probe);
        const { width, height } = probe.getBoundingClientRect();
        probe.remove();
        return { width, height };
    });
    expect([Math.round(shown.width), Math.round(shown.height)]).toEqual([
        Math.round(before.width),
        Math.round(before.height),
    ]);
});

test('keeps a skip link inside a positioned box out of sight and out of the way of a click', async ({
    page,
}) => {
    // A bar above a positioned box of the page's own, far enough down that a link waiting 10rem
    // above its place would sit over the bar, with a skip link at the box's top, as a demo puts one
    // at the top of a column of filters.
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.setContent(
        `<!doctype html><html lang="en" data-theme="light"><head><title>Example</title>` +
            `<style>${KIT}</style></head><body>` +
            '<header><button type="button" class="bar">Search</button></header>' +
            '<main><div class="column">' +
            renderToStaticMarkup(<SkipLink target="results">Skip to results</SkipLink>) +
            '<p>Filters</p></div><div id="results" tabindex="-1">Results</div></main>' +
            '</body></html>'
    );
    await page.addStyleTag({
        content:
            'body { margin: 0 } .bar { display: block; width: 100%; height: 200px } ' +
            '.column { position: relative; padding-top: 64px }',
    });
    const skip = page.getByRole('link', { name: 'Skip to results' });
    const where = await box(skip, 'the skip link');
    const column = await box(page.locator('.column'), 'the column');
    // Out of sight: the pixels where it sits are the same as with no skip link at all.
    const waiting = await capture(page, { clip: where });
    await page.addStyleTag({ content: '.hide-skip .dk-skip { visibility: hidden }' });
    await page.evaluate(() => document.body.classList.add('hide-skip'));
    expect(waiting.equals(await capture(page, { clip: where }))).toBe(true);
    await page.evaluate(() => document.body.classList.remove('hide-skip'));
    // Out of the way: nothing at the link's own place is the link, and a click on the bar where a
    // link waiting 10rem above its place would sit reaches the bar.
    const hit = await page.evaluate(
        ({ x, y }) => document.elementFromPoint(x, y)?.closest('.dk-skip') !== null,
        { x: where.x + where.width / 2, y: where.y + where.height / 2 }
    );
    expect(hit).toBe(false);
    const bar = page.getByRole('button', { name: 'Search' });
    await bar.click({
        position: { x: Math.round(where.x) + 8, y: Math.round(column.y) - 160 + 8 },
    });
    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    const shown = await box(skip, 'the focused skip link');
    // In sight once focused, at the top of its box, inset as it is at the top of a page.
    expect(waiting.equals(await capture(page, { clip: shown }))).toBe(false);
    expect(Math.round(shown.y - column.y)).toBe(8);
    await skip.press('Enter');
    await expect(page.locator('#results')).toBeFocused();
});

test("runs the footer's rule the width of the page, with its links in the column", async ({
    page,
}) => {
    await open(page, { width: 1280 });
    const footer = await box(page.locator('.dk-footer'), 'the footer');
    expect(Math.round(footer.width)).toBe(1280);
    const text = await box(page.locator('.dk-footer p'), "the footer's links");
    expect(Math.round(text.x)).toBe((1280 - 1152) / 2 + 16);
    // Its line holds to the measure, as the page's prose does, however wide the column.
    expect(text.width).toBeLessThanOrEqual(34 * 16);
});

/** The padding a piece is drawn with on each side, in pixels. */
const sidesOf = async (locator: Locator) => {
    const drawn = await style(locator, 'padding-left', 'padding-right');
    return [drawn['padding-left'], drawn['padding-right']].map((value) =>
        Math.round(Number.parseFloat(value ?? ''))
    );
};

/**
 * How far the footer's last line ends above the footer's foot, measured to the end of its margin,
 * since the links' paragraph pulls its margin in to give back its extra leading, and a footer may
 * end with it. That is the room the footer's padding keeps.
 */
const footClearance = (page: Page) =>
    page.locator('.dk-footer').evaluate((footer) => {
        const last = footer.lastElementChild;
        if (!last) throw new Error("expected the footer's last line to be drawn");
        const margin = Number.parseFloat(getComputedStyle(last).marginBottom);
        const end = last.getBoundingClientRect().bottom + margin;
        return Math.round(footer.getBoundingClientRect().bottom - end);
    });

test('keeps the strip and the footer clear of what a phone keeps at its sides and its foot', async ({
    page,
}) => {
    await open(page, { width: 844, css: SIDES_CSS, aside: true });
    // The column leaves no inset at this width, so the phone's side sets where content starts.
    const inset = SIDES.left + 16;
    expect((await stripLayout(page)).inset).toBe(inset);
    const text = await box(page.locator('.dk-footer p').first(), "the footer's links");
    expect(Math.round(text.x)).toBe(inset);
    const aside = await box(page.locator('.dk-footer-aside'), "the demo's line");
    expect(Math.round(aside.x + aside.width)).toBeLessThanOrEqual(844 - SIDES.right - 16);
    // Its last line ends above what the phone keeps at its foot, a step clear of it.
    expect(await footClearance(page)).toBe(16 + SIDES.bottom);
    // What may follow a footer and takes no room at the foot, a toast, a dialog, a script and a
    // hidden tab bar, leaves the footer clearing it.
    await page.evaluate(() => {
        for (const html of [
            '<div class="dk-toast" role="region" aria-label="Messages"></div>',
            '<dialog class="dk-dialog"></dialog>',
            '<script>void 0</script>',
            '<nav class="dk-tabbar" aria-label="Sections" hidden></nav>',
        ])
            document.body.insertAdjacentHTML('beforeend', html);
    });
    expect(await footClearance(page), 'with what follows it').toBe(16 + SIDES.bottom);
    // Both ends of the strip and the footer clear the phone's sides.
    expect(await sidesOf(page.locator('.dk-strip'))).toEqual([inset, SIDES.right + 16]);
    expect(await sidesOf(page.locator('.dk-footer'))).toEqual([inset, SIDES.right + 16]);
});

test('starts the strip below what a phone held upright keeps at its top', async ({ page }) => {
    await open(page, { width: 390, css: ':root { --dk-safe-top: 59px; }' });
    const strip = await box(page.locator('.dk-strip'), 'the strip');
    const link = await box(
        page.getByRole('navigation', { name: 'Portfolio' }).getByRole('link').first(),
        'the first link'
    );
    expect(link.y - strip.y).toBeGreaterThanOrEqual(59);
});

test("clears a phone's sides and foot once on a page that ends in a tab bar", async ({ page }) => {
    await writePage(page, {
        width: 844,
        height: 600,
        css: SIDES_CSS,
        title: 'Example',
        body: chrome('none').replace(
            '</footer>',
            '</footer><nav class="dk-tabbar" aria-label="Sections"><ul><li><a href="./">Play</a></li></ul></nav>'
        ),
    });
    await page.evaluate(() => {
        document.body.classList.add('dk-tabbar-page');
    });
    // The column's own margin already clears the phone's sides, so the chrome starts a step in.
    const column = await box(page.locator('body'), 'the column');
    const strip = await box(page.locator('.dk-strip'), 'the strip');
    expect((await stripLayout(page)).inset).toBe(Math.round(strip.x + 16));
    expect(Math.round(strip.x)).toBe(Math.round(column.x));
    expect(await sidesOf(page.locator('.dk-footer'))).toEqual([16, 16]);
    // The tab bar after the footer clears the foot, so the footer does not again.
    expect(await footClearance(page)).toBe(16);
});

test('keeps the chrome where it was on a page that reaches under no edge', async ({ page }) => {
    for (const width of [320, 1280]) {
        await open(page, { width });
        const inset = Math.max(0, (width - 1152) / 2) + 16;
        expect((await stripLayout(page)).inset, String(width)).toBe(inset);
        expect(await footClearance(page), String(width)).toBe(16);
    }
});

for (const [width, css] of [
    [320, ''],
    [1280, ''],
    [844, SIDES_CSS],
] as const)
    test(`lines a page's own full-width band up with the strip by the band insets, at ${String(width)} wide${css ? ", past the phone's sides" : ''}`, async ({
        page,
    }) => {
        await writePage(page, {
            width,
            height: 800,
            css: `${css} .band { padding-left: var(--dk-band-left); padding-right: var(--dk-band-right); }`,
            title: 'Example',
            body:
                chrome('none') +
                '<section class="band"><p class="band-text">A band that runs the width of the page.</p></section>',
        });
        const band = await box(page.locator('.band-text'), "the band's text");
        const strip = page.locator('.dk-strip');
        const [left, right] = await strip.evaluate((element) => {
            const drawn = getComputedStyle(element);
            const edge = element.getBoundingClientRect();
            return [
                edge.left + Number.parseFloat(drawn.paddingLeft),
                edge.right - Number.parseFloat(drawn.paddingRight),
            ];
        });
        expect(Math.round(band.x)).toBe(Math.round(left));
        expect(Math.round(band.x + band.width)).toBe(Math.round(right));
        expect(Math.round(left)).toBe((await stripLayout(page)).inset);
    });

/** A link of the demo's own on the footer's line, for a footer with four links. */
const OWN_LINK = { href: './try/', children: 'Search your own products' };

/** More links of the demo's own, which fill the links' line between a phone and a wide screen. */
const OWN_LINKS = [
    { href: './api/', children: 'The API behind the search' },
    { href: './status/', children: 'Service status' },
];

test("puts a demo's own line beside the footer's links on a wide screen and under them on a phone", async ({
    page,
}) => {
    await open(page, { width: 1280, aside: true });
    let links = await box(page.locator('.dk-footer p').first(), "the footer's links");
    let aside = await box(page.locator('.dk-footer-aside'), "the demo's line");
    // Beside them, ending at the column's right edge, and on the links' first line.
    expect(aside.x).toBeGreaterThan(links.x + links.width);
    expect(Math.round(aside.x + aside.width)).toBe(1280 - (1280 - 1152) / 2 - 16);
    expect(Math.abs(aside.y - links.y)).toBeLessThan(4);

    await open(page, { width: 375, aside: true });
    links = await box(page.locator('.dk-footer p').first(), "the footer's links");
    aside = await box(page.locator('.dk-footer-aside'), "the demo's line");
    // Under them, at the same inset.
    expect(aside.y).toBeGreaterThanOrEqual(links.y + links.height);
    expect(Math.round(aside.x)).toBe(Math.round(links.x));

    // Between a phone and a wide screen, where the links leave it no room, it wraps under them, at
    // their inset.
    await writePage(page, {
        width: 800,
        height: 800,
        title: 'Example',
        body: renderToStaticMarkup(
            <DemoFooter
                about="./about/"
                source={SOURCE}
                links={[OWN_LINK, ...OWN_LINKS]}
                aside="Version 1.0.0, built at commit abc1234."
            />
        ),
    });
    links = await box(page.locator('.dk-footer p').first(), "the footer's links");
    aside = await box(page.locator('.dk-footer-aside'), "the demo's line");
    expect(aside.y).toBeGreaterThanOrEqual(links.y + links.height);
    expect(Math.round(aside.x)).toBe(Math.round(links.x));
});

test("puts a demo's own line under the notice on a wide screen, lined up with the links", async ({
    page,
}) => {
    await writePage(page, {
        width: 1280,
        height: 800,
        title: 'Example',
        body: renderToStaticMarkup(
            <DemoFooter
                about="./about/"
                source={SOURCE}
                links={[OWN_LINK]}
                privacy="./privacy/"
                notice={NOTICE}
                aside="Version 1.0.0, built at commit abc1234."
            />
        ),
    });
    const lines = page.locator('.dk-footer > p');
    await expect(lines).toHaveCount(3);
    const links = await box(lines.nth(0), "the footer's links");
    const notice = await box(lines.nth(1), 'the notice');
    const aside = await box(page.locator('.dk-footer-aside'), "the demo's line");
    expect(notice.y).toBeGreaterThanOrEqual(links.y + links.height);
    expect(aside.y).toBeGreaterThanOrEqual(notice.y + notice.height);
    expect(Math.round(aside.x)).toBe(Math.round(links.x));
    expect(Math.round(notice.x)).toBe(Math.round(links.x));
});

test("wraps a long unbroken word in the footer's own link and its own line on a phone", async ({
    page,
}) => {
    const hash = 'a'.repeat(40);
    await page.setViewportSize({ width: 320, height: 800 });
    await page.setContent(
        `<!doctype html><html lang="en" data-theme="light"><head><title>Example</title>` +
            `<style>${KIT}</style></head><body><main><h1>Example</h1></main>` +
            renderToStaticMarkup(
                <DemoFooter
                    about="./about/"
                    source={SOURCE}
                    links={[{ href: './build/', children: `Built at ${hash}` }]}
                    aside={`Built at ${hash}.`}
                />
            ) +
            `</body></html>`
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("never starts a wrapped line of the footer's links with a dot", async ({
    page,
    browserName,
}) => {
    test.skip(browserName !== 'chromium', 'the text size is set through Chromium');
    const body = renderToStaticMarkup(
        <>
            <main>
                <h1>Example</h1>
            </main>
            <DemoFooter
                about="./about/"
                source={SOURCE}
                links={[OWN_LINK]}
                privacy="./privacy/"
                notice={NOTICE}
                aside="Version 1.0.0, built at commit abc1234."
            />
        </>
    );
    for (const scale of [1, 2]) {
        await textSize(page, scale);
        for (let width = 320; width <= 480; width += 10) {
            await writePage(page, { width, height: 900, title: 'Example', body });
            const at = `${String(width)} wide at ${String(scale)} times the text size`;
            const drawn = await page.evaluate(() => {
                const [row, notice, aside] = document.querySelectorAll('.dk-footer > p');
                if (!row || !notice || !aside) throw new Error('expected the footer to be drawn');
                const start = row.getBoundingClientRect().left;
                const children = [...row.childNodes];
                // Each dot sits between two links, so a footer with none passes nothing.
                const between = children.flatMap((child, index) =>
                    child instanceof HTMLElement && child.getAttribute('aria-hidden') === 'true'
                        ? [
                              [children[index - 1], children[index + 1]].every(
                                  (side) => side instanceof HTMLAnchorElement
                              ),
                          ]
                        : []
                );
                const starting = [...row.querySelectorAll('[aria-hidden="true"]')].filter((dot) => {
                    const text = dot.firstChild;
                    if (!(text instanceof Text)) throw new Error('expected a dot drawn as text');
                    const index = text.data.indexOf('·');
                    const range = document.createRange();
                    range.setStart(text, index);
                    range.setEnd(text, index + 1);
                    return range.getBoundingClientRect().left - start < 1;
                }).length;
                const [links, said, own] = [row, notice, aside].map((line) =>
                    line.getBoundingClientRect()
                );
                return {
                    between,
                    starting,
                    noticeUnder: (said?.top ?? 0) >= (links?.bottom ?? Infinity) - 0.5,
                    asideUnder: (own?.top ?? 0) >= (said?.bottom ?? Infinity) - 0.5,
                    sideways: document.documentElement.scrollWidth - window.innerWidth,
                };
            });
            expect(drawn, at).toEqual({
                between: [true, true, true],
                starting: 0,
                noticeUnder: true,
                asideUnder: true,
                sideways: 0,
            });
        }
    }
});

for (const scale of [1, 2]) {
    test(`spaces wrapped rows of the footer's links at least a target apart at ${String(scale)} times the text size`, async ({
        page,
        browserName,
    }) => {
        test.skip(browserName !== 'chromium', 'the text size is set through Chromium');
        await textSize(page, scale);
        await writePage(page, {
            width: 320,
            height: 900,
            title: 'Example',
            body: renderToStaticMarkup(
                <DemoFooter
                    about="./about/"
                    source={SOURCE}
                    links={[OWN_LINK, ...OWN_LINKS]}
                    privacy="./privacy/"
                    notice={NOTICE}
                    aside="Version 1.0.0, built at commit abc1234."
                />
            ),
        });
        // The middle of each line a link is drawn on, from each of its boxes, so a link that wraps
        // counts on both its lines. Links on one line share their middle.
        const middles = await page
            .locator('.dk-footer > p')
            .first()
            .evaluate((row) =>
                [...row.querySelectorAll('a')]
                    .flatMap((link) => [...link.getClientRects()])
                    .map((rect) => (rect.top + rect.bottom) / 2)
                    .sort((a, b) => a - b)
            );
        const lines = middles.filter((middle, i) => i === 0 || middle - (middles[i - 1] ?? 0) >= 1);
        expect(lines.length, 'the links wrap').toBeGreaterThan(1);
        const steps = lines.slice(1).map((middle, i) => middle - (lines[i] ?? 0));
        // A target's height in CSS pixels, less the rounding of a fraction of a pixel.
        for (const step of steps) expect(step).toBeGreaterThanOrEqual(23.99);
    });
}

for (const scale of [1, 2]) {
    test(`keeps a footer's links on one line to one line of body leading on a wide screen at ${String(scale)} times the text size`, async ({
        page,
        browserName,
    }) => {
        test.skip(browserName !== 'chromium', 'the text size is set through Chromium');
        await textSize(page, scale);
        await writePage(page, {
            width: 1280,
            height: 900,
            title: 'Example',
            body: renderToStaticMarkup(
                <DemoFooter
                    about="./about/"
                    source={SOURCE}
                    links={[OWN_LINK]}
                    privacy="./privacy/"
                    notice={NOTICE}
                    aside="Version 1.0.0, built at commit abc1234."
                />
            ),
        });
        // The links' paragraph to the end of its margin, one line of body leading at its own size,
        // and where the notice starts, with the class and then without it.
        const drawn = await page
            .locator('.dk-footer > p')
            .first()
            .evaluate((row) => {
                const style = getComputedStyle(row);
                const leading = Number.parseFloat(
                    getComputedStyle(document.documentElement).getPropertyValue('--dk-leading-body')
                );
                const notice = row.nextElementSibling;
                if (!notice) throw new Error('expected the notice after the links');
                const lines = new Set(
                    [...row.querySelectorAll('a')]
                        .flatMap((link) => [...link.getClientRects()])
                        .map((rect) => Math.round(rect.top))
                ).size;
                const room =
                    row.getBoundingClientRect().height +
                    Number.parseFloat(style.marginTop) +
                    Number.parseFloat(style.marginBottom);
                const noticeTop = notice.getBoundingClientRect().top;
                row.classList.remove('dk-footer-links');
                const before = notice.getBoundingClientRect().top;
                return {
                    lines,
                    room,
                    line: leading * Number.parseFloat(style.fontSize),
                    noticeTop,
                    before,
                };
            });
        expect(drawn.lines, 'the links on one line').toBe(1);
        expect(drawn.room).toBeCloseTo(drawn.line, 1);
        expect(drawn.noticeTop).toBeCloseTo(drawn.before, 1);
    });
}

test("lets a screen reader hear the footer's links and its notice, and no dot", async ({
    page,
    browserName,
}) => {
    test.skip(browserName !== 'chromium', "the tree is Chromium's");
    await writePage(page, {
        width: 1280,
        height: 800,
        title: 'Example',
        body: renderToStaticMarkup(
            <DemoFooter
                about="./about/"
                source={SOURCE}
                links={[OWN_LINK]}
                privacy="./privacy/"
                notice={NOTICE}
            />
        ),
    });
    const heard = await page.getByRole('contentinfo').ariaSnapshot();
    expect(heard).not.toContain('·');
    await expect(page.getByRole('contentinfo')).toMatchAriaSnapshot(`
      - contentinfo:
        - paragraph:
          - link "How it works"
          - link "Source on GitHub"
          - link "MIT license"
          - link "Search your own products"
        - paragraph:
          - text: ${NOTICE}
          - link "Privacy"
    `);
});

test("stacks anything else a page writes after the footer's text under it, as before", async ({
    page,
}) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.setContent(
        `<!doctype html><html lang="en" data-theme="light"><head><title>Example</title>` +
            `<style>${KIT}</style></head><body><footer class="dk-footer">` +
            `<p>Example is a portfolio project.</p><p>A note of its own.</p></footer></body></html>`
    );
    const [first, second] = await Promise.all([
        box(page.locator('.dk-footer p').first(), 'the sentence'),
        box(page.locator('.dk-footer p').nth(1), 'the note'),
    ]);
    expect(second.y).toBeGreaterThanOrEqual(first.y + first.height);
    expect(Math.round(second.x)).toBe(Math.round(first.x));
});

test('prints the light values in the dark theme, since paper is light', async ({ page }) => {
    const text = () => page.evaluate(() => getComputedStyle(document.body).color);
    await open(page, { width: 1280, theme: 'light' });
    const light = await text();
    await open(page, { width: 1280, theme: 'dark' });
    expect(await text()).not.toBe(light);
    await page.emulateMedia({ media: 'print' });
    expect(await text()).toBe(light);
});

/** What sets a link apart from the text and links around it, as the screen draws it. */
const linkLook = (link: Locator) =>
    link.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
            weight: style.fontWeight,
            underline: style.textDecorationLine.includes('underline'),
            color: style.color,
        };
    });

/** A weight token as the page resolves it, and the page's text color. */
const pageLook = (page: Page) =>
    page.evaluate(() => {
        const root = getComputedStyle(document.documentElement);
        return {
            strong: root.getPropertyValue('--dk-weight-strong').trim(),
            normal: root.getPropertyValue('--dk-weight-normal').trim(),
            text: getComputedStyle(document.body).color,
        };
    });

test('marks a link the strip or the footer names current by any value but false, as a pill does', async ({
    page,
}) => {
    await open(page, { width: 1280, where: 'about' });
    const link = page.getByRole('navigation', { name: 'Portfolio' }).getByRole('link', {
        name: 'How it works',
    });
    const { strong, normal } = await pageLook(page);
    // An empty value is false to a screen reader, so it marks nothing here either.
    for (const [value, weight] of [
        ['true', strong],
        ['page', strong],
        ['false', normal],
        ['', normal],
    ] as const) {
        await link.evaluate((element, to) => element.setAttribute('aria-current', to), value);
        expect((await linkLook(link)).weight, value).toBe(weight);
    }
});

test('draws the link to the current page apart from the others in the strip and the footer', async ({
    page,
}) => {
    for (const theme of ['light', 'dark'] as const) {
        for (const forcedColors of ['none', 'active'] as const) {
            await forceColors(page, forcedColors === 'active');
            await open(page, { width: 1280, theme, where: 'about' });
            for (const [where, name] of [
                ['navigation', 'Portfolio'],
                ['contentinfo', undefined],
            ] as const) {
                const area = page.getByRole(where, name === undefined ? {} : { name });
                const current = area.getByRole('link', { name: 'How it works' });
                await expect(current).toHaveAttribute('aria-current', 'page');
                const other = area.getByRole('link', { name: /^source/i });
                const marked = await linkLook(current);
                const plain = await linkLook(other);
                const { strong, normal, text } = await pageLook(page);
                const at = `${where} in the ${theme} theme, forced colors ${forcedColors}`;
                // Apart by its weight, which forced colors keep, and still underlined as a link is.
                expect(marked, at).toMatchObject({ weight: strong, underline: true });
                expect(plain, at).toMatchObject({ weight: normal, underline: true });
                if (forcedColors === 'none') {
                    // In the page's text, against the muted text of the links beside it.
                    expect(marked.color, at).toBe(text);
                    expect(plain.color, at).not.toBe(text);
                } else {
                    // Forced colors draw every link in one color, so the weight alone tells it.
                    expect(marked.color, at).toBe(plain.color);
                }
            }
        }
    }
});

for (const theme of ['light', 'dark'] as const) {
    test(`has no audit findings in the ${theme} theme, on a wide screen and a phone`, async ({
        page,
    }) => {
        for (const width of [1280, 360]) {
            // The explainer's chrome differs only in its marked link, so it is audited once a width.
            for (const [tools, where] of [
                ['plain', 'demo'],
                ['waiting', 'demo'],
                ['room', 'demo'],
                ['plain', 'about'],
            ] as const) {
                await open(page, { width, theme, tools, where });
                await expectNoFindings(page);
            }
        }
    });
}

test("draws the chrome under a policy that allows styles only from the page's own origin", async ({
    browser,
}) => {
    // Served from an origin of its own with the policy as a header, and the kit's sheets as a file
    // of that origin, as a demo serves them, so any inline style the chrome drew would be refused.
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const markup = chrome('plain');
    await context.route('https://kit.test/**', (route) => {
        const css = route.request().url().endsWith('/kit.css');
        return route.fulfill({
            contentType: css ? 'text/css' : 'text/html',
            headers: { 'Content-Security-Policy': "default-src 'self'; style-src 'self'" },
            body: css
                ? KIT
                : '<!doctype html><html lang="en"><head><title>Example</title>' +
                  `<link rel="stylesheet" href="/kit.css"></head><body>${markup}</body></html>`,
        });
    });
    const page = await context.newPage();
    const refused: string[] = [];
    page.on('console', (message) => {
        if (/Content Security Policy/i.test(message.text())) refused.push(message.text());
    });
    await page.goto('https://kit.test/');
    expect(await stripLayout(page)).toMatchObject({ height: 41, tops: [0, 0, 0], gaps: [24, 24] });
    expect(refused).toEqual([]);
    await context.close();
});

/** A site's own page: the strip, the site's header, its main content and the footer. */
const sitePage = renderToStaticMarkup(
    <>
        <SkipLink />
        <PortfolioStrip about="./about/" source={SOURCE} />
        {siteHeader}
        <main id="main-content" tabIndex={-1}>
            <h1>Scorekeeper</h1>
            <p>Keep score for any card game.</p>
        </main>
        <DemoFooter about="./about/" source={SOURCE} />
    </>
);

/** Where the site header's parts sit, against the strip's content edge. */
const headerLayout = async (page: Page) => {
    const edge = (
        await box(page.getByRole('navigation', { name: 'Portfolio' }).getByRole('link').first())
    ).x;
    const site = page.getByRole('navigation', { name: 'Site', exact: true });
    const brand = await box(page.locator('.dk-site-brand'), 'the brand');
    const mark = await box(page.locator('.dk-site-mark'), 'the mark');
    const links = await Promise.all((await site.getByRole('link').all()).map((link) => box(link)));
    const first = links[0];
    if (!first) throw new Error('expected the header to have links');
    return { edge, brand, mark, first, links };
};

test("lines a site's header up with the strip, its brand and pages the target tall, its pages wrapping under the brand on a phone", async ({
    page,
}) => {
    for (const width of [1280, 320]) {
        await writePage(page, { width, title: 'Scorekeeper', body: sitePage });
        const { edge, brand, mark, first, links } = await headerLayout(page);
        const at = `${String(width)}px`;
        expect(Math.round(brand.x), at).toBe(Math.round(edge));
        expect(brand.height, at).toBeGreaterThanOrEqual(44);
        for (const link of links) expect(link.height, at).toBeGreaterThanOrEqual(44);
        // The mark's slot, and its step to the name.
        expect(Math.round(mark.width), at).toBe(28);
        if (width === 320) {
            // The pages on a row of their own, starting on the strip's edge, a row step under.
            expect(Math.round(first.x), at).toBe(Math.round(edge));
            expect(Math.round(first.y - (brand.y + brand.height)), at).toBe(12);
        } else {
            // The pages share the brand's row, the last ending on the strip's right edge.
            expect(first.y, at).toBeLessThan(brand.y + brand.height);
            const end = await page.locator('.dk-strip').evaluate((strip) => {
                const drawn = strip.getBoundingClientRect();
                return drawn.right - parseFloat(getComputedStyle(strip).paddingRight);
            });
            const last = links.at(-1) ?? first;
            expect(Math.round(last.x + last.width), at).toBe(Math.round(end));
        }
    }
    // On a phone on its side, the brand clears what the phone keeps at its side, with the strip.
    await writePage(page, { width: 812, title: 'Scorekeeper', css: SIDES_CSS, body: sitePage });
    const sides = await headerLayout(page);
    expect(Math.round(sides.brand.x)).toBe(Math.round(sides.edge));
    expect(sides.brand.x).toBeGreaterThan(SIDES.left);
    const look = await page.locator('.dk-site-brand').evaluate((brand) => {
        const style = getComputedStyle(brand);
        return { size: style.fontSize, gap: style.columnGap };
    });
    expect(look).toEqual({ size: '16px', gap: '8px' });
});

test("reads a site's header once, its nav named Site, its current page marked, and takes the brand before the pages", async ({
    page,
}) => {
    await writePage(page, { width: 320, title: 'Scorekeeper', body: sitePage });
    await expect(page.getByRole('banner')).toHaveCount(1);
    // The banner comes after the strip's nav and before the main content.
    const order = await page.evaluate(() =>
        [...document.querySelectorAll('nav[aria-label="Portfolio"], header, main')].map(
            (element) => element.tagName
        )
    );
    expect(order).toEqual(['NAV', 'HEADER', 'MAIN']);
    await expect(page.getByRole('link', { name: 'Scorekeeper', exact: true })).toHaveCount(1);
    await expect(
        page
            .getByRole('navigation', { name: 'Site', exact: true })
            .getByRole('link', { name: 'Home' })
    ).toHaveAttribute('aria-current', 'page');
    // The skip link lands on the main content, past the header.
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
    // The brand, then the pages, though the pages wrap under it.
    await page.locator('.dk-strip a').last().focus();
    const visited: string[] = [];
    for (let step = 0; step < 4; step += 1) {
        await page.keyboard.press('Tab');
        visited.push(await page.evaluate(() => document.activeElement?.textContent.trim() ?? ''));
    }
    expect(visited).toEqual(['Scorekeeper', 'Home', 'About', 'Open the app']);
});

for (const theme of ['light', 'dark'] as const)
    test(`draws a site's brand as its name and its current page apart by weight, with no audit findings, in the ${theme} theme`, async ({
        page,
    }) => {
        for (const width of [1280, 320]) {
            await writePage(page, { width, theme, title: 'Scorekeeper', body: sitePage });
            const at = `${String(width)}px`;
            // The brand reads as the site's name, not as a link in running text.
            await expect(page.locator('.dk-site-brand'), at).toHaveCSS(
                'text-decoration-line',
                'none'
            );
            // The current page stands apart by its weight as well as its ground.
            const weights = await page
                .getByRole('navigation', { name: 'Site', exact: true })
                .getByRole('link')
                .evaluateAll((links) => links.map((link) => getComputedStyle(link).fontWeight));
            expect(new Set(weights).size, at).toBe(2);
            await expectNoFindings(page, { at });
        }
    });

test("marks a site's current page with the system's selection in forced colors", async ({
    page,
}) => {
    await forceColors(page);
    await writePage(page, { width: 320, title: 'Scorekeeper', body: sitePage });
    const home = page
        .getByRole('navigation', { name: 'Site', exact: true })
        .getByRole('link', { name: 'Home' });
    expect(await home.evaluate((link) => getComputedStyle(link).backgroundColor)).toBe(
        await colorOf(page, 'Highlight')
    );
});

for (const { width, scale, fold } of [
    { width: 320, scale: 2, fold: false },
    { width: 390, scale: 1, fold: true },
    { width: 700, scale: 2, fold: true },
])
    test(`cuts nothing off a site's header${fold ? ' that folds' : ''} at ${String(width)} wide, ${String(scale)} times the text size and the wider spacing`, async ({
        page,
    }) => {
        await textSize(page, scale);
        await writePage(page, {
            width,
            title: 'Scorekeeper',
            css: SPACED,
            body: fold ? folding(sitePage) : sitePage,
        });
        expect(await sideways(page)).toBe(0);
        const button = page.getByRole('button', { name: 'Pages' });
        await expect(button).toBeVisible();
        expect(await cutOff(page, '.dk-site-header a, .dk-site-pages-button')).toEqual([]);
        const [edge, brand] = await Promise.all([
            box(page.getByRole('navigation', { name: 'Portfolio' }).getByRole('link').first()),
            box(page.locator('.dk-site-brand')),
        ]);
        expect(Math.round(brand.x)).toBe(Math.round(edge.x));
        // The open list cuts none of its pages off, and stays inside the screen.
        await button.click();
        const list = page.locator('.dk-site-header .dk-pills');
        await expect(list).toBeVisible();
        expect(await cutOff(page, '.dk-site-header .dk-pill')).toEqual([]);
        const drawn = await box(list);
        expect(drawn.x).toBeGreaterThanOrEqual(0);
        expect(drawn.x + drawn.width).toBeLessThanOrEqual(width);
        expect(await sideways(page)).toBe(0);
    });

/** A site's own page whose header holds the theme switch in its tools, beside its room copy. */
const toolsPage = renderToStaticMarkup(
    <>
        <SkipLink />
        <PortfolioStrip about="./about/" source={SOURCE} />
        {siteHeaderTools}
        <main id="main-content" tabIndex={-1}>
            <h1>Scorekeeper</h1>
            <p>Keep score for any card game.</p>
        </main>
        <DemoFooter about="./about/" source={SOURCE} />
    </>
);

/**
 * A wide font, Verdana where the machine has it and DejaVu Sans as CI's Linux does, so the name and
 * the button that fit side by side in a narrow system font are tested where they do not.
 */
const WIDE_FONT = 'body { font-family: Verdana, "DejaVu Sans", sans-serif; }';

/** The page's script, which attaches the header's tools only once the test asks it to. */
const ATTACH_TOOLS = `import { attachThemeSwitch } from './controls.js';
window.attachTools = () => attachThemeSwitch(document.querySelector('.dk-site-header-tools'));`;

/** Serves the site's page with its tools, scripted, and attaches them once the page is measured. */
const serveTools = (
    page: Page,
    {
        fold = false,
        ...options
    }: {
        readonly css?: string;
        readonly theme?: 'light' | 'dark';
        readonly dir?: 'ltr' | 'rtl';
        readonly fold?: boolean;
    } = {}
) =>
    servePage(page, {
        title: 'Scorekeeper',
        body: fold ? folding(toolsPage) : toolsPage,
        script: ATTACH_TOOLS,
        ...options,
    });

const attachTools = (page: Page) =>
    page.evaluate(() => {
        (window as unknown as { attachTools: () => void }).attachTools();
    });

/** The switch in the header's tools, not the room copy beside it. */
const toolsSwitch = (page: Page) => page.locator('.dk-site-header-tools > .dk-theme-switch');

/** Where the brand, each page, the tools and the text under the header are drawn. */
const headerPlaces = (page: Page) =>
    page.evaluate(() =>
        ['.dk-site-brand', '.dk-site-header .dk-pill', '.dk-site-header-tools', 'main p'].flatMap(
            (selector) =>
                [...document.querySelectorAll(selector)].map((element) => {
                    const { x, y, width, height } = element.getBoundingClientRect();
                    return { selector, x, y, width, height };
                })
        )
    );

for (const { width, scale, spaced } of [
    { width: 1280, scale: 1, spaced: false },
    { width: 320, scale: 1, spaced: false },
    { width: 320, scale: 2, spaced: false },
    { width: 320, scale: 2, spaced: true },
])
    for (const choice of ['system', 'dark'] as const)
        test(`keeps a site's header still as the switch in its tools arrives, at ${String(width)} wide and ${String(scale)} times the text size${spaced ? ' with the wider spacing in a wide font' : ''}, the choice ${choice}`, async ({
            page,
        }) => {
            await page.addInitScript(
                ({ key, value }) => {
                    localStorage.setItem(key, value);
                },
                { key: THEME_KEY, value: choice }
            );
            await page.setViewportSize({ width, height: 900 });
            await serveTools(page, spaced ? { css: SPACED + WIDE_FONT } : {});
            await textSize(page, scale);
            await expect(toolsSwitch(page)).toBeHidden();
            const before = await headerPlaces(page);
            await attachTools(page);
            await expect(toolsSwitch(page).getByRole('button')).toHaveAccessibleName(
                choice === 'dark' ? 'Theme Dark' : 'Theme System'
            );
            expect(await headerPlaces(page)).toEqual(before);
            expect(await sideways(page)).toBe(0);
            const brand = before.find(({ selector }) => selector === '.dk-site-brand');
            const pills = before.filter(({ selector }) => selector.endsWith('.dk-pill'));
            const tools = before.find(({ selector }) => selector === '.dk-site-header-tools');
            const last = pills.at(-1);
            if (!brand || !tools || !last) throw new Error('expected the brand, pages and tools');
            if (width === 320) {
                // On a phone the tools share the brand's row where the two fit side by side, at
                // its end, and wrap under the brand, at the row's start, where they do not. The
                // pages come after both.
                const room = await page.locator('.dk-site-header').evaluate((header) => {
                    const drawn = header.getBoundingClientRect();
                    const style = getComputedStyle(header);
                    return {
                        end: drawn.right - parseFloat(style.paddingRight),
                        gap: parseFloat(style.columnGap),
                    };
                });
                if (brand.x + brand.width + room.gap + tools.width <= room.end + 0.5) {
                    expect(tools.y).toBeLessThan(brand.y + brand.height);
                    expect(tools.x).toBeGreaterThan(brand.x + brand.width);
                } else {
                    expect(Math.round(tools.x)).toBe(Math.round(brand.x));
                    expect(tools.y).toBeGreaterThanOrEqual(brand.y + brand.height);
                }
                if (scale === 1) expect(last.y).toBeGreaterThanOrEqual(tools.y + tools.height);
            } else {
                // On a wide screen the tools and the pages share the brand's row, the tools
                // first and the pages at its end.
                const firstPill = pills[0] ?? last;
                expect(tools.y).toBeLessThan(brand.y + brand.height);
                expect(last.y).toBeLessThan(brand.y + brand.height);
                expect(firstPill.x).toBeGreaterThan(tools.x + tools.width);
                const end = await page.locator('.dk-strip').evaluate((strip) => {
                    const drawn = strip.getBoundingClientRect();
                    return drawn.right - parseFloat(getComputedStyle(strip).paddingRight);
                });
                expect(Math.round(last.x + last.width)).toBe(Math.round(end));
            }
        });

test("cuts nothing off a site's header with its tools at 320 wide, twice the text size and the wider spacing in a wide font", async ({
    page,
}) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await serveTools(page, { css: SPACED + WIDE_FONT });
    await textSize(page, 2);
    await attachTools(page);
    // The switch collapsed to its name and its button, as at any width in the header.
    await expect(toolsSwitch(page).getByRole('button')).toBeVisible();
    expect(await sideways(page)).toBe(0);
    expect(await cutOff(page, '.dk-site-header a, .dk-site-header-tools button')).toEqual([]);
});

for (const theme of ['light', 'dark'] as const)
    test(`finds nothing to audit in a site's header with its tools, in the ${theme} theme`, async ({
        page,
    }) => {
        // The choice is saved as the theme, so attaching the switch draws the theme the page has.
        await page.addInitScript(
            ({ key, value }) => {
                localStorage.setItem(key, value);
            },
            { key: THEME_KEY, value: theme }
        );
        for (const width of [1280, 320]) {
            await page.setViewportSize({ width, height: 900 });
            await serveTools(page, { theme });
            await attachTools(page);
            await expect(toolsSwitch(page).getByRole('button')).toBeVisible();
            await expectNoFindings(page, { at: `${String(width)}px` });
        }
    });

test("drops the room copy from a site's header without script, and shows the line for that visitor", async ({
    browser,
}) => {
    const plain = await browser.newContext({ javaScriptEnabled: false });
    const page = await plain.newPage();
    await writePage(page, { width: 320, title: 'Scorekeeper', body: toolsPage });
    const tools = page.locator('.dk-site-header-tools');
    await expect(tools.locator('.dk-theme-switch-noscript')).toBeVisible();
    await expect(tools.locator('.dk-theme-switch-noscript')).toHaveText(
        'With scripts on, a Theme switch sits here.'
    );
    // Neither the switch nor its copy takes any room, so the section, a row of its own on a phone,
    // is as tall as the line alone, and at least the target tall, as it is with script.
    expect(await tools.locator('.dk-room-copy .dk-theme-switch').boundingBox()).toBeNull();
    await expect(toolsSwitch(page)).toBeHidden();
    const [section, line] = await Promise.all([
        box(tools),
        box(tools.locator('.dk-theme-switch-noscript')),
    ]);
    expect(Math.round(section.height)).toBe(Math.round(Math.max(44, line.height)));
    expect(Math.round(line.x)).toBe(Math.round(section.x));
    await plain.close();
});

test("hangs a site header's open list from its button where the button drops under the name, at 320 wide, twice the text size and the wider spacing in a wide font", async ({
    page,
}) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await serveTools(page, { css: SPACED + WIDE_FONT });
    await textSize(page, 2);
    await attachTools(page);
    const button = toolsSwitch(page).getByRole('button');
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    const [name, held, list] = await Promise.all([
        box(toolsSwitch(page).locator('.dk-theme-switch-name')),
        box(button),
        box(toolsSwitch(page).locator('.dk-theme-switch-choices')),
    ]);
    // The button is on a line of its own under the name, at the row's start.
    expect(held.y).toBeGreaterThanOrEqual(name.y + name.height);
    // The list opens under the button, across it, and inside the screen.
    expect(list.y).toBeGreaterThanOrEqual(held.y + held.height);
    expect(list.x).toBeLessThanOrEqual(held.x + 1);
    expect(list.x + list.width).toBeGreaterThanOrEqual(held.x + held.width - 1);
    expect(list.x).toBeGreaterThanOrEqual(0);
    expect(list.x + list.width).toBeLessThanOrEqual(320);
    expect(await sideways(page)).toBe(0);
});

/** The page's script, which attaches the strip's switch only once the test asks it to. */
const ATTACH_STRIP = `import { attachThemeSwitch } from './controls.js';
window.attachTools = () => attachThemeSwitch(document.querySelector('.dk-strip-tools'));`;

test("keeps the content still as the switch of the reference's strip shows, with no room kept for it", async ({
    page,
}) => {
    const place = async () => Math.round((await box(page.locator('main'), 'the content')).y);
    const tools = page.locator('.dk-strip-tools > .dk-theme-switch');
    for (const scale of [1, 2])
        for (const width of [320, 390, 700, 768]) {
            await page.setViewportSize({ width, height: 800 });
            await servePage(page, {
                title: 'Example',
                body: `${renderToStaticMarkup(stripExample)}<main><h1>Example</h1></main>`,
                script: ATTACH_STRIP,
            });
            await textSize(page, scale);
            await expect(tools).toBeHidden();
            const before = await place();
            await attachTools(page);
            await expect(tools).toBeVisible();
            expect(await place(), `${String(width)}px at text ${String(scale)}`).toBe(before);
        }
});

/** A page with a demo's footer holding the switch, marked to keep its room or not. */
const switchFooterPage = (waits: boolean, main: ReactNode = <p>A demo.</p>) =>
    renderToStaticMarkup(
        <div className="dk-footer-page">
            <main className="dk-page">
                <h1>Example</h1>
                {main}
            </main>
            <DemoFooter
                about="./about/"
                source={SOURCE}
                privacy="./privacy/"
                notice="The demo counts visits without a cookie."
                aside="Built at commit abc1234."
                tools={<ThemeSwitch waits={waits} />}
            />
        </div>
    );

/** The page's script, which attaches the footer's switch only once the test asks it to. */
const ATTACH_FOOTER = `import { attachThemeSwitch } from './controls.js';
window.attachTools = () => attachThemeSwitch(document.querySelector('.dk-footer'));`;

for (const { scale, spaced } of [
    { scale: 1, spaced: false },
    { scale: 1, spaced: true },
    { scale: 2, spaced: false },
    { scale: 2, spaced: true },
])
    test(`moves nothing as the marked switch of a demo's footer shows, at ${String(scale)} times the text size${spaced ? ' and the wider spacing' : ''}`, async ({
        page,
    }) => {
        const group = page.locator('.dk-footer > .dk-theme-switch');
        const links = page.locator('.dk-footer-links');
        const places = async () => ({
            footer: await box(page.locator('.dk-footer'), 'the footer'),
            links: await box(links, 'the links'),
            aside: await box(page.locator('.dk-footer-aside'), "the demo's line"),
            page: await page.evaluate(() => document.documentElement.scrollHeight),
        });
        for (const [length, main] of [
            ['a page shorter than the screen', <p key="short">A demo.</p>],
            [
                'a longer page',
                Array.from({ length: 60 }, (_, index) => <p key={index}>A line of the demo.</p>),
            ],
        ] as const)
            for (const width of [320, 390, 768, 1280]) {
                const where = `${length} at ${String(width)}px`;
                // Tall enough that the short page leaves room over its footer at every size here.
                await page.setViewportSize({ width, height: 1400 });
                await servePage(page, {
                    title: 'Example',
                    body: switchFooterPage(true, main),
                    css: spaced ? SPACED : '',
                    script: ATTACH_FOOTER,
                });
                await textSize(page, scale);
                await expect(group, where).toBeHidden();
                const before = await places();
                if (length === 'a longer page') expect(before.page, where).toBeGreaterThan(1400);
                else expect(before.page, where).toBe(1400);
                await attachTools(page);
                await expect(group, where).toBeVisible();
                expect(await places(), where).toEqual(before);
                // The switch takes a row of its own under the footer's text, its name on the line
                // the links start on.
                const [name, shown] = [
                    await box(group.locator('.dk-theme-switch-name'), "the switch's name"),
                    await box(group, 'the switch'),
                ];
                expect(Math.abs(name.x - before.links.x), where).toBeLessThan(0.5);
                expect(shown.y, where).toBeGreaterThanOrEqual(before.aside.y + before.aside.height);
                expect(await sideways(page), where).toBe(0);
                expect(await cutOff(page, '.dk-footer > .dk-theme-switch'), where).toEqual([]);
            }
    });

for (const [where, script] of [
    ['for a visitor without script, who reads its line there', false],
    ['on paper', true],
] as const)
    test(`keeps no room for the marked switch of a demo's footer ${where}`, async ({ browser }) => {
        const context = await browser.newContext({ javaScriptEnabled: script });
        const page = await context.newPage();
        if (script) await page.emulateMedia({ media: 'print' });
        const drawn = async (waits: boolean) => {
            await writePage(page, {
                width: 320,
                title: 'Example',
                body: switchFooterPage(waits),
            });
            return (await box(page.locator('.dk-footer'), 'the footer')).height;
        };
        const unmarked = await drawn(false);
        expect(await drawn(true)).toBe(unmarked);
        const group = page.locator('.dk-footer > .dk-theme-switch');
        await expect(group).toHaveAttribute('data-waits', '');
        expect(await group.boundingBox()).toBeNull();
        if (!script) {
            const line = page.locator('.dk-footer .dk-theme-switch-noscript');
            await expect(line).toHaveText('With scripts on, a Theme switch sits here.');
            const [said, links] = [
                await box(line, "the visitor's line"),
                await box(page.locator('.dk-footer-links'), 'the links'),
            ];
            expect(said.x).toBe(links.x);
        }
        await context.close();
    });

// At 320 the name and its button share a row, and at 288 the button takes a row of its own.
for (const [width, rows] of [
    [320, 1],
    [288, 2],
] as const)
    test(`keeps a strip's collapsed switch on screen and the strip still as it comes on ${rows === 1 ? 'one row' : 'two rows'}, at ${String(width)} wide, twice the text size and the wider spacing in a wide font`, async ({
        page,
    }) => {
        const css = SPACED + WIDE_FONT;
        /** The strip's height and where the content starts. */
        const placed = async () => ({
            strip: Math.round((await box(page.locator('.dk-strip'), 'the strip')).height),
            main: Math.round((await box(page.locator('main'), 'the content')).y),
        });
        // Before the script, the room holds a copy of the switch's name and button.
        await open(page, { width, tools: 'switchCopy', css });
        await textSize(page, 2);
        const waiting = await placed();
        expect(await sideways(page)).toBe(0);
        await page.setViewportSize({ width, height: 800 });
        await servePage(page, {
            title: 'Example',
            body: chrome('switch'),
            css,
            script: ATTACH_STRIP,
        });
        await textSize(page, 2);
        await attachTools(page);
        const tools = page.locator('.dk-strip-tools > .dk-theme-switch');
        const button = tools.getByRole('button');
        await expect(button).toBeVisible();
        const name = await box(tools.locator('.dk-theme-switch-name'));
        // The room's copy held as many rows as the switch takes.
        const { y } = await box(button);
        if (rows === 2) expect(y).toBeGreaterThanOrEqual(name.y + name.height);
        else expect(y).toBeLessThan(name.y + name.height);
        expect(await placed()).toEqual(waiting);
        expect(await sideways(page)).toBe(0);
        expect(await cutOff(page, '.dk-strip a, .dk-strip-tools button')).toEqual([]);
        // The open list hangs under the button, across it, and inside the screen.
        await button.click();
        await expect(button).toHaveAttribute('aria-expanded', 'true');
        const [held, list] = await Promise.all([
            box(button),
            box(tools.locator('.dk-theme-switch-choices')),
        ]);
        expect(list.y).toBeGreaterThanOrEqual(held.y + held.height);
        expect(list.x).toBeLessThanOrEqual(held.x + 1);
        expect(list.x + list.width).toBeGreaterThanOrEqual(held.x + held.width - 1);
        expect(list.x).toBeGreaterThanOrEqual(0);
        expect(list.x + list.width).toBeLessThanOrEqual(width);
        expect(await sideways(page)).toBe(0);
    });

test("keeps a strip's empty room still as its collapsed switch comes on one row, at 320 wide and twice the text size in a wide font", async ({
    page,
}) => {
    /** The strip's height and where the content starts. */
    const placed = async () => ({
        strip: Math.round((await box(page.locator('.dk-strip'), 'the strip')).height),
        main: Math.round((await box(page.locator('main'), 'the content')).y),
    });
    // Before the script the room holds nothing, one row of a control's height.
    await open(page, { width: 320, tools: 'waiting', css: WIDE_FONT });
    await textSize(page, 2);
    const waiting = await placed();
    await page.setViewportSize({ width: 320, height: 800 });
    await servePage(page, {
        title: 'Example',
        body: chrome('switch'),
        css: WIDE_FONT,
        script: ATTACH_STRIP,
    });
    await textSize(page, 2);
    await attachTools(page);
    const tools = page.locator('.dk-strip-tools > .dk-theme-switch');
    const button = tools.getByRole('button');
    await expect(button).toBeVisible();
    // The name and the button share a row, inside the column.
    const [name, held, strip] = await Promise.all([
        box(tools.locator('.dk-theme-switch-name')),
        box(button),
        page.locator('.dk-strip').evaluate((element) => {
            const drawn = element.getBoundingClientRect();
            return drawn.right - parseFloat(getComputedStyle(element).paddingRight);
        }),
    ]);
    expect(held.y).toBeLessThan(name.y + name.height);
    expect(held.x + held.width).toBeLessThanOrEqual(strip + 0.5);
    expect(await placed()).toEqual(waiting);
    expect(await sideways(page)).toBe(0);
});

test("keeps a site header's open switch one size and place as the arrow keys move the choice, its word in the middle", async ({
    page,
}) => {
    // Each page starts on System, whatever the last one chose.
    await page.addInitScript(() => {
        localStorage.clear();
    });
    // A wide screen, a phone where the tools take a row of their own, and a phone at twice the
    // text size, where the button drops under the name.
    for (const { width, scale } of [
        { width: 1280, scale: 1 },
        { width: 320, scale: 1 },
        { width: 320, scale: 2 },
        { width: 360, scale: 2 },
    ])
        for (const dir of ['ltr', 'rtl'] as const) {
            const where = `${String(width)}px at text ${String(scale)}, ${dir}`;
            await page.setViewportSize({ width, height: 900 });
            await serveTools(page, { dir });
            await textSize(page, scale);
            await attachTools(page);
            const button = toolsSwitch(page).getByRole('button');
            await button.click();
            await expect(button).toHaveAttribute('aria-expanded', 'true');
            const places = [];
            for (const name of ['System', 'Light', 'Dark']) {
                if (name !== 'System') await page.keyboard.press('ArrowDown');
                await expect(page.getByRole('radio', { name }), where).toBeChecked();
                await expect(button, where).toHaveAttribute('aria-expanded', 'true');
                await expect(button, where).toHaveAccessibleName(`Theme ${name}`);
                const { off, ...drawn } = await switchPlaces(toolsSwitch(page));
                expect(off, `${name} at ${where}`).toBeLessThanOrEqual(0.5);
                places.push(drawn);
            }
            expect(places[1], where).toEqual(places[0]);
            expect(places[2], where).toEqual(places[0]);
        }
});

test("rests a site header's collapsed button on the control's edge and presses it only while its list is open, in each theme", async ({
    page,
}) => {
    for (const theme of ['light', 'dark'] as const)
        for (const width of [1280, 390]) {
            await page.setViewportSize({ width, height: 900 });
            await serveTools(page, { theme });
            // The choice is saved as the theme, so attaching the switch draws the theme the page has.
            await page.evaluate(
                ({ key, value }) => {
                    localStorage.setItem(key, value);
                },
                { key: THEME_KEY, value: theme }
            );
            await attachTools(page);
            const button = toolsSwitch(page).getByRole('button');
            await expect(button).toHaveAccessibleName(
                theme === 'dark' ? 'Theme Dark' : 'Theme Light'
            );
            await quietThenPressed(button, `${theme} at ${String(width)}px`);
        }
});

test("rests a site header's collapsed button as a plain button in forced colors, and fills it with the system's selection only while its list is open", async ({
    page,
}) => {
    await forceColors(page);
    await serveTools(page);
    await attachTools(page);
    // A plain button written beside the switch, which the button at rest draws as.
    await page.locator('.dk-site-header-tools').evaluate((tools) => {
        tools.insertAdjacentHTML(
            'beforeend',
            '<button type="button" class="dk-button" id="beside">Beside</button>'
        );
    });
    const button = toolsSwitch(page).getByRole('button');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    const looks = ['border-top-color', 'background-color', 'color'];
    expect(await style(button, ...looks)).toEqual(await style(page.locator('#beside'), ...looks));
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(button).toHaveCSS('background-color', await colorOf(page, 'Highlight'));
});

/** The site's page with two short pages in its header, which leave room beside them on a phone. */
const shortPage = toolsPage.replace(
    /<li><a class="dk-pill" href="\/app\/">Open the app<\/a><\/li>/,
    ''
);

/** The same page with its header written the old way, its tools after the nav. */
const shortOldPage = shortPage.replace(
    /(<section class="dk-site-header-tools".*?<\/section>)(<nav .*?<\/nav>)/s,
    '$2$1'
);

for (const width of [360, 600])
    test(`puts a site header's tools written after its nav on a row of their own under 40rem, at ${String(width)} wide, even beside two short pages`, async ({
        page,
    }) => {
        expect(shortOldPage).not.toBe(shortPage);
        await writePage(page, { width, title: 'Scorekeeper', body: shortOldPage });
        await expect(page.locator('.dk-site-header .dk-pill')).toHaveCount(2);
        const [brand, nav, tools] = await Promise.all([
            box(page.locator('.dk-site-brand')),
            box(page.getByRole('navigation', { name: 'Site', exact: true })),
            box(page.locator('.dk-site-header-tools')),
        ]);
        expect(tools.y).toBeGreaterThanOrEqual(nav.y + nav.height);
        expect(Math.round(tools.x)).toBe(Math.round(brand.x));
    });

test("puts a site header's tools on a row of their own under 40rem where no nav follows them", async ({
    page,
}) => {
    const noNav = shortPage.replace(/<nav aria-label="Site">.*?<\/nav>/s, '');
    expect(noNav).not.toBe(shortPage);
    await writePage(page, { width: 360, title: 'Scorekeeper', body: noNav });
    const [brand, tools] = await Promise.all([
        box(page.locator('.dk-site-brand')),
        box(page.locator('.dk-site-header-tools')),
    ]);
    expect(tools.y).toBeGreaterThanOrEqual(brand.y + brand.height);
    expect(Math.round(tools.x)).toBe(Math.round(brand.x));
});

test("puts a site header's tools written before its nav on the brand's row at its end, at 390 wide", async ({
    page,
}) => {
    await writePage(page, { width: 390, title: 'Scorekeeper', body: toolsPage });
    const [brand, nav, tools] = await Promise.all([
        box(page.locator('.dk-site-brand')),
        box(page.getByRole('navigation', { name: 'Site', exact: true })),
        box(page.locator('.dk-site-header-tools')),
    ]);
    expect(tools.y).toBeLessThan(brand.y + brand.height);
    expect(tools.x).toBeGreaterThan(brand.x + brand.width);
    const end = await page.locator('.dk-strip').evaluate((strip) => {
        const drawn = strip.getBoundingClientRect();
        return drawn.right - parseFloat(getComputedStyle(strip).paddingRight);
    });
    expect(Math.round(tools.x + tools.width)).toBe(Math.round(end));
    // The pages wrap onto a row of their own under both.
    expect(nav.y).toBeGreaterThanOrEqual(tools.y + tools.height);
});

test("keeps a site header with no tools spread across its row, a third piece after the pages at the row's end", async ({
    page,
}) => {
    // A header written before the tools, its own button after the nav, keeps the brand at the
    // start and the pages between it and the button.
    const third = sitePage.replace(
        '</nav></header>',
        '</nav><button type="button" class="dk-button">Sign in</button></header>'
    );
    expect(third).not.toBe(sitePage);
    await writePage(page, { width: 1280, title: 'Scorekeeper', body: third });
    const [brand, nav, button] = await Promise.all([
        box(page.locator('.dk-site-brand')),
        box(page.getByRole('navigation', { name: 'Site', exact: true })),
        box(page.getByRole('button', { name: 'Sign in' })),
    ]);
    const end = await page.locator('.dk-strip').evaluate((strip) => {
        const drawn = strip.getBoundingClientRect();
        return drawn.right - parseFloat(getComputedStyle(strip).paddingRight);
    });
    expect(Math.round(button.x + button.width)).toBe(Math.round(end));
    // The free room splits on either side of the pages, as space-between leaves it.
    const before = nav.x - (brand.x + brand.width);
    const after = button.x - (nav.x + nav.width);
    expect(Math.abs(before - after)).toBeLessThanOrEqual(1);
});

/** The header's pages' button and its list, the pills' list as its popover. */
const pagesOf = (page: Page) => ({
    button: page.getByRole('button', { name: 'Pages' }),
    list: page.locator('.dk-site-header .dk-pills'),
});

/**
 * The site's header with its tools as the reference writes it, over a page's text, holding as many
 * pages as the kit's own site names, so it stands for a real site's header.
 */
const headerPage = renderToStaticMarkup(
    <>
        {siteHeaderTools}
        <main>
            <p>Keep score for any card game.</p>
        </main>
    </>
).replace(
    /(<ul class="dk-pills"[^>]*>).*?(<\/ul>)/s,
    `$1${['Tokens', 'Controls', 'App pieces', 'Layouts', 'Page chrome', 'Explainer pieces']
        .map((name) => `<li><a class="dk-pill" href="#${name}">${name}</a></li>`)
        .join('')}$2`
);

/** Serves the header alone over the page's text, its tools attached once the test asks. */
const serveHeader = (page: Page, fold: boolean) =>
    servePage(page, {
        title: 'Scorekeeper',
        body: fold ? folding(headerPage) : headerPage,
        script: ATTACH_TOOLS,
    });

// Without the class on phones the text size takes under 20rem, and with it on screens it takes
// under 40rem but not under 20rem, where the class alone folds the header.
for (const { fold, tall, short, quarter } of [
    { fold: false, tall: 390, short: 320, quarter: 390 },
    { fold: true, tall: 660, short: 660, quarter: 430 },
])
    test(`keeps a site's header${fold ? ' that folds' : ''} to 40% of the screen at twice the text size, ${String(tall)} wide`, async ({
        page,
    }) => {
        await page.setViewportSize({ width: tall, height: 900 });
        await serveHeader(page, fold);
        await textSize(page, 2);
        await attachTools(page);
        await expect(toolsSwitch(page).getByRole('button')).toBeVisible();
        // The header takes at most 40% of the screen, as the design reaches, where half would let a
        // header with fewer pages pass on the layout before.
        expect(headerPage).toContain('Explainer pieces');
        const header = await box(page.locator('.dk-site-header'));
        expect(header.height).toBeLessThanOrEqual(900 * 0.4);
        // The button stands in the pills' place, and no pill is drawn.
        const { button, list } = pagesOf(page);
        await expect(button).toBeVisible();
        await expect(page.locator('.dk-site-header .dk-pill')).toHaveCount(6);
        for (const pill of await page.locator('.dk-site-header .dk-pill').all())
            await expect(pill).toBeHidden();
        expect(await sideways(page)).toBe(0);
        // Open, the list hangs under the button over the page, inside the screen.
        await button.click();
        await expect(list).toBeVisible();
        const [held, drawn] = await Promise.all([box(button), box(list)]);
        expect(drawn.y).toBeGreaterThanOrEqual(held.y + held.height);
        expect(drawn.x).toBeGreaterThanOrEqual(0);
        expect(drawn.x + drawn.width).toBeLessThanOrEqual(tall);
        expect(drawn.y + drawn.height).toBeLessThanOrEqual(900);
        // On a short screen the open list scrolls in itself, inside the screen.
        await page.setViewportSize({ width: short, height: 568 });
        await serveHeader(page, fold);
        await textSize(page, 2);
        await attachTools(page);
        await pagesOf(page).button.click();
        await expect(pagesOf(page).list).toBeVisible();
        const low = await box(pagesOf(page).list);
        expect(low.x).toBeGreaterThanOrEqual(0);
        expect(low.x + low.width).toBeLessThanOrEqual(short);
        expect(low.y + low.height).toBeLessThanOrEqual(568);
        expect(
            await pagesOf(page).list.evaluate(
                (element) => element.scrollHeight > element.clientHeight
            )
        ).toBe(true);
        // At a quarter more text on a phone the button sits at the row's end, and the list stays
        // inside the screen.
        await page.setViewportSize({ width: quarter, height: 900 });
        await serveHeader(page, fold);
        await textSize(page, 1.25);
        await attachTools(page);
        await pagesOf(page).button.click();
        await expect(pagesOf(page).list).toBeVisible();
        const larger = await box(pagesOf(page).list);
        expect(larger.x).toBeGreaterThanOrEqual(0);
        expect(larger.x + larger.width).toBeLessThanOrEqual(quarter);
        expect(await sideways(page)).toBe(0);
    });

for (const { width, scale, fold } of [
    { width: 320, scale: 1, fold: false },
    { width: 390, scale: 1, fold: false },
    { width: 1280, scale: 1, fold: false },
    { width: 320, scale: 2, fold: false },
    { width: 390, scale: 2, fold: false },
    { width: 1280, scale: 2, fold: false },
    { width: 320, scale: 1, fold: true },
    { width: 390, scale: 1, fold: true },
    { width: 700, scale: 2, fold: true },
    { width: 1280, scale: 1, fold: true },
])
    test(`takes a site's header${fold ? ' that folds' : ''} in the order it draws it, at ${String(width)} wide and ${String(scale)} times the text size`, async ({
        page,
        browserName,
    }) => {
        await page.setViewportSize({ width, height: 900 });
        await serveTools(page, { fold });
        await textSize(page, scale);
        await attachTools(page);
        await expect(toolsSwitch(page).getByRole('button')).toBeVisible();
        await page.locator('.dk-strip a').last().focus();
        const stops: { name: string; x: number; y: number; width: number; height: number }[] = [];
        for (let step = 0; step < 12; step += 1) {
            await page.keyboard.press(tabKey(browserName));
            const stop = await page.evaluate(() => {
                const focused = document.activeElement;
                if (!focused?.closest('.dk-site-header')) return null;
                // Read on the page and in the list rather than on the screen, since focus may
                // scroll the page or the open list, which scrolls in itself where it is taller.
                const drawn = focused.getBoundingClientRect();
                let x = drawn.x + scrollX;
                let y = drawn.y + scrollY;
                for (let at = focused.parentElement; at; at = at.parentElement) {
                    x += at.scrollLeft;
                    y += at.scrollTop;
                }
                const { width: wide, height } = drawn;
                const name = focused.classList.contains('dk-theme-switch-button')
                    ? 'Theme'
                    : focused.textContent.trim();
                return { name, x, y, width: wide, height };
            });
            if (!stop) break;
            stops.push(stop);
            // The list opened, so its pages come after the button.
            if (stop.name === 'Pages') await page.keyboard.press('Enter');
        }
        const shown = await pagesOf(page).button.isVisible();
        expect(shown).toBe(width < (fold ? 40 : 20) * 16 * scale);
        expect(stops.map(({ name }) => name)).toEqual([
            'Scorekeeper',
            'Theme',
            ...(shown ? ['Pages'] : []),
            'Home',
            'About',
            'Open the app',
        ]);
        // Each stop is further along the same row, or on a later row.
        for (const [i, stop] of stops.entries()) {
            const before = stops[i - 1];
            if (!before) continue;
            const sameRow =
                stop.y < before.y + before.height - 1 && before.y < stop.y + stop.height - 1;
            if (sameRow)
                expect(stop.x, stop.name).toBeGreaterThanOrEqual(before.x + before.width - 1);
            else expect(stop.y, stop.name).toBeGreaterThanOrEqual(before.y + before.height - 1);
        }
    });

for (const { width, fold } of [
    { width: 300, fold: false },
    { width: 390, fold: true },
])
    test(`fills a site header's open pages button with the system's selection in forced colors, its ring in the system's text, at ${String(width)} wide${fold ? ' where the header folds' : ''}`, async ({
        page,
        browserName,
    }) => {
        await forceColors(page);
        await page.setViewportSize({ width, height: 900 });
        await serveTools(page, { fold });
        await attachTools(page);
        const { button, list } = pagesOf(page);
        await button.click();
        await expect(list).toBeVisible();
        await expect(button).toHaveCSS('background-color', await colorOf(page, 'Highlight'));
        await ringByKeyboard(button, browserName);
        await expect(list).toBeVisible();
        await expect(button).toHaveCSS('outline-color', await colorOf(page, 'CanvasText'));
    });
