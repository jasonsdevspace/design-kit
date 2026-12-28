import { expect, type Page, test } from '@playwright/test';

import { KIT, lengthOf, ORIGIN, softly, writeCase } from './page.js';

/*
 * Every rule of the kit's that clips a box away, drawn in every setup a page gives it. The page
 * reads left to right or right to left. What holds the box is written left to right, right to left,
 * or top to bottom with its lines running right to left or left to right, and right to left as well
 * as top to bottom. The holder is the page's main, a padded section, a section the full width of
 * the page, a positioned section flush with the screen's edges, a cell of the kit's table frame, a
 * frame of the page's own with the writing on a narrow box inside it, on a box the frame's full
 * width or on the frame itself, a frame whose column runs from the bottom, a dialog, and a
 * positioned span of no width at an end of a line that fills its frame, with the box first and last
 * in it. Nothing scrolls, neither the page nor the frame, sideways or down, a link hidden until
 * focused is drawn as hidden words are, a callout marked empty stays out of sight by its mark
 * alone, and one written by hand with an empty message beside its actions or a detail is drawn.
 * Hidden words still name a row and start an error, and an empty live callout is still a status
 * before and after its words come, in every way of writing. A kept room is drawn there too, under
 * a loading line and under waiting statuses, the earlier stand-ins clipped and a later status
 * held out of flow inside it.
 */

const RULES = {
    'hidden words': '<span class="dk-visually-hidden">Hidden words</span>',
    'a hidden block': '<p class="dk-visually-hidden">Hidden words</p>',
    'a callout marked empty':
        '<div class="dk-callout" data-empty><div class="dk-callout-body" role="status"></div></div>',
    'an empty callout':
        '<div class="dk-callout"><div class="dk-callout-body" role="status"></div></div>',
    'a skip link': '<a class="dk-skip" href="#top">Skip to content</a>',
    'a link hidden until focused':
        '<a class="dk-hidden-until-focus" href="#top">Back to contents</a>',
    'a kept room under a line':
        '<div class="dk-room"><div class="dk-room-copy" aria-hidden="true" inert><p style="margin: 0">Players</p></div>' +
        '<p class="dk-loading">Loading the players, which can take a minute on a slow connection.</p></div>',
    'a kept room under statuses':
        '<div class="dk-room"><div class="dk-room-copy" aria-hidden="true" inert><p style="margin: 0">Players</p></div>' +
        '<div class="dk-waiting" role="status"><p class="dk-loading">Preparing the players.</p></div>' +
        '<div class="dk-waiting" style="--dk-wait: 10s" role="status"><p class="dk-loading">' +
        'This is taking longer than it should. Reload the page to try again.</p></div></div>',
} as const;

/** The rules whose box is also read, by the selector given, as drawn the way hidden words are. */
const DRAWN_HIDDEN: Partial<Record<keyof typeof RULES, string>> = {
    'a link hidden until focused': '.dk-hidden-until-focus',
};

const WRITINGS = {
    ltr: 'dir="ltr"',
    rtl: 'dir="rtl"',
    'vertical-rl': 'style="writing-mode: vertical-rl"',
    'vertical-lr': 'style="writing-mode: vertical-lr"',
    'vertical-rl right to left': 'dir="rtl" style="writing-mode: vertical-rl"',
} as const;

const HOLDERS = [
    'main',
    'padded section',
    'full section',
    'flush section',
    'table frame',
    'frame around a narrow box',
    'frame around a full box',
    'frame written itself',
    'reversed frame',
    'dialog',
    'positioned words at a full line',
] as const;

type Writing = keyof typeof WRITINGS;
type Holder = (typeof HOLDERS)[number];

/** Words that end at the holder's edge, with no margin of their own between. */
const WORDS = '<p style="margin: 0">Ana and Ben</p>';

const CSS =
    '.padded { padding: 1rem; } .full { width: 100%; margin: 0; } .flush { position: relative; }' +
    ' .own { position: relative; overflow: auto; }' +
    ' .reversed { display: flex; flex-direction: column-reverse; }' +
    ' .fit { inline-size: max-content; } .line { margin: 0; white-space: nowrap; }' +
    ' .placed { position: relative; }';

