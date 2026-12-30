import { expect, type Locator, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { CheckboxField, ChoiceField, InputField } from '../src/react.js';
import { expectNoFindings } from './audit.js';
import { bundle } from './bundle.js';
import {
    box,
    colorOf,
    forceColors,
    hearing,
    lengthOf,
    servePage,
    settle,
    sheet,
    sideways,
    style,
    thumbTest,
    writePage,
} from './page.js';
import { cutOff, SPACED } from './spacing.js';
import { doubled } from './text-size.js';

/*
 * A checkbox field, one setting with no group around it: the box named by its label alone and
 * described by its hint, then its error, with no group in the tree, a refused submit that draws
 * the error above the box and moves focus to it, in a form a page writes by hand and in one React
 * draws, a label that is a target the field's height on a wide screen and a thumb's on a phone, a
 * hint that starts under the words and does not toggle the box, a dashed line around an invalid box
 * and the system's color for one that is off in forced colors, no audit failure in any state, and
 * a long label that wraps at 320 wide and twice the text size without pushing the page sideways,
 * with its box beside the first line of its words, as a choice field's option has it. A choice
 * marked aria-disabled is drawn as a disabled one is, unlit and with the plain pointer, its box
 * faded and muted but whole with keyboard focus, and its words in the system's gray in forced
 * colors.
 */

/** A setting with a hint, a consent box, one that is off and one read only, as a page draws them. */
const FIELDS = renderToStaticMarkup(
    <>
        <CheckboxField
            id="double"
            name="double"
            label="Score the last round double"
            hint="Every bid in round 10 counts twice"
        />
        <CheckboxField
            id="agree"
            name="agree"
            label="I agree to the house rules"
            required
            mark="required"
        />
        <CheckboxField
            id="skip"
            name="skip"
            label="Let a player skip a round"
            hint="Only the host can change this"
            disabled
        />
        <CheckboxField id="seen" name="seen" label="Show the scores" readOnly defaultChecked />
    </>
);

/** The fields in a form the kit refuses, with a status line it speaks on. */
const open = async (page: Page, width = 1280) => {
    await page.setViewportSize({ width, height: 900 });
    await servePage(page, {
        title: 'House rules',
        body: `<main class="dk-page"><h1>House rules</h1><form>${FIELDS}<button type="submit" class="dk-button">Start</button></form>
<div class="dk-visually-hidden screen-status" role="log" aria-relevant="additions"></div></main>`,
        script: `import { attachForm } from './controls.js';
${hearing('.screen-status')}window.submits = 0;
document.querySelector('form').addEventListener('submit', (event) => {
    event.preventDefault();
    window.submits += 1;
});
attachForm(document.querySelector('form'), { status: document.querySelector('.screen-status') });
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
};

/** Where the words the locator finds are drawn, by their text rather than their element's box. */
const textBox = (locator: Locator) =>
    locator.evaluate((words) => {
        const range = document.createRange();
        range.selectNodeContents(words);
        const { x, y, width, height } = range.getBoundingClientRect();
        return { x, y, width, height };
    });

const heard = (page: Page) => page.evaluate(() => (window as unknown as { heard: string[] }).heard);

test('names the box by its label alone, describes it by its hint, and draws no group', async ({
    page,
}) => {
    await open(page);
    const double = page.getByRole('checkbox', { name: 'Score the last round double', exact: true });
    await expect(double).toHaveAccessibleName('Score the last round double');
    await expect(double).toHaveAccessibleDescription('Every bid in round 10 counts twice');
    await expect(page.locator('#double').locator('xpath=../../..')).toMatchAriaSnapshot(`
        - checkbox "Score the last round double"
        - paragraph: Every bid in round 10 counts twice
    `);
    await expect(page.getByRole('group')).toHaveCount(0);
    await expect(
        page.getByRole('checkbox', { name: 'I agree to the house rules' })
    ).toHaveAttribute('aria-required', 'true');
});

test('refuses a consent box left unchecked above the box alone, and takes the error away once it is checked', async ({
    page,
}) => {
    await open(page);
    await page.getByRole('button', { name: 'Start' }).click();
    const agree = page.locator('#agree');
    await expect(agree).toBeFocused();
    await expect(page.locator('#agree-error')).toHaveText('Error: Check the box to go on.');
    await expect(agree).toHaveAttribute('aria-invalid', 'true');
    await expect(agree).toHaveAccessibleDescription('Error: Check the box to go on.');
    await expect(page.locator('.dk-field-error')).toHaveCount(1);
    // Above the box, before the list that holds its label and never inside the label, where it
    // would join the box's name.
    expect(
        await page.locator('#agree-error').evaluate((error) => ({
            before:
                (error.nextElementSibling?.matches('.dk-choices') ?? false) &&
                (error.nextElementSibling?.firstElementChild?.matches('label.dk-choice') ?? false),
            inside: error.closest('label') !== null,
        }))
    ).toEqual({ before: true, inside: false });
    await expect
        .poll(() => heard(page))
        .toEqual(['I agree to the house rules: Error: Check the box to go on.']);
    await agree.check();
    await page.getByRole('button', { name: 'Start' }).click();
    await expect(page.locator('.dk-field-error')).toHaveCount(0);
    await expect(agree).not.toHaveAttribute('aria-invalid', 'true');
    await expect
        .poll(() => page.evaluate(() => (window as unknown as { submits: number }).submits))
        .toBe(1);
});

test('refuses a consent box in a form React draws, handing the box itself and drawing the error the page gives', async ({
    page,
}) => {
    await servePage(page, {
        title: 'House rules',
        body: '<main class="dk-page"><h1>House rules</h1><div id="app"></div></main>',
        script: await bundle('checkbox-page.tsx'),
    });
    await page.waitForFunction(() => 'ready' in window);
    await page.getByRole('button', { name: 'Start' }).click();
    await expect
        .poll(() => page.evaluate(() => (window as unknown as { handed?: string[] }).handed))
        .toEqual(['agree: Check the box to go on.']);
    const agree = page.locator('#agree');
    await expect(agree).toBeFocused();
    await expect(page.locator('#agree-error')).toHaveText('Error: Check the box to go on.');
    await expect(agree).toHaveAttribute('aria-describedby', 'agree-error');
    await expect(page.locator('#double')).not.toHaveAttribute('aria-invalid', 'true');
    // A read-only field's ref holds the value it draws, which takes the page's other props too.
    expect(await page.evaluate(() => (window as unknown as { held?: string }).held)).toBe(
        'textarea'
    );
    await expect(page.getByRole('textbox', { name: 'Only the host keeps score' })).toHaveAttribute(
        'title',
        'Set by the host'
    );
});

test('makes the label a target the field is tall on a wide screen and a thumb is on a phone, hugging its words', async ({
    page,
}) => {
    for (const [width, least] of [
        [1280, 36],
        [390, 44],
    ] as const) {
        await open(page, width);
        const label = page.locator('label[for="double"]');
        const drawn = await box(label);
        expect(drawn.height, `${String(width)} wide`).toBeGreaterThanOrEqual(least);
        if (width === 390) expect(drawn.width).toBeGreaterThanOrEqual(least);
        const field = await box(page.locator('#double').locator('xpath=../../..'));
        expect(drawn.width, `${String(width)} wide`).toBeLessThan(field.width);
    }
});

test('takes a line of its own in a row of fields', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await servePage(page, {
        title: 'Round 3',
        body: `<main class="dk-page"><h1>Round 3</h1>${renderToStaticMarkup(
            <div className="dk-fields">
                <InputField id="player" label="Player" />
                <InputField id="seat" label="Seat" />
                <CheckboxField id="double" name="double" label="Score the last round double" />
            </div>
        )}</main>`,
        script: 'window.ready = true;',
    });
    await page.waitForFunction(() => 'ready' in window);
    const row = await box(page.locator('.dk-fields'));
    const fields = page.locator('.dk-fields > .dk-field');
    await expect(fields).toHaveCount(3);
    const player = await box(fields.nth(0));
    const seat = await box(fields.nth(1));
    const checkbox = await box(fields.nth(2));
    // The two short fields share a line, and the checkbox field starts below them across the row.
    expect(Math.abs(player.y - seat.y)).toBeLessThanOrEqual(1);
    expect(seat.x).toBeGreaterThan(player.x);
    expect(checkbox.y).toBeGreaterThanOrEqual(
        Math.max(player.y + player.height, seat.y + seat.height)
    );
    expect(Math.abs(checkbox.width - row.width)).toBeLessThanOrEqual(1);
});

test('starts the hint under the words, and toggles the box by its words and never by its hint', async ({
    page,
}) => {
    await open(page);
    const words = await textBox(page.locator('label[for="double"] > span'));
    const hint = page.locator('#double-hint');
    const hinted = await box(hint);
    const padding = Number.parseFloat((await style(hint, 'padding-left'))['padding-left'] ?? '0');
    expect(Math.abs(hinted.x + padding - words.x)).toBeLessThanOrEqual(1);
    const double = page.locator('#double');
    await hint.click();
    await expect(double).not.toBeChecked();
    await page.getByText('Score the last round double').click();
    await expect(double).toBeChecked();
});

test(
    'draws an invalid box with a dashed line and one that is off in the system color for it, in forced colors',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'Only Chromium emulates forced colors.');
        await open(page);
        await page.getByRole('button', { name: 'Start' }).click();
        await expect(page.locator('#agree')).toBeFocused();
        await page.locator('#double').focus();
        await forceColors(page);
        expect(await style(page.locator('#agree'), 'outline-style')).toEqual({
            'outline-style': 'dashed',
        });
        const off = await page.evaluate(() => {
            const probe = document.createElement('span');
            probe.style.color = 'GrayText';
            document.body.append(probe);
            const gray = getComputedStyle(probe).color;
            probe.remove();
            const label = document.querySelector('label[for="skip"]');
            return { gray, label: label ? getComputedStyle(label).color : '' };
        });
        expect(off.label).toBe(off.gray);
    }
);

test('passes the audit unchecked, checked, refused, off and read only, in both themes', async ({
    page,
}) => {
    for (const theme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: theme });
        await open(page);
        await expectNoFindings(page, { at: theme });
        await page.locator('#double').check();
        await page.getByRole('button', { name: 'Start' }).click();
        await expect(page.locator('#agree-error')).toBeVisible();
        await expectNoFindings(page, { at: theme });
    }
});

test('draws a read-only field as its state in words, sent as the box would be', async ({
    page,
}) => {
    await open(page);
    await expect(page.getByRole('checkbox', { name: 'Show the scores' })).toHaveCount(0);
    await expect(page.getByRole('textbox', { name: 'Show the scores' })).toHaveValue('On');
    await expect(page.locator('input[type="hidden"][name="seen"]')).toHaveValue('on');
});

test('wraps a long label at 320 wide and twice the text size, under the wider text spacing, with nothing pushed sideways or cut off', async ({
    page,
    browserName,
}) => {
    await open(page, 320);
    await doubled(page, browserName);
    await page.addStyleTag({ content: SPACED });
    expect(await sideways(page)).toBe(0);
    // The parts that carry words, since a box's label reaches past its field by its highlight's
    // padding on purpose, as a choice in a set does.
    expect(
        await cutOff(page, '.dk-choice, .dk-choice > span, .dk-field-hint, .dk-field-label')
    ).toEqual([]);
    const words = await textBox(page.locator('label[for="double"] > span'));
    expect(words.height).toBeGreaterThan((await box(page.locator('#double'))).height * 2);
    await besideFirstLine(page, ['double']);
});

/**
 * A consent box and a choice field whose first option wraps at 320 wide, each beside a choice of
 * one line.
 */
const WRAPPING = renderToStaticMarkup(
    <>
        <CheckboxField
            id="consent"
            name="consent"
            label="I agree to the house rules and to the scores being kept"
            required
            mark="required"
        />
        <CheckboxField id="short" name="short" label="Show the scores" />
        <ChoiceField
            id="end"
            name="end"
            label="End of the game"
            choices={[
                {
                    id: 'end-score',
                    value: 'score',
                    label: 'When a player reaches the score the table agreed on',
                },
                { id: 'end-rounds', value: 'rounds', label: 'After ten rounds' },
            ]}
        />
    </>
);

/** The wrapping choices on a page the given width wide. */
const openWrapping = async (page: Page, width: number) => {
    await page.setViewportSize({ width, height: 900 });
    await servePage(page, {
        title: 'House rules',
        // A phone lays the page out at its own width only where the page asks it to.
        head: '<meta name="viewport" content="width=device-width">',
        body: `<main class="dk-page"><h1>House rules</h1><form>${WRAPPING}</form></main>`,
        script: 'window.ready = true;',
    });
    await page.waitForFunction(() => 'ready' in window);
};

/**
 * Where the box of the choice whose control has the id sits, by its middle, against the middle of
 * the first line of its words and the middle of its label, with the lines its words take and the
 * label's height.
 */
const placed = (page: Page, id: string) =>
    page.evaluate((id) => {
        const control = document.getElementById(id);
        const label = control?.closest('label');
        const words = control?.nextElementSibling;
        if (!control || !label || !words) throw new Error(`expected the choice ${id}`);
        const range = document.createRange();
        range.selectNodeContents(words);
        const [first] = range.getClientRects();
        if (!first) throw new Error(`expected the words of ${id} to be drawn`);
        const middle = (rect: DOMRect) => rect.top + rect.height / 2;
        // A line starts at each piece of the words more than half a line below the last start,
        // which holds where the line height is the browser's own and has no number to divide by.
        const tops = [...range.getClientRects()].map((rect) => rect.top).sort((a, b) => a - b);
        const starts = tops.filter(
            (top, at) => at === 0 || top > (tops[at - 1] ?? top) + first.height / 2
        );
        return {
            box: middle(control.getBoundingClientRect()),
            firstLine: middle(first),
            label: middle(label.getBoundingClientRect()),
            height: label.getBoundingClientRect().height,
            lines: starts.length,
        };
    }, id);

/** The box of each wrapping choice, beside the first line of its words. */
const besideFirstLine = async (page: Page, ids = ['consent', 'end-score']) => {
    for (const id of ids) {
        const choice = await placed(page, id);
        expect(choice.lines, id).toBeGreaterThan(1);
        expect(Math.abs(choice.box - choice.firstLine), id).toBeLessThanOrEqual(0.5);
    }
};

/**
 * Whether a choice takes the highlight under the pointer once it is pressed and left resting there,
 * which a pointer that can rest over it brings and a thumb, which cannot, never does.
 */
const lights = async (page: Page, lit: boolean) => {
    const label = page.locator('label[for="short"]');
    await label.click();
    await expect(page.locator('#short')).toBeChecked();
    await label.hover();
    await settle(label);
    const highlight = await colorOf(page, 'var(--dk-highlight)');
    expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(lit);
    expect((await style(label, 'background-color'))['background-color']).toBe(
        lit ? highlight : 'rgba(0, 0, 0, 0)'
    );
};

test('sits a box beside the first line of words that wrap at 320 wide, in a checkbox field and a choice field, and lights a choice under a fine pointer', async ({
    page,
}) => {
    await openWrapping(page, 320);
    expect(await page.evaluate(() => matchMedia('(pointer: fine)').matches)).toBe(true);
    await besideFirstLine(page);
    // Named by the words alone, with nothing the choice draws around them.
    await expect(page.locator('#end-score')).toHaveAccessibleName(
        'When a player reaches the score the table agreed on'
    );
    await expect(page.locator('#short')).toHaveAccessibleName('Show the scores');
    await lights(page, true);
});

thumbTest(
    'sits a box beside the first line of words that wrap at 320 wide, in a checkbox field and a choice field, and leaves a tapped choice unlit under a coarse pointer',
    async ({ thumb }) => {
        const page = await thumb();
        await openWrapping(page, 320);
        expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
        await besideFirstLine(page);
        await lights(page, false);
    }
);

test("keeps a one-line choice's box in the middle of the field's height on a wide screen, and of a thumb's on a phone", async ({
    page,
}) => {
    for (const [width, tall] of [
        [1280, 36],
        [320, 44],
    ] as const) {
        await openWrapping(page, width);
        for (const id of ['short', 'end-rounds']) {
            const choice = await placed(page, id);
            const at = `${id}, ${String(width)} wide`;
            expect(choice.lines, at).toBe(1);
            expect(Math.abs(choice.height - tall), at).toBeLessThanOrEqual(0.5);
            expect(Math.abs(choice.box - choice.label), at).toBeLessThanOrEqual(0.5);
            expect(Math.abs(choice.firstLine - choice.label), at).toBeLessThanOrEqual(0.5);
        }
    }
});

test('keeps the box a step from its words in a choice wider than them, written straight in its fieldset', async ({
    page,
}) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await servePage(page, {
        title: 'House rules',
        body: `<main class="dk-page"><h1>House rules</h1><form><fieldset class="dk-field dk-choice-field"><legend class="dk-field-label">End of the game</legend><label class="dk-choice"><input type="radio" name="end" id="score" value="score"><span class="dk-choice-words">At a score</span></label><label class="dk-choice"><input type="radio" name="end" id="rounds" value="rounds"><span class="dk-choice-words">After ten rounds</span></label></fieldset></form></main>`,
        script: 'window.ready = true;',
    });
    await page.waitForFunction(() => 'ready' in window);
    const step = await lengthOf(page, 'var(--dk-space-2)');
    for (const id of ['score', 'rounds']) {
        const control = page.locator(`#${id}`);
        const label = await box(control.locator('xpath=..'));
        const words = await control.locator('xpath=following-sibling::span').evaluate((span) => {
            const range = document.createRange();
            range.selectNodeContents(span);
            const { x, width } = range.getBoundingClientRect();
            return { x, width };
        });
        const drawn = await box(control);
        // Wider than its words, as the field stretches it, with the box still a step from them.
        expect(label.width - (drawn.width + step + words.width), id).toBeGreaterThan(100);
        expect(Math.abs(words.x - (drawn.x + drawn.width) - step), id).toBeLessThanOrEqual(0.5);
    }
});

for (const [type, font] of [
    ["the browser's own serif", '1.5rem / 2 serif'],
    ["the kit's sans", '1.5rem / 2 var(--dk-font-sans)'],
] as const) {
    test(`sits a box beside the first line of words that wrap on a page that loads the kit's components without its base, in ${type}`, async ({
        page,
    }) => {
        await page.setViewportSize({ width: 320, height: 900 });
        await page.setContent(
            '<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width">' +
                `<title>House rules</title><style>${sheet('tokens.css')}${sheet('components.css')}</style>` +
                // A large type and a tall line, so a control left at the browser's own type, whose
                // line is far shorter, misses the first line's middle by many pixels.
                `</head><body style="font: ${font}"><main class="dk-page"><form>${WRAPPING}</form></main></body></html>`
        );
        await besideFirstLine(page);
    });
}

/** Choices a page writes straight in its fieldset, with a mark after their words or a line of their own. */
const ADDED = `<main class="dk-page"><h1>House rules</h1><form><fieldset class="dk-field dk-choice-field"><legend class="dk-field-label">End of the game</legend>
<label class="dk-choice"><input type="radio" name="end" id="score" value="score"><span class="dk-choice-words">At a score</span><span class="mark">New</span></label>
<label class="dk-choice"><input type="radio" name="end" id="agreed" value="agreed"><span class="dk-choice-words">When a player reaches the score the table agreed on</span><span class="mark">New</span></label>
<label class="dk-choice"><input type="radio" name="end" id="spaced" value="spaced"><span class="dk-choice-words" style="line-height: 2">When a player reaches the score the table agreed on</span></label>
</fieldset></form></main>`;

/** A mark as a page might add one, in the caption's type on padding that makes it taller than a line. */
const MARK =
    '.mark { padding: 0.5rem; border: 1px solid; border-radius: 1rem; font-size: var(--dk-text-caption); }';

/**
 * Where the choice whose control has the id draws its box, its words and what follows them, each
 * by its middle and its edges, with the middle of the words' first line and their lines.
 */
const parts = (page: Page, id: string) =>
    page.evaluate((id) => {
        const control = document.getElementById(id);
        const words = control?.nextElementSibling;
        const label = control?.closest('label');
        if (!control || !words || !label) throw new Error(`expected the choice ${id}`);
        const range = document.createRange();
        range.selectNodeContents(words);
        const rects = [...range.getClientRects()];
        const [first] = rects;
        if (!first) throw new Error(`expected the words of ${id} to be drawn`);
        const drawn = control.getBoundingClientRect();
        const whole = range.getBoundingClientRect();
        const added = words.nextElementSibling;
        const mark = added?.getBoundingClientRect();
        // A baseline, where an empty block of no height set in the line stands.
        const baseline = (element: Element) => {
            const probe = document.createElement('span');
            probe.style.cssText = 'display: inline-block; width: 0; height: 0';
            element.prepend(probe);
            const { top } = probe.getBoundingClientRect();
            probe.remove();
            return top;
        };
        return {
            box: drawn.top + drawn.height / 2,
            boxEnd: drawn.right,
            firstLine: first.top + first.height / 2,
            wordsStart: whole.left,
            wordsEnd: words.getBoundingClientRect().right,
            wordsMiddle: whole.top + whole.height / 2,
            // A line starts at each piece of the words more than half a line below the one before.
            lines: rects
                .map((rect) => rect.top)
                .sort((a, b) => a - b)
                .filter(
                    (top, at, tops) => at === 0 || top > (tops[at - 1] ?? top) + first.height / 2
                ).length,
            baseline: baseline(words),
            mark: added &&
                mark && {
                    baseline: baseline(added),
                    start: mark.left,
                    end: mark.right,
                    middle: mark.top + mark.height / 2,
                    height: mark.height,
                },
            labelEnd: label.getBoundingClientRect().right,
        };
    }, id);

test('keeps a mark a page adds after the words beside them and the box on their first line, in a choice a field stretches', async ({
    page,
}) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await servePage(page, {
        title: 'House rules',
        css: MARK,
        body: ADDED,
        script: 'window.ready = true;',
    });
    await page.waitForFunction(() => 'ready' in window);
    const step = await lengthOf(page, 'var(--dk-space-2)');
    for (const id of ['score', 'agreed']) {
        const drawn = await parts(page, id);
        const { mark } = drawn;
        if (!mark) throw new Error(`expected the mark of ${id}`);
        expect(Math.abs(drawn.wordsStart - drawn.boxEnd - step), id).toBeLessThanOrEqual(0.5);
        expect(Math.abs(mark.start - drawn.wordsEnd - step), id).toBeLessThanOrEqual(0.5);
        // The mark is taller than a line, and its words stand on the first line's baseline, so
        // their middle is that line's but for the smaller type's lower capitals.
        expect(mark.height, id).toBeGreaterThan(30);
        expect(Math.abs(mark.baseline - drawn.baseline), id).toBeLessThanOrEqual(0.5);
        expect(Math.abs(mark.middle - drawn.firstLine), id).toBeLessThanOrEqual(1.5);
        expect(Math.abs(drawn.box - drawn.firstLine), id).toBeLessThanOrEqual(0.5);
    }
    // Words of one line keep room to spare past the mark, and share its middle, and words that
    // wrap run on below it.
    const one = await parts(page, 'score');
    expect(one.lines).toBe(1);
    expect(one.labelEnd - (one.mark?.end ?? one.labelEnd)).toBeGreaterThan(40);
    expect(Math.abs((one.mark?.middle ?? 0) - one.wordsMiddle)).toBeLessThanOrEqual(1.5);
    expect((await parts(page, 'agreed')).lines).toBeGreaterThan(1);
});

