import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { PUT_IN_AFTER } from '../src/put-in.js';
import { Button, InputField, StatusLine } from '../src/react.js';
import { bundle } from './bundle.js';
import { box, forceColors, hearing, servePage, stillClock, style, writePage } from './page.js';

/*
 * A busy button, as `Button` draws it with `busy` and `attachBusy` makes it work: marked off at
 * once, so a press by pointer, Enter, Space or a form's Enter does nothing however often it lands,
 * its off look held back for --dk-wait so a fast save shows and says nothing, the pointer's wait
 * shown at once, a current button's included, its words said once the wait outlasts the token,
 * dropped where the work ends first and said again for a busy that starts again, the look's wait
 * kept under reduced motion and in forced colors, and three dots past the wait that an off button
 * lacks, its name and its box kept, centered whatever the button's alignment, three at every text
 * size, in the system's gray in forced colors and still there, never fainter than the pulse's
 * floor, still under reduced motion, clear of words that wrap and of an icon, and drawn only once
 * the button is marked off. Through React's `useBusy`, a double press saves once and a save that
 * ends just after the wait says nothing late.
 */

const BODY = renderToStaticMarkup(
    <main>
        <form id="rule">
            <InputField id="name" label="Rule name" />
            <Button id="save" type="submit" accent>
                Save rule
            </Button>
        </form>
        <Button id="off" accent off>
            Delete rule
        </Button>
        <StatusLine className="screen-status" />
    </main>
);

const SCRIPT = `import { attachBusy } from './controls.js';
const button = document.querySelector('#save');
const line = document.querySelector('.screen-status');
window.saves = 0;
${hearing('.screen-status')}document.querySelector('#rule').addEventListener('submit', (event) => {
    event.preventDefault();
    window.saves += 1;
    button.setAttribute('data-busy', 'Saving the rule.');
});
window.done = () => button.removeAttribute('data-busy');
attachBusy(button, { status: line });
window.ready = true;`;

type Busy = { saves: number; heard: string[]; done: () => void };

const open = async (page: Page, wait = '400ms') => {
    await servePage(page, {
        title: 'Busy',
        body: BODY,
        script: SCRIPT,
        css: `:root { --dk-wait: ${wait}; }`,
    });
    await page.waitForFunction(() => 'ready' in window);
};

const save = (page: Page) => page.getByRole('button', { name: 'Save rule' });
const saves = (page: Page) => page.evaluate(() => (window as unknown as Busy).saves);
const heard = (page: Page) => page.evaluate(() => (window as unknown as Busy).heard);
const look = async (page: Page, name: string) => (await style(save(page), name))[name];

/** What a button draws after its words, where a busy one draws its dots. */
const dots = (page: Page, selector: string) =>
    page.locator(selector).evaluate((element) => {
        const drawn = getComputedStyle(element, '::after');
        return {
            content: drawn.content,
            visibility: drawn.visibility,
            image: drawn.backgroundImage,
            opacity: drawn.opacity,
            color: drawn.color,
        };
    });

/**
 * How far the middle of a button's dots sits from the middle of the button, and how many dots wide
 * their box is, the box's width over the width of one dot's tile.
 */
const placed = (page: Page, selector: string) =>
    page.locator(selector).evaluate((element) => {
        const frame = element.getBoundingClientRect();
        const drawn = getComputedStyle(element, '::after');
        const start =
            frame.left +
            Number.parseFloat(getComputedStyle(element).borderLeftWidth) +
            Number.parseFloat(drawn.left) +
            Number.parseFloat(drawn.marginLeft);
        const width = Number.parseFloat(drawn.width);
        const tile = Number.parseFloat(drawn.backgroundSize.split(' ')[0] ?? '');
        return { off: start + width / 2 - (frame.left + frame.width / 2), across: width / tile };
    });

/** Whether anything drawn on the button after its words is still moving. */
const moving = (page: Page) =>
    page.evaluate(() =>
        document
            .getAnimations()
            .some(
                (animation) =>
                    animation.playState === 'running' &&
                    (animation.effect as KeyframeEffect | null)?.pseudoElement === '::after'
            )
    );