/** The page's body, holding the box first or last in the holder given, written the way given. */
const draw = (box: string, writing: Writing, holder: Holder, last: boolean): string => {
    const way = WRITINGS[writing];
    const held = last ? `${WORDS}${box}` : `${box}${WORDS}`;
    const inMain = (inner: string) => `<main class="dk-page"><h1>Players</h1>${inner}</main>`;
    switch (holder) {
        case 'main':
            return `<main class="dk-page" ${way}><h1>Players</h1>${held}</main>`;
        case 'padded section':
            return inMain(`<section class="padded" ${way}>${held}</section>`);
        case 'full section':
            return inMain(`<section class="full" ${way}>${held}</section>`);
        case 'flush section':
            return `<section class="flush" ${way}>${held}</section>${inMain('')}`;
        case 'table frame': {
            const cell = (inner: string) => `<td ${way}>${inner}</td>`;
            const cells = last
                ? `<td>12</td>${cell(`Ana${box}`)}`
                : `${cell(`${box}Ana`)}<td>12</td>`;
            return inMain(
                '<div class="dk-table-scroll frame-under-test" role="region" aria-label="Scores" tabindex="0">' +
                    `<table class="dk-table"><tbody><tr>${cells}</tr></tbody></table></div>`
            );
        }
        case 'frame around a narrow box':
            return inMain(`<div class="own frame-under-test"><div ${way}>${held}</div></div>`);
        case 'frame around a full box':
            return inMain(
                `<div class="own frame-under-test"><div class="full" ${way}>${held}</div></div>`
            );
        case 'frame written itself':
            return inMain(`<div class="own frame-under-test" ${way}>${held}</div>`);
        case 'reversed frame':
            return inMain(`<div class="own reversed frame-under-test" ${way}>${held}</div>`);
        case 'dialog':
            return `${inMain('')}<dialog class="dk-dialog frame-under-test" aria-label="Players" ${way}>${held}</dialog>`;
        case 'positioned words at a full line': {
            // A positioned inline of no width of its own, at an end of a line that fills its frame.
            const placed = `<span class="placed">${box}</span>`;
            const line = last ? `Ana and Ben${placed}` : `${placed}Ana and Ben`;
            return inMain(
                `<div class="own fit frame-under-test" ${way}><p class="line">${line}</p></div>`
            );
        }
    }
};

/**
 * A page reading the way given, with the kit, the page's rules above and the body given. The setups
 * of a test share one, each drawn on it in turn, since writing the sheets anew takes longer than
 * reading a setup.
 */
const write = (page: Page, dir: 'ltr' | 'rtl', body: string) =>
    page.setContent(
        `<!doctype html><html lang="en" dir="${dir}" data-theme="light"><head><title>Players</title>` +
            `<style>${KIT}${CSS}</style></head><body>${body}</body></html>`
    );

/** How far the page, and the frame where there is one, scroll sideways and down. */
const scrolls = (page: Page) =>
    page.evaluate(() => {
        const dialog = document.querySelector('dialog');
        if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal();
        const root = document.documentElement;
        const frame = document.querySelector('.frame-under-test');
        return [
            root.scrollWidth - root.clientWidth,
            root.scrollHeight - root.clientHeight,
            frame ? frame.scrollWidth - frame.clientWidth : 0,
            frame ? frame.scrollHeight - frame.clientHeight : 0,
        ];
    });

/** The body as the page holds it, or a failure where the words a setup writes are not drawn. */
const heldBody = (page: Page): Promise<string> =>
    page.evaluate(() => {
        if (!document.body.innerText.includes('Ana')) throw new Error('expected words drawn');
        return document.body.innerHTML;
    });

const DIRS = ['ltr', 'rtl'] as const;

/** Every setup: the page's way, the holder's way, the holder, and the box first or last. */
const SETUPS = DIRS.flatMap((dir) =>
    (Object.keys(WRITINGS) as Writing[]).flatMap((writing) =>
        HOLDERS.flatMap((holder) => [false, true].map((last) => ({ dir, writing, holder, last })))
    )
);

const SCROLLS = ['page sideways', 'page down', 'frame sideways', 'frame down'] as const;

/** The setups for one page direction and holder: every way of writing, the box first and last. */
const setupsIn = (dir: (typeof DIRS)[number], holder: string) =>
    SETUPS.filter((setup) => setup.dir === dir && setup.holder === holder);

/**
 * Draws each setup given on the page already open, which reads the setups' way, and lists what
 * scrolled, and where a box to read is named, each setup that draws it otherwise than as hidden
 * words are drawn.
 */