test('sits the box beside the first line of words a page gives a taller line of their own', async ({
    page,
}) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await servePage(page, { title: 'House rules', body: ADDED, script: 'window.ready = true;' });
    await page.waitForFunction(() => 'ready' in window);
    const drawn = await parts(page, 'spaced');
    expect(drawn.lines).toBeGreaterThan(1);
    expect(Math.abs(drawn.box - drawn.firstLine)).toBeLessThanOrEqual(0.5);
});

test("sits the box beside the first line of words with a mark the page draws as the label's own last part", async ({
    page,
}) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await servePage(page, {
        title: 'House rules',
        css: `${MARK.replace('.mark', '.marked::after')} .marked::after { content: 'New'; }`,
        // In a set of choices, where each hugs what it holds, so its end is the mark's.
        body: `<main class="dk-page"><h1>House rules</h1><form><fieldset class="dk-field dk-choice-field"><legend class="dk-field-label">End of the game</legend><div class="dk-choices">
<label class="dk-choice marked"><input type="radio" name="end" id="score" value="score"><span class="dk-choice-words">At a score</span></label>
<label class="dk-choice marked"><input type="radio" name="end" id="agreed" value="agreed"><span class="dk-choice-words">When a player reaches the score the table agreed on</span></label>
<label class="dk-choice marked"><input type="radio" name="end" id="spaced" value="spaced"><span class="dk-choice-words" style="line-height: 2">When a player reaches the score the table agreed on</span></label>
</div></fieldset></form></main>`,
        script: 'window.ready = true;',
    });
    await page.waitForFunction(() => 'ready' in window);
    const step = await lengthOf(page, 'var(--dk-space-2)');
    for (const id of ['spaced', 'agreed']) {
        const drawn = await parts(page, id);
        expect(drawn.lines, id).toBeGreaterThan(1);
        expect(Math.abs(drawn.box - drawn.firstLine), id).toBeLessThanOrEqual(0.5);
    }
    // The mark stands beside the words of one line, a step past them, and the choice holds them in
    // its middle.
    const label = page.locator('label:has(#score)');
    const drawn = await parts(page, 'score');
    const after = await label.evaluate((element) => {
        const style = getComputedStyle(element, '::after');
        return {
            width: Number.parseFloat(style.width),
            end:
                element.getBoundingClientRect().right -
                Number.parseFloat(getComputedStyle(element).paddingRight),
        };
    });
    expect(drawn.lines).toBe(1);
    expect(Math.abs(after.end - after.width - drawn.wordsEnd - step)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(drawn.box - drawn.firstLine)).toBeLessThanOrEqual(0.5);
    await expect(page.locator('#score')).toHaveAccessibleName('At a score New');
});

