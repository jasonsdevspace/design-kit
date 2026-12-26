import { expect, type Locator, type Page, test } from '@playwright/test';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
    badge,
    copyButton,
    eyebrow,
    pills,
    removableChips,
    tabs,
    themeSwitch,
} from '../examples/examples.js';
import { THEME_KEY } from '../src/theme.js';
import { expectNoFindings } from './audit.js';
import {
    backplateUnderWords,
    box,
    capture,
    channels,
    colorOf,
    contrast,
    forceColors,
    groundOf,
    height,
    lengthOf,
    pixels,
    quietThenPressed,
    ringByKeyboard,
    servePage,
    sideways,
    style,
    switchPlaces,
    tabKey,
    thumbTest,
    writePage,
} from './page.js';
import { cutOff, lineTops, SPACED } from './spacing.js';
import { doubled, textSize } from './text-size.js';

/*
 * The theme switch, the pill, the tab, the eyebrow and the copy button's words as a browser draws
 * them from the kit's sheets, from the examples the reference prints: the chosen theme told apart
 * by an edge rather than a fill alone, a target the field's height and a thumb's on a phone, no
 * word moving as the choice moves, the switch collapsed to its name and one button in a demo's
 * strip on a screen narrower than 20rem and the row of choices everywhere else, a chip that never
 * reads as a control, the current page among pills marked by weight, a current button drawn as a
 * place rather than a toggle, showing the arrow and no press for a page or a step, a copy button as
 * wide as its longest word, the chosen tab told by its text, its weight and an accent line whether
 * it is a tab, a page or a toggle, the arrow on a selected tab and one for the current page or step
 * and the hand on a pressed one, an eyebrow in caps at the caption size or as written, a badge
 * filled in the text's color that makes no line taller and has no states, no word cut off under the
 * wider spacing a visitor may set, and the focus ring and a button's hover edge in the focus color
 * a page sets, with no audit findings in either theme.
 */

/**
 * Each piece as the reference prints it, shown as a page's script shows the switch and the copy
 * button.
 */
const drawn = (example: ReactElement) => renderToStaticMarkup(example);
/** A control shown, as a page's script shows it once attached. */
const shown = (markup: string) => {
    if (!markup.includes(' hidden=""')) throw new Error('the control is not hidden to show');
    return markup.replaceAll(' hidden=""', '');
};
/** The switch with its collapsed button's list open, as a press leaves it. */
const opened = (markup: string) => {
    const open = markup.replace('aria-expanded="false"', 'aria-expanded="true"');
    if (open === markup) throw new Error('the switch draws no closed button to open');
    return open;
};
/** The switch with Light chosen as the page is parsed, so no transition is under way when read. */
const withLight = (markup: string) => {
    const checked = markup.replace('value="light"/>', 'value="light" checked=""/>');
    if (checked === markup) throw new Error('the switch draws no Light radio to check');
    return checked;
};
// The switch first, so one Tab reaches it.
const PIECES = [
    withLight(shown(drawn(themeSwitch))),
    drawn(pills),
    drawn(removableChips),
    drawn(tabs),
    drawn(eyebrow),
    shown(drawn(copyButton)),
].join('');

const open = async (
    page: Page,
    {
        width = 1280,
        theme = 'light',
        css = '',
    }: { width?: number; theme?: 'light' | 'dark'; css?: string } = {}
) => {
    await writePage(page, {
        width,
        theme,
        css,
        title: 'Pieces',
        body: `<main><h1>Pieces</h1>${PIECES}<button type="button" class="dk-button">Filters</button></main>`,
    });
};

const word = (page: Page, name: string) =>
    page.locator('.dk-theme-switch-choice', { hasText: name }).locator('span');

test(
    'marks the chosen theme by an edge in the accent, not by its ground alone',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await open(page);
        const chosen = await word(page, 'Light').evaluate((element) => {
            const style = getComputedStyle(element);
            return { edge: style.borderTopColor, shadow: style.boxShadow };
        });
        expect(chosen.edge).toBe('rgb(31, 79, 216)');
        expect(chosen.shadow).toContain('inset');
        const resting = await word(page, 'Dark').evaluate(
            (element) => getComputedStyle(element).borderTopColor
        );
        expect(resting).toBe('rgba(0, 0, 0, 0)');
    }
);

test('keeps every word in place as the choice moves', { tag: '@no-webkit' }, async ({ page }) => {
    await open(page);
    const places = () =>
        Promise.all(
            ['System', 'Light', 'Dark'].map(
                async (name) => (await word(page, name).boundingBox())?.x
            )
        );
    const before = await places();
    await page.getByRole('radio', { name: 'Dark' }).check();
    expect(await places()).toEqual(before);
});

test(
    'makes each choice the field height tall, and a thumb wide and tall on a phone',
    { tag: '@no-webkit' },
    async ({ page }) => {
        for (const [width, size] of [
            [1280, 36],
            [375, 44],
        ] as const) {
            await open(page, { width });
            const box = await page.locator('.dk-theme-switch-choice').first().boundingBox();
            expect(Math.round(box?.height ?? 0)).toBe(size);
            if (width === 375) expect(Math.round(box?.width ?? 0)).toBeGreaterThanOrEqual(size);
        }
    }
);

for (const { where, css } of [
    { where: 'at a wider offset a page sets', css: ':root { --dk-ring-offset: 3px; }' },
    { where: 'at a wider ring a page sets', css: ':root { --dk-ring-width: 4px; }' },
    { where: 'under wider text spacing', css: SPACED },
])
    test(
        `keeps the whole ring inside the switch, which clips what passes its box, ${where}`,
        { tag: '@no-webkit' },
        async ({ page, browserName }) => {
            await open(page, { css });
            await page.keyboard.press(tabKey(browserName));
            await expect(page.getByRole('radio', { name: 'Light' })).toBeFocused();
            const light = word(page, 'Light');
            const ring = await style(light, 'outline-width', 'outline-offset');
            const reach = pixels(ring['outline-width']) + pixels(ring['outline-offset']);
            expect(reach).toBeGreaterThan(0);
            const chosen = await box(light);
            const held = await box(page.locator('.dk-theme-switch'));
            // The browser rounds a box to a fraction of a pixel.
            const least = reach - 0.1;
            expect(chosen.y - held.y).toBeGreaterThanOrEqual(least);
            expect(held.y + held.height - chosen.y - chosen.height).toBeGreaterThanOrEqual(least);
        }
    );

/**
 * Where the switch's name and each of its choices sit against the switch's own box, how many rows
 * they take, and whether the switch or the page scrolls sideways.
 */
const switchFit = (page: Page, within = '') =>
    page.locator(`${within} .dk-theme-switch`.trim()).evaluate((group) => {
        const room = group.getBoundingClientRect();
        const parts = [...group.querySelectorAll('.dk-theme-switch-name, .dk-theme-switch-choice')];
        const boxes = parts.map((part) => part.getBoundingClientRect());
        const page = document.documentElement;
        return {
            inside: boxes.map(
                (box) => box.left >= room.left - 0.5 && box.right <= room.right + 0.5
            ),
            // Counted by their middles, since the name is shorter than a choice and centered beside it.
            rows: new Set(boxes.map((box) => Math.round(box.top + box.height / 2))).size,
            scrolls: group.scrollWidth > group.clientWidth,
            pageScrolls: page.scrollWidth > page.clientWidth,
        };
    });

test('wraps its choices in a narrow column at a large text size, rather than scroll them away', async ({
    page,
}) => {
    // A 320px screen with a 20px gutter, and the browser's text at twice the usual size.
    await open(page, { width: 320, css: 'html { font-size: 200%; } main { width: 280px; }' });
    const fit = await switchFit(page);
    expect(fit.rows).toBeGreaterThan(1);
    expect(fit.inside).toEqual([true, true, true, true]);
    expect(fit.scrolls).toBe(false);
    expect(fit.pageScrolls).toBe(false);
});

test('keeps its name and choices on one row at the usual text size, phone to wide', async ({
    page,
}) => {
    for (const width of [320, 375, 400, 700, 768, 1280]) {
        await open(page, { width, css: 'main { padding-inline: 20px; }' });
        const fit = await switchFit(page);
        expect(fit.rows, `${String(width)}px`).toBe(1);
        expect(fit.scrolls, `${String(width)}px`).toBe(false);
        expect(fit.pageScrolls, `${String(width)}px`).toBe(false);
    }
});

/** The switch moved into a strip's section for switches, as a demo's script puts it there. */
const inStrip = (page: Page) =>
    page.locator('.dk-theme-switch').evaluate((group) => {
        const tools = document.createElement('section');
        tools.className = 'dk-strip-tools';
        group.replaceWith(tools);
        tools.append(group);
    });

test(
    "collapses to its name and one button naming the choice in a demo's strip narrower than 20rem",
    { tag: '@no-webkit' },
    async ({ page }) => {
        // A 320px screen with the browser's text at twice the usual size is 10rem wide.
        await textSize(page, 2);
        await open(page, { width: 320, css: 'main { width: 280px; }' });
        await inStrip(page);
        const button = page.getByRole('button', { name: 'Theme System' });
        await expect(button).toBeVisible();
        await expect(button).toHaveAttribute('aria-expanded', 'false');
        for (const name of ['System', 'Light', 'Dark']) {
            await expect(page.getByRole('radio', { name })).toBeHidden();
        }
        // The name and the button on one row, inside the strip's section, and the button at rest
        // on the control's edge with no shadow.
        const fit = await page.locator('.dk-strip-tools').evaluate((tools) => {
            const room = tools.getBoundingClientRect();
            const parts = [
                ...tools.querySelectorAll('.dk-theme-switch-name, .dk-theme-switch-button'),
            ];
            const boxes = parts.map((part) => part.getBoundingClientRect());
            return {
                inside: boxes.map(
                    (box) => box.left >= room.left - 0.5 && box.right <= room.right + 0.5
                ),
                rows: new Set(boxes.map((box) => Math.round(box.top + box.height / 2))).size,
                pageScrolls:
                    document.documentElement.scrollWidth > document.documentElement.clientWidth,
            };
        });
        expect(fit).toEqual({ inside: [true, true], rows: 1, pageScrolls: false });
        const look = await button.evaluate((element: HTMLElement) => {
            const style = getComputedStyle(element);
            return {
                edge: style.borderTopColor,
                shadow: style.boxShadow,
                height: element.offsetHeight,
            };
        });
        expect(look.edge).toBe(await colorOf(page, 'var(--dk-control)'));
        expect(look.shadow).toBe('none');
        // One control tall, so the room the strip keeps holds it.
        expect(look.height).toBeGreaterThanOrEqual(44);
    }
);

test(
    "rests a strip's collapsed theme button on the control's edge and presses it only while its list is open, in each theme",
    { tag: '@no-webkit' },
    async ({ page }) => {
        for (const theme of ['light', 'dark'] as const) {
            // 390px at twice the text size is under 20rem, so the strip collapses the switch.
            await page.setViewportSize({ width: 390, height: 800 });
            await servePage(page, {
                title: 'Pieces',
                theme,
                body: `<main><h1>Pieces</h1>${drawn(themeSwitch)}</main>`,
                script: `import { attachThemeSwitch } from './controls.js';
window.attachSwitch = () => attachThemeSwitch(document.querySelector('.dk-strip-tools'));`,
            });
            await textSize(page, 2);
            await inStrip(page);
            // The choice is saved as the theme, so attaching the switch draws the theme the page has.
            await page.evaluate(
                ({ key, value }) => {
                    localStorage.setItem(key, value);
                    (window as unknown as { attachSwitch: () => void }).attachSwitch();
                },
                { key: THEME_KEY, value: theme }
            );
            await quietThenPressed(page.locator('.dk-theme-switch-button'), theme);
        }
    }
);

test("keeps a strip's open theme switch one size and place as the arrow keys move the choice, its word in the middle, alone and beside a Tour button", async ({
    page,
    browserName,
}) => {
    // Each page starts on System, whatever the last one chose.
    await page.addInitScript(() => {
        localStorage.clear();
    });
    // Under 20rem at the usual size in every engine, and at twice it in Chromium, which takes the
    // setting.
    const sizes = [
        { width: 300, scale: 1 },
        ...(browserName === 'chromium' ? [{ width: 320, scale: 2 }] : []),
    ];
    const cases = sizes.flatMap((size) =>
        (['ltr', 'rtl'] as const).flatMap((dir) =>
            [false, true].map((tour) => ({ ...size, dir, tour }))
        )
    );
    for (const { width, scale, dir, tour } of cases) {
        const where = `${String(width)}px at text ${String(scale)}, ${dir}${tour ? ', beside Tour' : ''}`;
        await page.setViewportSize({ width, height: 800 });
        await servePage(page, {
            title: 'Pieces',
            dir,
            body: `<main><h1>Pieces</h1>${drawn(themeSwitch)}</main>`,
            script: `import { attachThemeSwitch } from './controls.js';
window.attachSwitch = () => attachThemeSwitch(document.querySelector('.dk-strip-tools'));`,
        });
        await textSize(page, scale);
        await inStrip(page);
        // The Tour button after the switch, so it moves if the switch's width does.
        if (tour)
            await page.locator('.dk-strip-tools').evaluate((tools) => {
                tools.insertAdjacentHTML(
                    'beforeend',
                    '<button type="button" class="dk-button" aria-pressed="false" id="tour">Tour</button>'
                );
            });
        await page.evaluate(() => {
            (window as unknown as { attachSwitch: () => void }).attachSwitch();
        });
        const button = page.locator('.dk-theme-switch-button');
        await button.click();
        await expect(button, where).toHaveAttribute('aria-expanded', 'true');
        const places = [];
        for (const name of ['System', 'Light', 'Dark']) {
            if (name !== 'System') await page.keyboard.press('ArrowDown');
            await expect(page.getByRole('radio', { name }), where).toBeChecked();
            await expect(button, where).toHaveAttribute('aria-expanded', 'true');
            await expect(button, where).toHaveAccessibleName(`Theme ${name}`);
            const { off, ...drawnNow } = await switchPlaces(
                page.locator('.dk-strip-tools .dk-theme-switch'),
                tour ? ['#tour'] : []
            );
            expect(off, `${name} at ${where}`).toBeLessThanOrEqual(0.5);
            places.push(drawnNow);
        }
        expect(places[1], where).toEqual(places[0]);
        expect(places[2], where).toEqual(places[0]);
    }
});

