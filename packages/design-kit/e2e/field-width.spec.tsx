import { expect, type Page, test } from '@playwright/test';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
    Button,
    CheckboxField,
    ChoiceField,
    InputField,
    SelectField,
    StepperField,
    TextareaField,
} from '../src/react.js';
import { lengthOf, servePage, sheet, sideways } from './page.js';
import { doubled } from './text-size.js';

/*
 * Every field form in a box that takes its width from what it holds, and in one that squeezes it.
 * A field reports its longest word to a frame that sizes itself by its content, so a table that
 * scrolls, an inline block, a float, a popover near the screen's edge and a track sized to its
 * content each keep a short word whole in its label, legend, hint, error, choices and options, at
 * once and twice the text size, left to right and right to left, and at every root size from 12 to
 * 24px no word breaks and none wraps with room to spare. A long code at 320 wide stays inside its
 * field, with the base sheet and without it, and the page never scrolls sideways. A field still
 * gives way to a squeeze, an auto track in a narrow grid and a row beside a wide picture, with
 * nothing pushed sideways. A column of choices, a row of them and a checkbox field draw every box
 * where they always have, the list a checkbox field holds its label in adds nothing to the
 * accessible tree, and a checkbox field written by hand without that list keeps a long code inside
 * it too.
 */

const SHORT = 'Unavailable';
const LONG = 'Warehouse_reference_for_the_supplier_who_sends_this_product_each_season';

/** A checkbox field written as a page writes one with two boxes, the second a short one. */
const twoBoxes = (word: string, choice: string): string =>
    `<div class="dk-field"><div class="dk-choices"><label class="dk-choice" for="keep" id="keep-label"><input type="checkbox" id="keep" name="keep" aria-describedby="keep-hint"><span class="dk-choice-words">${choice}</span></label><label class="dk-choice" for="name" id="name-label"><input type="checkbox" id="name" name="name" aria-describedby="keep-hint"><span class="dk-choice-words">Name</span></label></div><p class="dk-field-hint" id="keep-hint">Shown ${word}</p></div>`;

/**
 * Each field form, drawn with the word given in every place it carries words, and the word given
 * for a choice's own words, which a long code leaves short since a choice breaks its own words.
 */
const FORMS: readonly (readonly [
    string,
    (word: string, choice: string) => ReactElement | string,
])[] = [
    [
        'a column of choices',
        (word, choice) => (
            <ChoiceField
                id="columns"
                name="columns"
                label={word}
                hint={`Shown ${word}`}
                error={`Check ${word}`}
                type="checkbox"
                choices={[
                    { id: 'keep', value: 'keep', label: choice },
                    { id: 'name', value: 'name', label: 'Name' },
                ]}
            />
        ),
    ],
    [
        'a row of choices',
        (word, choice) => (
            <ChoiceField
                id="columns"
                name="columns"
                label={word}
                hint={`Shown ${word}`}
                type="checkbox"
                row
                choices={[
                    { id: 'name', value: 'name', label: 'Name' },
                    { id: 'keep', value: 'keep', label: choice },
                    { id: 'price', value: 'price', label: 'Price' },
                ]}
            />
        ),
    ],
    [
        'a checkbox field with a hint',
        (word, choice) => (
            <CheckboxField id="keep" name="keep" label={choice} hint={`Shown ${word}`} />
        ),
    ],
    [
        'a checkbox field with an error',
        (word, choice) => (
            <CheckboxField
                id="keep"
                name="keep"
                label={choice}
                hint={`Shown ${word}`}
                error={`Check ${word}`}
            />
        ),
    ],
    ['a checkbox field with a second box', twoBoxes],
    [
        'a text field',
        (word) => (
            <InputField
                id="item"
                name="item"
                label={word}
                hint={`Shown ${word}`}
                error={`Check ${word}`}
            />
        ),
    ],
    [
        'a select with a long option',
        (word) => (
            <SelectField id="state" name="state" label={word} hint={`Shown ${word}`}>
                <option>{word}</option>
            </SelectField>
        ),
    ],
    [
        'a select with a button beside it',
        (word) => (
            <SelectField
                id="state"
                name="state"
                label={word}
                hint={`Shown ${word}`}
                action={<Button type="submit">Go</Button>}
            >
                <option>{word}</option>
            </SelectField>
        ),
    ],
    [
        'a textarea field',
        (word) => (
            <TextareaField
                id="note"
                name="note"
                label={word}
                hint={`Shown ${word}`}
                error={`Check ${word}`}
            />
        ),
    ],
    [
        'a stepper field with its buttons',
        (word) => (
            <StepperField
                id="count"
                name="count"
                label={word}
                hint={`Shown ${word}`}
                error={`Check ${word}`}
                defaultValue={3}
                min={0}
                max={99}
            />
        ),
    ],
    [
        'an inline stepper with a hint and an error',
        (word) => (
            <StepperField
                id="count"
                name="count"
                label={word}
                hint={`Shown ${word}`}
                error={`Check ${word}`}
                inline
                defaultValue={3}
                min={0}
                max={99}
            />
        ),
    ],
];