const scrollsIn = async (
    page: Page,
    setups: typeof SETUPS,
    box: string,
    { hidden }: { readonly hidden?: string | undefined } = {}
): Promise<string[]> => {
    await page.setViewportSize({ width: 390, height: 700 });
    // Each setup fails within its own wait, so one that hangs leaves time for the setups after it.
    page.setDefaultTimeout(5_000);
    test.setTimeout(60_000);
    const failed: string[] = [];
    const wanted = new Set<string>();
    const drawn = new Set<string>();
    for (const { dir, writing, holder, last } of setups) {
        const where = `${dir} page, ${writing} ${holder}, ${last ? 'last' : 'first'}`;
        const body = draw(box, writing, holder, last);
        wanted.add(body);
        const measure = async (when: string) => {
            (await scrolls(page)).forEach((past, at) => {
                if (past) failed.push(`${where}${when}: ${SCROLLS[at] ?? ''} ${String(past)}`);
            });
        };
        await softly(where, async () => {
            await writeCase(page, { body, theme: 'light', dir });
            await measure('');
            drawn.add(await heldBody(page));
            if (!hidden) return;
            // A modal dialog moves focus to the first thing in it a keyboard reaches, which shows a
            // link hidden until focused. What scrolls is measured with it shown, then again once
            // focus leaves it and it is hidden, and its box is read hidden.
            const shown = await page.locator(hidden).evaluate((element) => {
                if (element !== document.activeElement) return false;
                (element as HTMLElement).blur();
                return true;
            });
            if (shown) await measure(', hidden again');
            // Drawn as hidden text is, with no width and a pixel of height.
            const read = await page.locator(hidden).boundingBox();
            if (read?.width !== 0 || read.height !== 1)
                failed.push(
                    `${where}: drawn ${read ? `${String(read.width)} by ${String(read.height)}` : 'not at all'}`
                );
        });
    }
    // With no rule under test, the box is nothing, so first and last are written alike.
    expect.soft(drawn.size, 'the setups drawn, each its own').toBe(wanted.size);
    return failed;
};

for (const [rule, box] of Object.entries({ 'no rule': '', ...RULES }))
    for (const dir of DIRS)
        for (const holder of HOLDERS) {
            // A skip link opens the page, so it never sits in a span of the page's own.
            if (rule === 'a skip link' && holder === 'positioned words at a full line') continue;
            test(`scrolls nothing with ${rule}, ${dir} page, ${holder}`, async ({ page }) => {
                await write(page, dir, '');
                expect(
                    await scrollsIn(page, setupsIn(dir, holder), box, {
                        hidden: DRAWN_HIDDEN[rule as keyof typeof RULES],
                    })
                ).toEqual([]);
            });
        }

/**
 * A callout marked empty whose message holds a space, which is not empty to the selector that finds
 * an empty message, so only the rule for the mark takes it out of sight.
 */
const MARKED_WITH_A_SPACE =
    '<div class="dk-callout" data-empty><div class="dk-callout-body" role="status"> </div></div>';

for (const dir of DIRS)
    for (const holder of HOLDERS)
        test(`keeps a callout marked empty out of sight by its mark alone and scrolls nothing, ${dir} page, ${holder}`, async ({
            page,
        }) => {
            // Unmarked, the same callout is drawn, so the rule for an empty message passes it over.
            await write(
                page,
                dir,
                `<main>${MARKED_WITH_A_SPACE.replace(' data-empty', '')}</main>`
            );
            const unmarked = await page.locator('.dk-callout').boundingBox();
            expect(unmarked?.width, 'unmarked width').toBeGreaterThan(1);
            expect(unmarked?.height, 'unmarked height').toBeGreaterThan(1);
            expect(
                await scrollsIn(page, setupsIn(dir, holder), MARKED_WITH_A_SPACE, {
                    hidden: '.dk-callout',
                })
            ).toEqual([]);
        });

/** What a callout written by hand holds beside an empty message, which keeps it drawn. */
const BESIDE_AN_EMPTY_MESSAGE = {
    'its actions':
        '<div class="dk-callout-actions"><button class="dk-button" type="button">Try again</button></div>',
    'a detail': '<div class="dk-callout-detail"><p>The file is empty.</p></div>',
} as const;