const LONG = 'When a player reaches the score the table agreed on';

test('sits the box first and beside the first line of words after a hidden input the page writes before it, or after them', async ({
    page,
}) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await servePage(page, {
        title: 'House rules',
        body: `<main class="dk-page"><h1>House rules</h1><form>
<label class="dk-choice"><input type="hidden" name="before" value="0"><input type="checkbox" name="before" id="hidden-before"><span class="dk-choice-words">${LONG}</span></label>
<label class="dk-choice"><input type="checkbox" name="after" id="hidden-after"><span class="dk-choice-words">${LONG}</span><input type="hidden" name="after" value="0"></label>
</form></main>`,
        script: 'window.ready = true;',
    });
    await page.waitForFunction(() => 'ready' in window);
    const step = await lengthOf(page, 'var(--dk-space-2)');
    for (const id of ['hidden-before', 'hidden-after']) {
        const drawn = await parts(page, id);
        const label = await box(page.locator(`label:has(#${id})`));
        const control = await box(page.locator(`#${id}`));
        expect(drawn.lines, id).toBeGreaterThan(1);
        // The box starts at the choice's padding, with no column held empty before it.
        expect(Math.abs(control.x - label.x - step), id).toBeLessThanOrEqual(0.5);
        expect(Math.abs(drawn.wordsStart - drawn.boxEnd - step), id).toBeLessThanOrEqual(0.5);
        expect(Math.abs(drawn.box - drawn.firstLine), id).toBeLessThanOrEqual(0.5);
    }
});