test('marks a busy button off and ignores a press by pointer, Enter, Space or a form', async ({
    page,
}) => {
    await open(page);
    await save(page).click();
    await expect(save(page)).toHaveAttribute('aria-disabled', 'true');
    // Forced, since a pointer's tools take a button marked off as not there to press.
    await save(page).click({ force: true });
    await save(page).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await page.locator('#name').press('Enter');
    expect(await saves(page)).toBe(1);
    expect(await look(page, 'cursor')).toBe('progress');
    // Done, the mark the attach set goes, and a press saves again.
    await page.evaluate(() => {
        (window as unknown as Busy).done();
    });
    await expect(save(page)).not.toHaveAttribute('aria-disabled');
    await save(page).click();
    expect(await saves(page)).toBe(2);
});

test('shows the wait on a busy button that marks the current page', async ({ page }) => {
    await writePage(page, {
        title: 'Busy',
        body: '<main><button type="button" class="dk-button" id="busy" aria-current="page" data-busy="Loading page 2.">2</button> <button type="button" class="dk-button" id="busy-off" aria-current="page" aria-disabled="true" data-busy="Loading page 3.">3</button></main>',
    });
    for (const id of ['busy', 'busy-off'])
        expect(await style(page.locator(`#${id}`), 'cursor'), id).toEqual({ cursor: 'progress' });
});

test(
    'holds its look and says nothing for a fast save',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await stillClock(page.clock);
        await open(page, '10s');
        const before = await look(page, 'background-color');
        await save(page).click();
        expect(await look(page, 'background-color')).toBe(before);
        await page.evaluate(() => {
            (window as unknown as Busy).done();
        });
        // Past the wait, where a notice the save's end did not call off would be said.
        await page.clock.runFor(11_000);
        expect(await heard(page)).toEqual([]);
    }
);

test(
    'drops its words where the work ends after the wait but before they are said',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await stillClock(page.clock);
        await open(page, '150ms');
        await page.evaluate(() => {
            document.querySelector<HTMLButtonElement>('#save')?.click();
            // Past the wait, inside the moment the line takes to put words in.
            window.setTimeout(() => {
                (window as unknown as Busy).done();
            }, 200);
        });
        await page.clock.runFor(500);
        expect(await heard(page)).toEqual([]);
    }
);

for (const motion of ['no-preference', 'reduce'] as const) {
    test(`shows and says the wait once it outlasts the token, with motion ${motion}`, async ({
        page,
    }) => {
        await page.emulateMedia({ reducedMotion: motion });
        await open(page, '150ms');
        const before = await look(page, 'background-color');
        await save(page).click();
        await expect.poll(() => look(page, 'background-color')).not.toBe(before);
        await expect(page.locator('.screen-status')).toHaveText('Saving the rule.');
        expect(await heard(page)).toEqual(['Saving the rule.']);
    });
}

/** The page's own wait, set on the button's form, or none, where the tokens' 400ms holds. */
const OWN_WAITS = [
    { case: 'the tokens', css: '', wait: 400 },
    { case: 'its form', css: '#rule { --dk-wait: 1.5s; }', wait: 1500 },
] as const;

for (const own of OWN_WAITS) {
    test(`says its words at the wait waitOf gives for the --dk-wait of ${own.case}`, async ({
        page,
    }) => {
        await stillClock(page.clock);
        await servePage(page, {
            title: 'Busy',
            body: BODY,
            script: `${SCRIPT.replace('{ attachBusy }', '{ attachBusy, waitOf }')}
window.wait = waitOf(button);`,
            css: own.css,
        });
        await page.waitForFunction(() => 'ready' in window);
        const wait = await page.evaluate(() => (window as unknown as { wait: number }).wait);
        expect(wait).toBe(own.wait);
        await save(page).click();
        await page.clock.runFor(wait - 1);
        expect(await heard(page)).toEqual([]);
        // Past the wait, and the moment the line takes to put words in.
        await page.clock.runFor(1 + PUT_IN_AFTER);
        expect(await heard(page)).toEqual(['Saving the rule.']);
    });
}

