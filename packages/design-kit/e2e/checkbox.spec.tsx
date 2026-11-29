import AxeBuilder from '@axe-core/playwright';
import {
    expect,
    type LaunchOptions,
    type Page,
    type PlaywrightWorkerOptions,
    test,
} from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { CheckboxField, ChoiceField, InputField } from '../src/react.js';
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
    withoutHas,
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
 * with its box beside the first line of its words, as a choice field's option has it.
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
<p class="dk-visually-hidden screen-status" role="status"></p></main>`,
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

const heard = (page: Page) => page.evaluate(() => (window as unknown as { heard: string[] }).heard);

test('names the box by its label alone, describes it by its hint, and draws no group', async ({
    page,
}) => {
    await open(page);
    const double = page.getByRole('checkbox', { name: 'Score the last round double', exact: true });
    await expect(double).toHaveAccessibleName('Score the last round double');
    await expect(double).toHaveAccessibleDescription('Every bid in round 10 counts twice');
    await expect(page.locator('#double').locator('xpath=../..')).toMatchAriaSnapshot(`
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
    // Above the box, before its label and never inside it, where it would join the box's name.
    expect(
        await page.locator('#agree-error').evaluate((error) => ({
            before: error.nextElementSibling?.matches('label.dk-choice') ?? false,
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
        const field = await box(page.locator('#double').locator('xpath=../..'));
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
    const words = await box(page.locator('label[for="double"] > span'));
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

test('draws an invalid box with a dashed line and one that is off in the system color for it, in forced colors', async ({
    page,
    browserName,
}) => {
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
});

test('passes the audit unchecked, checked, refused, off and read only, in both themes', async ({
    page,
}) => {
    for (const theme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: theme });
        await open(page);
        expect((await new AxeBuilder({ page }).analyze()).violations, theme).toEqual([]);
        await page.locator('#double').check();
        await page.getByRole('button', { name: 'Start' }).click();
        await expect(page.locator('#agree-error')).toBeVisible();
        expect((await new AxeBuilder({ page }).analyze()).violations, theme).toEqual([]);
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
    const words = await box(page.locator('label[for="double"] > span'));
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

/** What a project gives the browser it launches. */
type LaunchUse = Partial<Pick<PlaywrightWorkerOptions, 'launchOptions' | 'headless' | 'channel'>>;

/**
 * The launch of the project's own Firefox, its build, its flags and its preferences, with a thumb
 * for its pointer by the preference Firefox's own tests of the pointer query set.
 */
const thumbOf = ({ launchOptions = {}, headless, channel }: LaunchUse): LaunchOptions => ({
    ...launchOptions,
    ...(headless === undefined ? {} : { headless }),
    ...(channel === undefined ? {} : { channel }),
    firefoxUserPrefs: {
        ...launchOptions.firefoxUserPrefs,
        'ui.primaryPointerCapabilities': 1,
        'ui.allPointerCapabilities': 1,
    },
});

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

test('sits a box beside the first line of words that wrap at 320 wide, in a checkbox field and a choice field, and leaves a tapped choice unlit under a coarse pointer', async ({
    browser,
    browserName,
    playwright,
}) => {
    // Firefox emulates no touch screen, so a Firefox of its own takes a thumb for its pointer.
    const thumbed =
        browserName === 'firefox'
            ? await playwright.firefox.launch(thumbOf(test.info().project.use))
            : undefined;
    try {
        const context = thumbed
            ? await thumbed.newContext()
            : await browser.newContext({ hasTouch: true, isMobile: true });
        try {
            const page = await context.newPage();
            await openWrapping(page, 320);
            expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
            await besideFirstLine(page);
            await lights(page, false);
        } finally {
            await context.close();
        }
    } finally {
        await thumbed?.close();
    }
});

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
        body: `<main class="dk-page"><h1>House rules</h1><form><fieldset class="dk-field dk-choice-field"><legend class="dk-field-label">End of the game</legend><label class="dk-choice"><input type="radio" name="end" id="score" value="score"><span>At a score</span></label><label class="dk-choice"><input type="radio" name="end" id="rounds" value="rounds"><span>After ten rounds</span></label></fieldset></form></main>`,
        script: 'window.ready = true;',
    });
    await page.waitForFunction(() => 'ready' in window);
    const step = await lengthOf(page, 'var(--dk-space-2)');
    for (const id of ['score', 'rounds']) {
        const control = page.locator(`#${id}`);
        const label = await box(control.locator('xpath=..'));
        // The words as drawn, since their span is as wide as the column the grid gives it.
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
<label class="dk-choice"><input type="radio" name="end" id="score" value="score"><span>At a score</span><span class="mark">New</span></label>
<label class="dk-choice"><input type="radio" name="end" id="agreed" value="agreed"><span>When a player reaches the score the table agreed on</span><span class="mark">New</span></label>
<label class="dk-choice"><input type="radio" name="end" id="spaced" value="spaced"><span style="line-height: 2">When a player reaches the score the table agreed on</span></label>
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
<label class="dk-choice marked"><input type="radio" name="end" id="score" value="score"><span>At a score</span></label>
<label class="dk-choice marked"><input type="radio" name="end" id="agreed" value="agreed"><span>When a player reaches the score the table agreed on</span></label>
<label class="dk-choice marked"><input type="radio" name="end" id="spaced" value="spaced"><span style="line-height: 2">When a player reaches the score the table agreed on</span></label>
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
            // The choice ends with its strut, a column of no width a gap past the mark.
            end:
                element.getBoundingClientRect().right -
                Number.parseFloat(getComputedStyle(element).paddingRight) -
                Number.parseFloat(getComputedStyle(element).columnGap),
        };
    });
    expect(drawn.lines).toBe(1);
    expect(Math.abs(after.end - after.width - drawn.wordsEnd - step)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(drawn.box - drawn.firstLine)).toBeLessThanOrEqual(0.5);
    await expect(page.locator('#score')).toHaveAccessibleName('At a score New');
});