/**
 * The kit's choice rules before a choice could mark its words, under a class of the test's own, so
 * a choice that does not mark them can be held to the place each part took then.
 */
const BEFORE = `.before-choice { display: inline-flex; align-items: center; gap: var(--dk-space-2); min-height: var(--dk-field-height); margin-inline: calc(-1 * var(--dk-space-2)); padding-inline: var(--dk-space-2); border-radius: var(--dk-radius); }
.before-choice > input { flex-shrink: 0; width: 1rem; height: 1rem; margin: 0; }
@media (width <= 48rem) { .before-choice { min-height: var(--dk-target); min-width: var(--dk-target); } }`;

/** Choices that do not mark their words, as pages wrote them before they could. */
const UNMARKED: Readonly<Record<string, string>> = {
    'words written straight in the label': `<input type="checkbox"> ${LONG}`,
    'words around a link': '<input type="checkbox"> I agree to the <a href="#terms">terms</a>.',
    'words in a span': `<input type="checkbox"><span>${LONG}</span>`,
    'words before the control': '<span>Keep score</span><input type="checkbox">',
    'words straight in the label before the control': 'Keep score <input type="checkbox">',
    'a hidden input before the control': `<input type="hidden" name="kept" value="0"><input type="checkbox" name="kept"> ${LONG}`,
    'a hidden input after the words': `<input type="checkbox" name="left"><span>${LONG}</span><input type="hidden" name="left" value="0">`,
    'an icon written first':
        '<svg width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="8"></circle></svg><input type="checkbox"><span>Keep score</span>',
};

