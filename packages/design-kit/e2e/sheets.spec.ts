import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { themePictures } from '../examples/examples.js';
import { box, frames, KIT, ORIGIN, sheet, sideways } from './page.js';

/*
 * The tokens and the base as a browser draws them: the theme a page saved, or the system's when it
 * saved none, picks the page's background and text, a demo's own palette and rules win over the
 * kit's wherever its sheets load, the order of a page's own layers places the kit's, a reset in a
 * layer after the kit's clears a button's edge until the components sheet is imported into a layer
 * after the reset's, a hidden button or theme switch that keeps its room keeps it beside a reset's
 * important rule for hidden, selected text stands on the accent, the focus ring lands where it
 * should in both themes, a kit piece a page marks hidden, or anything hidden inside one, is gone
 * under the page's own display rules, and a picture or a video wider than a content page's column
 * fits it in its own shape, before its file arrives and after, while one narrower keeps its own
 * size and one with a width in percent or a height alone keeps its height.
 */

/** The tokens and the base alone, since the components are held by their own specs. */
const BASE = `${sheet('tokens.css')}\n${sheet('base.css')}`;

/**
 * A page with the theme given saved on its root, the markup given, and the demo's own rules loaded
 * before the kit unless they say after. Before is the harder case for the demo outside a layer,
 * where a tie of weight would go to whichever sheet comes later.
 */
const open = async (
    page: Page,
    saved: 'light' | 'dark' | null,
    body = '',
    own: string | { readonly css: string; readonly loads: 'before' | 'after' } = ''
) => {
    const { css, loads } = typeof own === 'string' ? { css: own, loads: 'before' } : own;
    const theme = saved ? ` data-theme="${saved}"` : '';
    const styles = loads === 'before' ? `${css}${BASE}` : `${BASE}${css}`;
    await page.setContent(
        `<!doctype html><html lang="en"${theme}><head><style>${styles}</style></head>` +
            `<body>${body}</body></html>`
    );
};

const drawn = (page: Page) =>
    page.evaluate(() => {
        const style = getComputedStyle(document.body);
        return { background: style.backgroundColor, color: style.color };
    });

const LIGHT = { background: 'rgb(255, 255, 255)', color: 'rgb(26, 26, 26)' };
const DARK = { background: 'rgb(18, 18, 18)', color: 'rgb(240, 240, 240)' };

