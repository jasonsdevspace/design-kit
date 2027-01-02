import { expect, type Page, test } from '@playwright/test';

import { expectNoFindings } from './audit.js';
import { bundle } from './bundle.js';
import { capture, colorOf, contrast, forceColors, groundOf, servePage, writePage } from './page.js';
import { doubled } from './text-size.js';

/*
 * A slider's words kept to its value as the reference writes its script, when the script loads
 * over a value the browser put back, when a page is restored, after a reset of its form and on
 * each step, and a slider field in React calling `onChange` at every step and `onCommit` once a
 * drag lets go and at each press of a key. Its track is drawn in the accent up to the thumb and in
 * the control gray past it, left to right and right to left, in both themes and in forced colors,
 * its thumb and track stand 3 to 1 on a page, a card, a raised panel and the highlight, and it
 * stands as tall as a text field beside it. A slider with an error is drawn in the danger color and
 * dashed in forced colors, and its ring takes the system's color in forced colors, where it keeps
 * its own colors. At 320px and twice the text size its track holds still at every step, and it has
 * no accessibility findings.
 */

const WORDS = ['Low', 'Medium', 'High', 'Best'];

const FORM = `<main class="dk-page"><form>
<div class="dk-field">
    <label class="dk-field-label" for="quality">Picture quality</label>
    <p class="dk-field-hint" id="quality-hint">A lower quality keeps the picture moving on a slow network.</p>
    <output class="dk-slider-words" for="quality" id="quality-words" aria-live="off">High</output>
    <input class="dk-slider" type="range" id="quality" min="1" max="4" value="3"
        aria-valuetext="High" aria-describedby="quality-hint" />
</div>
<button type="reset">Reset</button>
</form></main>`;

/** The reference's script, one function that writes the words and the value text from the value. */
const SCRIPT = `const slider = document.querySelector('#quality');
const output = document.querySelector('#quality-words');
const words = ${JSON.stringify(WORDS)};
const show = () => {
    const said = words[slider.valueAsNumber - 1];
    output.value = said;
    slider.setAttribute('aria-valuetext', said);
};
show();
slider.addEventListener('input', show);
slider.form.addEventListener('reset', () => setTimeout(show));
addEventListener('pageshow', show);
window.ready = true;`;

const shown = (page: Page) =>
    page.evaluate(() => {
        const slider = document.querySelector<HTMLInputElement>('#quality');
        return {
            value: slider?.value,
            valuetext: slider?.getAttribute('aria-valuetext'),
            words: document.querySelector('#quality-words')?.textContent,
        };
    });

test('keeps the words to a value the browser put back as the page loads', async ({ page }) => {
    // What the words say as parsing ends, after the page's module script has run and before any
    // pageshow, so only the script's own call as it loads can have written them.
    await page.addInitScript(() => {
        document.addEventListener(
            'DOMContentLoaded',
            () => {
                (window as unknown as { loaded: unknown }).loaded =
                    document.querySelector('#quality-words')?.textContent;
            },
            { capture: true, once: true }
        );
    });
    // A value the browser puts back on a reload lands as the input is parsed, before the page's
    // script runs, which a classic script right after the form stands in for.
    const restored = `${FORM}<script>document.querySelector('#quality').value = '1';</script>`;
    await servePage(page, { title: 'Slider', body: restored, script: SCRIPT });
    await page.waitForFunction(() => 'ready' in window);
    expect(await page.evaluate(() => (window as unknown as { loaded: unknown }).loaded)).toBe(
        'Low'
    );
    expect(await shown(page)).toEqual({ value: '1', valuetext: 'Low', words: 'Low' });
});

test('keeps the words to a value the browser put back as it restores the page', async ({
    page,
}) => {
    await servePage(page, { title: 'Slider', body: FORM, script: SCRIPT });
    await page.waitForFunction(() => 'ready' in window);
    // A page restored from the back and forward cache keeps its value with no input event, then
    // hears pageshow.
    await page.evaluate(() => {
        const slider = document.querySelector<HTMLInputElement>('#quality');
        if (slider) slider.value = '2';
        window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    });
    expect(await shown(page)).toEqual({ value: '2', valuetext: 'Medium', words: 'Medium' });
});