for (const [beside, part] of Object.entries(BESIDE_AN_EMPTY_MESSAGE))
    test(`draws a hand-written callout with an empty message beside ${beside}`, async ({
        page,
    }) => {
        await write(
            page,
            'ltr',
            `<main><div class="dk-callout"><div class="dk-callout-body" role="status"></div>${part}</div></main>`
        );
        const main = await page.locator('main').boundingBox();
        const callout = await page.locator('.dk-callout').boundingBox();
        expect(callout?.width, 'the width of what holds it').toBe(main?.width);
        expect(callout?.height, 'height').toBeGreaterThan(1);
    });

/** A row, a field in error and a live callout waiting for its words. */
const READ = `<ul class="dk-rows" role="list"><li><a class="dk-row" href="#flip"><span class="dk-row-text"><span class="dk-row-title">Flip 7</span></span><span class="dk-visually-hidden">,</span> <span class="dk-row-figure">212 <span class="dk-visually-hidden">points</span></span></a></li></ul>
<div class="dk-field"><label class="dk-label" for="email">Email</label><p class="dk-field-error" id="email-error"><span class="dk-visually-hidden">Error:</span> Enter an email address</p><input class="dk-input" type="email" id="email" aria-describedby="email-error" aria-invalid="true"></div>
<div class="dk-callout" data-empty><div class="dk-callout-body" role="status"></div></div>`;

test('keeps what hidden words say, and an empty callout a status, in every way of writing', async ({
    page,
}) => {
    for (const dir of DIRS) {
        await write(page, dir, '');
        for (const writing of Object.keys(WRITINGS) as Writing[]) {
            const where = `${dir} page, ${writing}`;
            const body = `<main class="dk-page" ${WRITINGS[writing]}>${READ}</main>`;
            await writeCase(page, { body, theme: 'light', dir });
            // A screen reader's name for the row, as a browser joins its parts, the pause and all.
            await expect(page.getByRole('link'), where).toHaveAccessibleName('Flip 7 , 212 points');
            await expect(
                page.getByRole('textbox', { name: 'Email' }),
                where
            ).toHaveAccessibleDescription('Error: Enter an email address');
            const status = page.getByRole('status');
            await expect(status, `${where}, empty`).toHaveCount(1);
            await page.locator('.dk-callout').evaluate((callout) => {
                callout.removeAttribute('data-empty');
                const body = callout.querySelector('.dk-callout-body');
                if (body) body.textContent = 'Saved';
            });
            await expect(status, `${where}, filled`).toHaveText('Saved');
        }
    }
});

/*
 * A picture for one theme: the light one drawn and the dark one gone, or the other way round, by
 * the theme on the root, by the system's scheme where the root names none or one the tokens don't
 * know, and the light one alone on paper, with the page's own display rule on both. The shown one
 * follows the theme as it changes, a lazy picture is fetched once its theme shows, a screen reader
 * finds one picture, and a pair written first in a band takes no step above the one shown.
 */

const PICTURES =
    '<img class="dk-only-light" id="light" src="/light.svg" width="200" height="100" alt="The flow of an order" LAZY>' +
    '<img class="dk-only-dark" id="dark" src="/dark.svg" width="200" height="100" alt="The flow of an order" LAZY>';