for (const system of ['light', 'dark'] as const) {
    test(`follows a system set to ${system} when the page saved no theme`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: system });
        await open(page, null);
        expect(await drawn(page)).toEqual(system === 'light' ? LIGHT : DARK);
    });

    test(`draws the saved theme whatever the system, here ${system}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: system });
        await open(page, 'dark');
        expect(await drawn(page)).toEqual(DARK);
        await open(page, 'light');
        expect(await drawn(page)).toEqual(LIGHT);
    });
}

/**
 * The outline on whatever has focus, and whether the browser would show focus on it, so a missing
 * ring is told apart from focus the browser does not show.
 */
const ring = (page: Page) =>
    page.evaluate(() => {
        const element = document.activeElement ?? document.body;
        const style = getComputedStyle(element);
        return {
            style: style.outlineStyle,
            color: style.outlineColor,
            width: style.outlineWidth,
            visible: element.matches(':focus-visible'),
        };
    });

for (const [theme, accent] of [
    ['light', 'rgb(31, 79, 216)'],
    ['dark', 'rgb(143, 176, 255)'],
] as const) {
    test(`rings a link in the ${theme} accent, and no section a skip link moves focus to`, async ({
        page,
    }) => {
        await open(
            page,
            theme,
            '<a href="#next">Next</a><section id="next" tabindex="-1">Next</section>'
        );
        await page.keyboard.press('Tab');
        expect(await ring(page)).toEqual({
            style: 'solid',
            color: accent,
            width: '2px',
            visible: true,
        });
        // Moved there from the keyboard, as a skip link moves it, so the browser would show focus.
        await page.keyboard.press('Enter');
        await expect(page.locator('#next')).toBeFocused();
        expect(await ring(page)).toMatchObject({ style: 'none', visible: true });
    });
}

test('keeps the ring on a control a roving widget gives a tabindex of -1', async ({ page }) => {
    await open(
        page,
        'light',
        '<div role="tablist"><button role="tab" tabindex="0" aria-selected="true">Markup</button>' +
            '<button role="tab" tabindex="-1">React</button></div>' +
            '<div role="tablist"><div role="tab" tabindex="0" aria-selected="true">One</div>' +
            '<div role="tab" tabindex="-1">Two</div></div>' +
            '<section id="next" tabindex="-1">Next</section>'
    );
    // The page's own script moves focus to the next tab on the right arrow, as a tab strip does.
    await page.evaluate(() => {
        for (const list of document.querySelectorAll('[role="tablist"]')) {
            list.addEventListener('keydown', (event) => {
                if ((event as KeyboardEvent).key !== 'ArrowRight') return;
                const tabs = [...list.querySelectorAll<HTMLElement>('[role="tab"]')];
                const at = tabs.indexOf(document.activeElement as HTMLElement);
                tabs[(at + 1) % tabs.length]?.focus();
            });
        }
    });
    const ringed = { style: 'solid', color: 'rgb(31, 79, 216)', width: '2px', visible: true };
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'React' })).toBeFocused();
    expect(await ring(page), 'a button tab').toEqual(ringed);
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Two' })).toBeFocused();
    expect(await ring(page), 'a div tab').toEqual(ringed);
    // A section with no widget role, moved to the same way, still draws none, though the browser
    // would show focus on it.
    await page.evaluate(() => document.getElementById('next')?.focus());
    await expect(page.locator('#next')).toBeFocused();
    expect(await ring(page), 'a section').toMatchObject({ style: 'none', visible: true });
});

test("takes a demo's own palette whichever sheet loads first", async ({ page }) => {
    await open(
        page,
        'light',
        '<a href="#">Link</a>',
        ':root { --dk-accent: light-dark(#2f5bd3, #7b9cff) }'
    );
    const link = await page.evaluate(
        () => getComputedStyle(document.querySelector('a') ?? document.body).color
    );
    expect(link).toBe('rgb(47, 91, 211)');
});

test("lets a demo's rule on an element win over the kit's, however plain its selector", async ({
    page,
}) => {
    await open(
        page,
        'light',
        '<h2>Title</h2>',
        'body { background: rgb(1, 2, 3) } h2 { font-weight: 800 }'
    );
    expect((await drawn(page)).background).toBe('rgb(1, 2, 3)');
    const weight = await page.evaluate(
        () => getComputedStyle(document.querySelector('h2') ?? document.body).fontWeight
    );
    expect(weight).toBe('800');
});

test('hides a visually hidden label from the eye and keeps it for a screen reader', async ({
    page,
}) => {
    await open(page, 'light', '<button><span class="dk-visually-hidden">Close</span>×</button>');
    await expect(page.getByRole('button', { name: 'Close' })).toBeVisible();
    const box = await page.locator('.dk-visually-hidden').boundingBox();
    // No width, so it scrolls nothing, and a pixel of height, so it is never a box of no size.
    expect(box).toMatchObject({ width: 0, height: 1 });
});

const PAGE_LAYER = '@layer page { body { background: rgb(1, 2, 3) } }';

test("lets a page's own layer win when the kit's sheets load first", async ({ page }) => {
    await open(page, 'light', '', { css: PAGE_LAYER, loads: 'after' });
    expect((await drawn(page)).background).toBe('rgb(1, 2, 3)');
});

test('lets a page whose layers load first put its own over the kit by naming dk first', async ({
    page,
}) => {
    await open(page, 'light', '', `@layer dk, page; ${PAGE_LAYER}`);
    expect((await drawn(page)).background).toBe('rgb(1, 2, 3)');
});

test('lets a page whose layers load first put the kit over its own by naming dk last', async ({
    page,
}) => {
    await open(page, 'light', '', `@layer page, dk; ${PAGE_LAYER}`);
    expect((await drawn(page)).background).toBe('rgb(255, 255, 255)');
});

test('puts the kit over a page whose layers load first without naming dk', async ({ page }) => {
    // The hazard the reference warns of: a layer is placed where its name first appears, so the
    // kit's layers land after the page's, and a page meaning its own to win names dk first.
    await open(page, 'light', '', PAGE_LAYER);
    expect((await drawn(page)).background).toBe('rgb(255, 255, 255)');
});

/** A page's reset, in a layer of its own as a framework's base is. */
const RESET = '@layer reset { button { border: 0 } }';

/**
 * Opens a page that imports the kit's sheets from a sheet of its own, served from an origin of its
 * own, since only an import takes a sheet into a layer.
 */
const openUnder = async (page: Page, own: string, body: string): Promise<void> => {
    const origin = 'https://layers.test';
    await page.route(`${origin}/**`, (route) => {
        const name = new URL(route.request().url()).pathname.slice(1);
        if (name === 'page.css') return route.fulfill({ body: own, contentType: 'text/css' });
        if (name.endsWith('.css'))
            return route.fulfill({ body: sheet(name), contentType: 'text/css' });
        return route.fulfill({
            body:
                '<!doctype html><html lang="en" data-theme="light"><head><title>Layers</title>' +
                `<link rel="stylesheet" href="/page.css"></head><body>${body}</body></html>`,
            contentType: 'text/html',
        });
    });
    await page.goto(`${origin}/`);
    await page.unroute(`${origin}/**`);
};

/** The edge a button is drawn with on a page with the sheet given. */
const edgeUnder = async (page: Page, own: string) => {
    await openUnder(page, own, '<button type="button" class="dk-button">Filters</button>');
    return page.getByRole('button').evaluate((element) => getComputedStyle(element).borderTopWidth);
};

test("draws a button's edge again from the components sheet in a layer after the reset that cleared it", async ({
    page,
}) => {
    const kit = "@import url('/tokens.css'); @import url('/base.css');";
    // The reset's layer is named after `dk`, so it wins over every design-kit rule.
    expect(await edgeUnder(page, `${kit} @import url('/components.css'); ${RESET}`)).toBe('0px');
    // The order the reference gives: `dk`, the reset's layer, then the components in a layer of
    // their own after it, which keeps their rules in the `dk` layer nested there.
    expect(
        await edgeUnder(
            page,
            `@layer dk, reset, design-kit; ${kit} @import url('/components.css') layer(design-kit); ${RESET}`
        )
    ).toBe('1px');
});

/** A framework's rule for hidden, as Tailwind's base layer holds it. */
const HIDDEN = `@layer reset { [hidden]:where(:not([hidden='until-found'])) { display: none !important } }`;

/** A theme switch as a page writes it, with the attributes given. */
const themeSwitch = (id: string, attributes = '') =>
    `<div class="dk-theme-switch" id="${id}"${attributes}><span class="dk-theme-switch-name">Theme</span>` +
    '<div class="dk-theme-switch-choices"><label class="dk-theme-switch-choice">' +
    `<input type="radio" name="${id}" value="system" checked><span>System</span></label></div></div>`;

/**
 * A copy button waiting for its script, one shown and one put away, a theme switch at each of the
 * same states, then a stepper at each of its own.
 */
const WAITING = `${themeSwitch('switch-waits', ' hidden data-waits')}
${themeSwitch('switch-shown')}
${themeSwitch('switch-away', ' hidden')}
<button type="button" class="dk-button dk-copy" id="waits" hidden data-waits>Copy</button>
<button type="button" class="dk-button dk-copy" id="shown">Copy</button>
<button type="button" class="dk-button dk-copy" id="away" hidden>Copy</button>
<div class="dk-stepper"><button type="button" class="dk-button" id="lower" hidden>−</button>
<input class="dk-input dk-stepper-value" type="number" aria-label="Bid" value="1">
<button type="button" class="dk-button" id="raise">+</button></div>
<div class="dk-stepper"><button type="button" class="dk-button" id="off" hidden>−</button>
<input class="dk-input dk-stepper-value" type="number" aria-label="Round" value="1">
<button type="button" class="dk-button" hidden>+</button></div>`;

for (const [where, reset] of [
    ["beside a reset's important rule for hidden", HIDDEN],
    ['with no reset', ''],
] as const)
    test(`keeps the room of a waiting copy button, a waiting theme switch and a stepper's hidden button ${where}, in the order the reference gives`, async ({
        page,
    }) => {
        await openUnder(
            page,
            "@layer dk, reset, design-kit; @import url('/tokens.css'); @import url('/base.css'); " +
                `@import url('/components.css') layer(design-kit); ${reset}`,
            WAITING
        );
        const rooms = await page.locator('button[id], .dk-theme-switch').evaluateAll((pieces) =>
            Object.fromEntries(
                pieces.map((piece) => {
                    const { width, height } = piece.getBoundingClientRect();
                    const seen = getComputedStyle(piece).visibility === 'visible';
                    return [piece.id, { width, height, seen }];
                })
            )
        );
        for (const [kept, shown] of [
            ['waits', 'shown'],
            ['switch-waits', 'switch-shown'],
            ['lower', 'raise'],
        ] as const) {
            expect(rooms[shown]?.width, shown).toBeGreaterThan(0);
            expect(rooms[kept], kept).toEqual({ ...rooms[shown], seen: false });
        }
        // A piece put away on purpose, and a stepper with both buttons put away, keep none.
        for (const away of ['away', 'switch-away', 'off'])
            expect(rooms[away], away).toMatchObject({ width: 0, height: 0 });
    });

test("lets a page's own rule outside a layer win, however little it weighs", async ({ page }) => {
    for (const loads of ['before', 'after'] as const) {
        await open(page, 'light', '', { css: ':where(body) { background: rgb(1, 2, 3) }', loads });
        expect((await drawn(page)).background).toBe('rgb(1, 2, 3)');
    }
});

for (const theme of ['light', 'dark'] as const) {
    test(`restyles only the container a page sets the tokens on, in the ${theme} theme`, async ({
        page,
    }) => {
        await open(
            page,
            theme,
            '<a id="outside" href="#">Out</a>' +
                '<div class="other"><a id="inside" href="#">In</a></div>',
            '.other { --dk-accent: light-dark(rgb(0, 100, 0), rgb(0, 200, 0)) }'
        );
        const colors = await page.evaluate(() =>
            ['outside', 'inside'].map(
                (id) => getComputedStyle(document.getElementById(id) ?? document.body).color
            )
        );
        expect(colors).toEqual([
            theme === 'light' ? 'rgb(31, 79, 216)' : 'rgb(143, 176, 255)',
            theme === 'light' ? 'rgb(0, 100, 0)' : 'rgb(0, 200, 0)',
        ]);
    });
}

for (const [where, own] of [
    ['outside a layer', '.fade { transition: opacity 2s 1s !important }'],
    [
        'in a layer after the kit',
        '@layer dk, page; @layer page { .fade { transition: opacity 2s 1s !important } }',
    ],
] as const) {
    test(`cuts a page's important transition ${where} for a visitor who wants less motion`, async ({
        page,
    }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await open(page, 'light', '<p class="fade">Fades</p>', own);
        const timing = await page.evaluate(() => {
            const style = getComputedStyle(document.querySelector('.fade') ?? document.body);
            return { duration: style.transitionDuration, delay: style.transitionDelay };
        });
        expect(timing).toEqual({ duration: '1e-05s', delay: '1s' });
    });
}

test("keeps a page's delays for a visitor who wants less motion, and cuts the motion", async ({
    page,
}) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    // A waiting line shown only once a load has taken a moment, timed by a delay with no motion, as
    // ShelfLens's host pages draw one, and a spinner whose motion is cut but whose delay holds.
    await open(
        page,
        'light',
        '<p class="waiting">Waiting</p><p class="spin">Spins</p><p class="fade">Fades</p>',
        '@keyframes waiting { from { visibility: hidden } } .waiting { animation: waiting 0s 30s both }' +
            '@keyframes spin { to { rotate: 1turn } } .spin { animation: spin 2s 30s infinite }' +
            '.fade { opacity: 0; transition: opacity 0s 30s } .fade.shown { opacity: 1 }'
    );
    const timing = await page.evaluate(() =>
        ['.waiting', '.spin'].map((name) => {
            const style = getComputedStyle(document.querySelector(name) ?? document.body);
            return [style.animationDuration, style.animationDelay, style.animationIterationCount];
        })
    );
    expect(timing).toEqual([
        ['1e-05s', '30s', '1'],
        ['1e-05s', '30s', '1'],
    ]);
    // The delays are long enough that no runner reaches their end before the reads below, and
    // each animation is then finished by hand, which stands for its delay passing.
    const finish = (selector: string) =>
        page.evaluate((name) => {
            for (const animation of document.querySelector(name)?.getAnimations() ?? []) {
                animation.finish();
            }
        }, selector);
    // The line is hidden while its delay runs, and shows once it has passed.
    await expect(page.locator('.waiting')).toHaveCSS('visibility', 'hidden');
    await finish('.waiting');
    await expect(page.locator('.waiting')).toHaveCSS('visibility', 'visible');
    // The spinner comes to rest once its delay has passed, having played its cut once.
    await finish('.spin');
    expect(
        await page.evaluate(() =>
            document
                .querySelector('.spin')
                ?.getAnimations()
                .every((animation) => animation.playState === 'finished')
        )
    ).toBe(true);
    // A transition's delay holds too, so a timer written as one still waits.
    const fade = page.locator('.fade');
    await fade.evaluate((element) => element.classList.add('shown'));
    await expect(fade).toHaveCSS('opacity', '0');
    await finish('.fade');
    await expect(fade).toHaveCSS('opacity', '1');
});