/** Each form's markup, with the word given in every place and the choice's word given. */
const markupOf = (
    form: (word: string, choice: string) => ReactElement | string,
    word: string,
    choice = word
): string => {
    const drawn = form(word, choice);
    return typeof drawn === 'string' ? drawn : renderToStaticMarkup(drawn);
};

/**
 * Shows a stepper's buttons, as attaching it does, so a page written without the controls draws
 * the stepper a visitor uses, and opens a popover the page holds.
 */
const SHOW = `for (const button of document.querySelectorAll('.dk-stepper > .dk-button')) button.hidden = false;
document.querySelector('[popover]')?.showPopover();`;

/** A page around the body given, with the kit's sheets or only those given, its steppers shown. */
const draw = async (
    page: Page,
    body: string,
    {
        dir = 'ltr',
        width = 320,
        sheets,
    }: {
        readonly dir?: 'ltr' | 'rtl';
        readonly width?: number;
        readonly sheets?: string;
    } = {}
): Promise<void> => {
    await page.setViewportSize({ width, height: 900 });
    // A phone lays the page out at its own width only where the page asks it to.
    const head = '<meta name="viewport" content="width=device-width">';
    const main = `<main class="dk-page"><h1>Stock</h1>${body}</main>`;
    if (sheets === undefined)
        await servePage(page, {
            title: 'Stock',
            dir,
            head,
            body: main,
            script: `${SHOW}\nwindow.ready = true;`,
        });
    else
        await page.setContent(
            `<!doctype html><html lang="en" dir="${dir}"><head>${head}<title>Stock</title>` +
                `<style>${sheets}</style></head><body>${main}<script>${SHOW}\nwindow.ready = true;</script></body></html>`
        );
    await page.waitForFunction(() => 'ready' in window);
};

/**
 * The kit's tokens and components without its base, and the base's rule for words out of sight,
 * read with the rest of its selector list, which a page that leaves the base out writes itself, so
 * a stepper's buttons keep their names out of sight.
 */
const hidden = /\.dk-visually-hidden[^{]*\{[^}]*\}/.exec(sheet('base.css'))?.[0];
if (hidden === undefined) throw new Error("expected the base sheet's rule for words out of sight");
const BARE = `${sheet('tokens.css')}${sheet('components.css')}${hidden}`;

/** Each frame that takes its width from what it holds, around a field. */
const SIZED: readonly (readonly [string, (field: string) => string])[] = [
    [
        'a table that scrolls',
        (field) =>
            `<div class="dk-table-scroll" role="region" aria-label="Stock" tabindex="0"><table class="dk-table"><thead><tr><th scope="col">Item</th><th scope="col">Actions</th></tr></thead><tbody><tr><td>A shelf of boxed sets that the shop keeps in the back room until a player asks for one by name</td><td>${field}</td></tr></tbody></table></div>`,
    ],
    [
        'an inline block',
        (field) =>
            `<div style="width: 1px"><div style="display: inline-block">${field}</div></div>`,
    ],
    [
        'a float',
        (field) => `<div style="width: 1px"><div style="float: inline-start">${field}</div></div>`,
    ],
    [
        'a popover near the screen edge',
        (field) =>
            `<div popover="manual" style="margin: 0; inset: 0 auto auto 290px">${field}</div>`,
    ],
    [
        'a min-content grid track',
        (field) =>
            `<div style="display: grid; grid-template-columns: min-content 1fr"><div>${field}</div><p>Rest</p></div>`,
    ],
];

/**
 * Each frame that squeezes a field narrower than its words, the width it is drawn at, it, and
 * whether it leaves a stepper's least width room on the screen, as the narrow grid at 320 wide does
 * and the row beside a picture at 700 does not.
 */
