import { expect, type Locator, type Page, test } from '@playwright/test';

import { reactExporting } from '../examples/fences.js';
import { bundle } from './bundle.js';
import { servePage } from './page.js';

/*
 * A choice that is off, pressed every way a visitor can, in each engine, since each press rests on
 * the engine's own order of events: a click on the box, a click on its words, Space, and an arrow
 * key onto a radio. The reference's React example as written, the page's own guards and the `off`
 * prop each keep the box and focus as they were and run no onChange, and the next press once on
 * runs onChange once. An arrow key moves past an off radio to the next one, and an off choice is
 * announced as unavailable with its reason in its name.
 */

let drawn = '';
let reference = '';

test.beforeAll(async () => {
    test.setTimeout(120_000);
    drawn = await bundle('choice-off-page.tsx', { development: true });
    reference = await bundle('./copied.tsx', {
        development: true,
        source: `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
${reactExporting('BrandFilter')}
createRoot(document.getElementById('root')).render(<StrictMode><BrandFilter /></StrictMode>);`,
    });
});

const open = (page: Page, script: string, { offLast = false } = {}) =>
    servePage(page, {
        title: 'Filters',
        head: offLast ? '<script>window.offLast = true;</script>' : '',
        body: '<div id="root"></div>',
        script,
    });

/** How many times each choice's onChange has run, by the name the page counts it under. */
const changes = (page: Page, name: string) =>
    page.evaluate(
        (counted) =>
            (window as unknown as { changes: Record<string, number> }).changes[counted] ?? 0,
        name
    );

type Press = 'the box' | 'its words' | 'Space';
const PRESSES: readonly Press[] = ['the box', 'its words', 'Space'];

/** A real click at the middle of what is given, which Playwright's own waits out on an off one. */
const tap = async (page: Page, target: Locator) => {
    const found = await target.boundingBox();
    if (found === null) throw new Error('expected the target to be drawn');
    await page.mouse.click(found.x + found.width / 2, found.y + found.height / 2);
};

const press = async (page: Page, control: Locator, how: Press) => {
    if (how === 'the box') await tap(page, control);
    else if (how === 'its words')
        await tap(page, page.locator('label', { has: control }).locator('.dk-choice-words'));
    else {
        await control.focus();
        await page.keyboard.press('Space');
    }
};

const turnOn = (page: Page) => page.getByRole('button', { name: 'Turn on' }).click();

test.describe("the reference's off choice as written", () => {
    for (const how of PRESSES)
        test(`keeps an off box as it was after a press on ${how}, and takes the next press`, async ({
            page,
        }) => {
            await open(page, reference);
            const acme = page.getByRole('checkbox', { name: 'Acme', exact: true });
            const bolt = page.getByRole('checkbox', { name: /Bolt/ });
            await acme.click();
            await expect(bolt).toHaveAttribute('aria-disabled', 'true');
            await press(page, bolt, how);
            await press(page, bolt, how);
            await expect(bolt).not.toBeChecked();
            await acme.click();
            await bolt.click();
            await expect(bolt).toBeChecked();
        });
});

/** The boxes that are off, by what each counts, its words, and whether `off` marks it. */
const BOXES = [
    ['guarded', 'Guarded box', false],
    ['offBox', 'Off box', true],
    ['offLoose', 'Off uncontrolled box', true],
    ['offSetting', 'Off setting', true],
] as const;

for (const [counted, name, offProp] of BOXES)
    for (const how of PRESSES)
        test(`${name}: a press on ${how} keeps the box and focus, and the next press once on runs onChange once`, async ({
            page,
        }) => {
            await open(page, drawn);
            const box = page.getByRole('checkbox', { name: new RegExp(`^${name}`) });
            await expect(box).toHaveAttribute('aria-disabled', 'true');
            await press(page, box, how);
            await expect(box).not.toBeChecked();
            if (how === 'Space') await expect(box).toBeFocused();
            const whileOff = await changes(page, counted);
            if (offProp) expect(whileOff).toBe(0);
            await turnOn(page);
            await expect(box).not.toHaveAttribute('aria-disabled', 'true');
            await box.click();
            await expect(box).toBeChecked();
            expect((await changes(page, counted)) - whileOff).toBe(1);
        });

/** The radio groups with an off radio, by the prefix of what each counts and its words. */
const GROUPS = [
    ['guardedRadio', 'Guarded'],
    ['offRadio', 'Off'],
    ['looseRadio', 'Loose'],
] as const;