/** Choices whose words a page writes straight in the label, with no span around them. */
const BARE = `<main class="dk-page"><h1>House rules</h1><form><fieldset class="dk-field dk-choice-field"><legend class="dk-field-label">End of the game</legend><div class="dk-choices">
<label class="dk-choice"><input type="radio" name="end" id="bare-short" value="short"> After ten rounds</label>
<label class="dk-choice"><input type="radio" name="end" id="bare-long" value="long"> When a player reaches the score the table agreed on</label>
</div></fieldset></form></main>`;

/**
 * Where the box of the choice whose control has the id sits, by its middle, against the middle of
 * the first line of the words written after it and the middle of its label, with their lines and
 * the label's height.
 */
const placedBare = (page: Page, id: string) =>
    page.evaluate((id) => {
        const control = document.getElementById(id);
        const label = control?.closest('label');
        if (!control || !label?.lastChild) throw new Error(`expected the choice ${id}`);
        const range = document.createRange();
        range.setStartAfter(control);
        range.setEndAfter(label.lastChild);
        const rects = [...range.getClientRects()].filter((rect) => rect.width > 0);
        const [first] = rects;
        if (!first) throw new Error(`expected the words of ${id} to be drawn`);
        const middle = (rect: DOMRect) => rect.top + rect.height / 2;
        return {
            box: middle(control.getBoundingClientRect()),
            firstLine: middle(first),
            label: middle(label.getBoundingClientRect()),
            height: label.getBoundingClientRect().height,
            // A line starts at each piece of the words more than half a line below the one before.
            lines: rects
                .map((rect) => rect.top)
                .sort((a, b) => a - b)
                .filter(
                    (top, at, tops) => at === 0 || top > (tops[at - 1] ?? top) + first.height / 2
                ).length,
        };
    }, id);

test('sits the box beside the first line of words written straight in the label, and a line of them in its middle', async ({
    page,
}) => {
    for (const [width, tall] of [
        [1280, 36],
        [320, 44],
    ] as const) {
        await page.setViewportSize({ width, height: 900 });
        await servePage(page, { title: 'House rules', body: BARE, script: 'window.ready = true;' });
        await page.waitForFunction(() => 'ready' in window);
        const at = `${String(width)} wide`;
        const short = await placedBare(page, 'bare-short');
        expect(short.lines, at).toBe(1);
        expect(Math.abs(short.height - tall), at).toBeLessThanOrEqual(0.5);
        expect(Math.abs(short.box - short.label), at).toBeLessThanOrEqual(0.5);
        expect(Math.abs(short.firstLine - short.label), at).toBeLessThanOrEqual(0.5);
        const long = await placedBare(page, 'bare-long');
        if (width === 320) expect(long.lines, at).toBeGreaterThan(1);
        expect(Math.abs(long.box - long.firstLine), at).toBeLessThanOrEqual(0.5);
    }
});

/**
 * Where the box of the choice whose control has the id sits, by its middle and its edges, against
 * the middle of the first line of its words, wherever in the label they are written, and the lines
 * they take, with where the words start and the label's padding starts.
 */
const around = (page: Page, id: string) =>
    page.evaluate((id) => {
        const control = document.getElementById(id);
        const label = control?.closest('label');
        if (!control || !label) throw new Error(`expected the choice ${id}`);
        const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
        const rects: DOMRect[] = [];
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (!node.textContent?.trim()) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            rects.push(...[...range.getClientRects()].filter((rect) => rect.width > 0));
        }
        const [first] = rects;
        if (!first) throw new Error(`expected the words of ${id} to be drawn`);
        const drawn = control.getBoundingClientRect();
        const whole = label.getBoundingClientRect();
        return {
            box: drawn.top + drawn.height / 2,
            boxStart: drawn.left,
            boxEnd: drawn.right,
            firstLine: first.top + first.height / 2,
            wordsStart: Math.min(...rects.map((rect) => rect.left)),
            wordsEnd: Math.max(...rects.map((rect) => rect.right)),
            // A line starts at each piece of the words more than half a line below the one before.
            lines: rects
                .map((rect) => rect.top)
                .sort((a, b) => a - b)
                .filter(
                    (top, at, tops) => at === 0 || top > (tops[at - 1] ?? top) + first.height / 2
                ).length,
            padded: whole.left + Number.parseFloat(getComputedStyle(label).paddingLeft),
        };
    }, id);