const SQUEEZES: readonly (readonly [string, number, (field: string) => string, boolean])[] = [
    [
        'an auto grid track in a narrow grid',
        320,
        (field) =>
            `<div class="squeeze" style="display: grid; grid-template-columns: auto; width: 1px">${field}</div>`,
        true,
    ],
    [
        'a flex row beside a wide picture',
        700,
        (field) =>
            `<div class="squeeze" style="display: flex"><div class="picture" style="flex: none; width: 600px; height: 1rem"></div>${field}</div>`,
        false,
    ],
];

/**
 * The words in the field that break across lines, each with what holds it, and a select drawn
 * narrower than its options, which cuts its words rather than breaking them.
 */
const brokenWords = (page: Page) =>
    page.evaluate(() => {
        const broken: string[] = [];
        const field = document.querySelector('.dk-field');
        if (!field) throw new Error('expected a field');
        const walker = document.createTreeWalker(field, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            const parent = node.parentElement;
            if (!parent || parent.closest('.dk-visually-hidden, [hidden], option')) continue;
            for (const match of (node.textContent ?? '').matchAll(/\S+/g)) {
                const range = document.createRange();
                range.setStart(node, match.index);
                range.setEnd(node, match.index + match[0].length);
                const tops = new Set(
                    [...range.getClientRects()].map((rect) => Math.round(rect.top))
                );
                if (tops.size > 1)
                    broken.push(`${match[0]} in ${parent.className || parent.localName}`);
            }
        }
        for (const select of document.querySelectorAll<HTMLSelectElement>('.dk-field select')) {
            const drawn = select.getBoundingClientRect().width;
            // The same select alone in the page, as wide as its widest option.
            const alone = select.cloneNode(true) as HTMLSelectElement;
            alone.style.cssText = 'position: absolute; inset: 0 auto auto 0; width: max-content';
            document.body.append(alone);
            const own = alone.getBoundingClientRect().width;
            alone.remove();
            if (drawn < own - 0.5)
                broken.push(`the select's option, ${String(drawn)} of ${String(own)}`);
        }
        return broken;
    });

/**
 * How far past the field each part of it, its boxes and its words, is drawn, and how far past the
 * screen the field is. A choice's highlight reaches past its field by the choice's own padding on
 * purpose, so a choice's box is measured less that padding.
 */
const past = (page: Page) =>
    page.evaluate(() => {
        const field = document.querySelector('.dk-field');
        if (!field) throw new Error('expected a field');
        const outer = field.getBoundingClientRect();
        const beyond = (rect: DOMRect, slack = 0) =>
            Math.max(0, Math.max(outer.left - rect.left, rect.right - outer.right) - slack);
        const away = (node: Node) =>
            node.parentElement?.closest('.dk-visually-hidden, [hidden], option') ?? null;
        const parts: string[] = [];
        for (const part of field.querySelectorAll('*')) {
            if (part.closest('.dk-visually-hidden, [hidden], option')) continue;
            const box = part.getBoundingClientRect();
            if (box.width === 0) continue;
            const slack = part.matches('.dk-choice')
                ? Number.parseFloat(getComputedStyle(part).paddingInlineStart)
                : 0;
            const far = beyond(box, slack);
            if (far > 0.5) parts.push(`${part.className || part.localName} ${far.toFixed(1)}`);
        }
        const walker = document.createTreeWalker(field, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (away(node) || !node.textContent?.trim()) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            const far = beyond(range.getBoundingClientRect());
            if (far > 0.5) parts.push(`the words ${node.textContent.trim()} ${far.toFixed(1)}`);
        }
        const screen = document.documentElement.clientWidth;
        return { parts, screen: Math.max(0, -outer.left, outer.right - screen) };
    });

/**
 * The room a squeeze leaves a field, its frame's width less the picture beside it, and what the
 * field takes: its width, how far past the screen it is, its stepper's width and narrowest button,
 * how far the stepper reaches past the field, and how far its inline start lies before the room's.
 */
