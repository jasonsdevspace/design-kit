import { expect, type Page, test } from '@playwright/test';

import { bundle } from './bundle.js';
import { capture, colorOf, forceColors, servePage, writePage } from './page.js';

/*
 * A slider's words kept to its value as the reference writes its script, when the script loads
 * over a value the browser put back, after a reset of its form and on each step, and a slider field
 * in React calling `onChange` at every step and `onCommit` once a drag lets go, its track drawn in
 * the accent up to the thumb and in the bar's gray past it, left to right and right to left, in both
 * themes and in forced colors, and its ring in the system's color in forced colors, where it keeps
 * its own colors.
 */

const WORDS = ['Low', 'Medium', 'High', 'Best'];

const FORM = `<main class="dk-page"><form>
<div class="dk-field">
    <label class="dk-field-label" for="quality">Picture quality</label>
    <output class="dk-slider-words" for="quality" id="quality-words" aria-live="off">High</output>
    <p class="dk-field-hint" id="quality-hint">A lower quality keeps the picture moving on a slow network.</p>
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

test('keeps the words to a value set before the script runs, and after a reset', async ({
    page,
}) => {
    // A value the browser puts back as a page is restored lands before the page's script runs.
    await page.addInitScript(() => {
        document.addEventListener(
            'DOMContentLoaded',
            () => {
                const slider = document.querySelector<HTMLInputElement>('#quality');
                if (slider) slider.value = '1';
            },
            { capture: true, once: true }
        );
    });
    await servePage(page, { title: 'Slider', body: FORM, script: SCRIPT });
    await page.waitForFunction(() => 'ready' in window);
    expect(await shown(page)).toEqual({ value: '1', valuetext: 'Low', words: 'Low' });
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect.poll(() => shown(page)).toEqual({ value: '3', valuetext: 'High', words: 'High' });
    await page.locator('#quality').focus();
    await page.keyboard.press('ArrowRight');
    expect(await shown(page)).toEqual({ value: '4', valuetext: 'Best', words: 'Best' });
});

test('calls onChange at every step and onCommit once a drag lets go', async ({ page }) => {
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

/** The color drawn at each fraction of the slider's width, on its middle line, read from pixels. */
const drawnAt = async (page: Page, fractions: readonly number[]): Promise<string[]> => {
    const slider = page.locator('#quality');
    const box = await slider.boundingBox();
    if (!box) throw new Error('expected the slider drawn');
    const shot = (await capture(page, { scale: 'css' })).toString('base64');
    return page.evaluate(
        async ({ shot, box, fractions }) => {
            const image = new Image();
            image.src = `data:image/png;base64,${shot}`;
            await image.decode();
            const canvas = document.createElement('canvas');
            canvas.width = image.width;
            canvas.height = image.height;
            const context = canvas.getContext('2d');
            context?.drawImage(image, 0, 0);
            return fractions.map((fraction) => {
                const [r = 0, g = 0, b = 0] =
                    context?.getImageData(
                        Math.round(box.x + box.width * fraction),
                        Math.round(box.y + box.height / 2),
                        1,
                        1
                    ).data ?? [];
                return `rgb(${String(r)}, ${String(g)}, ${String(b)})`;
            });
        },
        { shot, box, fractions }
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
                const empty = await colorOf(page, forced ? 'Canvas' : 'var(--dk-bar)');
                const [nearStart, nearEnd] = dir === 'ltr' ? [0.15, 0.85] : [0.85, 0.15];
                expect(await drawnAt(page, [nearStart, nearEnd])).toEqual([filled, empty]);
            });
