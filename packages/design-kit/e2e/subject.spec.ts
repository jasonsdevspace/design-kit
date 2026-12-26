import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { subject, subjectDrawing, subjectFacts } from '../examples/examples.js';
import { expectNoFindings } from './audit.js';
import {
    box,
    contrast,
    forceColors,
    frames,
    groundOf,
    KIT,
    lengthOf,
    ORIGIN,
    sideways,
    style,
    tabKey,
    writePage,
} from './page.js';
import { cutOff, SPACED } from './spacing.js';
import { doubled } from './text-size.js';

/*
 * A subject, a picture beside its facts: the picture first, then the facts' stack, side by side in
 * equal halves lined up at their tops where the subject is wider than 48rem, and the picture over
 * the facts where it is not, in its own shape, no wider than --dk-subject-picture and no taller
 * than half the screen's height. The line is a query on the subject's own width, so an app's frame
 * on a wide screen keeps one column. Facts with no picture take the whole row. Drawn from the
 * reference's examples, and measured by how the boxes stand to each other.
 */

/** A photo made at 880 by 1008, drawn in a flat color, in place of the reference's file. */
const PHOTO =
    'data:image/svg+xml,' +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="880" height="1008"><rect width="880" height="1008" fill="#c84"/></svg>'
    );

/** The reference's image example, its photo given a source the page can draw. */
const IMAGE = renderToStaticMarkup(subject).replace('src="hearts.jpg"', `src="${PHOTO}"`);

/** The image example's img, as the reference writes it. */
const IMG = /<img [^>]*\/?>/;

/** Each kind of picture a subject holds, written straight in it, in the reference's examples. */
const PICTURES = {
    image: IMAGE,
    drawing: renderToStaticMarkup(subjectDrawing),
    video: IMAGE.replace(
        IMG,
        `<video width="880" height="660" controls="" poster="${PHOTO}"><track kind="captions" /></video>`
    ),
    picture: IMAGE.replace(
        IMG,
        (img) => `<picture><source srcset="${PHOTO}" media="(width > 0px)" />${img}</picture>`
    ),
} as const;

/** The subject's picture, its facts and the subject itself. */
const parts = (page: Page) => ({
    subject: page.locator('.dk-subject'),
    picture: page.locator('.dk-subject > :first-child:not(.dk-stack)'),
    facts: page.locator('.dk-subject > .dk-stack'),
    title: page.locator('.dk-subject h1'),
});

/** The boxes of a subject's picture, facts and the subject itself. */
const boxes = async (page: Page) => {
    const { subject: whole, picture, facts } = parts(page);
    return {
        subject: await box(whole, 'the subject'),
        picture: await box(picture, 'the picture'),
        facts: await box(facts, 'the facts'),
    };
};

/**
 * The words in the elements given that the browser cuts across two lines, each told from the next
 * by a space or a hyphen, since a browser may end a line after a hyphen, as in "trick-taking".
 */
const cutWords = (page: Page, selector: string): Promise<string[]> =>
    page.evaluate((wanted) => {
        const cut: string[] = [];
        for (const element of document.querySelectorAll(wanted)) {
            const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                for (const word of (node.textContent ?? '').matchAll(/[^\s-]+/g)) {
                    const range = document.createRange();
                    range.setStart(node, word.index);
                    range.setEnd(node, word.index + word[0].length);
                    const lines = new Set(
                        [...range.getClientRects()].map(({ top }) => Math.round(top))
                    );
                    if (lines.size > 1) cut.push(word[0]);
                }
            }
        }
        return cut;
    }, selector);

/** A subject written in a content page, at the width and height given. */
const draw = async (
    page: Page,
    width: number,
    {
        body = IMAGE,
        height = 900,
        theme = 'light',
        css = '',
        dir = 'ltr',
        frame = false,
    }: {
        readonly body?: string;
        readonly height?: number;
        readonly theme?: 'light' | 'dark';
        readonly css?: string;
        readonly dir?: 'ltr' | 'rtl';
        readonly frame?: boolean;
    } = {}
) => {
    const main = frame
        ? `<div class="dk-app" dir="${dir}"><main class="dk-app-body" id="main-content" tabindex="0">${body}</main></div>`
        : `<main class="dk-page" id="main-content" tabindex="-1" dir="${dir}">${body}</main>`;
    await writePage(page, { title: 'Subject', body: main, width, height, theme, css });
    await page.waitForFunction(() => [...document.images].every((image) => image.complete));
};