const squeezed = (page: Page) =>
    page.evaluate(() => {
        const frame = document.querySelector('.squeeze')?.getBoundingClientRect();
        const field = document.querySelector('.dk-field')?.getBoundingClientRect();
        if (!frame || !field) throw new Error('expected a field in a squeeze');
        const picture = document.querySelector('.picture')?.getBoundingClientRect().width ?? 0;
        const stepper = document.querySelector('.dk-stepper')?.getBoundingClientRect();
        const buttons = [...document.querySelectorAll('.dk-stepper > .dk-button')].map(
            (button) => button.getBoundingClientRect().width
        );
        const rtl = getComputedStyle(document.body).direction === 'rtl';
        const room = frame.width - picture;
        // The room starts after the picture, at the frame's inline end less the room.
        const roomStart = rtl ? frame.left + room : frame.right - room;
        return {
            room,
            stepper: stepper?.width ?? 0,
            before: stepper
                ? Math.max(0, rtl ? stepper.right - roomStart : roomStart - stepper.left)
                : 0,
            field: field.width,
            screen: Math.max(0, -field.left, field.right - document.documentElement.clientWidth),
            buttons: Math.min(...buttons),
            stepperPast: stepper
                ? Math.max(0, field.left - stepper.left, stepper.right - field.right)
                : 0,
        };
    });

/** The field's every part inside it, the field inside the screen, and no sideways scroll. */
const inside = async (page: Page): Promise<void> => {
    const drawn = await past(page);
    expect(drawn.parts, 'the parts drawn past the field').toEqual([]);
    expect(drawn.screen, 'the field past the screen').toBeLessThanOrEqual(0.5);
    expect(await sideways(page)).toBe(0);
};

for (const dir of ['ltr', 'rtl'] as const) {
    const way = dir === 'ltr' ? 'left to right' : 'right to left';
    for (const [name, form] of FORMS) {
        for (const scale of [1, 2] as const) {
            const size = scale === 1 ? 'the usual' : 'twice the';
            test(`keeps a short word whole in ${name} in every frame that sizes it by its content, at ${size} text size, ${way}`, async ({
                page,
                browserName,
            }) => {
                for (const [frame, around] of SIZED) {
                    await draw(page, around(markupOf(form, SHORT)), { dir });
                    if (scale === 2) await doubled(page, browserName);
                    expect(await brokenWords(page), frame).toEqual([]);
                }
            });

            // Kept in WebKit, which breaks the code in the Mac's system font. Firefox breaks it in
            // Chromium's fonts.
            test(
                `keeps a long code inside ${name} at 320 wide and ${size} text size, ${way}, with nothing pushed sideways`,
                { tag: '@no-firefox' },
                async ({ page, browserName }) => {
                    await draw(page, `<form>${markupOf(form, LONG, 'Keep')}</form>`, { dir });
                    if (scale === 2) await doubled(page, browserName);
                    await inside(page);
                }
            );

            // Kept in WebKit, which breaks the code in the Mac's system font. Firefox breaks it in
            // Chromium's fonts.
            test(
                `keeps a long code inside ${name} at 320 wide and ${size} text size on a page that loads the kit's components without its base, ${way}`,
                { tag: '@no-firefox' },
                async ({ page, browserName }) => {
                    await draw(page, `<form>${markupOf(form, LONG, 'Keep')}</form>`, {
                        dir,
                        sheets: BARE,
                    });
                    if (scale === 2) await doubled(page, browserName);
                    await inside(page);
                }
            );
        }

        // Kept in WebKit, which fits the squeezed words in the Mac's system font. Firefox fits them
        // in Chromium's fonts.
        test(
            `gives way to a squeeze in ${name}, with nothing pushed sideways, ${way}`,
            { tag: '@no-firefox' },
            async ({ page }) => {
                for (const [frame, width, around, fits] of SQUEEZES) {
                    await draw(page, around(markupOf(form, SHORT, 'Keep')), { dir, width });
                    const drawn = await squeezed(page);
                    if (name.includes('stepper')) {
                        // A stepper keeps its least width in any squeeze, its buttons at a thumb's
                        // width, and its field holds it, inline or not, starting in the room.
                        expect(drawn.buttons, frame).toBeGreaterThanOrEqual(44);
                        expect(
                            drawn.stepperPast,
                            `${frame}: the stepper past its field`
                        ).toBeLessThanOrEqual(0.5);
                        expect(
                            drawn.before,
                            `${frame}: the stepper before its room`
                        ).toBeLessThanOrEqual(0.5);
                        if (fits) {
                            expect(
                                drawn.screen,
                                `${frame}: the field past the screen`
                            ).toBeLessThanOrEqual(0.5);
                            expect(await sideways(page), frame).toBe(0);
                        } else {
                            // Main scrolls here too, since the stepper's least width is wider than
                            // the room: the page scrolls by no more than the stepper runs past its
                            // room.
                            expect(await sideways(page), frame).toBeLessThanOrEqual(
                                Math.ceil(drawn.stepper - drawn.room)
                            );
                        }
                        continue;
                    }
                    expect(drawn.field, `${frame}: the field's width`).toBeLessThanOrEqual(
                        drawn.room + 0.5
                    );
                    expect(drawn.screen, `${frame}: the field past the screen`).toBeLessThanOrEqual(
                        0.5
                    );
                    expect(await sideways(page), frame).toBe(0);
                }
            }
        );
    }
}