// Dots drawn as a gradient on a pseudo-element, plain CSS that every engine paints the same.
test(
    'draws three dots past the wait, which an off button lacks, its name and box kept',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await open(page, '150ms');
        await save(page).click();
        await expect.poll(async () => (await dots(page, '#save')).visibility).toBe('visible');
        const drawn = await dots(page, '#save');
        expect(drawn.content).toBe('""');
        expect(drawn.image).toContain('radial-gradient');
        expect((await dots(page, '#off')).content).toBe('none');
        expect(await moving(page)).toBe(true);
        await expect(save(page)).toHaveAccessibleName('Save rule');
        // The dots taken away, neither the busy button nor the off one beside it moves or resizes.
        const busy = page.locator('#save');
        const off = page.locator('#off');
        const boxes = [await box(busy, 'the busy button'), await box(off, 'the off button')];
        await page.addStyleTag({ content: '.dk-button::after { display: none; }' });
        expect([await box(busy, 'the busy button'), await box(off, 'the off button')]).toEqual(
            boxes
        );
    }
);

// Dots placed by a gradient's position and size, plain CSS that every engine places the same.
test(
    'centers its dots whatever the alignment, three across at every text size',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await open(page, '0s');
        await page.evaluate(() => {
            const start = document.createElement('button');
            start.id = 'start';
            start.className = 'dk-button';
            start.style.cssText = 'justify-content: flex-start; width: 14rem';
            start.setAttribute('data-busy', '');
            start.setAttribute('aria-disabled', 'true');
            start.textContent = 'Save the list';
            document.querySelector('main')?.append(start);
            document.querySelector('#save')?.setAttribute('data-busy', '');
        });
        for (const size of ['100%', '125%', '150%']) {
            await page.evaluate((root) => {
                document.documentElement.style.fontSize = root;
            }, size);
            for (const selector of ['#save', '#start']) {
                const { off, across } = await placed(page, selector);
                expect(Math.abs(off), `${selector} at ${size}`).toBeLessThan(0.5);
                expect(across, `${selector} at ${size}`).toBeCloseTo(3, 5);
            }
        }
    }
);

// Dots held hidden by a delayed visibility, plain CSS that every engine runs the same.
test(
    'holds its dots out of sight for the wait',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await stillClock(page.clock);
        await open(page, '10s');
        await save(page).click();
        expect((await dots(page, '#save')).visibility).toBe('hidden');
    }
);

// Reads the floor written in the sheet's keyframes, which is the same text in every engine.
test(
    'pulses its dots no fainter than a floor that keeps them clear',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await open(page);
        const floor = await page.evaluate(() => {
            const find = (rules: CSSRuleList): string | null => {
                for (const rule of Array.from(rules)) {
                    if (rule instanceof CSSKeyframesRule && rule.name === 'dk-busy') {
                        const frames = Array.from(rule.cssRules) as CSSKeyframeRule[];
                        return frames.map((frame) => frame.style.opacity).find(Boolean) ?? null;
                    }
                    if ('cssRules' in rule) {
                        const inner = find((rule as CSSGroupingRule).cssRules);
                        if (inner !== null) return inner;
                    }
                }
                return null;
            };
            for (const sheet of Array.from(document.styleSheets)) {
                const found = find(sheet.cssRules);
                if (found !== null) return found;
            }
            return null;
        });
        expect(Number(floor)).toBeGreaterThanOrEqual(0.55);
    }
);

// Dots stilled by a media query on reduced motion, plain CSS that every engine applies the same.
test(
    'draws its dots still under reduced motion',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await open(page, '150ms');
        await save(page).click();
        await expect.poll(async () => (await dots(page, '#save')).visibility).toBe('visible');
        await expect.poll(() => moving(page)).toBe(false);
        const drawn = await dots(page, '#save');
        expect(drawn.image).toContain('radial-gradient');
        expect(drawn.opacity).toBe('1');
    }
);