for (const [kind, body] of Object.entries(PICTURES))
    test(`stands the picture beside its facts on a wide page and over them on a phone, for ${kind === 'image' ? 'an image' : `a ${kind}`}`, async ({
        page,
        browserName,
    }) => {
        await draw(page, 1280, { body });
        {
            const { picture, facts } = await boxes(page);
            expect(picture.x + picture.width, 'the picture ends before the facts').toBeLessThan(
                facts.x
            );
            expect(picture.y, 'their tops level').toBeCloseTo(facts.y, 0);
            expect(picture.width, 'equal halves').toBeCloseTo(facts.width, 0);
        }
        await draw(page, 320, { body });
        {
            const { subject: whole, picture, facts } = await boxes(page);
            expect(picture.y + picture.height, 'the picture over the facts').toBeLessThan(facts.y);
            expect(picture.width, 'the picture across the column').toBeCloseTo(whole.width, 0);
            expect(picture.height, 'the picture drawn').toBeGreaterThan(0);
        }
        // At twice the text size a 1568 by 900 screen gives a content page's subject exactly
        // 48rem, which is not wider than the line, so the picture stands over the facts.
        await draw(page, 1568, { body });
        await doubled(page, browserName);
        {
            const { subject: whole, picture, facts } = await boxes(page);
            expect(whole.width, 'a subject of 48rem').toBeCloseTo(await lengthOf(page, '48rem'), 0);
            expect(picture.y + picture.height, 'over the facts at 48rem').toBeLessThan(facts.y);
        }
        // A subject past 48rem by a fraction of a pixel, as a zoom or a column in fractions of a
        // pixel gives it, stands the two in equal halves.
        await draw(page, 1280, { body, css: '.dk-subject { width: calc(48rem + 0.5px); }' });
        {
            const { picture, facts } = await boxes(page);
            expect(picture.x + picture.width, 'beside the facts past 48rem').toBeLessThan(facts.x);
            expect(picture.width, 'equal halves past 48rem').toBeCloseTo(facts.width, 0);
        }
    });

/** Where a page served from the test origin asks for its photo, so a test can hold the answer. */
const HELD = `${ORIGIN}/hearts.svg`;

for (const kind of ['image', 'video', 'picture'] as const)
    test(`holds the room of ${kind === 'image' ? 'an image' : `a ${kind}`} while its file is on its way, so the title stays where it started`, async ({
        page,
    }) => {
        for (const [width, height] of [
            [360, 640],
            [1280, 800],
        ] as const) {
            const at = `at ${String(width)} by ${String(height)}`;
            let arrive = () => {};
            const held = new Promise<void>((release) => {
                arrive = release;
            });
            let asked = () => {};
            const requested = new Promise<void>((seen) => {
                asked = seen;
            });
            await page.unrouteAll({ behavior: 'wait' });
            await page.route(`${ORIGIN}/**`, async (route) => {
                if (route.request().url() !== HELD)
                    return route.fulfill({
                        contentType: 'text/html',
                        body:
                            `<!doctype html><html lang="en"><head><title>Subject</title>` +
                            `<style>${KIT}</style></head><body><main class="dk-page">` +
                            `${PICTURES[kind].replaceAll(PHOTO, HELD)}</main></body></html>`,
                    });
                asked();
                await held;
                // A video takes its poster's shape once it has one, so its poster is made in the
                // shape its attributes name, as a page's own is.
                const photo = decodeURIComponent(PHOTO.slice(PHOTO.indexOf(',') + 1));
                return route.fulfill({
                    contentType: 'image/svg+xml',
                    body: kind === 'video' ? photo.replaceAll('1008', '660') : photo,
                });
            });
            await page.setViewportSize({ width, height });
            await page.goto(`${ORIGIN}/`, { waitUntil: 'domcontentloaded' });
            await requested;
            await frames(page);
            const { picture, title } = parts(page);
            const before = { picture: await box(picture), title: await box(title) };
            arrive();
            // The same file asked for again and decoded, which the route answers after the page's
            // own, so the page has had its picture for two frames by the read below.
            await page.evaluate(async (url) => {
                const again = new Image();
                again.src = url;
                await again.decode();
            }, HELD);
            await frames(page);
            const after = { picture: await box(picture), title: await box(title) };
            expect(after.title.y, `the title where it started ${at}`).toBeCloseTo(
                before.title.y,
                0
            );
            expect(after.picture.height, `the picture drawn ${at}`).toBeGreaterThan(0);
            for (const side of ['width', 'height'] as const)
                expect(after.picture[side], `the picture's ${side} ${at}`).toBeCloseTo(
                    before.picture[side],
                    0
                );
        }
    });