const SVG = (fill: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><rect width="200" height="100" fill="${fill}"/></svg>`;

/**
 * The page with the pictures, served with its pictures so what is fetched can be read, the root's
 * theme as given or none, and the page's own rule that draws every picture as a block.
 */
const openPictures = async (
    page: Page,
    {
        theme,
        lazy = false,
        body = `<main class="dk-page">${PICTURES}</main>`,
    }: {
        readonly theme: string | null;
        readonly lazy?: boolean;
        readonly body?: string;
    }
): Promise<string[]> => {
    const fetched: string[] = [];
    await page.route(`${ORIGIN}/**`, (route) => {
        const path = new URL(route.request().url()).pathname;
        if (path.endsWith('.svg')) {
            fetched.push(path);
            return route.fulfill({
                body: SVG(path === '/light.svg' ? '#eee' : '#222'),
                contentType: 'image/svg+xml',
            });
        }
        return route.fulfill({
            contentType: 'text/html',
            body:
                `<!doctype html><html lang="en"${theme === null ? '' : ` data-theme="${theme}"`}>` +
                `<head><title>Pictures</title><style>${KIT} img { display: block; }</style></head>` +
                `<body>${body.replaceAll(' LAZY', lazy ? ' loading="lazy"' : '')}</body></html>`,
        });
    });
    await page.goto(`${ORIGIN}/`);
    return fetched;
};

/** The picture drawn, by its id, with the other's display read back as none. */
const shownPicture = async (page: Page): Promise<string> => {
    const displays = await page.evaluate(() =>
        ['light', 'dark'].map((id) => {
            const picture = document.getElementById(id);
            return [id, picture ? getComputedStyle(picture).display : 'missing'] as const;
        })
    );
    const shown = displays.filter(([, display]) => display !== 'none');
    expect(shown, JSON.stringify(displays)).toHaveLength(1);
    expect(shown[0]?.[1]).toBe('block');
    return shown[0]?.[0] ?? '';
};

for (const scheme of ['light', 'dark'] as const)
    for (const theme of ['light', 'dark', null, 'sepia'] as const) {
        const wanted = theme === 'light' || theme === 'dark' ? theme : scheme;
        test(`shows the ${wanted} picture alone with ${theme === null ? 'no theme' : `the theme ${theme}`} on the root under a ${scheme} scheme, and the light one on paper`, async ({
            page,
        }) => {
            await page.emulateMedia({ colorScheme: scheme });
            await openPictures(page, { theme });
            expect(await shownPicture(page)).toBe(wanted);
            await page.emulateMedia({ media: 'print' });
            expect(await shownPicture(page)).toBe('light');
        });
    }

test('follows the theme on the root as it changes, with no reload, and a screen reader finds one picture', async ({
    page,
}) => {
    await openPictures(page, { theme: 'light' });
    expect(await shownPicture(page)).toBe('light');
    await expect(page.locator('main')).toMatchAriaSnapshot('- img "The flow of an order"');
    await page.evaluate(() => {
        document.documentElement.dataset['theme'] = 'dark';
    });
    expect(await shownPicture(page)).toBe('dark');
    await expect(page.locator('main')).toMatchAriaSnapshot('- img "The flow of an order"');
    await expect(page.getByRole('img')).toHaveCount(1);
});

test('fetches a lazy picture once its theme shows or the page prints, and draws it', async ({
    page,
    browserName,
}) => {
    const drawn = (id: string) =>
        page.locator(`#${id}`).evaluate((picture) => {
            const image = picture as HTMLImageElement;
            return image.complete && image.naturalWidth > 0;
        });
    const fetched = await openPictures(page, { theme: 'light', lazy: true });
    await expect.poll(() => drawn('light')).toBe(true);
    // WebKit fetches a lazy picture out of sight at once, so only the other engines wait for it.
    if (browserName !== 'webkit') expect(fetched).toEqual(['/light.svg']);
    await page.evaluate(() => {
        document.documentElement.dataset['theme'] = 'dark';
    });
    await expect.poll(() => drawn('dark')).toBe(true);
    expect(fetched).toContain('/dark.svg');

    await page.unrouteAll();
    const again = await openPictures(page, { theme: 'dark', lazy: true });
    await expect.poll(() => drawn('dark')).toBe(true);
    if (browserName !== 'webkit') expect(again).toEqual(['/dark.svg']);
    await page.emulateMedia({ media: 'print' });
    await expect.poll(() => again.includes('/light.svg')).toBe(true);
    await expect.poll(() => drawn('light')).toBe(true);
});

for (const theme of ['light', 'dark'] as const)
    test(`takes no step above a pair of pictures written first in a band, and steps the next piece from the one shown, in the ${theme} theme`, async ({
        page,
    }) => {
        await openPictures(page, {
            theme,
            body: `<main><section class="dk-band" aria-label="Flow">${PICTURES}<p id="after">Each order waits its turn.</p></section></main>`,
        });
        const [above, between] = await page.evaluate((id) => {
            const band = document.querySelector('.dk-band');
            const picture = document.getElementById(id);
            const after = document.getElementById('after');
            if (!band || !picture || !after) throw new Error('expected a band, a picture and text');
            const top =
                band.getBoundingClientRect().top +
                Number.parseFloat(getComputedStyle(band).paddingTop);
            return [
                Math.round(picture.getBoundingClientRect().top - top),
                Math.round(
                    after.getBoundingClientRect().top - picture.getBoundingClientRect().bottom
                ),
            ];
        }, theme);
        expect(above).toBe(0);
        expect(between).toBe(Math.round(await lengthOf(page, 'var(--dk-space-4)')));
    });