test("draws its dots in the system's gray in forced colors", async ({ page }) => {
    await forceColors(page);
    await open(page, '150ms');
    await save(page).click();
    await expect.poll(async () => (await dots(page, '#save')).visibility).toBe('visible');
    const gray = await page.evaluate(() => {
        const probe = document.createElement('span');
        probe.style.cssText = 'forced-color-adjust: none; color: GrayText';
        document.body.append(probe);
        return getComputedStyle(probe).color;
    });
    const drawn = await dots(page, '#save');
    expect(drawn.image).not.toBe('none');
    expect(drawn.image).toContain('radial-gradient');
    expect(drawn.color).toBe(gray);
    // Still, at the system's full gray, since a pulse over the canvas could fall under 3:1.
    await expect.poll(() => moving(page)).toBe(false);
    expect((await dots(page, '#save')).opacity).toBe('1');
});

// A selector that leaves the dots off a button not yet marked off, the same in every engine.
test(
    'draws no dots on a busy button not yet drawn off, as on its accent fill',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await open(page, '0s');
        await page.evaluate(() => {
            // As markup puts it before an attach runs, or with no script at all.
            document
                .querySelector('main')
                ?.insertAdjacentHTML(
                    'beforeend',
                    '<button id="early" class="dk-button dk-button-accent" data-busy="">Save</button>'
                );
        });
        expect((await dots(page, '#early')).content).toBe('none');
    }
);

// A floor in plain CSS, which every engine works out the same.
test(
    'draws its dots at a size that shows where a page sets the band to nothing',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await open(page, '0s');
        await page.addStyleTag({ content: ':root { --dk-button-block: 0px; }' });
        await page.evaluate(() => {
            document
                .querySelector('main')
                ?.insertAdjacentHTML(
                    'beforeend',
                    '<button id="flat" class="dk-button" data-busy="" aria-disabled="true">Save</button>'
                );
        });
        const drawn = await page.locator('#flat').evaluate((element) => {
            const after = getComputedStyle(element, '::after');
            return [after.width, after.height, after.backgroundSize.split(' ')[0] ?? ''].map(
                (length) => Number.parseFloat(length)
            );
        });
        expect((await dots(page, '#flat')).image).toContain('radial-gradient');
        for (const length of drawn) expect(length).toBeGreaterThan(0);
        expect(await placed(page, '#flat')).toMatchObject({ across: 3 });
    }
);

// Kept in WebKit for the words, measured in the Mac's system font. Firefox lays them out in
// Chromium's fonts.
test(
    'keeps its dots clear of its words and its icon, every button its resting size',
    { tag: '@no-firefox' },
    async ({ page }) => {
        await open(page, '0s');
        await page.evaluate(() => {
            const icon =
                '<svg class="dk-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
                '<path d="M3 0h18v24H3z"/></svg>';
            const kinds = [
                ['wraps', 'dk-button', 'width: 6rem', 'Save the whole long list of rules'],
                ['currentwraps', 'dk-button', 'width: 6rem', 'Save the whole long list of rules'],
                ['plain', 'dk-button', '', 'Save rule'],
                ['accent', 'dk-button dk-button-accent', '', 'Save rule'],
                ['large', 'dk-button dk-button-large', '', 'Save the round'],
                ['tall', 'dk-button dk-button-large dk-button-tall', '', 'Save the round'],
                ['text', 'dk-button dk-button-text', '', 'Save draft'],
                ['icon', 'dk-button dk-button-icon', '', icon],
                // Text buttons take the size and leading of the text around them.
                ['lead', 'dk-button dk-button-text', '', 'Save draft', 'class="dk-lead"'],
                [
                    'spaced',
                    'dk-button dk-button-text',
                    '',
                    'Save draft',
                    'style="font-size: 1.25rem; line-height: 1.6"',
                ],
                ['textwraps', 'dk-button dk-button-text', 'width: 5rem', 'Save the whole draft'],
            ];
            document
                .querySelector('main')
                ?.insertAdjacentHTML(
                    'beforeend',
                    kinds
                        .map(
                            ([id, kind, style, face, around = '']) =>
                                `<p ${String(around)}><button id="${String(id)}" ` +
                                `class="${String(kind)}" style="${String(style)}" ` +
                                'data-busy="" aria-disabled="true" ' +
                                `aria-label="${String(id)}">${String(face)}</button></p>`
                        )
                        .join('')
                );
            // A current button's foot line is thicker, which its band keeps the same.
            document.querySelector('#currentwraps')?.setAttribute('aria-current', 'page');
        });
        const clear = (selector: string) =>
            page.locator(selector).evaluate((element) => {
                const frame = element.getBoundingClientRect();
                const drawn = getComputedStyle(element, '::after');
                const foot =
                    frame.bottom -
                    Number.parseFloat(getComputedStyle(element).borderBottomWidth) -
                    Number.parseFloat(drawn.bottom);
                const top = foot - Number.parseFloat(drawn.height);
                // What the dots must miss, the words' lines or the icon.
                const face = element.querySelector('svg');
                let lowest: number;
                if (face) lowest = face.getBoundingClientRect().bottom;
                else {
                    const words = document.createRange();
                    words.selectNodeContents(element);
                    lowest = Math.max(
                        ...Array.from(words.getClientRects()).map((line) => line.bottom)
                    );
                }
                const rest = Number.parseFloat(getComputedStyle(element).minHeight);
                return { gap: top - lowest, height: frame.height, rest };
            });
        for (const size of ['100%', '150%', '200%']) {
            await page.evaluate((root) => {
                document.documentElement.style.fontSize = root;
            }, size);
            expect((await clear('#currentwraps')).gap, `the current band at ${size}`).toBeCloseTo(
                (await clear('#wraps')).gap,
                1
            );
            for (const id of [
                'wraps',
                'currentwraps',
                'plain',
                'accent',
                'large',
                'tall',
                'text',
                'icon',
                'lead',
                'spaced',
                'textwraps',
            ]) {
                const { gap, height, rest } = await clear(`#${id}`);
                expect(gap, `#${id}'s dots past its face at ${size}`).toBeGreaterThanOrEqual(0);
                // A button of one line stands at its least height, no taller for the room kept.
                if (!id.endsWith('wraps')) expect(height, `#${id} at ${size}`).toBeCloseTo(rest, 1);
            }
        }
    }
);