for (const dir of ['ltr', 'rtl'] as const)
    test(`moves the button under a select whose option is too long for both, inside the field at 320 wide, ${dir === 'ltr' ? 'left to right' : 'right to left'}`, async ({
        page,
    }) => {
        await draw(
            page,
            `<form>${renderToStaticMarkup(
                <SelectField
                    id="state"
                    name="state"
                    label="State"
                    action={<Button type="submit">Go</Button>}
                >
                    <option>{LONG}</option>
                </SelectField>
            )}</form>`,
            { dir }
        );
        const select = await page.locator('select').boundingBox();
        const button = await page.locator('.dk-field-action > .dk-button').boundingBox();
        if (!select || !button) throw new Error('expected the select and its button');
        expect(button.y, 'the button under the select').toBeGreaterThanOrEqual(
            select.y + select.height
        );
        await inside(page);
    });

/** A checkbox field written by hand as the kit drew it before, its label straight in the field. */
const handWritten = (word: string): string =>
    `<div class="dk-field"><p class="dk-field-error" id="keep-error"><span class="dk-visually-hidden">Error:</span> Check ${word}</p><label class="dk-choice" for="keep" id="keep-label"><input type="checkbox" id="keep" name="keep" aria-describedby="keep-hint keep-error" aria-invalid="true"><span class="dk-choice-words">Keep</span></label><p class="dk-field-hint" id="keep-hint">Shown ${word}</p></div>`;

for (const dir of ['ltr', 'rtl'] as const) {
    const way = dir === 'ltr' ? 'left to right' : 'right to left';
    for (const scale of [1, 2] as const) {
        const size = scale === 1 ? 'the usual' : 'twice the';
        for (const bare of [false, true]) {
            // Kept in WebKit, which breaks the code in the Mac's system font. Firefox breaks it in
            // Chromium's fonts.
            test(
                `keeps a long code inside a checkbox field written by hand without the list around its label, at 320 wide and ${size} text size${bare ? " on a page that loads the kit's components without its base" : ''}, ${way}, never scrolling sideways`,
                { tag: '@no-firefox' },
                async ({ page, browserName }) => {
                    await draw(page, `<form>${handWritten(LONG)}</form>`, {
                        dir,
                        ...(bare ? { sheets: BARE } : {}),
                    });
                    if (scale === 2) await doubled(page, browserName);
                    await inside(page);
                }
            );
        }
    }
}

/**
 * Where each choice sits against its field, measured from the field's inline start: each as wide as
 * its words and its box with nothing spare, starting where the field's words start less its
 * highlight's padding, and where a checkbox field's hint starts against the words of its box. Each
 * choice's height, the height its own parts give it, and the middle of its box are read too.
 */
const placed = (page: Page) =>
    page.evaluate(() => {
        const field = document.querySelector('.dk-field');
        if (!field) throw new Error('expected a field');
        const rtl = getComputedStyle(field).direction === 'rtl';
        const outer = field.getBoundingClientRect();
        // How far a point lies from the field's inline start.
        const along = (x: number) => (rtl ? outer.right - x : x - outer.left);
        // Rounded to a tenth, with no negative zero, which an engine gives where a length rounds up.
        const round = (n: number) => Math.round(n * 10) / 10 || 0;
        return [...field.querySelectorAll<HTMLElement>('.dk-choice')].map((choice) => {
            const drawn = choice.getBoundingClientRect();
            const padding = Number.parseFloat(getComputedStyle(choice).paddingInlineStart);
            choice.style.width = 'max-content';
            choice.style.maxWidth = 'none';
            choice.style.alignSelf = 'flex-start';
            const own = choice.getBoundingClientRect();
            choice.style.width = '';
            choice.style.maxWidth = '';
            choice.style.alignSelf = '';
            const words = choice.querySelector('.dk-choice-words');
            const range = document.createRange();
            if (words) range.selectNodeContents(words);
            const text = range.getBoundingClientRect();
            const control = choice.querySelector('input')?.getBoundingClientRect();
            const hint = field.querySelector<HTMLElement>(':scope > .dk-field-hint');
            const hinted = hint?.getBoundingClientRect();
            const hintStart =
                hint && hinted
                    ? along(rtl ? hinted.right : hinted.left) +
                      Number.parseFloat(getComputedStyle(hint).paddingInlineStart)
                    : null;
            const near = rtl ? drawn.right : drawn.left;
            const far = rtl ? drawn.left : drawn.right;
            return {
                spare: round(drawn.width - own.width),
                stretched: round(drawn.height - own.height),
                start: round(along(near) + padding),
                end: round(along(far) - padding),
                top: drawn.top,
                height: drawn.height,
                middle: control ? control.top + control.height / 2 : 0,
                hint:
                    hintStart === null
                        ? null
                        : round(hintStart - along(rtl ? text.right : text.left)),
            };
        });
    });