test('draws a choice that does not mark its words as the kit drew every choice before', async ({
    page,
}) => {
    for (const width of [320, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        await servePage(page, {
            title: 'House rules',
            css: BEFORE,
            body: `<main class="dk-page"><h1>House rules</h1><form>${Object.values(UNMARKED)
                .map(
                    (markup) =>
                        `<div class="dk-choices"><label class="dk-choice">${markup}</label></div><div class="dk-choices"><label class="before-choice">${markup}</label></div>`
                )
                .join('')}</form></main>`,
            script: 'window.ready = true;',
        });
        await page.waitForFunction(() => 'ready' in window);
        const drawn = await page.evaluate(() =>
            [...document.querySelectorAll('label')].map((label) => {
                const origin = label.getBoundingClientRect();
                const at = (rect: DOMRect) =>
                    [rect.left - origin.left, rect.top - origin.top, rect.width, rect.height].map(
                        (length) => Math.round(length * 2) / 2
                    );
                const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
                const words: number[][] = [];
                for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                    const range = document.createRange();
                    range.selectNodeContents(node);
                    words.push(...[...range.getClientRects()].map(at));
                }
                return {
                    size: [origin.width, origin.height],
                    // A hidden input draws nothing, so it has no place to compare.
                    parts: [...label.children]
                        .filter((child) => child.getClientRects().length > 0)
                        .map((child) => at(child.getBoundingClientRect())),
                    words,
                };
            })
        );
        Object.keys(UNMARKED).forEach((name, at) => {
            const [kit, before] = [drawn[at * 2], drawn[at * 2 + 1]];
            expect(kit, `${name}, ${String(width)} wide`).toEqual(before);
        });
    }
});