test(
    'says its words again for a busy that ends and starts again at once',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await open(page, '150ms');
        await save(page).click();
        await expect(page.locator('.screen-status')).toHaveText('Saving the rule.');
        await page.evaluate(() => {
            const button = document.querySelector('#save');
            button?.removeAttribute('data-busy');
            button?.setAttribute('data-busy', 'Saving again.');
        });
        await expect.poll(() => heard(page)).toEqual(['Saving the rule.', 'Saving again.']);
    }
);

test(
    'holds its look for the wait in forced colors too',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await forceColors(page);
        await open(page, '10s');
        const before = await look(page, 'color');
        await save(page).click();
        expect(await look(page, 'color')).toBe(before);
    }
);

test.describe('in React', () => {
    let app = '';
    test.beforeAll(async () => {
        test.setTimeout(120_000);
        app = hearing('#root > [role="log"]') + (await bundle('busy-page.tsx'));
    });

    test('saves once for a double press, and says it is saving only while it is', async ({
        page,
    }) => {
        await servePage(page, { title: 'Busy', body: '<div id="root"></div>', script: app });
        const button = page.getByRole('button', { name: 'Save the round' });
        await button.dblclick({ force: true });
        await expect(button).toHaveAttribute('data-busy', 'Saving the round.');
        await expect(page.locator('#root [role="log"]')).toHaveText('Saving the round.');
        await expect(page.locator('#saves')).toHaveText('1');
        await expect(button).not.toHaveAttribute('data-busy');
    });

    test(
        'says nothing late for a save that ends just after the wait',
        { tag: ['@no-webkit', '@no-firefox'] },
        async ({ page }) => {
            await stillClock(page.clock);
            await servePage(page, { title: 'Busy', body: '<div id="root"></div>', script: app });
            const button = page.getByRole('button', { name: 'Save the scores' });
            await button.click();
            // To just past the save's end, where React draws the button again on a task of its own,
            // which WebKit runs only once real time passes, as it always does outside a test.
            await page.clock.runFor(460);
            await expect(button).not.toHaveAttribute('data-busy');
            // Past the moment the line would have put words in.
            await page.clock.runFor(340);
            expect(
                await page.evaluate(() => (window as unknown as { heard: string[] }).heard)
            ).toEqual([]);
        }
    );
});