const PLACED: readonly (readonly [string, ReactElement])[] = [
    [
        'a column of choices',
        <ChoiceField
            id="end"
            name="end"
            label="End of the game"
            choices={[
                { id: 'score', value: 'score', label: 'At a score' },
                { id: 'rounds', value: 'rounds', label: 'After ten rounds' },
            ]}
        />,
    ],
    [
        'a row of choices',
        <ChoiceField
            id="end"
            name="end"
            label="End of the game"
            row
            choices={[
                { id: 'score', value: 'score', label: 'At a score' },
                { id: 'rounds', value: 'rounds', label: 'After ten rounds' },
            ]}
        />,
    ],
    [
        'a checkbox field',
        <CheckboxField
            id="double"
            name="double"
            label="Score the last round double"
            hint="Every bid in round 10 counts twice"
        />,
    ],
];

for (const dir of ['ltr', 'rtl'] as const) {
    const way = dir === 'ltr' ? 'left to right' : 'right to left';
    for (const [name, field] of PLACED)
        for (const width of [1280, 320])
            // Kept in WebKit, which sizes each choice by its words in the Mac's system font.
            // Firefox sizes them in Chromium's fonts.
            test(
                `draws ${name} at ${String(width)} wide with each choice as wide as its words, where the field's words start, ${way}`,
                { tag: '@no-firefox' },
                async ({ page }) => {
                    await draw(page, `<form>${renderToStaticMarkup(field)}</form>`, { dir, width });
                    const choices = await placed(page);
                    expect(choices.length).toBeGreaterThan(0);
                    for (const choice of choices) {
                        expect(choice.spare, 'the room past the words').toBe(0);
                        expect(choice.stretched, 'the room under the words').toBe(0);
                        if (choice.hint !== null)
                            expect(choice.hint, 'the hint against the words').toBe(0);
                    }
                    const [first, second] = choices;
                    expect(first?.start, 'the first choice against the field').toBe(0);
                    if (name === 'a row of choices') {
                        // Both choices share a line, a row's gap apart.
                        expect(second?.top).toBe(first?.top);
                        expect((second?.start ?? 0) - (first?.end ?? 0)).toBeCloseTo(
                            await lengthOf(page, 'var(--dk-space-5)'),
                            1
                        );
                    } else {
                        // Every choice of a column starts where the first does.
                        for (const choice of choices) expect(choice.start).toBe(0);
                    }
                }
            );

    for (const width of [1280, 320])
        for (const scale of [1, 2] as const)
            // Kept in WebKit, which wraps the two-line choice in the Mac's system font. Firefox
            // wraps it in Chromium's fonts.
            test(
                `keeps a one-line choice its own height beside a choice of two lines in a row, both starting level, at ${String(width)} wide and ${scale === 1 ? 'the usual' : 'twice the'} text size, ${way}`,
                { tag: '@no-firefox' },
                async ({ page, browserName }) => {
                    await draw(
                        page,
                        `<form>${renderToStaticMarkup(
                            <ChoiceField
                                id="columns"
                                name="columns"
                                label="Columns"
                                type="checkbox"
                                row
                                choices={[
                                    { id: 'brand', value: 'brand', label: 'Brand' },
                                    {
                                        id: 'price',
                                        value: 'price',
                                        label: (
                                            <>
                                                Price
                                                <br />
                                                before tax
                                            </>
                                        ),
                                    },
                                ]}
                            />
                        )}</form>`,
                        { dir, width }
                    );
                    if (scale === 2) await doubled(page, browserName);
                    const [brand, price] = await placed(page);
                    if (!brand || !price) throw new Error('expected both choices');
                    expect(brand.stretched, 'the room under the one-line words').toBe(0);
                    expect(price.stretched, 'the room under the two-line words').toBe(0);
                    // Where both share a line, they start level, the two-line choice's box beside
                    // its first line and the one-line choice's box in the middle of its own height,
                    // as a choice of one line always sits.
                    if (Math.abs(brand.top - price.top) < 1) {
                        expect(
                            Math.abs(brand.middle - (brand.top + brand.height / 2))
                        ).toBeLessThanOrEqual(0.5);
                        expect(price.middle - price.top).toBeLessThan(price.height / 2);
                    }
                }
            );
}