/** A flat file made at the size given, as a source a page can draw. */
const flat = (width: number, height: number): string =>
    'data:image/svg+xml,' +
    encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}"><rect width="${String(width)}" height="${String(height)}" fill="#c84"/></svg>`
    );

for (const [name, phone, wide] of [
    ['a portrait file', [900, 1600], [1600, 900]],
    ['a landscape file', [1600, 900], [900, 1600]],
] as const)
    test(`draws ${name} a picture element picks for a phone in its own shape, whatever shape its img names`, async ({
        page,
    }) => {
        // A source for a phone with a size of its own, and an img that names the wide screen's
        // file, of another shape.
        const body = IMAGE.replace(
            IMG,
            `<picture><source media="(max-width: 600px)" srcset="${flat(phone[0], phone[1])}" width="${String(phone[0])}" height="${String(phone[1])}" />` +
                `<img src="${flat(wide[0], wide[1])}" width="${String(wide[0])}" height="${String(wide[1])}" alt="Four hands of cards fanned on a table" /></picture>`
        );
        await draw(page, 360, { height: 640, body });
        const { subject: whole, picture, facts } = await boxes(page);
        expect(picture.y + picture.height, 'one column').toBeLessThan(facts.y);
        expect(picture.height / picture.width, 'the shape of the file drawn').toBeCloseTo(
            phone[1] / phone[0],
            1
        );
        expect(picture.height, 'no taller than half the screen').toBeLessThanOrEqual(320.5);
        // A file wider than the column fills it, and a tall one reaches the height cap.
        if (phone[0] > phone[1]) expect(picture.width).toBeCloseTo(whole.width, 0);
        else expect(picture.height).toBeCloseTo(320, 0);
    });

test('holds the picture over its facts to 28rem, or to the width a page sets, and lets it go beside them', async ({
    page,
}) => {
    await draw(page, 768);
    {
        const { subject: whole, picture, facts } = await boxes(page);
        expect(picture.y + picture.height, 'one column at 768').toBeLessThan(facts.y);
        expect(picture.width).toBeLessThan(whole.width);
        expect(picture.width).toBeLessThanOrEqual((await lengthOf(page, '28rem')) + 0.5);
    }
    const css = ':root { --dk-subject-picture: 20rem; }';
    await draw(page, 768, { css });
    expect((await boxes(page)).picture.width, 'at the width the page sets').toBeLessThanOrEqual(
        (await lengthOf(page, '20rem')) + 0.5
    );
    await draw(page, 1280, { css });
    {
        const { picture, facts } = await boxes(page);
        expect(picture.width, 'beside the facts, past the width the page sets').toBeCloseTo(
            facts.width,
            0
        );
        expect(picture.width).toBeGreaterThan(await lengthOf(page, '20rem'));
    }
});

test('reads the width of the picture by its new name first, then its older one, and keeps both out of a widget', async ({
    page,
}) => {
    const NEW = '--dk-subject-picture-size: 16rem;';
    const OLD = '--dk-subject-picture: 12rem;';
    const body = `${IMAGE}<div class="dk-widget">${IMAGE}</div>`;
    const widths = async (css: string) => {
        await draw(page, 768, { css, body });
        const pictures = page.locator('.dk-subject > img');
        return [await box(pictures.nth(0)), await box(pictures.nth(1))].map(({ width }) =>
            Math.round(width)
        );
    };
    const [own, widget] = await widths('');
    const [sixteen, twelve] = [await lengthOf(page, '16rem'), await lengthOf(page, '12rem')];
    expect(own, 'neither').toBeGreaterThan(sixteen);
    expect(await widths(`:root { ${OLD} }`), 'the older name').toEqual([twelve, widget]);
    expect(await widths(`:root { ${NEW} }`), 'the new name').toEqual([sixteen, widget]);
    expect(
        await widths(`:root { ${NEW} } .dk-page { ${OLD} }`),
        'both, the older one nearer'
    ).toEqual([sixteen, widget]);
});