test("keeps the row of three choices in a demo's strip at 20rem and wider, and outside the strip at any width", async ({
    page,
    browserName,
}) => {
    // 320px at the usual text size is 20rem, where every phone sits, and a wide screen at twice
    // the text is 40rem, which only Chromium sets from a test.
    for (const [width, scale] of [
        [320, 1],
        ...(browserName === 'chromium' ? ([[1280, 2]] as const) : []),
    ] as const) {
        await textSize(page, scale);
        await open(page, { width, css: 'main { padding-inline: 20px; }' });
        await inStrip(page);
        await expect(page.getByRole('button', { name: 'Theme System' })).toBeHidden();
        const fit = await switchFit(page, '.dk-strip-tools');
        expect(fit.rows, `${String(width)}px at text ${String(scale)}`).toBe(1);
        expect(fit.pageScrolls).toBe(false);
    }
    // Outside the strip the switch wraps instead, and draws no button, however narrow its column.
    // A column narrower than the three choices in any engine's own font.
    await open(page, { width: 320, css: 'main { width: 200px; }' });
    await expect(page.getByRole('button', { name: 'Theme System' })).toBeHidden();
    expect((await switchFit(page)).rows).toBeGreaterThan(1);
});

test(
    'draws a chip that never reads as a control, and marks the current page by weight',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await open(page);
        const chip = page.locator('li.dk-pill').first();
        expect(Math.round((await chip.boundingBox())?.height ?? 0)).toBeLessThan(36);
        const weight = (name: string) =>
            page
                .getByRole('link', { name })
                .evaluate((element) => getComputedStyle(element).fontWeight);
        expect(await weight('Home')).toBe('600');
        expect(await weight('Tokens')).toBe('400');
        await open(page, { width: 375 });
        expect(
            Math.round(
                (await page.getByRole('link', { name: 'Tokens' }).boundingBox())?.height ?? 0
            )
        ).toBe(44);
    }
);

/**
 * A chip list marked by a class of the page's own, one chip written with no label as a site may
 * write it and one with a word longer than a phone's column in its label, as a chip that may wrap
 * is written, a row of link pills, a removable chip, a chip in a look with a sans face of its own,
 * and one in a look with a mono face of its own.
 */
const FACES = `<main class="dk-page"><h1>Faces</h1>
<ul class="dk-pills code-chips" role="list" id="code"><li class="dk-pill">TypeScript</li><li class="dk-pill"><span class="dk-pill-label">Internationalization</span></li></ul>
<nav aria-label="Pages"><ul class="dk-pills" role="list" id="links"><li><a class="dk-pill" href="#home" aria-current="page">Home</a></li><li><a class="dk-pill" href="#about">About</a></li></ul></nav>
<ul class="dk-pills" role="list" aria-label="Filters on" id="filters"><li><button type="button" class="dk-pill"><span class="dk-visually-hidden">Remove brand</span> <span class="dk-pill-label">Acme</span><span aria-hidden="true">×</span></button></li></ul>
<section class="dk-look" style="--dk-font-sans: Georgia, serif"><ul class="dk-pills" role="list" id="look"><li class="dk-pill">Serif</li></ul></section>
<section class="dk-look" style="--dk-font-mono: 'Courier New', monospace"><ul class="dk-pills" role="list" id="look-mono"><li class="dk-pill">Courier</li></ul></section></main>`;

/**
 * Each list's face beside its pills', by the list's id, and the face the mono token computes to
 * where the list stands, read from a probe set in it, since the token's text quotes differently.
 */
const faces = (page: Page) =>
    page.evaluate(() => {
        const face = (element: Element) => getComputedStyle(element).fontFamily;
        return [...document.querySelectorAll('.dk-pills')].map((list) => {
            const probe = list.appendChild(document.createElement('span'));
            probe.style.fontFamily = 'var(--dk-font-mono)';
            const mono = face(probe);
            probe.remove();
            return {
                id: list.id,
                list: face(list),
                mono,
                pills: [...list.querySelectorAll('.dk-pill')].map(face),
            };
        });
    });

test('sets a pill in the face a page names', async ({ page }) => {
    await writePage(page, { title: 'Faces', body: FACES });
    const unset = await faces(page);
    for (const { id, list, pills } of unset) {
        expect(pills, id).toEqual(pills.map(() => list));
    }
    const of = (id: string) => unset.find((list) => list.id === id);
    expect(of('look')?.list, 'the look draws in a face of its own').not.toBe(of('code')?.list);
    expect(of('code')?.mono, 'the mono face differs from the sans').not.toBe(of('code')?.list);
    expect(of('look-mono')?.mono, 'the look sets a mono face of its own').not.toBe(
        of('code')?.mono
    );

    // Set on the root alone, the value is worked out there, so a look keeps the root's mono face.
    // Set on a look as well, as the reference writes it, each look works it out from its own.
    for (const [where, css] of [
        ['on the root and a look', ':root, .dk-look { --dk-pill-font: var(--dk-font-mono); }'],
        ['on one list', '.code-chips { --dk-pill-font: var(--dk-font-mono); }'],
    ] as const) {
        await writePage(page, { title: 'Faces', body: FACES, css });
        for (const { id, list, mono, pills } of await faces(page)) {
            const face = where === 'on the root and a look' || id === 'code' ? mono : list;
            expect(pills, `${where}, ${id}`).toEqual(pills.map(() => face));
        }
    }
});

test(
    "keeps a chip's long word in its label inside a phone's column in a face a page names, at twice the text size",
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page, browserName }) => {
        await writePage(page, {
            width: 320,
            title: 'Faces',
            body: FACES,
            css: '.code-chips { --dk-pill-font: var(--dk-font-mono); }',
        });
        await doubled(page, browserName, { setting: true });
        expect(await sideways(page), 'the page scrolls sideways').toBe(0);
    }
);

/**
 * An eyebrow on the page, one as written, one in a part marked by a class of the page's own, one in
 * a look with an accent of its own, one in a band set apart, one in a raised panel and one in a
 * callout.
 */
const EYEBROWS = `<main id="main-content"><div class="dk-page"><h1>Eyebrows</h1>
<p class="dk-eyebrow" id="plain">Signed in as a guest</p><h2>Your basket</h2>
<p class="dk-eyebrow dk-eyebrow-as-written" id="written">Version 2.4.0</p><h2>What changed</h2>
<div class="code-eyebrows"><p class="dk-eyebrow" id="marked">Work</p><h2>Projects</h2></div>
<section class="dk-look" style="--dk-accent: rgb(0, 102, 0)"><p class="dk-eyebrow" id="look">In a look</p><h2>A look</h2></section></div>
<section class="dk-band dk-band-apart" aria-labelledby="apart-heading"><p class="dk-eyebrow" id="apart">Apart</p><h2 id="apart-heading">A band set apart</h2></section>
<div class="dk-page"><div class="dk-panel dk-panel-raised"><p class="dk-eyebrow" id="raised">Raised</p><h3 class="dk-panel-title">A raised panel</h3></div>
<div class="dk-callout"><div class="dk-callout-body"><p class="dk-eyebrow" id="callout">Saved</p><p>Your basket is kept for a week.</p></div></div></div></main>`;

/**
 * Each eyebrow's face, color, case and tracking beside its parent's face and tracking, and the mono
 * face, the muted text and the accent worked out where it stands, read from a probe set in its
 * parent, since a token's text differs from what it computes to.
 */
const eyebrows = (page: Page) =>
    page.evaluate(() =>
        [...document.querySelectorAll('.dk-eyebrow')].map((element) => {
            const parent = element.parentElement ?? element;
            const probe = (property: string, value: string) => {
                const span = parent.appendChild(document.createElement('span'));
                span.style.setProperty(property, value);
                const computed = getComputedStyle(span).getPropertyValue(property);
                span.remove();
                return computed;
            };
            const style = getComputedStyle(element);
            return {
                id: element.id,
                face: style.fontFamily,
                color: style.color,
                transform: style.textTransform,
                tracking: style.letterSpacing,
                around: getComputedStyle(parent).fontFamily,
                spacing: getComputedStyle(parent).letterSpacing,
                mono: probe('font-family', 'var(--dk-font-mono)'),
                muted: probe('color', 'var(--dk-muted)'),
                accent: probe('color', 'var(--dk-accent)'),
            };
        })
    );

/** The value a page writes for the mono face and the accent, on the root and a look. */
const MONO_ACCENT =
    ':root, .dk-look { --dk-eyebrow-font: var(--dk-font-mono); --dk-eyebrow-color: var(--dk-accent); }';

test('sets an eyebrow in the face and the color a page names', async ({ page }) => {
    await writePage(page, { title: 'Eyebrows', body: EYEBROWS });
    const unset = await eyebrows(page);
    for (const { id, face, around, color, muted } of unset) {
        expect(face, id).toBe(around);
        expect(color, id).toBe(muted);
    }
    const of = (lines: typeof unset, id: string) => {
        const line = lines.find((each) => each.id === id);
        if (!line) throw new Error(`expected #${id} read`);
        return line;
    };
    expect(of(unset, 'plain').mono, 'the mono face differs from the sans').not.toBe(
        of(unset, 'plain').around
    );
    expect(of(unset, 'look').accent, 'the look sets an accent of its own').not.toBe(
        of(unset, 'plain').accent
    );

    // Set on the root and a look, as the reference writes it, each look works the color out from
    // its own accent. Set on one part, only the eyebrows inside it change.
    for (const [where, css] of [
        ['on the root and a look', MONO_ACCENT],
        [
            'on one part',
            '.code-eyebrows { --dk-eyebrow-font: var(--dk-font-mono); --dk-eyebrow-color: var(--dk-accent); }',
        ],
    ] as const) {
        await writePage(page, { title: 'Eyebrows', body: EYEBROWS, css });
        for (const line of await eyebrows(page)) {
            const named = where === 'on the root and a look' || line.id === 'marked';
            expect(line.face, `${where}, ${line.id}`).toBe(named ? line.mono : line.around);
            expect(line.color, `${where}, ${line.id}`).toBe(named ? line.accent : line.muted);
        }
    }
    // One as written takes the face and the color a page names, and keeps its case and the text's
    // spacing.
    await writePage(page, { title: 'Eyebrows', body: EYEBROWS, css: MONO_ACCENT });
    const written = of(await eyebrows(page), 'written');
    expect(written.face).toBe(written.mono);
    expect(written.color).toBe(written.accent);
    expect(written.transform).toBe('none');
    expect(written.tracking).toBe(written.spacing);
});

for (const theme of ['light', 'dark'] as const) {
    test(`holds an eyebrow in the accent to 4.5 to 1 on the page, a band set apart, a raised panel and a callout in the ${theme} theme`, async ({
        page,
    }) => {
        await writePage(page, { title: 'Eyebrows', body: EYEBROWS, css: MONO_ACCENT, theme });
        const drawn = await eyebrows(page);
        for (const id of ['plain', 'apart', 'raised', 'callout']) {
            const line = drawn.find((each) => each.id === id);
            expect(line?.color, id).toBe(line?.accent);
            const ground = await groundOf(page.locator(`#${id}`));
            expect(contrast(line?.color ?? '', ground), id).toBeGreaterThanOrEqual(4.5);
        }
        // A band set apart stands on the card's ground, not the page's.
        expect(await groundOf(page.locator('#apart'))).not.toBe(
            await groundOf(page.locator('#plain'))
        );
    });
}

/** How a tab is drawn: its text, its weight, the line under it and its depth, its ground, and any underline. */
const tabLook = (tab: Locator) =>
    tab.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
            color: style.color,
            weight: style.fontWeight,
            line: style.borderBottomColor,
            lineWidth: style.borderBottomWidth,
            ground: style.backgroundColor,
            underline: style.textDecorationLine,
        };
    });

/** The page's text, muted text and accent as it resolves them, and the system's selection colors. */
const tabColors = async (page: Page) => ({
    text: await colorOf(page, 'var(--dk-fg)'),
    muted: await colorOf(page, 'var(--dk-muted)'),
    accent: await colorOf(page, 'var(--dk-accent)'),
    selection: await colorOf(page, 'Highlight'),
    selectionText: await colorOf(page, 'HighlightText'),
});

test(
    "marks the chosen tab by the page's text over an accent line, and by the system's selection in forced colors, the others on the rule's line",
    { tag: '@no-webkit' },
    async ({ page }) => {
        for (const theme of ['light', 'dark'] as const) {
            for (const forcedColors of ['none', 'active'] as const) {
                await forceColors(page, forcedColors === 'active');
                await open(page, { theme });
                const at = `${theme} theme, forced colors ${forcedColors}`;
                const chosen = await tabLook(page.getByRole('tab', { name: 'Markup' }));
                const resting = await tabLook(page.getByRole('tab', { name: 'React' }));
                const colors = await tabColors(page);
                expect(chosen.weight, at).toBe(resting.weight);
                expect(chosen.lineWidth, at).toBe('2px');
                expect(resting.lineWidth, at).toBe('1px');
                if (forcedColors === 'none') {
                    expect(chosen, at).toMatchObject({ color: colors.text, line: colors.accent });
                    expect(resting, at).toMatchObject({
                        color: colors.muted,
                        line: await colorOf(page, 'var(--dk-line)'),
                    });
                    expect(chosen.ground, at).toBe('rgba(0, 0, 0, 0)');
                } else {
                    expect(chosen, at).toMatchObject({
                        color: colors.selectionText,
                        ground: colors.selection,
                    });
                    expect(resting.ground, at).not.toBe(colors.selection);
                }
            }
        }
    }
);