/** A choice in a set, its box marked as the attributes say. */
const choice = (type: string, name: string, value: string, attributes = ''): string =>
    `<label class="dk-choice"><input type="${type}" name="${name}" value="${value}" id="${value}" ${attributes} />` +
    `<span class="dk-choice-words">${value}</span></label>`;

/**
 * Choices a visitor cannot make for now, marked aria-disabled so a box keeps focus, beside a live
 * choice and a disabled one, in a set of checkboxes, a set of radios and a set of cards, and a
 * bare box marked off outside any choice.
 */
const OFF_CHOICES =
    '<main class="dk-page"><h1>Filters</h1>' +
    '<fieldset class="dk-field dk-choice-field" id="brand"><legend class="dk-field-label">Brand</legend>' +
    '<div class="dk-choices">' +
    choice('checkbox', 'brand', 'Acme') +
    choice('checkbox', 'brand', 'Bolt', 'aria-disabled="true"') +
    choice('checkbox', 'brand', 'Cord', 'aria-disabled="true" checked') +
    choice('checkbox', 'brand', 'Dune', 'disabled') +
    '</div></fieldset>' +
    '<fieldset class="dk-field dk-choice-field" id="ship" role="radiogroup"><legend class="dk-field-label">Shipping</legend>' +
    '<div class="dk-choices">' +
    choice('radio', 'ship', 'Standard') +
    choice('radio', 'ship', 'Express', 'aria-disabled="true" checked') +
    '</div></fieldset>' +
    '<fieldset class="dk-field dk-choice-field" id="size" role="radiogroup"><legend class="dk-field-label">Size</legend>' +
    '<div class="dk-choices dk-choices-cards">' +
    choice('radio', 'size', 'Small') +
    choice('radio', 'size', 'Large', 'aria-disabled="true" checked') +
    choice('radio', 'size', 'Huge', 'aria-disabled="true"') +
    '</div></fieldset>' +
    '<label><input type="checkbox" id="Bare" aria-disabled="true" checked /> Bare</label>' +
    '</main>';