test("gives a page's ::before and ::after the border box, as every element has", async ({
    page,
}) => {
    await open(
        page,
        'light',
        '<p class="mark">Text</p>',
        '.mark::before, .mark::after { content: "a"; display: inline-block; width: 4rem; padding: 1rem }'
    );
    const sizing = await page.evaluate(() =>
        ['::before', '::after'].map(
            (pseudo) =>
                getComputedStyle(document.querySelector('.mark') ?? document.body, pseudo).boxSizing
        )
    );
    expect(sizing).toEqual(['border-box', 'border-box']);
});

/** A page's motion on each pseudo-element it is likely to animate, written as `own` gives it. */
const PSEUDO_MOTION = (important: string) =>
    `.mark::before, .mark::after, dialog::backdrop { content: "a";` +
    ` transition: opacity 2s 1s${important}; animation: spin 3s infinite${important} }` +
    ' @keyframes spin { to { rotate: 1turn } }';

for (const [where, own] of [
    ['a plain rule', PSEUDO_MOTION('')],
    ['an important rule outside a layer', PSEUDO_MOTION(' !important')],
    [
        'an important rule in a layer after the kit',
        `@layer dk, page; @layer page { ${PSEUDO_MOTION(' !important')} }`,
    ],
] as const) {
    test(`cuts motion on ::before, ::after and ::backdrop from ${where}, for less motion`, async ({
        page,
    }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await open(page, 'light', '<p class="mark">Text</p><dialog>Open</dialog>', own);
        const timing = await page.evaluate(() => {
            document.querySelector('dialog')?.showModal();
            return [
                ['.mark', '::before'],
                ['.mark', '::after'],
                ['dialog', '::backdrop'],
            ].map(([element = '', pseudo]) => {
                const style = getComputedStyle(
                    document.querySelector(element) ?? document.body,
                    pseudo
                );
                return [
                    style.transitionDuration,
                    style.transitionDelay,
                    style.animationIterationCount,
                ];
            });
        });
        expect(timing).toEqual([
            ['1e-05s', '1s', '1'],
            ['1e-05s', '1s', '1'],
            ['1e-05s', '1s', '1'],
        ]);
    });
}