test(
    'draws a tab, a link among pages and a toggle alike, chosen or not',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await open(page);
        const tab = page.getByRole('tab', { name: 'Markup' });
        const link = page.getByRole('link', { name: 'All' });
        const toggle = page.getByRole('button', { name: 'Open' });
        const chosen = await tabLook(tab);
        expect(chosen.underline).toBe('none');
        expect(await tabLook(link)).toEqual(chosen);
        expect(await tabLook(toggle)).toEqual(chosen);
        const resting = await tabLook(page.getByRole('tab', { name: 'React' }));
        expect(resting).not.toEqual(chosen);
        expect(await tabLook(page.getByRole('link', { name: 'Books' }))).toEqual(resting);
        expect(await tabLook(page.getByRole('button', { name: 'Closed' }))).toEqual(resting);
    }
);

test('keeps every tab in place as the choice moves', { tag: '@no-webkit' }, async ({ page }) => {
    await open(page);
    const tabs = page.getByRole('tab');
    const places = async () =>
        Promise.all((await tabs.all()).map(async (tab) => (await tab.boundingBox())?.x));
    const before = await places();
    await tabs.evaluateAll((elements) => {
        for (const tab of elements) {
            tab.setAttribute('aria-selected', String(tab.getAttribute('aria-selected') !== 'true'));
        }
    });
    expect(await places()).toEqual(before);
});

test(
    "keeps the chosen link's line on the rule when a neighbor's words wrap",
    { tag: '@no-webkit' },
    async ({ page }) => {
        // A row a page keeps to one line, so a long name wraps its words beside the others.
        await open(page, { width: 320, css: '.dk-tabs { flex-wrap: nowrap; }' });
        const books = page.getByRole('link', { name: 'Books' });
        await books.evaluate((link) => {
            link.textContent = 'Books, music and film for the whole family';
        });
        const tall = await books.boundingBox();
        const chosen = await page.getByRole('link', { name: 'All' }).boundingBox();
        expect(tall?.height ?? 0).toBeGreaterThan(44);
        expect(Math.round(chosen?.height ?? 0)).toBe(Math.round(tall?.height ?? 0));
    }
);

/**
 * A masthead of the page's own with a rule at its foot, a tab row on it, a plain row after with a
 * pressed tab and a tab for today among dates, and a tab list with a selected tab.
 */
const ON_RULE = `<main><header class="masthead"><h1>Shelf</h1><ul class="dk-tabs dk-tabs-on-rule" role="list" aria-label="Categories"><li><a class="dk-tab" href="#all" aria-current="page">All</a></li><li><a class="dk-tab" href="#books">Books</a></li></ul></header><div class="dk-tabs" id="plain"><button type="button" class="dk-tab" aria-pressed="true">Open</button><button type="button" class="dk-tab" aria-current="date">Today</button></div><div class="dk-tabs" role="tablist" aria-label="Views"><button type="button" class="dk-tab" role="tab" aria-selected="true">Grid</button></div></main>`;

/**
 * The masthead's rule, a masthead that pads its foot and says by how much, and a bar that centers
 * a row beside a taller button, as a code bar does.
 */
const MASTHEAD = {
    block: '.masthead { border-bottom: 1px solid var(--dk-line); }',
    padded: '.masthead { padding-bottom: var(--dk-space-3); border-bottom: 1px solid var(--dk-line); --dk-tabs-rule-inset: var(--dk-space-3); }',
    bar: '.masthead { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--dk-line); } .masthead h1 { min-height: 4rem; margin: 0; }',
};

/** Where the row, the chosen tab and the resting tab end against the masthead's foot. */
const onRule = (page: Page) =>
    page.evaluate(() => {
        const foot = (selector: string) =>
            document.querySelector(selector)?.getBoundingClientRect().bottom ?? 0;
        const edge = (selector: string) =>
            getComputedStyle(document.querySelector(selector) ?? document.body).borderBottomWidth;
        const masthead = foot('.masthead');
        return {
            row: edge('.dk-tabs-on-rule'),
            chosen: foot('[aria-current]') - masthead,
            chosenLine: edge('[aria-current]'),
            resting: foot('[href="#books"]') - masthead,
            restingLine: edge('[href="#books"]'),
            plain: edge('#plain'),
        };
    });

/** Draws one case of a row on a masthead's rule, and checks it ends on the one rule. */
const holdsOnRule = async (
    page: Page,
    {
        theme,
        shape,
        forced,
    }: { theme: 'light' | 'dark'; shape: keyof typeof MASTHEAD; forced: boolean }
) => {
    await forceColors(page, forced);
    await writePage(page, { theme, title: 'Tabs on a rule', css: MASTHEAD[shape], body: ON_RULE });
    const what = `${theme}, ${shape}${forced ? ', forced colors' : ''}`;
    // One rule, the masthead's: the chosen line ends on its foot, a resting tab's edge lies on it.
    expect(await onRule(page), what).toEqual({
        row: '0px',
        chosen: 0,
        chosenLine: '2px',
        resting: 0,
        restingLine: '1px',
        plain: '1px',
    });
    // The chosen tab's mark is the accent line, and the system's selection in forced colors,
    // reaching the rule either way.
    const chosen = await tabLook(page.getByRole('link', { name: 'All' }));
    const colors = await tabColors(page);
    expect(forced ? chosen.ground : chosen.line, what).toBe(
        forced ? colors.selection : colors.accent
    );
};

/** A shot of the one pixel at a point, to hold against another. */
const pixelAt = (page: Page, x: number, y: number) =>
    capture(page, { clip: { x, y, width: 1, height: 1 } });

test(
    'stands every tab on a line when the row wraps, in both themes and forced colors',
    { tag: '@no-webkit' },
    async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'the text size is set through Chromium');
        for (const forced of [false, true])
            for (const theme of ['light', 'dark'] as const) {
                await forceColors(page, forced);
                await writePage(page, {
                    theme,
                    title: 'Code',
                    css: '.bar { width: 190px; }',
                    body: `<main><div class="bar"><div class="dk-tabs" role="tablist" aria-label="The code"><button type="button" class="dk-tab" role="tab" aria-selected="true">Markup</button><button type="button" class="dk-tab" role="tab" aria-selected="false">React</button><button type="button" class="dk-tab" role="tab" aria-selected="false">Vue</button></div></div></main>`,
                });
                await textSize(page, 2);
                const what = `${theme}${forced ? ', forced colors' : ''}`;
                const tabs = await page.getByRole('tab').all();
                const boxes = await Promise.all(
                    tabs.map(async (tab) => (await tab.boundingBox())!)
                );
                // The row wraps, so some tab stands on a line above another.
                expect(new Set(boxes.map(({ y }) => Math.round(y))).size, what).toBeGreaterThan(1);
                // The page's own ground, read to the side of the bar, clear of every tab.
                const ground = await pixelAt(page, 250, Math.round(boxes[0]?.y ?? 0) + 2);
                for (const [at, { x, y, width, height }] of boxes.entries()) {
                    // The pixel row at the tab's foot, in its middle, is a line rather than the ground.
                    const foot = await pixelAt(
                        page,
                        Math.round(x + width / 2),
                        Math.floor(y + height - 1)
                    );
                    expect(foot.equals(ground), `${what}, tab ${String(at)}`).toBe(false);
                }
            }
    }
);

test(
    "lays a tab row on its container's rule, the chosen line over it, and a plain row as it was",
    { tag: '@no-webkit' },
    async ({ page }) => {
        for (const forced of [false, true])
            for (const theme of ['light', 'dark'] as const)
                for (const shape of ['block', 'padded', 'bar'] as const)
                    await holdsOnRule(page, { theme, shape, forced });
    }
);

/** A flush row of links among pages, its items written in the order given. */
const flushRow = (id: string, items: string, rule = '') =>
    `<nav aria-label="${id}"><ul class="dk-tabs dk-tabs-flush${rule}" id="${id}" role="list">${items}</ul></nav>`;
/** A tab in a list item, the chosen one when it is All. */
const flushTab = (name: string) =>
    `<li><a class="dk-tab" href="#${name}"${name === 'All' ? ' aria-current="page"' : ''}>${name}</a></li>`;
const FLUSH_ROWS = {
    three: ['All', 'Books', 'Games'].map(flushTab).join(''),
    one: flushTab('All'),
    hidden: `<li hidden><a class="dk-tab" href="#hidden">Hidden</a></li>${flushTab('All')}`,
};

/**
 * Where the first word of each flush row starts and where the bar's last word ends, against the
 * column's content edges, in the direction of writing: 0 where they meet.
 */
const flushEdges = (page: Page) =>
    page.evaluate(() => {
        const rtl = document.documentElement.dir === 'rtl';
        const column = document.querySelector('.dk-page');
        if (!column) throw new Error('expected a page column');
        const style = getComputedStyle(column);
        const outer = column.getBoundingClientRect();
        const left = outer.left + Number.parseFloat(style.paddingLeft);
        const right = outer.right - Number.parseFloat(style.paddingRight);
        /** The box of the words in the row's tab in sight at that end. */
        const words = (id: string, end: 'first' | 'last') => {
            const tabs = [...document.querySelectorAll(`#${id} .dk-tab`)].filter(
                (tab) => tab.getClientRects().length > 0
            );
            const tab = end === 'first' ? tabs[0] : tabs.at(-1);
            if (!tab) throw new Error(`expected a tab in sight in ${id}`);
            const range = document.createRange();
            range.selectNodeContents(tab);
            return range.getBoundingClientRect();
        };
        const start = (id: string) => {
            const box = words(id, 'first');
            return rtl ? right - box.right : box.left - left;
        };
        const end = (id: string) => {
            const box = words(id, 'last');
            return rtl ? box.left - left : right - box.right;
        };
        // The most any row reaches past the column at either side.
        const reach = Math.max(
            ...[...document.querySelectorAll('.dk-tabs-flush')].flatMap((row) => {
                const box = row.getBoundingClientRect();
                return [left - box.left, box.right - right];
            })
        );
        return {
            words: { three: start('three'), one: start('one'), hidden: start('hidden') },
            bar: end('bar'),
            reach,
            sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
    });

test(
    "sets a flush row's words on its column's edges",
    { tag: '@no-webkit' },
    async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'the text size is set through Chromium');
        for (const [width, scale] of [
            [1280, 1],
            [320, 1],
            [320, 2],
            [320, 3],
        ] as const)
            for (const dir of ['ltr', 'rtl'] as const) {
                await writePage(page, {
                    width,
                    title: 'Flush rows',
                    // A masthead bar with its nav at the row's end, on a row of its own where the
                    // title leaves it no room.
                    css: '.masthead { display: flex; flex-wrap: wrap; align-items: end; } .masthead h1 { margin: 0; } .masthead nav { margin-inline-start: auto; }',
                    body: `<main class="dk-page">${flushRow('three', FLUSH_ROWS.three)}${flushRow('one', FLUSH_ROWS.one)}${flushRow('hidden', FLUSH_ROWS.hidden)}<header class="masthead"><h1>Shelf</h1>${flushRow('bar', FLUSH_ROWS.three, ' dk-tabs-on-rule')}</header></main>`,
                });
                await page.evaluate((written) => {
                    document.documentElement.dir = written;
                }, dir);
                await textSize(page, scale);
                const what = `${String(width)}px at ${String(scale)}x, ${dir}`;
                const { words, bar, reach, sideways } = await flushEdges(page);
                // The reach is held at 16px, the page's least padding, so no row passes it at any
                // text size, and past twice the text the words stand in instead. The page's own
                // title may outgrow a phone there, so the row's box is measured, not the page.
                expect(reach, what).toBeLessThan(16.5);
                if (scale > 2) continue;
                expect(sideways, what).toBe(0);
                // Within half a pixel, as an engine sets a word on a fraction of one.
                for (const [name, gap] of Object.entries(words))
                    expect(Math.abs(gap), `${what}, ${name}`).toBeLessThan(0.5);
                // On a phone the nav takes a row of its own under the title, so its words wrap
                // from the start and the bar's end is a wide screen's.
                if (width === 1280) expect(Math.abs(bar), `${what}, bar`).toBeLessThan(0.5);
            }
    }
);

test(
    'pads every tab by a smaller step on a phone and keeps the target',
    { tag: '@no-webkit' },
    async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'the text size is set through Chromium');
        for (const scale of [1, 2]) {
            await writePage(page, {
                width: 320,
                title: 'Tabs on a phone',
                css: '.probe { position: absolute; width: var(--dk-space-2); height: var(--dk-target); }',
                body: `<main><div class="probe"></div><div class="dk-tabs" role="group" aria-label="Show"><button type="button" class="dk-tab" aria-pressed="true">Open</button><button type="button" class="dk-tab" aria-pressed="false">Closed</button><button type="button" class="dk-tab" aria-pressed="false">All</button></div></main>`,
            });
            await textSize(page, scale);
            const drawn = await page.evaluate(() => {
                const probe = document.querySelector('.probe')?.getBoundingClientRect();
                return {
                    step: probe?.width ?? 0,
                    target: probe?.height ?? 0,
                    tabs: [...document.querySelectorAll('.dk-tab')].map((tab) => {
                        const style = getComputedStyle(tab);
                        const box = tab.getBoundingClientRect();
                        return {
                            start: Number.parseFloat(style.paddingInlineStart),
                            end: Number.parseFloat(style.paddingInlineEnd),
                            width: box.width,
                            height: box.height,
                        };
                    }),
                };
            });
            const what = `320px at ${String(scale)}x`;
            expect(drawn.step, what).toBeGreaterThan(0);
            for (const [at, tab] of drawn.tabs.entries()) {
                const which = `${what}, tab ${String(at)}`;
                expect(tab.start, which).toBeCloseTo(drawn.step, 1);
                expect(tab.end, which).toBeCloseTo(drawn.step, 1);
                expect(tab.width, which).toBeGreaterThanOrEqual(drawn.target - 0.05);
                expect(tab.height, which).toBeGreaterThanOrEqual(drawn.target - 0.05);
            }
        }
    }
);