/** The choices marked aria-disabled, by the value of each box. */
const MARKED = ['Bolt', 'Cord', 'Express', 'Large', 'Huge'];

const labelOf = (page: Page, value: string) => page.locator(`label:has(> #${value})`);

test('draws a choice marked aria-disabled as a disabled one is, unlit under a pointer, with the plain pointer on its words and its box', async ({
    page,
}) => {
    await writePage(page, { title: 'Filters', body: OFF_CHOICES });
    const muted = await colorOf(page, 'var(--dk-muted)');
    const disabled = await style(labelOf(page, 'Dune'), 'color', 'background-color');
    expect(disabled['color']).toBe(muted);
    // A live choice lights under a pointer, so a choice that stays unlit there is off.
    await labelOf(page, 'Acme').hover();
    await settle(labelOf(page, 'Acme'));
    expect((await style(labelOf(page, 'Acme'), 'background-color'))['background-color']).toBe(
        await colorOf(page, 'var(--dk-highlight)')
    );
    for (const value of [...MARKED, 'Dune']) {
        const label = labelOf(page, value);
        await label.hover();
        await settle(label);
        expect(await style(label, 'color', 'background-color'), value).toEqual(disabled);
        await expect(label, value).toHaveCSS('cursor', 'default');
        await expect(page.locator(`#${value}`), value).toHaveCSS('cursor', 'default');
    }
    // An off card keeps the edge it has at rest under a pointer, and a checked one is not chosen.
    const resting = await style(labelOf(page, 'Small'), 'border-color', 'box-shadow');
    for (const value of ['Large', 'Huge']) {
        const card = labelOf(page, value);
        await card.hover();
        await settle(card);
        expect(await style(card, 'border-color', 'box-shadow'), value).toEqual(resting);
    }
});