test('keeps one column in an app’s frame on a wide screen', async ({ page }) => {
    await draw(page, 1280, { frame: true });
    const { subject: whole, picture, facts } = await boxes(page);
    expect(whole.width).toBeLessThan(await lengthOf(page, '48rem'));
    expect(picture.y + picture.height).toBeLessThan(facts.y);
    expect(picture.width).toBeLessThanOrEqual((await lengthOf(page, '28rem')) + 0.5);
    expect(facts.width).toBeCloseTo(whole.width, 0);
});

for (const [name, body] of [
    ['with no picture', renderToStaticMarkup(subjectFacts)],
    ['with the picture hidden', IMAGE.replace('<img ', '<img hidden="" ')],
] as const)
    test(`gives the facts the whole row ${name}`, async ({ page }) => {
        for (const width of [320, 1280]) {
            await draw(page, width, { body });
            const { subject: whole, facts } = parts(page);
            expect((await box(facts)).width, `at ${String(width)}`).toBeCloseTo(
                (await box(whole)).width,
                0
            );
        }
    });

test('keeps every word whole and nothing sideways on a 320px phone at twice the text size and under wider text spacing', async ({
    page,
    browserName,
}) => {
    // A title of one word longer than the line, which breaks inside the column rather than push
    // the page sideways, beside the reference's example, whose every word stays whole.
    const long = IMAGE.replace('<h1>Hearts</h1>', '<h1>Scorekeepingforeverygamenight</h1>');
    expect(long).toContain('Scorekeepingforeverygamenight');
    for (const [name, body] of [
        ['the example', IMAGE],
        ['a long word in the title', long],
    ] as const) {
        const checked = async (at: string) => {
            expect(await sideways(page), at).toBe(0);
            expect(await cutOff(page, '.dk-subject, .dk-subject > *, .dk-stack > *'), at).toEqual(
                []
            );
            if (body === IMAGE) expect(await cutWords(page, '.dk-stack'), at).toEqual([]);
            const { subject: whole, picture, facts } = await boxes(page);
            expect(picture.y + picture.height, at).toBeLessThan(facts.y);
            expect(facts.x + facts.width, at).toBeLessThanOrEqual(whole.x + whole.width + 0.5);
        };
        await draw(page, 320, { body });
        await doubled(page, browserName);
        await checked(`${name}, doubled`);
        await draw(page, 320, { body, css: SPACED });
        await checked(`${name}, spaced`);
    }
});

test('draws the same boxes in both themes and in forced colors, the facts at 4.5 to 1 on their ground', async ({
    page,
}) => {
    await draw(page, 1280);
    const light = await boxes(page);
    for (const colors of ['dark', 'forced'] as const) {
        if (colors === 'forced') await forceColors(page);
        await draw(page, 1280, { theme: colors === 'dark' ? 'dark' : 'light' });
        const drawn = await boxes(page);
        for (const part of ['subject', 'picture', 'facts'] as const)
            for (const side of ['x', 'y', 'width', 'height'] as const)
                expect(drawn[part][side], `the ${part}'s ${side} in ${colors}`).toBeCloseTo(
                    light[part][side],
                    0
                );
    }
    await forceColors(page, false);
    for (const theme of ['light', 'dark'] as const) {
        await draw(page, 1280, { theme });
        for (const text of await page.locator('.dk-subject .dk-stack :is(h1, p, dt, dd)').all()) {
            const { color = '' } = await style(text, 'color');
            const ratio = contrast(color, await groundOf(text));
            expect(ratio, `${await text.innerText()} in ${theme}`).toBeGreaterThanOrEqual(4.5);
        }
    }
});

test('stands the picture at the start right to left', async ({ page }) => {
    await draw(page, 1280, { dir: 'rtl' });
    {
        const { picture, facts } = await boxes(page);
        expect(picture.x, 'the picture starts after the facts end').toBeGreaterThan(
            facts.x + facts.width
        );
        expect(picture.y).toBeCloseTo(facts.y, 0);
    }
    await draw(page, 400, { dir: 'rtl', css: ':root { --dk-subject-picture: 12rem; }' });
    {
        const { subject: whole, picture, facts } = await boxes(page);
        expect(picture.y + picture.height, 'the picture over the facts').toBeLessThan(facts.y);
        expect(picture.width).toBeLessThan(whole.width);
        expect(picture.x + picture.width, 'at the inline start, on the right').toBeCloseTo(
            whole.x + whole.width,
            0
        );
    }
});