test(
    "keeps a flush row's focus ring inside a container that scrolls",
    { tag: '@no-webkit' },
    async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'the text size is set through Chromium');
        const row = flushRow('categories', FLUSH_ROWS.three);
        for (const [place, body] of [
            [
                'dialog',
                `<main><p>A page.</p></main><dialog class="dk-dialog" open aria-label="Categories">${row}</dialog>`,
            ],
            ['app body', `<div class="dk-app"><main class="dk-app-body">${row}</main></div>`],
        ] as const)
            for (const [dir, scale, forced] of [
                ['ltr', 2, false],
                ['rtl', 2, false],
                ['ltr', 3, false],
                ['rtl', 3, false],
                ['ltr', 2, true],
            ] as const) {
                await forceColors(page, forced);
                await writePage(page, { width: 320, title: 'A flush row', body });
                await page.evaluate((written) => {
                    document.documentElement.dir = written;
                }, dir);
                await textSize(page, scale);
                const first = page.getByRole('link', { name: 'All' });
                await ringByKeyboard(first, browserName);
                const ring = await first.evaluate((tab) => {
                    const style = getComputedStyle(tab);
                    const reach =
                        Number.parseFloat(style.outlineWidth) +
                        Number.parseFloat(style.outlineOffset);
                    const box = tab.getBoundingClientRect();
                    const container = tab.closest('.dk-dialog, .dk-app-body');
                    if (!container) throw new Error('expected the row in a container');
                    const outer = container.getBoundingClientRect();
                    // The container's padding box, which is where what it holds is clipped.
                    const left = outer.left + container.clientLeft;
                    const right = left + container.clientWidth;
                    return {
                        drawn: style.outlineStyle !== 'none',
                        left: box.left - reach - left,
                        right: right - (box.right + reach),
                        // From the ring's foot up to the chosen line's top, which it must clear.
                        line:
                            box.bottom -
                            Number.parseFloat(style.borderBottomWidth) -
                            (box.bottom + reach),
                        ring: style.outlineColor,
                        words: style.color,
                    };
                });
                const what = `${place}, ${dir}, ${String(scale)}x${forced ? ', forced colors' : ''}`;
                expect(ring.drawn, what).toBe(true);
                // Within half a pixel, as an engine places a box on a fraction of one.
                expect(ring.left, what).toBeGreaterThan(-0.5);
                expect(ring.right, what).toBeGreaterThan(-0.5);
                expect(ring.line, what).toBeGreaterThan(-0.5);
                // On the chosen tab's selection fill the ring takes the selection's text.
                if (forced) expect(ring.ring, what).toBe(ring.words);
            }
    }
);

test('shows the arrow on a selected tab and one for the current page, and the hand on a pressed, resting or dated one', async ({
    page,
}) => {
    await writePage(page, { title: 'Tabs on a rule', css: MASTHEAD.block, body: ON_RULE });
    const cursor = (tab: Locator) => tab.evaluate((element) => getComputedStyle(element).cursor);
    expect({
        current: await cursor(page.getByRole('link', { name: 'All' })),
        selected: await cursor(page.getByRole('tab', { name: 'Grid' })),
        pressed: await cursor(page.getByRole('button', { name: 'Open' })),
        resting: await cursor(page.getByRole('link', { name: 'Books' })),
        dated: await cursor(page.getByRole('button', { name: 'Today' })),
    }).toEqual({
        current: 'default',
        selected: 'default',
        pressed: 'pointer',
        resting: 'pointer',
        dated: 'pointer',
    });
});

test(
    "makes each tab the strip's height, and a thumb wide and tall on a phone",
    { tag: '@no-webkit' },
    async ({ page }) => {
        for (const [width, size] of [
            [1280, 40],
            [375, 44],
        ] as const) {
            await open(page, { width });
            const box = await page.getByRole('button', { name: 'Closed' }).boundingBox();
            expect(Math.round(box?.height ?? 0), `${String(width)}px`).toBe(size);
            if (width === 375) expect(Math.round(box?.width ?? 0)).toBeGreaterThanOrEqual(size);
        }
    }
);

test('cuts no word off the pill, the copy button or the switch under the wider spacing a visitor may set', async ({
    page,
}) => {
    // A 320px screen with a 20px gutter.
    await open(page, { width: 320, css: `main { padding-inline: 20px; } ${SPACED}` });
    expect(
        await cutOff(page, '.dk-pill, .dk-copy, .dk-theme-switch, .dk-tab, .dk-eyebrow')
    ).toEqual([]);
    const fit = await switchFit(page);
    expect(fit.inside).toEqual([true, true, true, true]);
    expect(fit.pageScrolls).toBe(false);
});

test(
    'draws an eyebrow in caps at the caption size in the muted text, tracked, with no margin of its own',
    { tag: '@no-webkit' },
    async ({ page }) => {
        await open(page);
        const eyebrow = page.locator('.dk-eyebrow:not(.dk-eyebrow-as-written)');
        const drawn = await eyebrow.evaluate((element) => {
            const style = getComputedStyle(element);
            return {
                transform: style.textTransform,
                size: style.fontSize,
                color: style.color,
                tracking: style.letterSpacing,
                margin: style.marginBlock,
            };
        });
        expect({ transform: drawn.transform, color: drawn.color, margin: drawn.margin }).toEqual({
            transform: 'uppercase',
            color: 'rgb(92, 92, 92)',
            margin: '0px',
        });
        // Within a twentieth of a pixel, as an engine rounds a length.
        expect(pixels(drawn.size)).toBeCloseTo(13.6, 1);
        expect(pixels(drawn.tracking)).toBeCloseTo(0.816, 1);
    }
);

test(
    "keeps the words of an eyebrow as written with no caps tracking, at the plain form's size, color and steps",
    { tag: '@no-webkit' },
    async ({ page }) => {
        await open(page);
        const drawn = (selector: string) =>
            page.locator(selector).evaluate((element) => {
                const style = getComputedStyle(element);
                const heading = element.nextElementSibling?.getBoundingClientRect();
                return {
                    transform: style.textTransform,
                    tracking: style.letterSpacing,
                    around: getComputedStyle(element.parentElement ?? element).letterSpacing,
                    size: style.fontSize,
                    color: style.color,
                    weight: style.fontWeight,
                    margin: style.marginBlock,
                    step: Math.round((heading?.top ?? 0) - element.getBoundingClientRect().bottom),
                };
            });
        const plain = await drawn('.dk-eyebrow:not(.dk-eyebrow-as-written)');
        const written = await drawn('.dk-eyebrow.dk-eyebrow-as-written');
        expect(written.transform).toBe('none');
        // Spaced as the text around it, not tracked as the caps are.
        expect(written.tracking).toBe(written.around);
        expect(written.tracking).not.toBe(plain.tracking);
        await expect(page.locator('.dk-eyebrow-as-written')).toHaveText('Version 2.4.0');
        expect({
            size: written.size,
            color: written.color,
            weight: written.weight,
            margin: written.margin,
        }).toEqual({ size: plain.size, color: plain.color, weight: plain.weight, margin: '0px' });
        // The heading after it stands the plain form's step from it.
        expect(written.step).toBe(plain.step);
        expect(written.step).toBeGreaterThan(0);
    }
);

test('keeps the copy button as wide as its longest word, whichever word shows', async ({
    page,
}) => {
    await open(page);
    const button = page.locator('.dk-copy');
    await expect(button).toHaveAccessibleName('Copy install command');
    const width = async () => Math.round((await button.boundingBox())?.width ?? 0);
    const resting = await width();
    await button.evaluate((element) => {
        const [copy, copied] = element.querySelectorAll('.dk-copy-words > span');
        copy?.setAttribute('aria-hidden', 'true');
        copied?.removeAttribute('aria-hidden');
    });
    expect(await width()).toBe(resting);
    await expect(button).toHaveAccessibleName('Copied install command');
});

test("rings focus and edges a pointer's button in the focus color a page sets", async ({
    page,
    browserName,
}) => {
    await open(page, { css: ':root { --dk-focus: rgb(0, 128, 128); }' });
    await page.keyboard.press(tabKey(browserName));
    const ring = await page.evaluate(() =>
        document.activeElement === null ? '' : getComputedStyle(document.activeElement).outlineColor
    );
    expect(ring).toBe('rgb(0, 128, 128)');
    await page.getByRole('button', { name: 'Filters' }).hover();
    await expect
        .poll(() =>
            page
                .getByRole('button', { name: 'Filters' })
                .evaluate((element) => getComputedStyle(element).borderTopColor)
        )
        .toBe('rgb(0, 128, 128)');
});

test("draws the switch's own ring, on the chosen word, in the focus color", async ({
    page,
    browserName,
}) => {
    await open(page, { css: ':root { --dk-focus: rgb(0, 128, 128); }' });
    await page.keyboard.press(tabKey(browserName));
    await expect(page.getByRole('radio', { name: 'Light' })).toBeFocused();
    const ring = await word(page, 'Light').evaluate((element) => {
        const style = getComputedStyle(element);
        return { color: style.outlineColor, style: style.outlineStyle };
    });
    expect(ring).toEqual({ color: 'rgb(0, 128, 128)', style: 'solid' });
});

test('rings in the accent a part of the page sets, where the page sets no focus color', async ({
    page,
    browserName,
}) => {
    await open(page, {
        css: 'main { --dk-accent: light-dark(rgb(0, 112, 64), rgb(0, 112, 64)); }',
    });
    await ringByKeyboard(page.getByRole('button', { name: 'Filters' }), browserName);
    expect(
        await page
            .getByRole('button', { name: 'Filters' })
            .evaluate((element) => getComputedStyle(element).outlineColor)
    ).toBe('rgb(0, 112, 64)');
});

for (const theme of ['light', 'dark'] as const) {
    test(`has no audit findings in the ${theme} theme`, { tag: '@no-webkit' }, async ({ page }) => {
        await open(page, { theme });
        await expectNoFindings(page);
    });
}

/**
 * A row of page numbers with the open one current, a pressed toggle, each form current, each kind
 * of current, a link drawn as a current button, and an accent button that is not current.
 */
const PAGES = `<main><h1>Pages</h1><div class="dk-actions">
<button type="button" class="dk-button" id="plain">1</button>
<button type="button" class="dk-button" id="current" aria-current="page">2</button>
<button type="button" class="dk-button" id="not-current" aria-current="false">3</button>
<button type="button" class="dk-button" id="empty-current" aria-current="">4</button>
<button type="button" class="dk-button" id="pressed" aria-pressed="true">Members only</button>
<button type="button" class="dk-button dk-button-text" id="text" aria-current="page">Page 2</button>
<button type="button" class="dk-button dk-button-text" id="text-plain">Page 3</button>
<button type="button" class="dk-button dk-button-accent" id="accent" aria-current="page">5</button>
<button type="button" class="dk-button" id="off" aria-current="page" aria-disabled="true">6</button>
<button type="button" class="dk-button" id="step" aria-current="step">Step 2</button>
<button type="button" class="dk-button" id="true-current" aria-current="true">7</button>
<a class="dk-button" id="link" href="#page-8" aria-current="page">8</a>
<button type="button" class="dk-button" id="date" aria-current="date">Today</button>
<button type="button" class="dk-button" id="location" aria-current="location">Here</button>
<button type="button" class="dk-button dk-button-accent" id="accent-plain">Save</button>
</div></main>`;

/** A button's ground, words, weight, height and edges as drawn. */
const buttonLook = (button: Locator) =>
    button.evaluate((element) => {
        const drawn = getComputedStyle(element);
        return {
            ground: drawn.backgroundColor,
            color: drawn.color,
            weight: drawn.fontWeight,
            height: element.getBoundingClientRect().height,
            top: `${drawn.borderTopWidth} ${drawn.borderTopColor}`,
            side: `${drawn.borderLeftWidth} ${drawn.borderLeftColor}`,
            foot: `${drawn.borderBottomWidth} ${drawn.borderBottomColor}`,
            shadow: drawn.boxShadow,
            underline: drawn.textDecorationLine,
        };
    });

test('draws a current button as a place, on the highlight over an accent line at its foot, in both themes and forced colors', async ({
    page,
}) => {
    for (const theme of ['light', 'dark'] as const) {
        for (const forced of [false, true]) {
            await forceColors(page, forced);
            await writePage(page, { theme, title: 'Pages', body: PAGES });
            const at = `${theme} theme${forced ? ', forced colors' : ''}`;
            const colors = await tabColors(page);
            const plain = await buttonLook(page.locator('#plain'));
            const current = await buttonLook(page.locator('#current'));
            expect(await buttonLook(page.locator('#not-current')), at).toEqual(plain);
            expect(await buttonLook(page.locator('#empty-current')), at).toEqual(plain);
            expect(current.height, at).toBe(plain.height);
            expect(current.weight, at).toBe('600');
            expect(current, at).toMatchObject(
                forced
                    ? {
                          ground: colors.selection,
                          color: colors.selectionText,
                          side: `1px ${colors.selection}`,
                          foot: `2px ${colors.selectionText}`,
                      }
                    : {
                          ground: await colorOf(page, 'var(--dk-highlight)'),
                          color: colors.text,
                          side: `1px ${await colorOf(page, 'var(--dk-control)')}`,
                          foot: `2px ${colors.accent}`,
                      }
            );
        }
    }
});