test('keeps the words to the value after a reset and at each step', async ({ page }) => {
    await servePage(page, { title: 'Slider', body: FORM, script: SCRIPT });
    await page.waitForFunction(() => 'ready' in window);
    await page.locator('#quality').focus();
    await page.keyboard.press('Home');
    expect(await shown(page)).toEqual({ value: '1', valuetext: 'Low', words: 'Low' });
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect.poll(() => shown(page)).toEqual({ value: '3', valuetext: 'High', words: 'High' });
    await page.locator('#quality').focus();
    await page.keyboard.press('ArrowRight');
    expect(await shown(page)).toEqual({ value: '4', valuetext: 'Best', words: 'Best' });
});

test('calls onChange at every step and onCommit once a drag lets go and once at a key', async ({
    page,
}) => {
    await servePage(page, {
        title: 'Slider',
        body: '<div id="root"></div>',
        script: await bundle('slider-page.tsx'),
    });
    const slider = page.locator('#quality');
    await expect(slider).toHaveAttribute('aria-valuetext', 'High');
    const box = await slider.boundingBox();
    if (!box) throw new Error('expected the slider drawn');
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width - 4, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, y, { steps: 6 });
    await page.mouse.move(box.x + 4, y, { steps: 6 });
    await page.mouse.up();
    const { changes, commits } = await page.evaluate(() => {
        const { changes, commits } = window as unknown as { changes: number[]; commits: number[] };
        return { changes, commits };
    });
    expect(changes).toEqual([4, 3, 2, 1]);
    expect(commits).toEqual([1]);
    await expect(slider).toHaveAttribute('aria-valuetext', 'Low');
    await expect(page.locator('#quality-words')).toHaveText('Low');
    // Safari gives a range no focus on a press, so the key goes to it by focus of its own.
    await slider.focus();
    await page.keyboard.press('ArrowRight');
    await expect(slider).toHaveAttribute('aria-valuetext', 'Medium');
    expect(await page.evaluate(() => (window as unknown as { commits: number[] }).commits)).toEqual(
        [1, 2]
    );
});

for (const theme of ['light', 'dark'] as const)
    test(`draws its ring in the system's highlight in forced colors, ${theme}`, async ({
        page,
    }) => {
        await forceColors(page);
        await writePage(page, { title: 'Slider', body: FORM, theme });
        await page.keyboard.press('Shift');
        await page.locator('#quality').focus();
        const ring = await page
            .locator('#quality')
            .evaluate((slider) => [
                slider.matches(':focus-visible'),
                getComputedStyle(slider).outlineColor,
            ]);
        expect(ring).toEqual([true, await colorOf(page, 'Highlight')]);
    });

/** The colors drawn at points of the page, in CSS pixels, read from a picture of it. */
const pixelsAt = async (
    page: Page,
    points: readonly { readonly x: number; readonly y: number }[]
): Promise<string[]> => {
    const shot = (await capture(page, { scale: 'css' })).toString('base64');
    return page.evaluate(
        async ({ shot, points }) => {
            const image = new Image();
            image.src = `data:image/png;base64,${shot}`;
            await image.decode();
            const canvas = document.createElement('canvas');
            canvas.width = image.width;
            canvas.height = image.height;
            const context = canvas.getContext('2d');
            context?.drawImage(image, 0, 0);
            return points.map(({ x, y }) => {
                const [r = 0, g = 0, b = 0] =
                    context?.getImageData(Math.round(x), Math.round(y), 1, 1).data ?? [];
                return `rgb(${String(r)}, ${String(g)}, ${String(b)})`;
            });
        },
        { shot, points }
    );
};