const LONG = 'When a player reaches the score the table agreed on';

test('draws words a page writes before the control before it, as they are read, with the box on their first line', async ({
    page,
}) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await servePage(page, {
        title: 'House rules',
        body: `<main class="dk-page"><h1>House rules</h1><form>
<label class="dk-choice"><span>Keep score</span><input type="checkbox" id="first-short"></label>
<label class="dk-choice"><span>${LONG}</span><input type="checkbox" id="first-long"></label>
</form></main>`,
        script: 'window.ready = true;',
    });
    await page.waitForFunction(() => 'ready' in window);
    for (const [id, many] of [
        ['first-short', false],
        ['first-long', true],
    ] as const) {
        const drawn = await around(page, id);
        expect(drawn.lines > 1, id).toBe(many);
        expect(drawn.wordsEnd, id).toBeLessThanOrEqual(drawn.boxStart);
        // The words start at the choice's padding, with no column held empty before them.
        expect(Math.abs(drawn.wordsStart - drawn.padded), id).toBeLessThanOrEqual(0.5);
        expect(Math.abs(drawn.box - drawn.firstLine), id).toBeLessThanOrEqual(0.5);
    }
});

test('sits the box first and beside the first line of words after a hidden input the page writes before it', async ({
    page,
}) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await servePage(page, {
        title: 'House rules',
        body: `<main class="dk-page"><h1>House rules</h1><form>
<label class="dk-choice"><input type="hidden" name="kept" value="0"><input type="checkbox" name="kept" id="kept-span"><span>${LONG}</span></label>
<label class="dk-choice"><input type="hidden" name="bare" value="0"><input type="checkbox" name="bare" id="kept-bare"> ${LONG}</label>
</form></main>`,
        script: 'window.ready = true;',
    });
    await page.waitForFunction(() => 'ready' in window);
    const step = await lengthOf(page, 'var(--dk-space-2)');
    for (const id of ['kept-span', 'kept-bare']) {
        const drawn = await around(page, id);
        expect(drawn.lines, id).toBeGreaterThan(1);
        expect(Math.abs(drawn.boxStart - drawn.padded), id).toBeLessThanOrEqual(0.5);
        expect(Math.abs(drawn.wordsStart - drawn.boxEnd - step), id).toBeLessThanOrEqual(0.5);
        expect(Math.abs(drawn.box - drawn.firstLine), id).toBeLessThanOrEqual(0.5);
    }
});

test('keeps words written straight in the label beside the box in a browser without :has(), on their line when they take one', async ({
    page,
}) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await servePage(page, { title: 'House rules', body: BARE, script: 'window.ready = true;' });
    await page.waitForFunction(() => 'ready' in window);
    await withoutHas(page);
    const step = await lengthOf(page, 'var(--dk-space-2)');
    for (const id of ['bare-short', 'bare-long']) {
        const drawn = await around(page, id);
        expect(Math.abs(drawn.wordsStart - drawn.boxEnd - step), id).toBeLessThanOrEqual(0.5);
    }
    const short = await around(page, 'bare-short');
    expect(short.lines).toBe(1);
    expect(Math.abs(short.box - short.firstLine)).toBeLessThanOrEqual(0.5);
});

test('draws words written straight in the label before the control before it, with the box on their first line', async ({
    page,
}) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await servePage(page, {
        title: 'House rules',
        body: `<main class="dk-page"><h1>House rules</h1><form>
<label class="dk-choice">Keep score <input type="checkbox" id="bare-first-short"></label>
<label class="dk-choice">${LONG} <input type="checkbox" id="bare-first-long"></label>
</form></main>`,
        script: 'window.ready = true;',
    });
    await page.waitForFunction(() => 'ready' in window);
    for (const [id, many] of [
        ['bare-first-short', false],
        ['bare-first-long', true],
    ] as const) {
        const drawn = await around(page, id);
        expect(drawn.lines > 1, id).toBe(many);
        expect(drawn.wordsEnd, id).toBeLessThanOrEqual(drawn.boxStart);
        expect(Math.abs(drawn.wordsStart - drawn.padded), id).toBeLessThanOrEqual(0.5);
        expect(Math.abs(drawn.box - drawn.firstLine), id).toBeLessThanOrEqual(0.5);
    }
});

test('sits the box beside the first line of words written straight in the label with a hidden input after them', async ({
    page,
}) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await servePage(page, {
        title: 'House rules',
        body: `<main class="dk-page"><h1>House rules</h1><form><label class="dk-choice"><input type="checkbox" name="kept" id="hidden-after"> ${LONG}<input type="hidden" name="kept" value="0"></label></form></main>`,
        script: 'window.ready = true;',
    });
    await page.waitForFunction(() => 'ready' in window);
    const drawn = await around(page, 'hidden-after');
    expect(drawn.lines).toBeGreaterThan(1);
    expect(Math.abs(drawn.boxStart - drawn.padded)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(drawn.box - drawn.firstLine)).toBeLessThanOrEqual(0.5);
});