test('tells a current button from a pressed one by its foot line and its weight, in both themes and forced colors', async ({
    page,
}) => {
    for (const theme of ['light', 'dark'] as const) {
        for (const forced of [false, true]) {
            await forceColors(page, forced);
            await writePage(page, { theme, title: 'Pages', body: PAGES });
            const at = `${theme} theme${forced ? ', forced colors' : ''}`;
            const current = await buttonLook(page.locator('#current'));
            const pressed = await buttonLook(page.locator('#pressed'));
            const color = (edge: string) => edge.replace(/^\S+ /, '');
            expect(color(current.foot), at).not.toBe(color(current.top));
            expect(color(pressed.foot), at).toBe(color(pressed.top));
            expect(current.foot, at).not.toBe(pressed.foot);
            expect([current.weight, pressed.weight], at).toEqual(['600', '400']);
        }
    }
});

test("keeps a current text button a link in the text color, a current accent button off its fill, and an off one's line in the line color", async ({
    page,
}) => {
    for (const theme of ['light', 'dark'] as const) {
        await writePage(page, { theme, title: 'Pages', body: PAGES });
        const text = await buttonLook(page.locator('#text'));
        const textPlain = await buttonLook(page.locator('#text-plain'));
        expect(text, theme).toMatchObject({
            ground: 'rgba(0, 0, 0, 0)',
            color: await colorOf(page, 'var(--dk-fg)'),
            weight: '600',
            underline: 'underline',
        });
        // A zero-width edge takes the text color, so the text form's foot is held by its width.
        expect(text.foot.split(' ')[0], theme).toBe(textPlain.foot.split(' ')[0]);
        expect(await buttonLook(page.locator('#accent')), theme).toEqual(
            await buttonLook(page.locator('#current'))
        );
        expect((await buttonLook(page.locator('#off'))).foot, theme).toBe(
            `2px ${await colorOf(page, 'var(--dk-line)')}`
        );
    }
});

/** A frame at sixty a second, the steps a fade is read at. */
const FRAME = 1000 / 60;

/**
 * A button's words, its own ground and the ground they make with what is under it, in every frame
 * as the attribute named is set or taken away: each fade the change starts is held and set to each frame in turn, so a slow runner reads
 * the same frames as a fast one, and where nothing fades the one look it lands on is read.
 */
const framesAsItTurns = async (
    button: Locator,
    name: (typeof ACCENT_STATES)[number],
    set: boolean
): Promise<{ readonly color: string; readonly own: string; readonly ground: string }[]> => {
    const end = await button.evaluate(
        (element, [attribute, setting]) => {
            if (setting) element.setAttribute(attribute, attribute === 'disabled' ? '' : 'true');
            else element.removeAttribute(attribute);
            const fades = element.getAnimations();
            for (const fade of fades) fade.pause();
            return Math.max(
                0,
                ...fades.map((fade) => Number(fade.effect?.getComputedTiming().endTime))
            );
        },
        [name, set] as const
    );
    const frames: { color: string; own: string; ground: string }[] = [];
    for (let at = 0; ; at += FRAME) {
        const time = Math.min(at, end);
        await button.evaluate((element, now) => {
            for (const fade of element.getAnimations()) fade.currentTime = now;
        }, time);
        const drawn = await style(button, 'color', 'background-color');
        frames.push({
            color: drawn['color'] ?? '',
            own: drawn['background-color'] ?? '',
            ground: await groundOf(button),
        });
        if (time >= end) break;
    }
    await button.evaluate((element) => {
        for (const fade of element.getAnimations()) fade.finish();
    });
    return frames;
};

/** The states an accent button can turn into and out of, each drawn on a ground of its own. */
const ACCENT_STATES = [
    'disabled',
    'aria-disabled',
    'aria-pressed',
    'aria-expanded',
    'aria-current',
] as const;

for (const theme of ['light', 'dark'] as const)
    test(`keeps an accent button's words at 4.5 to 1 in every frame as it turns off and on, pressed, open and current, in the ${theme} theme and forced colors`, async ({
        page,
    }) => {
        await writePage(page, {
            theme,
            title: 'Race',
            body: '<main class="dk-page"><h1>Race</h1><button type="button" class="dk-button dk-button-accent"><span class="dk-button-label">Next step</span></button></main>',
        });
        const button = page.locator('.dk-button');
        for (const forced of [false, true]) {
            await forceColors(page, forced);
            // The system's selection pair, and its ratio with its ground laid over the system's own.
            const selection = { color: '', own: '', ratio: 4.5 };
            if (forced) {
                const [text, highlight, canvas] = await Promise.all(
                    ['HighlightText', 'Highlight', 'Canvas'].map((name) => colorOf(page, name))
                );
                const [red, green, blue, alpha] = channels(highlight ?? '');
                const under = channels(canvas ?? '');
                const ground = `rgb(${[red, green, blue]
                    .map((part, at) =>
                        String(Math.round(part * alpha + (under[at] ?? 0) * (1 - alpha)))
                    )
                    .join(', ')})`;
                selection.color = text ?? '';
                selection.own = highlight ?? '';
                selection.ratio = Math.min(4.5, contrast(selection.color, ground));
            }
            // In forced colors an off button's words take the system's gray, a color the system
            // picks and not the palette, so there only the states with a ground of the sheet's own
            // are read.
            for (const name of ACCENT_STATES.filter(
                (state) => !forced || !state.endsWith('disabled')
            ))
                for (const set of [true, false]) {
                    const frames = await framesAsItTurns(button, name, set);
                    const ratios = frames.map(({ color, ground }) => contrast(color, ground));
                    const told = `${forced ? 'forced colors, ' : ''}${name} ${set ? 'set' : 'taken away'}, frames ${ratios.map((ratio) => ratio.toFixed(2)).join(' ')}`;
                    // In forced colors a pressed, open or current button draws the system's
                    // selection pair, whose contrast the system sets and not the sheet, so every
                    // frame is held to that pair, the button's own ground compared before it is laid
                    // over a page's, and to the pair's ratio where it is under 4.5.
                    const selected = forced && set;
                    if (selected)
                        expect.soft(frames, told).toEqual(
                            frames.map(({ ground }) => ({
                                color: selection.color,
                                own: selection.own,
                                ground,
                            }))
                        );
                    // Soft, so a failure names every change that fails, not only the first.
                    expect
                        .soft(Math.min(...ratios), told)
                        .toBeGreaterThanOrEqual(selected ? selection.ratio : 4.5);
                }
        }
    });

test("keeps a plain button's fade of its edge under a pointer and of its edge and ground as it is pressed", async ({
    page,
}) => {
    const body =
        '<main class="dk-page"><h1>Filters</h1><button type="button" class="dk-button"><span class="dk-button-label">Filters</span></button></main>';
    await writePage(page, { title: 'Filters', body });
    const button = page.locator('.dk-button');
    expect(await style(button, 'transition-property', 'transition-duration')).toEqual({
        'transition-property': 'border-color, background-color',
        'transition-duration': '0.15s, 0.15s',
    });
    // A long fade, so each is still running when it is read on a slow runner.
    await writePage(page, { title: 'Filters', body, css: ':root { --dk-duration-short: 60s; }' });
    // An engine fades each side's edge on its own, so the sides are read as the one edge.
    const fading = () =>
        button.evaluate((element) =>
            [
                ...new Set(
                    element
                        .getAnimations()
                        .map((fade) => (fade as CSSTransition).transitionProperty)
                        .map((name) => (name.startsWith('border-') ? 'border-color' : name))
                ),
            ].sort()
        );
    await button.hover();
    expect(await fading()).toEqual(['border-color']);
    await page.mouse.move(0, 0);
    await button.evaluate((element) => {
        for (const fade of element.getAnimations()) fade.finish();
        element.setAttribute('aria-pressed', 'true');
    });
    expect(await fading()).toEqual(['background-color', 'border-color']);
});

test('shows the arrow on a button for the current page or step and the hand on any other, and keeps each in the tab order', async ({
    page,
    browserName,
}) => {
    await writePage(page, { title: 'Pages', body: PAGES });
    const cursors = await page.evaluate(() =>
        Object.fromEntries(
            [...document.querySelectorAll('.dk-button')].map((button) => [
                button.id,
                getComputedStyle(button).cursor,
            ])
        )
    );
    expect(cursors).toEqual({
        plain: 'pointer',
        current: 'default',
        'not-current': 'pointer',
        'empty-current': 'pointer',
        pressed: 'pointer',
        text: 'default',
        'text-plain': 'pointer',
        accent: 'default',
        off: 'default',
        step: 'default',
        'true-current': 'pointer',
        link: 'default',
        date: 'pointer',
        location: 'pointer',
        'accent-plain': 'pointer',
    });
    // Each button is reached by Tab in turn, the current ones and the off one included.
    const reached: string[] = [];
    while (reached.length < Object.keys(cursors).length) {
        await page.keyboard.press(tabKey(browserName));
        reached.push(await page.evaluate(() => document.activeElement?.id ?? ''));
    }
    expect(reached).toEqual(Object.keys(cursors));
});

test('drops the cues of a press on a button for the current page or step, and keeps them on any other', async ({
    page,
}) => {
    await writePage(page, {
        title: 'Pages',
        css: ':root { --dk-button-press: 0 2px; --dk-button-shadow: 0 2px 0 rgb(0, 0, 0); }',
        body: PAGES,
    });
    const held: Record<string, string> = {};
    for (const id of [
        'plain',
        'current',
        'step',
        'accent',
        'link',
        'date',
        'location',
        'true-current',
    ]) {
        await page.locator(`#${id}`).hover();
        await page.mouse.down();
        const { translate = '', 'box-shadow': shadow = '' } = await style(
            page.locator(`#${id}`),
            'translate',
            'box-shadow'
        );
        held[id] = `${translate}, ${shadow === 'none' ? 'no shadow' : 'shadow'}`;
        await page.mouse.up();
    }
    // Held, a button moves onto where its shadow was, and a current page or step stays put on it.
    expect(held).toEqual({
        plain: '0px 2px, no shadow',
        current: 'none, shadow',
        step: 'none, shadow',
        accent: 'none, shadow',
        link: 'none, shadow',
        date: '0px 2px, no shadow',
        location: '0px 2px, no shadow',
        'true-current': '0px 2px, no shadow',
    });
    // Under a pointer, an accent button underlines its words, and a current one does not.
    const underline: Record<string, string> = {};
    for (const id of ['accent-plain', 'accent']) {
        await page.locator(`#${id}`).hover();
        underline[id] =
            (await style(page.locator(`#${id}`), 'text-decoration-line'))['text-decoration-line'] ??
            '';
    }
    expect(underline).toEqual({ 'accent-plain': 'underline', accent: 'none' });
});

/** Each kind of chosen thing the kit draws in the selection's colors, beside one at rest. */
const CHOSEN = `<main><h1>Chosen</h1>
<ul class="dk-pills" role="list"><li><a class="dk-pill" href="#home" aria-current="page" id="pill">Home</a></li><li><a class="dk-pill" href="#about">About</a></li></ul>
<div class="dk-tabs" role="tablist" aria-label="Code"><button type="button" class="dk-tab" role="tab" aria-selected="true" id="tab">Markup</button><button type="button" class="dk-tab" role="tab" aria-selected="false">React</button></div>
<ul class="dk-tabs" role="list"><li><a class="dk-tab" href="#all" aria-current="page" id="tab-link">All</a></li></ul>
<div class="dk-tabs"><button type="button" class="dk-tab" aria-pressed="true" id="tab-toggle">Open</button></div>
<p><button type="button" class="dk-button" aria-pressed="true" id="toggle">Members only</button> <button type="button" class="dk-button" aria-expanded="true" id="open">Filters</button> <button type="button" class="dk-button" aria-current="page" id="current">Page 2</button></p>
<div class="dk-theme-switch" role="radiogroup" aria-label="Theme"><label class="dk-theme-switch-choice"><input type="radio" name="theme" checked><span id="theme">System</span></label><label class="dk-theme-switch-choice"><input type="radio" name="theme"><span>Light</span></label></div>
<div class="dk-button-grid"><button type="button" class="dk-button" aria-pressed="true" id="cell">Bid 3</button><button type="button" class="dk-button" aria-pressed="false">Bid 4</button></div>
<nav class="dk-tabbar" aria-label="Sections"><ul><li><a href="#play" aria-current="page" id="bar">Play</a></li><li><a href="#history">History</a></li></ul></nav></main>`;

/**
 * The theme switch in a demo's strip, which collapses to its name and one button on a screen under
 * 20rem wide, the width it is written at, with its list open, where the button is drawn as the
 * chosen word is.
 */
const COLLAPSED = {
    width: 300,
    body: `<main><h1>Chosen</h1><div class="dk-strip"><section class="dk-strip-tools" aria-label="Theme">${opened(shown(drawn(themeSwitch)))}</section></div></main>`,
};

test(
    "draws every chosen thing's words in forced colors, on the system's selection",
    { tag: '@no-webkit' },
    async ({ page }) => {
        // Forced before the page is written, so no ground is still easing from the author's color.
        await forceColors(page);
        for (const [written, ids] of [
            [
                { body: CHOSEN },
                [
                    'pill',
                    'tab',
                    'tab-link',
                    'tab-toggle',
                    'toggle',
                    'open',
                    'current',
                    'theme',
                    'cell',
                    'bar',
                ],
            ],
            [COLLAPSED, ['theme-button']],
        ] as const) {
            await writePage(page, { title: 'Chosen', ...written });
            const selection = await colorOf(page, 'Highlight');
            // On the selection, its words show as the selection's text where a backplate would
            // paint them over.
            for (const id of ids) {
                const chosen = page.locator(`#${id}`);
                await expect(chosen, id).toBeVisible();
                expect((await style(chosen, 'background-color'))['background-color'], id).toBe(
                    selection
                );
                expect(await backplateUnderWords(chosen), id).toBeLessThan(0.8);
            }
        }
    }
);