test('fades a box marked aria-disabled in a choice to half and draws it in the muted color, and gives a bare one the plain pointer alone', async ({
    page,
}) => {
    await writePage(page, { title: 'Filters', body: OFF_CHOICES });
    const muted = await colorOf(page, 'var(--dk-muted)');
    for (const value of MARKED) {
        const control = page.locator(`#${value}`);
        expect(await style(control, 'opacity', 'accent-color'), value).toEqual({
            opacity: '0.5',
            'accent-color': muted,
        });
    }
    const bare = page.locator('#Bare');
    const live = await style(page.locator('#Acme'), 'opacity', 'accent-color');
    expect(live['opacity']).toBe('1');
    expect(live['accent-color']).not.toBe(muted);
    // A bare box is drawn as a live one is, but for its pointer.
    expect(await style(bare, 'opacity', 'accent-color')).toEqual(live);
    await expect(bare).toHaveCSS('cursor', 'default');
    await expect(labelOf(page, 'Bare')).toHaveCSS('cursor', 'default');
});

test(
    'keeps a box marked aria-disabled whole and muted with keyboard focus, its ring unfaded',
    // WebKit's Tab passes over a checkbox and a radio, so no keyboard reaches one there.
    { tag: '@no-webkit' },
    async ({ page }) => {
        await writePage(page, { title: 'Filters', body: OFF_CHOICES });
        const muted = await colorOf(page, 'var(--dk-muted)');
        for (const value of ['Cord', 'Express']) {
            const control = page.locator(`#${value}`);
            await control.focus();
            await page.keyboard.press('Shift+Tab');
            await page.keyboard.press('Tab');
            await expect(control, value).toBeFocused();
            expect(await style(control, 'opacity', 'accent-color', 'outline-style'), value).toEqual(
                { opacity: '1', 'accent-color': muted, 'outline-style': 'solid' }
            );
        }
    }
);

test(
    "draws the words of a choice marked aria-disabled in the system's gray in forced colors",
    { tag: '@no-webkit' },
    async ({ page }) => {
        await forceColors(page);
        await writePage(page, { title: 'Filters', body: OFF_CHOICES });
        const gray = await colorOf(page, 'GrayText');
        for (const value of MARKED)
            await expect(labelOf(page, value), value).toHaveCSS('color', gray);
        await expect(labelOf(page, 'Acme')).not.toHaveCSS('color', gray);
    }
);