/** The color drawn at each fraction of the slider's width, on its middle line, read from pixels. */
const drawnAt = async (page: Page, fractions: readonly number[]): Promise<string[]> => {
    const box = await page.locator('#quality').boundingBox();
    if (!box) throw new Error('expected the slider drawn');
    return pixelsAt(
        page,
        fractions.map((fraction) => ({
            x: box.x + box.width * fraction,
            y: box.y + box.height / 2,
        }))
    );
};

for (const theme of ['light', 'dark'] as const)
    for (const dir of ['ltr', 'rtl'] as const)
        for (const forced of [false, true])
            test(`fills up to the thumb, ${theme}, ${dir}${forced ? ', forced colors' : ''}`, async ({
                page,
                browserName,
            }) => {
                test.skip(forced && browserName === 'webkit', 'Safari has no forced colors');
                if (forced) await forceColors(page);
                // At 2 of 1 to 4 the thumb stands a third of the way from the start.
                await writePage(page, {
                    title: 'Slider',
                    theme,
                    body: FORM.replace(
                        '<main class="dk-page">',
                        `<main class="dk-page" dir="${dir}">`
                    ).replace('value="3"', 'value="2"'),
                });
                const filled = await colorOf(page, forced ? 'Highlight' : 'var(--dk-accent)');
                const empty = await colorOf(page, forced ? 'Canvas' : 'var(--dk-control)');
                const [nearStart, nearEnd] = dir === 'ltr' ? [0.15, 0.85] : [0.85, 0.15];
                expect(await drawnAt(page, [nearStart, nearEnd])).toEqual([filled, empty]);
            });

/** The slider's field beside a text field in a row, as a form of settings draws them. */
const ROW = `<div class="dk-fields">
${FORM.replace('<main class="dk-page"><form>', '').replace(/<button type="reset">Reset<\/button>\s*<\/form><\/main>/, '')}
<div class="dk-field">
    <label class="dk-field-label" for="name">Name</label>
    <input class="dk-input" id="name" />
</div>
</div>`;

for (const [holder, width] of [
    ['a page, wide', 1000],
    ['a page, narrow', 600],
    ['an app frame, wide', 1000],
] as const)
    test(`stands as tall as a text field beside it and keeps its ring in view as it does, in ${holder}`, async ({
        page,
    }) => {
        const body = holder.startsWith('an app')
            ? `<div class="dk-app"><main class="dk-app-body">${ROW}</main></div>`
            : `<main class="dk-page">${ROW}</main>`;
        await writePage(page, { title: 'Slider', width, body });
        const measure = (selector: string) =>
            page.locator(selector).evaluate((control) => {
                const style = getComputedStyle(control);
                return {
                    height: Math.round(control.getBoundingClientRect().height),
                    margin: [style.scrollMarginBlockStart, style.scrollMarginBlockEnd],
                };
            });
        const slider = await measure('#quality');
        const input = await measure('#name');
        expect(slider).toEqual(input);
        expect(parseFloat(slider.margin[0] ?? '')).toBeGreaterThan(0);
    });

/** The form on each ground a slider may stand on. */
const GROUNDS = {
    page: FORM,
    card: FORM.replace('<form>', '<form class="dk-panel">'),
    'raised panel': FORM.replace('<form>', '<form class="dk-panel dk-panel-raised">'),
    highlight: FORM.replace(
        '<form>',
        '<form style="padding: 1rem; background: var(--dk-highlight)">'
    ),
} as const;

/** At 3 of 1 to 4, the thumb 8px over the track, the ground beside it, and the track past it. */
const thumbAndTrack = async (page: Page) => {
    const box = await page.locator('#quality').boundingBox();
    if (!box) throw new Error('expected the slider drawn');
    // At 3 of 1 to 4 the thumb's middle stands two thirds of the way along the room it moves in,
    // which is the input's width less the thumb's. Over the track's middle line the thumb is
    // sampled 8px up, past the track and inside a disc of 24px or more, and the track past the
    // thumb on its middle line.
    const across = await page.evaluate(() =>
        Math.max(parseFloat(getComputedStyle(document.documentElement).fontSize) * 1.5, 24)
    );
    const middle = box.y + box.height / 2;
    const [thumb = '', beside = '', track = ''] = await pixelsAt(page, [
        { x: box.x + across / 2 + ((box.width - across) * 2) / 3, y: middle - 8 },
        { x: box.x + box.width * 0.1, y: middle - 8 },
        { x: box.x + box.width * 0.92, y: middle },
    ]);
    return { thumb, beside, track };
};