test(
    "underlines a pill, a tab and a removable chip's words under a press in forced colors, where their color is replaced",
    { tag: '@no-webkit' },
    async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'only Chromium draws forced colors here');
        await writePage(page, {
            title: 'Pressed',
            body:
                '<main><nav aria-label="Site"><ul class="dk-pills" role="list"><li><a class="dk-pill" href="#about" id="pill">About</a></li></ul></nav>' +
                '<nav aria-label="Categories"><ul class="dk-tabs" role="list"><li><a class="dk-tab" href="#books" id="tab">Books</a></li></ul></nav>' +
                `${drawn(removableChips)}</main>`,
        });
        await forceColors(page);
        // A chip's words are underlined in their label, so the label is read where it is pressed.
        for (const [selector, words] of [
            ['#pill', '#pill'],
            ['#tab', '#tab'],
            ['button.dk-pill >> nth=0', 'button.dk-pill >> nth=0 >> .dk-pill-label'],
        ] as const) {
            const target = page.locator(selector);
            const underlined = page.locator(words);
            expect(
                (await style(underlined, 'text-decoration-line'))['text-decoration-line'],
                selector
            ).toBe('none');
            const drawn = await target.boundingBox();
            if (!drawn) throw new Error(`${selector} is not drawn`);
            await page.mouse.move(drawn.x + 4, drawn.y + drawn.height / 2);
            await page.mouse.down();
            expect(
                (await style(underlined, 'text-decoration-line'))['text-decoration-line'],
                selector
            ).toBe('underline');
            await page.mouse.up();
            await page.mouse.move(0, 0);
        }
    }
);

/** The removable chips as the reference prints them, under the heading focus falls back to. */
const openChips = async (
    page: Page,
    { width = 1280, theme = 'light' }: { width?: number; theme?: 'light' | 'dark' } = {},
    around = (chips: string) =>
        `<main><h1 id="results-heading" tabindex="-1">Results</h1>${chips}</main>`
) => {
    await writePage(page, { width, theme, title: 'Results', body: around(drawn(removableChips)) });
};

const firstChip = (page: Page) => page.locator('button.dk-pill').first();

test('names a removable chip by its hidden words and its label, with the space between them', async ({
    page,
}) => {
    await openChips(page);
    const chips = page.locator('button.dk-pill');
    await expect(chips.nth(0)).toHaveAccessibleName('Remove brand Acme');
    await expect(chips.nth(1)).toHaveAccessibleName('Remove price Under $50');
});

test(
    'draws a removable chip on the highlight with an accent edge and a muted ×, in both themes',
    { tag: '@no-webkit' },
    async ({ page }) => {
        for (const theme of ['light', 'dark'] as const) {
            await openChips(page, { theme });
            const chip = await style(
                firstChip(page),
                'border-top-color',
                'border-top-style',
                'background-color'
            );
            expect(chip['border-top-color'], theme).toBe(await colorOf(page, 'var(--dk-accent)'));
            expect(chip['border-top-style'], theme).toBe('solid');
            expect(chip['background-color'], theme).toBe(
                await colorOf(page, 'var(--dk-highlight)')
            );
            const mark = firstChip(page).locator('[aria-hidden]');
            expect((await style(mark, 'color'))['color'], theme).toBe(
                await colorOf(page, 'var(--dk-muted)')
            );
        }
    }
);

test(
    'stands a removable chip the field height on a wide screen and the target on a phone and in an app, level with Clear all',
    { tag: '@no-webkit' },
    async ({ page }) => {
        for (const [what, width, around, size] of [
            ['a wide screen', 1280, undefined, 'var(--dk-field-height)'],
            ['a phone', 360, undefined, 'var(--dk-target)'],
            [
                'an app on a wide screen',
                1280,
                (chips: string) =>
                    `<div class="dk-app"><main class="dk-app-body">${chips}</main></div>`,
                'var(--dk-target)',
            ],
        ] as const) {
            await openChips(page, { width }, around);
            const least = await lengthOf(page, size);
            const clear = await box(page.getByRole('button', { name: 'Clear all' }), 'Clear all');
            for (const chip of await page.locator('button.dk-pill').all()) {
                const drawn = await box(chip, 'the chip');
                expect(drawn.height, what).toBeGreaterThanOrEqual(least - 0.05);
                expect(drawn.width, what).toBeGreaterThanOrEqual(24);
                expect(drawn.y, what).toBeCloseTo(clear.y, 1);
                expect(drawn.y + drawn.height, what).toBeCloseTo(clear.y + clear.height, 1);
            }
        }
    }
);

/** Whether a chip's words and its × are underlined. */
const chipLines = async (chip: Locator) => ({
    label: (await style(chip.locator('.dk-pill-label'), 'text-decoration-line'))[
        'text-decoration-line'
    ],
    mark: (await style(chip.locator('[aria-hidden]'), 'text-decoration-line'))[
        'text-decoration-line'
    ],
});

test(
    "underlines a removable chip's words, not its ×, under a pointer",
    { tag: '@no-webkit' },
    async ({ page }) => {
        await openChips(page);
        const chip = firstChip(page);
        expect(await chipLines(chip)).toEqual({ label: 'none', mark: 'none' });
        await chip.hover();
        expect(await chipLines(chip)).toEqual({ label: 'underline', mark: 'none' });
    }
);

thumbTest(
    "underlines a removable chip's words, not its ×, under a pressing thumb, where nothing hovers",
    async ({ thumb }) => {
        const page = await thumb();
        await openChips(page, { width: 390 });
        const chip = firstChip(page);
        const drawn = await box(chip, 'the chip');
        await page.mouse.move(drawn.x + drawn.width / 2, drawn.y + drawn.height / 2);
        expect(await chipLines(chip), 'touched, not pressed').toEqual({
            label: 'none',
            mark: 'none',
        });
        await page.mouse.down();
        expect(await chipLines(chip), 'pressed').toEqual({ label: 'underline', mark: 'none' });
        await page.mouse.up();
    }
);

test(
    'rings a removable chip by the keyboard, keeps its edge in forced colors, and names it by its action with no ×',
    { tag: '@no-webkit' },
    async ({ page, browserName }) => {
        await openChips(page);
        await ringByKeyboard(firstChip(page), browserName);
        expect((await style(firstChip(page), 'outline-style'))['outline-style']).not.toBe('none');
        expect(await page.getByRole('list', { name: 'Filters on' }).ariaSnapshot()).toBe(
            [
                '- list "Filters on":',
                '  - listitem:',
                '    - button "Remove brand Acme"',
                '  - listitem:',
                '    - button "Remove price Under $50"',
                '  - listitem:',
                '    - button "Clear all"',
            ].join('\n')
        );
        if (browserName !== 'chromium') return;
        await forceColors(page);
        const edge = await style(firstChip(page), 'border-top-style', 'border-top-width');
        expect(edge['border-top-style']).toBe('solid');
        expect(pixels(edge['border-top-width'])).toBeGreaterThanOrEqual(1);
    }
);

thumbTest(
    "changes a resting pill, a resting tab and the site's brand under a pressing thumb, where nothing hovers",
    async ({ thumb }) => {
        const page = await thumb();
        await writePage(page, {
            width: 390,
            title: 'Pressed',
            body:
                '<header class="dk-site-header"><a class="dk-site-brand" href="#home">Scorekeeper</a>' +
                '<nav aria-label="Site"><ul class="dk-pills" role="list"><li><a class="dk-pill" href="#home" aria-current="page">Home</a></li><li><a class="dk-pill" href="#about" id="resting-pill">About</a></li></ul></nav></header>' +
                '<main><nav aria-label="Categories"><ul class="dk-tabs" role="list"><li><a class="dk-tab" href="#all" aria-current="page">All</a></li><li><a class="dk-tab" href="#books" id="resting-tab">Books</a></li></ul></nav></main>',
        });
        expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
        expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(false);
        const text = await colorOf(page, 'var(--dk-fg)');
        for (const [selector, property, pressed] of [
            ['#resting-pill', 'color', text],
            ['#resting-tab', 'color', text],
            ['.dk-site-brand', 'text-decoration-line', 'underline'],
        ] as const) {
            const target = page.locator(selector);
            const resting = (await style(target, property))[property];
            expect(resting, selector).not.toBe(pressed);
            const drawn = await target.boundingBox();
            if (!drawn) throw new Error(`${selector} is not drawn`);
            await page.mouse.move(drawn.x + 4, drawn.y + drawn.height / 2);
            await page.mouse.down();
            // A pill and a tab ease to the text color, so the pressed color is waited for.
            await expect
                .poll(async () => (await style(target, property))[property], { message: selector })
                .toBe(pressed);
            await page.mouse.up();
            await page.mouse.move(0, 0);
        }
    }
);

test(
    "rings every chosen thing in the system's text in forced colors, the theme word too",
    { tag: '@no-webkit' },
    async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'only Chromium draws forced colors here');
        await forceColors(page);
        // Each chosen thing, the element focus lands on, the one its ring is drawn on, and the ring's
        // color: the system's text, or the selection's text on the tab bar's current place, whose ring
        // is drawn inside it on the selection.
        for (const [written, rings] of [
            [
                { body: CHOSEN },
                [
                    ['#pill', '#pill', 'CanvasText'],
                    ['#toggle', '#toggle', 'CanvasText'],
                    ['#open', '#open', 'CanvasText'],
                    ['#current', '#current', 'CanvasText'],
                    ['#cell', '#cell', 'CanvasText'],
                    ['#tab', '#tab', 'CanvasText'],
                    ['#tab-toggle', '#tab-toggle', 'CanvasText'],
                    ['#tab-link', '#tab-link', 'CanvasText'],
                    ['.dk-theme-switch input:checked', '#theme', 'CanvasText'],
                    ['#bar', '#bar', 'HighlightText'],
                ],
            ],
            [COLLAPSED, [['#theme-button', '#theme-button', 'CanvasText']]],
        ] as const) {
            await writePage(page, { title: 'Chosen', ...written });
            for (const [focused, ringed, color] of rings) {
                await ringByKeyboard(page.locator(focused), browserName);
                expect(
                    (await style(page.locator(ringed), 'outline-color'))['outline-color'],
                    ringed
                ).toBe(await colorOf(page, color));
            }
        }
    }
);

/**
 * A text button and a small text button under a list, in a grid column and in a flex column, and
 * a text button, a small one of one letter and a quiet Close written small in a row of buttons
 * after a plain one, where nothing stretches them, and a small one of one letter in a button grid,
 * in the writing direction given. The columns are the page's
 * own layout, set in pixels so twice the text size wraps words inside them.
 */
const underAList = (dir: 'ltr' | 'rtl') => `<main dir="${dir}"><h1>Filters</h1>
<div class="grid" id="grid"><ul><li>Red</li><li>Blue</li></ul><button type="button" class="dk-button dk-button-text" id="grid-text">Show all the colors</button><button type="button" class="dk-button dk-button-text dk-button-small" id="grid-small">Show more</button></div>
<div class="column" id="column"><ul><li>Small</li><li>Large</li></ul><button type="button" class="dk-button dk-button-text" id="column-text">Show all the sizes</button><button type="button" class="dk-button dk-button-text dk-button-small" id="column-small">S</button></div>
<div class="dk-actions" id="row"><button type="button" class="dk-button" id="row-first">Filters</button><button type="button" class="dk-button dk-button-text" id="row-text">Clear all</button><button type="button" class="dk-button dk-button-text dk-button-small" id="row-small">A</button><button type="button" class="dk-button dk-button-text dk-button-quiet dk-button-small" id="row-quiet" aria-label="Close">×</button></div>
<div class="dk-button-grid" id="cells"><button type="button" class="dk-button">1</button><button type="button" class="dk-button dk-button-text dk-button-small" id="cell-small">B</button></div>
</main>`;
const COLUMNS =
    '.grid { display: grid; width: 240px; } .column { display: flex; flex-direction: column; width: 240px; }';
const IN_COLUMNS = ['grid-text', 'grid-small', 'column-text', 'column-small'];

/** The one entry a test reads by its id, or a failure that names the id. */
const one = <T>(all: Record<string, T>, id: string): T => {
    const found = all[id];
    if (found === undefined) throw new Error(`no ${id} was drawn`);
    return found;
};

/**
 * Where each text button is drawn against its column: its box, the box of its words, its column's
 * edges, and its text size beside the kit's small size.
 */
const placedUnder = (page: Page) =>
    page.evaluate(() => {
        const probe = document.createElement('span');
        probe.style.fontSize = 'var(--dk-text-small)';
        document.body.append(probe);
        const small = getComputedStyle(probe).fontSize;
        probe.remove();
        return Object.fromEntries(
            [...document.querySelectorAll<HTMLElement>('.dk-button-text')].map((button) => {
                const box = button.getBoundingClientRect();
                const range = document.createRange();
                range.selectNodeContents(button);
                const words = range.getBoundingClientRect();
                const column = button.parentElement?.getBoundingClientRect() ?? box;
                return [
                    button.id,
                    {
                        box: {
                            left: box.left,
                            right: box.right,
                            width: box.width,
                            height: box.height,
                        },
                        words: { left: words.left, right: words.right, width: words.width },
                        column: { left: column.left, right: column.right },
                        size: getComputedStyle(button).fontSize,
                        small,
                    },
                ];
            })
        );
    });