test('prints the picture over its facts no wider than 28rem', async ({ page }) => {
    // An A4 sheet at the browser's default margins, under 48rem wide.
    await draw(page, 718);
    await page.emulateMedia({ media: 'print' });
    const { subject: whole, picture, facts } = await boxes(page);
    expect(whole.width).toBeLessThan(await lengthOf(page, '48rem'));
    expect(picture.y + picture.height).toBeLessThan(facts.y);
    expect(picture.width).toBeLessThanOrEqual((await lengthOf(page, '28rem')) + 0.5);
});

/** A portrait photo made at 900 by 1600, as a phone takes one, in place of the reference's file. */
const PORTRAIT = IMAGE.replace(
    IMG,
    `<img src="${
        'data:image/svg+xml,' +
        encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1600"><rect width="900" height="1600" fill="#c84"/></svg>'
        )
    }" width="900" height="1600" alt="Four hands of cards fanned on a table" />`
);

for (const [shape, picture] of [
    ['square', IMAGE],
    ['portrait', PORTRAIT],
] as const)
    for (const [name, width, height] of [
        ['a 1280 by 720 laptop at twice the text size', 1280, 720],
        ['a phone held on its side', 667, 375],
    ] as const)
        test(`starts the title on the first screen of ${name}, under a ${shape} picture`, async ({
            page,
            browserName,
        }) => {
            await draw(page, width, {
                height,
                body: `<p><a href="#games">Back to the games</a></p>${picture}`,
            });
            if (width === 1280) await doubled(page, browserName);
            const { picture: drawn, facts } = await boxes(page);
            expect(drawn.y + drawn.height, 'one column').toBeLessThan(facts.y);
            expect(
                drawn.width,
                'the picture no wider than half the screen’s height'
            ).toBeLessThanOrEqual(height / 2 + 0.5);
            if (shape === 'portrait') {
                expect(
                    drawn.height,
                    'the picture no taller than half the screen’s height'
                ).toBeLessThanOrEqual(height / 2 + 0.5);
                expect(drawn.height / drawn.width, 'the picture in its own shape').toBeCloseTo(
                    1600 / 900,
                    1
                );
            }
            const title = await box(parts(page).title);
            expect(title.y + title.height, 'the title inside the first screen').toBeLessThanOrEqual(
                height
            );
        });

test('draws a landscape photo over its facts at its height cap on a phone held on its side, the title on the first screen', async ({
    page,
}) => {
    const photo =
        'data:image/svg+xml,' +
        encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="1600" height="900" fill="#c84"/></svg>'
        );
    await draw(page, 667, {
        height: 375,
        body: IMAGE.replace(
            IMG,
            `<img src="${photo}" width="1600" height="900" alt="Four hands of cards fanned on a table" />`
        ),
    });
    const { picture, facts } = await boxes(page);
    expect(picture.y + picture.height, 'one column').toBeLessThan(facts.y);
    // Its height reaches half the screen's, so it is wider than that, in its own shape.
    expect(picture.height).toBeCloseTo(375 / 2, 0);
    expect(picture.width).toBeGreaterThan(375 / 2);
    expect(picture.height / picture.width).toBeCloseTo(900 / 1600, 1);
    const title = await box(parts(page).title);
    expect(title.y + title.height, 'the title inside the first screen').toBeLessThanOrEqual(375);
});

/**
 * What holds a subject in a page's own layout: a grid or a flex line it stretches across, or a
 * float or an auto track that asks it for a width, and the element beside it, if any.
 */
const HOLDERS = [
    [
        'a centered grid',
        'stretches',
        '<div id="holder" style="display: grid; justify-items: center">',
        '',
    ],
    [
        'a flex row beside an aside',
        'stretches',
        '<div id="holder" style="display: flex; flex-wrap: wrap; gap: 1rem">',
        '<aside id="beside" style="flex: 0 1 16rem">Related games</aside>',
    ],
    [
        'a centered flex column',
        'stretches',
        '<div id="holder" style="display: flex; flex-direction: column; align-items: center">',
        '',
    ],
    ['a float', 'falls back', '<div id="holder">', '<p>Words that run beside it.</p>'],
    [
        'an auto track beside a 1fr track',
        'falls back',
        '<div id="holder" style="display: grid; grid-template-columns: auto 1fr; gap: 1rem">',
        '<p id="beside">Words beside it.</p>',
    ],
] as const;