for (const theme of ['light', 'dark'] as const)
    for (const [ground, body] of Object.entries(GROUNDS))
        test(`draws its thumb in the accent and its track past it, each 3 to 1 on a ${ground}, ${theme}`, async ({
            page,
        }) => {
            await writePage(page, { title: 'Slider', theme, body });
            const { thumb, beside, track } = await thumbAndTrack(page);
            const accent = await colorOf(page, 'var(--dk-accent)');
            const behind = await groundOf(page.locator('#quality'));
            expect(thumb).toBe(accent);
            expect(beside).toBe(behind);
            expect(contrast(accent, behind)).toBeGreaterThanOrEqual(3);
            expect(contrast(track, behind), `${track} on ${behind}`).toBeGreaterThanOrEqual(3);
        });

for (const theme of ['light', 'dark'] as const)
    test(`draws the thumb of a slider with an error in the danger color, ${theme}`, async ({
        page,
    }) => {
        await writePage(page, {
            title: 'Slider',
            theme,
            body: FORM.replace(
                '<input class="dk-slider"',
                '<input aria-invalid="true" class="dk-slider"'
            ),
        });
        const { thumb } = await thumbAndTrack(page);
        expect(thumb).toBe(await colorOf(page, 'var(--dk-danger)'));
    });

test('draws a dashed line around a slider with an error and its whole ring on focus, in forced colors', async ({
    page,
    browserName,
}) => {
    test.skip(browserName === 'webkit', 'Safari has no forced colors');
    await forceColors(page);
    await writePage(page, {
        title: 'Slider',
        body: FORM.replace(
            '<input class="dk-slider"',
            '<input aria-invalid="true" class="dk-slider"'
        ),
    });
    const slider = page.locator('#quality');
    const outline = () =>
        slider.evaluate((input) => {
            const style = getComputedStyle(input);
            return [style.outlineStyle, style.outlineColor];
        });
    expect(await outline()).toEqual(['dashed', await colorOf(page, 'CanvasText')]);
    await page.keyboard.press('Shift');
    await slider.focus();
    expect(await outline()).toEqual(['solid', await colorOf(page, 'Highlight')]);
});

test('keeps its track in one place at every step at 320px and twice the text size', async ({
    page,
    browserName,
}) => {
    await writePage(page, { title: 'Slider', width: 320, height: 700, body: FORM });
    await doubled(page, browserName);
    await page.addScriptTag({ content: SCRIPT });
    const slider = page.locator('#quality');
    await slider.focus();
    await page.keyboard.press('Home');
    const tops: number[] = [];
    for (let step = 0; step < WORDS.length; step++) {
        if (step > 0) await page.keyboard.press('ArrowRight');
        const drawn = await slider.boundingBox();
        tops.push(Math.round(drawn?.y ?? -1));
    }
    expect(await slider.getAttribute('aria-valuetext')).toBe('Best');
    expect(new Set(tops).size, tops.join(', ')).toBe(1);
    expect(
        await page.evaluate(
            () => document.documentElement.scrollWidth <= document.documentElement.clientWidth
        )
    ).toBe(true);
});

for (const [setting, theme, forced] of [
    ['light', 'light', false],
    ['dark', 'dark', false],
    ['forced colors', 'light', true],
] as const)
    test(`has no accessibility findings, ${setting}`, async ({ page, browserName }) => {
        test.skip(forced && browserName === 'webkit', 'Safari has no forced colors');
        if (forced) await forceColors(page);
        await writePage(page, {
            title: 'Slider',
            theme,
            body: FORM.replace('<form>', '<h1>Settings</h1><form>'),
        });
        await expectNoFindings(page, { at: setting });
    });