test("stands a text button at its words' width at its column's start, a small one at the small size, in either direction", async ({
    page,
}) => {
    for (const dir of ['ltr', 'rtl'] as const) {
        await writePage(page, { title: 'Filters', css: COLUMNS, body: underAList(dir) });
        const placed = await placedUnder(page);
        for (const id of IN_COLUMNS) {
            const { box, words, column, size, small } = one(placed, id);
            const at = `${id}, ${dir}`;
            // As wide as its words, or the small button's least width, and no wider.
            expect(box.width, at).toBeCloseTo(
                id.endsWith('small') ? Math.max(words.width, 24) : words.width,
                0
            );
            // At its column's start, with its words at its own start.
            if (dir === 'ltr') {
                expect(box.left, at).toBeCloseTo(column.left, 0);
                expect(words.left, at).toBeCloseTo(box.left, 0);
            } else {
                expect(box.right, at).toBeCloseTo(column.right, 0);
                expect(words.right, at).toBeCloseTo(box.right, 0);
            }
            if (id.endsWith('small')) expect(size, at).toBe(small);
            else expect(size, at).toBe('16px');
        }
        // In a row of buttons it follows the plain one, a step on, as wide as its words.
        const first = await page.locator('#row-first').boundingBox();
        const row = one(placed, 'row-text');
        expect(row.box.width, dir).toBeCloseTo(row.words.width, 0);
        if (dir === 'ltr')
            expect(row.box.left - (first?.x ?? 0) - (first?.width ?? 0), dir).toBeCloseTo(8, 0);
        else expect((first?.x ?? 0) - row.box.right, dir).toBeCloseTo(8, 0);
    }
});

test('keeps a small text button of one letter at least 24 pixels each way, and every text button the target tall on a phone', async ({
    page,
}) => {
    for (const [width, body] of [
        [375, underAList('ltr')],
        [1280, `<div class="dk-app">${underAList('ltr')}</div>`],
    ] as const) {
        await writePage(page, { width, title: 'Filters', css: COLUMNS, body });
        const placed = await placedUnder(page);
        for (const id of ['column-small', 'row-small', 'cell-small'])
            expect(one(placed, id).box.width, `${id} at ${String(width)}px`).toBeGreaterThanOrEqual(
                24
            );
        for (const [id, { box }] of Object.entries(placed))
            expect(box.height, `${id} at ${String(width)}px`).toBeCloseTo(44, 0);
        // A quiet Close keeps its square, written small or not.
        const quiet = one(placed, 'row-quiet').box;
        expect(quiet.width, `row-quiet at ${String(width)}px`).toBeCloseTo(quiet.height, 0);
    }
});

test("wraps a text button's words inside its column at twice the text size, the small one's least width with them", async ({
    page,
    browserName,
}) => {
    await writePage(page, { title: 'Filters', css: COLUMNS, body: underAList('ltr') });
    const before = await placedUnder(page);
    await doubled(page, browserName);
    const after = await placedUnder(page);
    for (const id of ['grid-text', 'column-text']) {
        const { box, column } = one(after, id);
        expect(box.right, id).toBeLessThanOrEqual(column.right + 1);
        expect(box.height, id).toBeGreaterThan(one(before, id).box.height);
    }
    expect(one(after, 'column-small').box.width).toBeGreaterThanOrEqual(48);
    expect(await cutOff(page, '.dk-button-text')).toEqual([]);
});

test('centers the × of a quiet Close written small, in either direction', async ({ page }) => {
    for (const dir of ['ltr', 'rtl'] as const) {
        await writePage(page, { title: 'Filters', css: COLUMNS, body: underAList(dir) });
        const { box, words } = one(await placedUnder(page), 'row-quiet');
        expect((words.left + words.right) / 2, dir).toBeCloseTo((box.left + box.right) / 2, 0);
    }
});

test("keeps every text button's words inside it and its column under the wider spacing a visitor may set", async ({
    page,
}) => {
    for (const dir of ['ltr', 'rtl'] as const) {
        await writePage(page, {
            title: 'Filters',
            css: `${COLUMNS} ${SPACED}`,
            body: underAList(dir),
        });
        expect(await cutOff(page, '.dk-button-text'), dir).toEqual([]);
        const placed = await placedUnder(page);
        for (const id of IN_COLUMNS) {
            const { box, column } = one(placed, id);
            expect(box.left, `${id}, ${dir}`).toBeGreaterThanOrEqual(column.left - 1);
            expect(box.right, `${id}, ${dir}`).toBeLessThanOrEqual(column.right + 1);
        }
    }
});

/*
 * A disclosure's summary, by the base sheet alone: at least the target tall in a content page, a
 * panel and a callout's body, with no marker, holding a heading drawn inline, wrapping onto two
 * lines and right to left, and the target wide where a parent shrinks it, at the usual size and at
 * twice it, opened and closed by a click, by Enter and by Space, with the browser's marker kept and
 * the focus ring shown by the keyboard in either theme. A heading of any level in a summary draws at
 * the summary's own size, under a panel's title and no larger than an explainer panel's.
 */
const disclosure = (id: string, words: string, attributes = '') =>
    `<details${attributes}><summary id="${id}">${words}</summary><p>The file has no column named Price.</p></details>`;
const SUMMARIES =
    // A button first, so the keyboard reaches the first summary from something before it.
    '<main class="dk-page"><h1>Imports</h1><button type="button" class="dk-button">Load</button>' +
    disclosure('in-page', 'What the store returned') +
    disclosure('no-marker', 'Without a marker') +
    disclosure('heading', '<h3>What the store returned</h3>') +
    disclosure(
        'wrapping',
        'What the store returned when the file was read, with every column it could not match'
    ) +
    `<div dir="rtl">${disclosure('rtl', 'What the store returned')}</div>` +
    `<div class="shrink">${disclosure('short', 'Log')}</div>` +
    `<div class="dk-panel">${disclosure('in-panel', 'What the store returned')}</div>` +
    '<div class="dk-callout dk-callout-danger"><div class="dk-callout-body">' +
    '<p class="dk-callout-title">The products could not be loaded</p>' +
    `${disclosure('in-callout', 'What the store returned')}</div></div></main>`;
// The page's own rules: no marker, a parent that shrinks to its words, and the page's width.
const SUMMARY_CSS =
    '#no-marker { list-style: none; } #no-marker::-webkit-details-marker { display: none; } ' +
    '.shrink { display: inline-flex; } .dk-page { inline-size: 320px; }';
const SUMMARY_IDS = [
    'in-page',
    'no-marker',
    'heading',
    'wrapping',
    'rtl',
    'short',
    'in-panel',
    'in-callout',
];

test('stands every summary at least the target tall and a short one the target wide, at the usual size and at twice it', async ({
    page,
    browserName,
}) => {
    await writePage(page, { title: 'Imports', css: SUMMARY_CSS, body: SUMMARIES });
    for (const scale of [1, 2]) {
        if (scale === 2) await doubled(page, browserName);
        const target = await page.evaluate(() => {
            const probe = document.createElement('div');
            probe.style.height = 'var(--dk-target)';
            document.body.append(probe);
            const drawn = probe.getBoundingClientRect().height;
            probe.remove();
            return drawn;
        });
        expect(target, `the target at text ${String(scale)}`).toBeCloseTo(44 * scale, 0);
        for (const id of SUMMARY_IDS) {
            const drawn = await box(page.locator(`#${id}`));
            expect(drawn.height, `${id} at text ${String(scale)}`).toBeGreaterThanOrEqual(
                target - 0.5
            );
        }
        // A summary of one short word, in a parent that shrinks it to its words, still stands the
        // target wide.
        expect(
            (await box(page.locator('#short'))).width,
            `a short summary wide at text ${String(scale)}`
        ).toBeGreaterThanOrEqual(target - 0.5);
        // A heading in a summary is drawn on the marker's line, by the kit alone.
        expect(await style(page.locator('#heading h3'), 'display')).toEqual({ display: 'inline' });
        // Words that wrap stand taller than one line at the target.
        expect((await box(page.locator('#wrapping'))).height).toBeGreaterThan(target + 8);
    }
});

// A summary holding a heading on a page, in a panel and in an explainer's panel, each beside its
// panel's title.
const leveled = (level: string) =>
    `<main class="dk-page"><h1>Imports</h1>${disclosure('page', `<${level}>What the store returned</${level}>`)}` +
    '<div class="dk-panel"><h2 class="dk-panel-title" id="page-title">Live store</h2>' +
    `${disclosure('panel', `<${level}>What the store returned</${level}>`)}</div></main>` +
    '<article class="dk-explainer"><section><h2>How the store works</h2>' +
    '<div class="dk-panel"><h3 class="dk-panel-title" id="explainer-title">How it was read</h3>' +
    `${disclosure('explainer', `<${level}>What the store returned</${level}>`)}</div></section></article>`;