test("cuts a page's view transition short for a visitor who wants less motion", async ({
    page,
}) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(
        page,
        'light',
        '<p>Text</p>',
        '::view-transition-group(root) { animation-duration: 2s }'
    );
    const duration = await page.evaluate(async () => {
        const transition = document.startViewTransition(() => undefined);
        await transition.ready;
        const read = getComputedStyle(
            document.documentElement,
            '::view-transition-group(root)'
        ).animationDuration;
        await transition.finished;
        return read;
    });
    expect(duration).toBe('1e-05s');
});

test('shows a pointer on what takes a click, and the arrow on a choice that is unavailable', async ({
    page,
}) => {
    await open(
        page,
        'light',
        '<details><summary>More</summary><p>Text</p></details>' +
            '<label id="radio"><input type="radio" name="t"> Light</label>' +
            '<label id="box"><input type="checkbox"> Members</label>' +
            '<label id="off"><input type="checkbox" disabled> Closed</label>' +
            '<label id="text" for="name">Name</label><input id="name">'
    );
    const cursor = (selector: string) =>
        page.locator(selector).evaluate((element) => getComputedStyle(element).cursor);
    expect(await cursor('summary')).toBe('pointer');
    expect(await cursor('#radio')).toBe('pointer');
    expect(await cursor('#box')).toBe('pointer');
    expect(await cursor('#off')).toBe('default');
    // A label for a text field only moves focus to it, so it keeps the browser's own cursor.
    expect(await cursor('#text')).not.toBe('pointer');
});