const radio = (page: Page, word: string, value: string) =>
    page.getByRole('radio', { name: new RegExp(`^${word} ${value}`) });

for (const [counted, word] of GROUPS) {
    for (const how of [...PRESSES, 'ArrowDown'] as const)
        test(`${word} radios: ${how} onto the off radio keeps the checked one and focus there, and the next press once on runs onChange once`, async ({
            page,
        }) => {
            await open(page, drawn);
            const pin = radio(page, word, 'pin');
            const peg = radio(page, word, 'peg');
            await expect(pin).toBeChecked();
            if (how === 'ArrowDown') {
                await pin.focus();
                await page.keyboard.press('ArrowDown');
                await expect(peg).toBeFocused();
            } else await press(page, peg, how);
            await expect(pin).toBeChecked();
            await expect(peg).not.toBeChecked();
            if (how === 'Space') await expect(peg).toBeFocused();
            const whileOff = await changes(page, `${counted}-peg`);
            if (counted !== 'guardedRadio') expect(whileOff).toBe(0);
            await turnOn(page);
            if (how === 'ArrowDown') {
                await pin.focus();
                await page.keyboard.press('ArrowDown');
            } else await peg.click();
            await expect(peg).toBeChecked();
            await expect(pin).not.toBeChecked();
            expect((await changes(page, `${counted}-peg`)) - whileOff).toBe(1);
        });

    test(`${word} radios: an arrow from the off radio checks the next one, and an arrow back lands on it and leaves that one checked`, async ({
        page,
    }) => {
        await open(page, drawn);
        const [pin, peg, nail] = ['pin', 'peg', 'nail'].map((value) =>
            radio(page, word, value)
        ) as [Locator, Locator, Locator];
        await peg.focus();
        await page.keyboard.press('ArrowDown');
        await expect(nail).toBeFocused();
        await expect(nail).toBeChecked();
        await expect(pin).not.toBeChecked();
        await page.keyboard.press('ArrowUp');
        await expect(peg).toBeFocused();
        await expect(nail).toBeChecked();
        await expect(peg).not.toBeChecked();
        expect(await changes(page, `${counted}-nail`)).toBe(1);
        // The page's own guards still hear the press onto the off radio, and return early.
        if (counted !== 'guardedRadio') expect(await changes(page, `${counted}-peg`)).toBe(0);
    });

    test(`${word} radios: an arrow from the off radio at the end goes where the engine takes one from any last radio`, async ({
        page,
        browserName,
    }) => {
        await open(page, drawn, { offLast: true });
        const pin = radio(page, word, 'pin');
        const nail = radio(page, word, 'nail');
        const peg = radio(page, word, 'peg');
        await nail.click();
        await peg.focus();
        await page.keyboard.press('ArrowDown');
        // Chromium and Firefox wrap from a group's last radio to its first and check it, and
        // WebKit stays on the last, with or without an off radio there.
        const [focused, checked] = browserName === 'webkit' ? [peg, nail] : [pin, pin];
        await expect(focused).toBeFocused();
        await expect(checked).toBeChecked();
        await expect(peg).not.toBeChecked();
        if (counted !== 'guardedRadio') expect(await changes(page, `${counted}-peg`)).toBe(0);
    });

    test(`${word} radios: the off radio is announced as unavailable, with its reason in its name`, async ({
        page,
    }) => {
        await open(page, drawn);
        await expect(
            page.getByRole('radio', {
                name: new RegExp(`^${word} peg.*None with Acme`),
                disabled: true,
            })
        ).toHaveCount(1);
        await expect(
            page.getByRole('radio', { name: new RegExp(`^${word} pin`), disabled: false })
        ).toHaveCount(1);
    });
}

test('an off box and an off checkbox field are announced as unavailable, a checked one as checked too', async ({
    page,
}) => {
    await open(page, drawn);
    await expect(
        page.getByRole('checkbox', { name: /^Off box.*None with Acme/, disabled: true })
    ).toHaveCount(1);
    await expect(
        page.getByRole('checkbox', { name: /^Kept box/, checked: true, disabled: true })
    ).toHaveCount(1);
    const setting = page.getByRole('checkbox', { name: 'Off setting', disabled: true });
    await expect(setting).toHaveAccessibleDescription('None with Acme');
    await expect(page.getByRole('radiogroup', { name: 'Off radios' })).toMatchAriaSnapshot(`
      - radiogroup "Off radios":
        - radio "Off pin" [checked]
        - radio /Off peg.*None with Acme/ [disabled]
        - radio "Off nail"
    `);
});