for (const level of ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'])
    test(`draws an ${level} in a summary at the summary's size, under a panel's title and no larger than an explainer panel's, at the usual size and at twice it`, async ({
        page,
        browserName,
    }) => {
        await writePage(page, { title: 'Imports', body: leveled(level) });
        const size = async (selector: string) =>
            pixels((await style(page.locator(selector), 'font-size'))['font-size']);
        for (const scale of [1, 2]) {
            if (scale === 2) await doubled(page, browserName);
            const at = `at text ${String(scale)}`;
            const pageTitle = await size('#page-title');
            const explainerTitle = await size('#explainer-title');
            for (const id of ['page', 'panel', 'explainer']) {
                const heading = await size(`#${id} > ${level}`);
                expect(heading, `${id} ${at}`).toBe(await size(`#${id}`));
                expect(heading, `${id} ${at}`).toBeLessThanOrEqual(explainerTitle);
                if (id !== 'explainer') expect(heading, `${id} ${at}`).toBeLessThan(pageTitle);
            }
        }
    });

for (const theme of ['light', 'dark'] as const)
    test(`opens and closes a summary by a click, by Enter and by Space, its marker kept and its ring by the keyboard, in the ${theme} theme`, async ({
        page,
        browserName,
    }) => {
        await writePage(page, { title: 'Imports', theme, css: SUMMARY_CSS, body: SUMMARIES });
        for (const id of ['in-page', 'heading', 'in-callout']) {
            const summary = page.locator(`#${id}`);
            const details = page.locator(`details:has(> #${id})`);
            // The browser's own marker, which every engine draws as a list item's, turned as it opens.
            const marker = () => style(summary, 'display', 'list-style-type');
            expect(await marker(), id).toEqual({
                display: 'list-item',
                'list-style-type': 'disclosure-closed',
            });
            await summary.click();
            await expect(details, id).toHaveAttribute('open', '');
            expect((await marker())['list-style-type'], id).toBe('disclosure-open');
            await summary.click();
            await expect(details, id).not.toHaveAttribute('open');
            await ringByKeyboard(summary, browserName);
            expect(await summary.evaluate((element) => element.matches(':focus-visible')), id).toBe(
                true
            );
            const ring = await style(summary, 'outline-style', 'outline-width');
            expect(ring['outline-style'], id).toBe('solid');
            expect(pixels(ring['outline-width']), id).toBeGreaterThan(0);
            await page.keyboard.press('Enter');
            await expect(details, id).toHaveAttribute('open', '');
            await page.keyboard.press('Enter');
            await expect(details, id).not.toHaveAttribute('open');
            await page.keyboard.press('Space');
            await expect(details, id).toHaveAttribute('open', '');
            await page.keyboard.press('Space');
            await expect(details, id).not.toHaveAttribute('open');
        }
    });

/*
 * A room copy, a part's copy held unseen in its place until the part comes: in a page's own row
 * that wraps, its pieces wrap as the part's do, with nothing of it seen, reached by Tab or read,
 * whatever the page's own rules show, the class alone holding that without `inert` and
 * `aria-hidden`. Without script it takes no room, and written as one of a stack's pieces it stands
 * one flow step short of the part, the limit the reference writes.
 */
const ROWS = '.row { display: flex; flex-wrap: wrap; gap: 8px; inline-size: 300px; }';
/** A field and two buttons, as the part and as its copy draw them. */
const PART =
    '<input class="dk-input" aria-label="Search" /><button type="button" class="dk-button">Search</button>' +
    '<button type="button" class="dk-button">Clear filters</button>';
const COPY =
    '<input class="dk-input" /><button type="button" class="dk-button">Search</button>' +
    '<button type="button" class="dk-button">Clear filters</button>';
/** A row with a link and a copy of the part, then a row with the link and the part itself. */
const roomRows = (attributes: string) =>
    `<main><div class="row" id="waiting"><a href="#a">Basket</a>` +
    `<div class="dk-room-copy"${attributes}>${COPY}</div></div>` +
    `<div class="row" id="arrived"><a href="#b">Basket</a>${PART}</div></main>`;

for (const [written, attributes] of [
    ['with inert and aria-hidden', ' aria-hidden="true" inert'],
    ['by the class alone', ''],
] as const) {
    test(`holds a part's room unseen and out of reach in a room copy, ${written}`, async ({
        page,
        browserName,
    }) => {
        for (const css of ['', '.dk-button { visibility: visible; } div { display: block; }']) {
            const where = `${written} ${css}`;
            await writePage(page, {
                title: 'Room',
                css: `${ROWS} ${css}`,
                body: roomRows(attributes),
            });
            const waiting = page.locator('#waiting');
            // The copy's pieces wrap as the part's do, so the row stands as tall as the part's.
            expect(await height(waiting), where).toBe(await height(page.locator('#arrived')));
            expect(await height(waiting), where).toBeGreaterThan(44);
            const seen = await waiting
                .locator('.dk-room-copy, .dk-room-copy *')
                .evaluateAll(
                    (parts) =>
                        parts.filter((part) => getComputedStyle(part).visibility !== 'hidden')
                            .length
                );
            expect(seen, where).toBe(0);
            // Tab from the link passes the copy, and a screen reader finds only the link.
            await waiting.getByRole('link').focus();
            await page.keyboard.press(tabKey(browserName));
            expect(
                await page.evaluate(
                    () =>
                        document.getElementById('waiting')?.contains(document.activeElement) ?? true
                ),
                where
            ).toBe(false);
            expect(await waiting.ariaSnapshot(), where).toBe('- link "Basket":\n  - /url: "#a"');
        }
    });
}

test('lets a room copy take no room without script, since the part never comes', async ({
    browser,
}) => {
    const plain = await browser.newContext({ javaScriptEnabled: false });
    try {
        const page = await plain.newPage();
        await writePage(page, {
            title: 'Room',
            css: ROWS,
            body: `${roomRows(' aria-hidden="true" inert')}<div class="row" id="alone"><a href="#c">Basket</a></div>`,
        });
        await expect(page.locator('.dk-room-copy')).toHaveCSS('display', 'none');
        expect(await height(page.locator('#waiting'))).toBe(await height(page.locator('#alone')));
    } finally {
        await plain.close();
    }
});

test("stands one flow step short of the part where a room copy is written as one of a stack's pieces", async ({
    page,
}) => {
    await writePage(page, {
        title: 'Room',
        body:
            '<main class="dk-page"><div class="dk-stack" id="waiting"><p>Before</p>' +
            `<div class="dk-room-copy" aria-hidden="true" inert><div>${COPY}</div></div><p>After</p></div>` +
            `<div class="dk-stack" id="arrived"><p>Before</p><div>${PART}</div><p>After</p></div></main>`,
    });
    // The step the stack sets on the part's box, which the copy has none of, read against where
    // the paragraph after each stands in its stack.
    const step = await page
        .locator('#arrived > div')
        .evaluate((part) => parseFloat(getComputedStyle(part).marginBlockStart));
    expect(step).toBeGreaterThan(0);
    const after = (id: string) =>
        page
            .locator(`#${id} > p`)
            .last()
            .evaluate(
                (paragraph) =>
                    paragraph.getBoundingClientRect().top -
                    (paragraph.parentElement?.getBoundingClientRect().top ?? 0)
            );
    expect((await after('arrived')) - (await after('waiting'))).toBeCloseTo(step, 2);
});

/** The reference's badges, in a line of text and in a link tile, and one in a covered card. */
const BADGES =
    `<main class="dk-page"><h1>Mugs</h1>${renderToStaticMarkup(badge)}` +
    '<ul class="dk-rows dk-rows-tiles" role="list"><li><div class="dk-row dk-covered"><div class="dk-row-text">' +
    '<h2 class="dk-row-title"><a class="dk-cover" href="#fern">Fern mug</a></h2>' +
    '<span class="dk-badge">Top rated</span><p class="dk-row-detail">Holds 10 ounces</p></div></div></li></ul></main>';

for (const theme of ['light', 'dark'] as const)
    test(`fills a badge with the text's color, its words at 4.5 to 1 and its corners smaller than a button's, with no audit findings, in the ${theme} theme`, async ({
        page,
        browserName,
    }) => {
        await writePage(page, {
            theme,
            title: 'Mugs',
            body: `${BADGES}<button type="button" class="dk-button">Add</button>`,
        });
        const badges = page.locator('.dk-badge');
        await expect(badges).toHaveCount(3);
        const button = await style(page.locator('.dk-button'), 'border-top-left-radius');
        for (const one of await badges.all()) {
            const drawn = await style(one, 'background-color', 'color', 'border-top-left-radius');
            expect(drawn['background-color']).toBe(await colorOf(page, 'var(--dk-fg)'));
            expect(drawn['color']).toBe(await colorOf(page, 'var(--dk-bg)'));
            expect(contrast(drawn['color'] ?? '', await groundOf(one))).toBeGreaterThanOrEqual(4.5);
            const corner = pixels(drawn['border-top-left-radius']);
            expect(corner).toBeGreaterThan(0);
            expect(corner).toBeLessThan(pixels(button['border-top-left-radius']));
        }
        // The audit reads the same markup and colors in every engine.
        if (browserName !== 'chromium') return;
        await expectNoFindings(page);
    });

/** The same lines with and without a badge, and lines too short to hold the badge after their words. */
const LINES = ['p', 'h2', 'p class="dk-note"', 'p class="dk-lead"']
    .map((tag, at) => {
        const name = tag.split(' ')[0] ?? tag;
        return (
            `<${tag} id="bare-${String(at)}">Mug</${name}>` +
            `<${tag} id="badged-${String(at)}">Mug <span class="dk-badge">New</span></${name}>`
        );
    })
    .join('');
const WRAPPING =
    '<p id="wraps" style="width: max-content; max-width: 8em">Harbor mug <span class="dk-badge">Top rated</span></p>' +
    '<p id="long">Mug <span class="dk-badge">Donaudampfschifffahrtsgesellschaft</span></p>';

for (const { where, width, scale, css = '' } of [
    { where: 'on a 320px phone', width: 320, scale: 1 },
    { where: 'on a 320px phone at twice the text size', width: 320, scale: 2 },
    { where: 'under wider text spacing', width: 320, scale: 1, css: SPACED },
    { where: 'on a wide page', width: 1280, scale: 1 },
] as readonly { where: string; width: number; scale: number; css?: string }[])
    test(`makes no line taller with a badge, and moves it to the next line whole, ${where}`, async ({
        page,
    }) => {
        await writePage(page, {
            width,
            title: 'Mugs',
            css,
            body: `<main class="dk-page"><h1>Mugs</h1>${LINES}${WRAPPING}</main>`,
        });
        if (scale !== 1) await textSize(page, scale);
        // Wider spacing raises a badge's own line height too, past a small note's by its edge, so
        // the note's line is held at the usual spacing.
        for (const at of css ? [0, 1, 3] : [0, 1, 2, 3]) {
            const bare = await box(page.locator(`#bare-${String(at)}`));
            const badged = await box(page.locator(`#badged-${String(at)}`));
            expect(badged.height, `line ${String(at)}`).toBeCloseTo(bare.height, 0);
        }
        const line = page.locator('#wraps');
        const mark = line.locator('.dk-badge');
        expect(await lineTops(mark)).toHaveLength(1);
        const drawn = await box(mark);
        const words = await lineTops(line);
        expect(words.length).toBeGreaterThan(1);
        expect(drawn.x).toBeCloseTo((await box(line)).x, 0);
        // A word wider than the line breaks inside the badge rather than push the page sideways.
        expect(await sideways(page)).toBe(0);
        expect(await cutOff(page, '.dk-badge')).toEqual([]);
        const long = await box(page.locator('#long .dk-badge'));
        const held = await box(page.locator('#long'));
        expect(long.x + long.width).toBeLessThanOrEqual(held.x + held.width + 0.5);
    });

test("keeps a badge as wide as its words where a stack or a tile's words would stretch it", async ({
    page,
}) => {
    await writePage(page, {
        title: 'Mugs',
        body: '<main class="dk-page"><h1>Mugs</h1><p><span class="dk-badge">New</span></p><div class="dk-stack"><span class="dk-badge">New</span></div><div class="dk-row-text"><span class="dk-badge">New</span></div></main>',
    });
    const widths = await page
        .locator('.dk-badge')
        .evaluateAll((badges) => badges.map((one) => one.getBoundingClientRect().width));
    const [inText = 0, ...rest] = widths;
    expect(rest).toHaveLength(2);
    for (const width of rest) expect(width).toBeCloseTo(inText, 0);
});

test("stands a badge in a tile on a line of its own, or on the detail's line written inside the detail, made no taller", async ({
    page,
}) => {
    const tile = (mark: string, detail: string) =>
        `<li><a class="dk-row" href="#mug"><span class="dk-row-text"><span class="dk-row-title">Mug</span>${mark}<span class="dk-row-detail">${detail}</span></span></a></li>`;
    const mark = '<span class="dk-badge">New</span>';
    await writePage(page, {
        title: 'Mugs',
        body: `<main class="dk-page"><h1>Mugs</h1><ul class="dk-rows dk-rows-tiles" role="list">${tile('', 'Holds 12 ounces')}${tile(mark, 'Holds 12 ounces')}${tile('', `Holds 12 ounces ${mark}`)}</ul></main>`,
    });
    const [bare, own, inside] = await Promise.all(
        [0, 1, 2].map(async (at) => {
            const row = page.locator('.dk-row').nth(at);
            const badged = row.locator('.dk-badge');
            return {
                title: await box(row.locator('.dk-row-title')),
                detail: await box(row.locator('.dk-row-detail')),
                badge: (await badged.count()) > 0 ? await box(badged) : undefined,
            };
        })
    );
    if (!bare || !own?.badge || !inside?.badge) throw new Error('expected three tiles, two badged');
    expect(own.badge.y).toBeGreaterThanOrEqual(own.title.y + own.title.height - 0.5);
    expect(own.badge.y + own.badge.height).toBeLessThanOrEqual(own.detail.y + 0.5);
    expect(inside.detail.height).toBeCloseTo(bare.detail.height, 0);
    expect(inside.badge.y).toBeGreaterThanOrEqual(inside.detail.y - 0.5);
    expect(inside.badge.x).toBeGreaterThan(inside.detail.x);
});

test('draws a badge alike at rest, under a pointer, under a press and in a focused tile, and gives it no stop', async ({
    page,
    browserName,
}) => {
    await writePage(page, { title: 'Mugs', body: BADGES });
    await page.evaluate(() =>
        document.addEventListener('click', (event) => event.preventDefault())
    );
    const tile = page.getByRole('link', { name: /Harbor mug/ });
    const mark = tile.locator('.dk-badge');
    const look = () =>
        mark.evaluate((element) => {
            const drawn = getComputedStyle(element);
            return [...drawn].map((name) => `${name}: ${drawn.getPropertyValue(name)}`);
        });
    const rest = await look();
    await mark.hover();
    expect(await look(), 'under a pointer').toEqual(rest);
    await page.mouse.down();
    expect(await look(), 'under a press').toEqual(rest);
    await page.mouse.up();
    await ringByKeyboard(tile, browserName);
    expect(await look(), 'in a focused tile').toEqual(rest);
    expect(await mark.evaluate((element) => (element as HTMLElement).tabIndex)).toBe(-1);
});

test('keeps an edge around a badge in forced colors', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'forced colors are emulated in Chromium');
    await writePage(page, { title: 'Mugs', body: BADGES });
    const mark = page.locator('.dk-badge').first();
    const edge = () => style(mark, 'border-top-style', 'border-top-width', 'border-top-color');
    expect((await edge())['border-top-color']).toBe('rgba(0, 0, 0, 0)');
    await forceColors(page);
    expect(await edge()).toEqual({
        'border-top-style': 'solid',
        'border-top-width': '1px',
        'border-top-color': await colorOf(page, 'CanvasText'),
    });
});

test("keeps a badge's ground on paper, where its words are the page's ground color", async ({
    page,
}) => {
    await page.emulateMedia({ media: 'print' });
    await writePage(page, { title: 'Mugs', body: BADGES });
    const mark = page.locator('.dk-badge').first();
    expect(await style(mark, 'print-color-adjust', 'background-color')).toEqual({
        'print-color-adjust': 'exact',
        'background-color': await colorOf(page, 'var(--dk-fg)'),
    });
});

test('draws a badge in the ground and the text a page sets, and in its own in a widget', async ({
    page,
}) => {
    await writePage(page, {
        title: 'Mugs',
        css: ':root { --dk-badge-ground: rgb(163, 18, 58); --dk-badge-text: rgb(255, 240, 240); }',
        body: '<main><h1>Mugs</h1><p><span class="dk-badge">Sale</span></p><div class="dk-widget"><span class="dk-badge">New</span></div></main>',
    });
    const look = (at: number) =>
        style(page.locator('.dk-badge').nth(at), 'background-color', 'color');
    expect(await look(0)).toEqual({
        'background-color': 'rgb(163, 18, 58)',
        color: 'rgb(255, 240, 240)',
    });
    expect(await look(1)).toEqual({
        'background-color': await colorOf(page, 'var(--dk-fg)'),
        color: await colorOf(page, 'var(--dk-bg)'),
    });
});

test("reads the color of a badge's text by its new name first, then its older one, and keeps both out of a widget", async ({
    page,
}) => {
    const NEW = '--dk-badge-color: rgb(255, 240, 240);';
    const OLD = '--dk-badge-text: rgb(240, 255, 240);';
    const colors = async (css: string) => {
        await writePage(page, {
            title: 'Mugs',
            css,
            body: '<main><h1>Mugs</h1><p><span class="dk-badge">Sale</span></p><div class="dk-widget"><span class="dk-badge">New</span></div></main>',
        });
        const marks = page.locator('.dk-badge');
        return [
            (await style(marks.nth(0), 'color'))['color'],
            (await style(marks.nth(1), 'color'))['color'],
        ];
    };
    const [own, widget] = await colors('');
    expect(own, 'neither').toBe(await colorOf(page, 'var(--dk-bg)'));
    expect(await colors(`:root { ${OLD} }`), 'the older name').toEqual([
        'rgb(240, 255, 240)',
        widget,
    ]);
    expect(await colors(`:root { ${NEW} }`), 'the new name').toEqual([
        'rgb(255, 240, 240)',
        widget,
    ]);
    expect(await colors(`:root { ${NEW} } main { ${OLD} }`), 'both, the older one nearer').toEqual([
        'rgb(255, 240, 240)',
        widget,
    ]);
});

test("joins a badge's words to a link tile's name with a pause on each side, and leaves them out of a covered card's link", async ({
    page,
}) => {
    await writePage(page, { title: 'Mugs', body: BADGES });
    // Engines differ on a space before the comma, which a screen reader does not say.
    await expect(
        page.getByRole('link', { name: /^Harbor mug ?, New ?, Holds 12 ounces$/ })
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Fern mug', exact: true })).toBeVisible();
});