/** The selection's ground and text in each theme: the accent, and the text it carries. */
const SELECTION = {
    light: { background: 'rgb(31, 79, 216)', color: 'rgb(255, 255, 255)' },
    dark: { background: 'rgb(143, 176, 255)', color: 'rgb(18, 18, 18)' },
} as const;

for (const theme of ['light', 'dark'] as const) {
    test(`draws selected text on the accent in the text it carries, in the ${theme} theme`, async ({
        page,
    }) => {
        await open(page, theme, '<p id="words">Selected words</p>');
        // The pseudo-element's style is read as the browser resolves it, whether or not a selection
        // is made, so none is.
        const drawn = await page.evaluate(() => {
            const words = document.getElementById('words');
            if (!words) throw new Error('the words are not on the page');
            const style = getComputedStyle(words, '::selection');
            return {
                selection: { background: style.backgroundColor, color: style.color },
                ground: getComputedStyle(document.body).backgroundColor,
            };
        });
        expect(drawn.selection).toEqual(SELECTION[theme]);
        expect(drawn.selection.background).not.toBe(drawn.ground);
    });
}

test("hides every kit piece a page marks hidden, and anything hidden inside one, under the page's display rules", async ({
    page,
}) => {
    await page.setContent(
        '<!doctype html><html lang="en"><head><style>' +
            KIT +
            // A page's own rules outside a layer, which beat the kit's display rules.
            ' button, a, li { display: inline-flex } div { display: grid }' +
            '</style></head><body>' +
            '<button type="button" class="dk-button" hidden>Retry</button>' +
            '<div class="dk-callout" hidden><p>Saved.</p></div>' +
            '<div class="dk-field" hidden><label class="dk-field-label" for="n">Name</label>' +
            '<input class="dk-input" id="n"></div>' +
            '<ul class="dk-rows" role="list"><li><a class="dk-row" href="#" hidden>Ana</a></li></ul>' +
            '<div class="dk-theme-switch" hidden></div>' +
            '<button type="button" class="dk-button dk-copy" hidden>Copy</button>' +
            '<div class="dk-stepper"><button type="button" class="dk-button dk-stepper-down" hidden>' +
            '-</button><input class="dk-input dk-stepper-value" type="number">' +
            '<button type="button" class="dk-button dk-stepper-up" hidden>+</button></div>' +
            '<div class="dk-toast"><p class="dk-toast-message"></p>' +
            '<button type="button" class="dk-button dk-button-text dk-toast-action" hidden></button>' +
            '<button type="button" hidden>Later</button></div>' +
            '<ul class="dk-tabs" role="list"><li hidden><a class="dk-tab" href="#">Admin</a></li></ul>' +
            '<nav class="dk-tabbar" aria-label="Sections"><ul><li><a href="#" hidden>Admin</a></li></ul></nav>' +
            '<div class="dk-panel" hidden="until-found"><p>Found</p></div>' +
            '<div class="dk-panel" hidden="Until-Found"><p>Found too</p></div>' +
            '<div class="sdk-widget" id="theirs" hidden></div>' +
            '</body></html>'
    );
    const shown = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('[hidden]')]
            .filter(
                (element) =>
                    element.getAttribute('hidden')?.toLowerCase() !== 'until-found' &&
                    element.id !== 'theirs' &&
                    getComputedStyle(element).display !== 'none'
            )
            .map((element) => element.outerHTML.slice(0, 60))
    );
    expect(shown).toEqual([]);
    // Hidden until found is left to the browser, however it is written, which keeps the box.
    for (const found of await page.locator('.dk-panel').all()) {
        expect(await found.evaluate((element) => getComputedStyle(element).display)).not.toBe(
            'none'
        );
    }
    // A page's own class that only holds dk- is the page's to draw, as the browser's rule says.
    expect(
        await page.locator('#theirs').evaluate((element) => getComputedStyle(element).display)
    ).toBe('grid');
});