for (const [name, how, open, after] of HOLDERS)
    test(`draws a subject in ${name}, ${how === 'stretches' ? 'across its line' : 'one column at its fallback width'}, with nothing sideways`, async ({
        page,
        browserName,
    }) => {
        const subjectIn = IMAGE.replace(
            '<div class="dk-subject">',
            name === 'a float'
                ? '<div class="dk-subject" style="float: inline-start">'
                : '<div class="dk-subject">'
        );
        const body = `${open}${subjectIn}${after}</div>`;
        await draw(page, 1280, { body });
        const holder = await box(page.locator('#holder'));
        const { subject: whole, picture, facts } = await boxes(page);
        if (how === 'stretches') {
            const beside = after === '' ? null : await box(page.locator('#beside'));
            const gap = beside === null ? 0 : await lengthOf(page, '1rem');
            expect(whole.width, 'across its line').toBeCloseTo(
                holder.width - (beside === null ? 0 : beside.width + gap),
                0
            );
        } else {
            expect(whole.width, 'at its fallback width').toBeCloseTo(
                await lengthOf(page, 'min(20rem, 100vw - 4rem)'),
                0
            );
            expect(picture.y + picture.height, 'one column').toBeLessThan(facts.y);
        }
        expect(await sideways(page)).toBe(0);
        await draw(page, 320, { body });
        await doubled(page, browserName);
        expect((await box(parts(page).subject)).width, 'drawn on a phone').toBeGreaterThan(0);
        expect(await sideways(page), 'on a phone at twice the text size').toBe(0);
    });

test('reads the image and the drawing examples as their facts, the picture first', async ({
    page,
}) => {
    await draw(page, 1280);
    await expect(parts(page).subject).toMatchAriaSnapshot(`
      - /children: equal
      - img "Four hands of cards fanned on a table"
      - heading "Hearts" [level=1]
      - paragraph: A trick-taking game for four, where every heart counts against you.
      - term: Players
      - definition: "4"
      - term: A round takes
      - definition: About 10 minutes
      - paragraph:
        - link "Start a game"
    `);
    await draw(page, 1280, { body: PICTURES.drawing });
    await expect(parts(page).subject).toMatchAriaSnapshot(`
      - /children: equal
      - heading "Trail jacket" [level=1]
      - paragraph: $129
      - paragraph: Comes in slate and mustard.
    `);
});

for (const [kind, body, stops] of [
    ['image', PICTURES.image, ['start']],
    ['video', PICTURES.video, ['video', 'start']],
] as const)
    test(`reaches the ${kind} example by the keyboard in the order written`, async ({
        page,
        browserName,
    }) => {
        for (const width of [320, 1280]) {
            await draw(page, width, {
                body: body
                    .replace('<video ', '<video id="video" ')
                    .replace('<a class="dk-button', '<a id="start" class="dk-button'),
            });
            await page.locator('main').focus();
            // A video's controls are its own stops, one in Chromium and one for each control in
            // Safari, each read as the video, so the stops are counted by the element they are in
            // until the last one asked for is reached.
            const reached: string[] = [];
            const last = stops.at(-1);
            for (let press = 0; press < 12 && reached.at(-1) !== last; press += 1) {
                await page.keyboard.press(tabKey(browserName));
                const at = await page.evaluate(() => document.activeElement?.id ?? '');
                if (at !== reached.at(-1)) reached.push(at);
            }
            expect(reached, `at ${String(width)}`).toEqual(stops);
        }
    });

for (const colors of ['light', 'dark', 'forced'] as const)
    test(`has no audit findings in ${colors === 'forced' ? 'forced colors' : `the ${colors} theme`}`, async ({
        page,
    }) => {
        if (colors === 'forced') await forceColors(page);
        for (const body of [PICTURES.image, PICTURES.drawing, renderToStaticMarkup(subjectFacts)]) {
            await draw(page, 1280, { body, theme: colors === 'dark' ? 'dark' : 'light' });
            await expectNoFindings(page);
        }
    });