test("holds a checkbox field's label in a list that adds nothing to the accessible tree", async ({
    page,
}) => {
    await draw(
        page,
        `<form>${renderToStaticMarkup(
            <CheckboxField
                id="agree"
                name="agree"
                label="I agree to the house rules"
                hint="The host reads them out first"
                error="Check the box to go on."
            />
        )}</form>`,
        { width: 1280 }
    );
    const form = page.locator('form');
    await expect(page.locator('.dk-field > .dk-choices > label.dk-choice')).toHaveCount(1);
    const wrapped = await form.ariaSnapshot();
    // The same field with its label written straight in it.
    await page.evaluate(() => {
        const list = document.querySelector('.dk-choices');
        list?.replaceWith(...list.childNodes);
    });
    await expect(page.locator('.dk-choices')).toHaveCount(0);
    expect(wrapped).toBe(await form.ariaSnapshot());
});

/** Labels of one word and of several, which a sweep of root sizes draws in each frame. */
const LABELS = [
    'Brand',
    'Price',
    'Unavailable',
    'Keep this column',
    'Name of the item',
    'SKU',
    'Weight in grams',
    'Reorder level',
];

/** A column of choices, a checkbox field and a text field, each labeled by the words given. */
const sweptFields = (label: string): string =>
    renderToStaticMarkup(
        <>
            <ChoiceField
                id="columns"
                name="columns"
                label="Columns"
                type="checkbox"
                choices={[
                    { id: 'keep', value: 'keep', label },
                    { id: 'too', value: 'too', label: `${label} too` },
                ]}
            />
            <CheckboxField id="keep" name="keep" label={label} />
            <InputField id="item" name="item" label={label} />
        </>
    );

/** The frames a sweep draws each field in: a form, a float and a track sized to its content. */
const SWEPT = [
    (field: string) => `<form>${field}</form>`,
    (field: string) =>
        `<div style="width: 1px"><div style="float: inline-start">${field}</div></div><div style="clear: both"></div>`,
    (field: string) =>
        `<div style="display: grid; grid-template-columns: min-content 1fr"><div>${field}</div><p>Rest</p></div>`,
];

test('breaks no word and wraps none with room to spare at any root size from 12 to 24px', async ({
    page,
}) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const body = LABELS.flatMap((label) =>
        SWEPT.map(
            (around, at) => `<div data-frame="${String(at)}">${around(sweptFields(label))}</div>`
        )
    ).join('');
    await draw(page, body, { width: 1280 });
    const found: string[] = [];
    for (let root = 12; root <= 24; root += 0.25) {
        await page.evaluate((size) => {
            document.documentElement.style.fontSize = `${String(size)}px`;
        }, root);
        const wrong = await page.evaluate(() =>
            [...document.querySelectorAll('.dk-choice-words, .dk-field-label')].flatMap((words) => {
                const frame = words.closest<HTMLElement>('[data-frame]')?.dataset['frame'];
                const range = document.createRange();
                range.selectNodeContents(words);
                const lines = new Set(
                    [...range.getClientRects()].map((rect) => Math.round(rect.top))
                ).size;
                const count = words.textContent.trim().split(/\s+/).length;
                // A word broken takes more lines than there are words, and a form leaves room for
                // every label on one line.
                return lines > count || (frame === '0' && lines > 1)
                    ? [`${words.textContent} in frame ${frame ?? ''}`]
                    : [];
            })
        );
        found.push(...wrong.map((what) => `${String(root)}px: ${what}`));
    }
    expect(found).toEqual([]);
});