/** A picture made at the size given, drawn in a flat color. */
const drawing = (width: number, height: number) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}">` +
    `<rect width="${String(width)}" height="${String(height)}" fill="#888"/></svg>`;

test("fits a picture or a video wider than a content page's column to it, in its own shape", async ({
    page,
}) => {
    await page.setViewportSize({ width: 360, height: 800 });
    // Each file, the video's poster among them, is held until the boxes have been read, so the room
    // the width and height keep until it arrives is measured as well as the picture drawn.
    let arrive = () => {};
    const held = new Promise<void>((resolve) => {
        arrive = resolve;
    });
    const sizes: Readonly<Record<string, readonly [number, number]>> = {
        '/small.svg': [200, 100],
        '/poster.svg': [640, 360],
    };
    const served: string[] = [];
    await page.route(`${ORIGIN}/**`, async (route) => {
        const path = new URL(route.request().url()).pathname;
        if (path.endsWith('.svg')) {
            await held;
            const [width, height] = sizes[path] ?? [640, 320];
            await route.fulfill({ body: drawing(width, height), contentType: 'image/svg+xml' });
            served.push(path);
            return;
        }
        return route.fulfill({
            contentType: 'text/html',
            body:
                `<!doctype html><html lang="en" data-theme="light"><head><title>Pictures</title>` +
                `<style>${KIT}</style></head><body><main class="dk-page">` +
                renderToStaticMarkup(themePictures) +
                '<p><video id="video" width="640" height="360" poster="poster.svg"></video></p>' +
                '<p><img id="small" src="small.svg" width="200" height="100" alt=""></p>' +
                '<p><img id="percent" src="wide.svg" width="100%" height="400" alt=""></p>' +
                '<p><img id="tall" src="tall.svg" height="50" alt=""></p>' +
                '</main></body></html>',
        });
    });
    await page.goto(`${ORIGIN}/`, { waitUntil: 'domcontentloaded' });
    const column = await page.locator('main').evaluate((main) => {
        const frame = main.getBoundingClientRect();
        const style = getComputedStyle(main);
        return {
            left: frame.left + Number.parseFloat(style.paddingLeft),
            right: frame.right - Number.parseFloat(style.paddingRight),
        };
    });
    const measure = async () => {
        for (const [what, locator, ratio] of [
            ['the picture', page.locator('img.dk-only-light'), 640 / 320],
            ['the video', page.locator('#video'), 640 / 360],
        ] as const) {
            const drawn = await box(locator, what);
            expect(drawn.x, what).toBeGreaterThanOrEqual(column.left);
            expect(drawn.x + drawn.width, what).toBeLessThanOrEqual(column.right);
            expect(Math.abs(drawn.height - drawn.width / ratio), what).toBeLessThanOrEqual(1);
        }
        const small = await box(page.locator('#small'), 'the small picture');
        expect([small.width, small.height]).toEqual([200, 100]);
        // A width in percent gives no ratio, so the height beside it is kept.
        expect((await box(page.locator('#percent'), 'the picture in percent')).height).toBe(400);
        // A height given alone is kept, here on a picture narrow enough not to be squashed.
        expect((await box(page.locator('#tall'), 'the picture with a height alone')).height).toBe(
            50
        );
        expect(await sideways(page)).toBe(0);
    };
    await measure();
    arrive();
    await expect
        .poll(() =>
            page.evaluate(() =>
                [...document.querySelectorAll<HTMLImageElement>('img:not(.dk-only-dark)')].every(
                    (picture) => picture.complete && picture.naturalWidth > 0
                )
            )
        )
        .toBe(true);
    await expect.poll(() => served.includes('/poster.svg')).toBe(true);
    await frames(page);
    await measure();
});
