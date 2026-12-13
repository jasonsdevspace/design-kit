import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { PUT_IN_AFTER } from '../src/put-in.js';
import { StatusLine, StepperField } from '../src/react.js';
import { bundle } from './bundle.js';
import { hearing, ORIGIN, servePage, stillClock } from './page.js';

/*
 * A stepper press asking its page by `dk-step` before the value changes, which the page can cancel
 * to refuse the press. A plain page draws its stepper in a form, logs `dk-step` with its detail
 * beside `input` and `change`, records in `steps` each `dk-step` alone, and cancels it once `veto`
 * is called, saying why where `veto` is given words, through the `say` of the page's own line. With
 * `?say` the stepper speaks through that `say` too. Both lines are heard. Its form records how the
 * event reached it. It can take the stepper down from a listener, or turn the field off, give it a
 * step of 2 or set a value of its own as `dk-step` fires. The React page is the one
 * stepper-refuse.spec.tsx draws, with `?veto`. Each starts at `?value=`, 5 unless given.
 */

const BODY = renderToStaticMarkup(
    <main>
        <h1>Bid</h1>
        <form>
            <StepperField id="bid" label="Bid" min={0} max={10} />
        </form>
        <StatusLine className="page-status" />
    </main>
);

const SCRIPT = `import { attachStatus, attachStepper } from './controls.js';
const query = new URLSearchParams(location.search);
const stepper = document.querySelector('.dk-stepper');
const input = document.querySelector('#bid');
input.defaultValue = query.get('value') ?? '5';
${hearing('.dk-stepper-status, .page-status')}const say = attachStatus(document.querySelector('.page-status'));
const detach = attachStepper(stepper, query.has('say') ? { say } : {});
const log = [];
const steps = [];
let refusing = false;
let why = '';
input.addEventListener('dk-step', (event) => {
    const step = event.detail.value + ' ' + String(event.detail.raise);
    log.push('dk-step ' + step);
    steps.push(step);
    if (!refusing) return;
    event.preventDefault();
    if (why) say(why);
});
for (const type of ['input', 'change'])
    input.addEventListener(type, () => {
        log.push(type + ' ' + input.value);
    });
input.form.addEventListener('dk-step', (event) => {
    const { bubbles, cancelable, composed } = event;
    window.reached = { bubbles, cancelable, composed };
});
window.log = log;
window.steps = steps;
window.veto = (words) => {
    refusing = true;
    why = words ?? '';
};
window.putBack = () => {
    const kept = input.value;
    input.addEventListener('input', () => {
        input.value = kept;
    });
};
window.takeDownOn = (type) => {
    input.addEventListener(type, () => {
        detach();
    });
};
window.onStep = (what) => {
    input.addEventListener('dk-step', () => {
        if (what === 'off') input.disabled = true;
        else if (what === 'step') input.step = '2';
        else input.value = what;
    });
};`;

type Shown = {
    heard: string[];
    log: string[];
    steps: string[];
    reached?: { bubbles: boolean; cancelable: boolean; composed: boolean };
    beforeInputs: number;
    changes: number;
    veto: (why?: string) => void;
    putBack: () => void;
    takeDownOn: (type: string) => void;
    onStep: (what: string) => void;
};

/** The React page, built once. */
let app = '';
test.beforeAll(async () => {
    test.setTimeout(120_000);
    app = hearing('#root > [role="log"]') + (await bundle('stepper-refuse-page.tsx'));
});

/** The page given, at the query given, on a clock that stands still, with its stepper attached. */
const open = async (page: Page, react: boolean, query = '') => {
    await stillClock(page.clock);
    await servePage(
        page.context(),
        react
            ? { title: 'Bid', body: '<div id="root"></div>', script: app }
            : { title: 'Bid', body: BODY, script: SCRIPT }
    );
    await page.goto(`${ORIGIN}/${query}`);
    await expect(page.locator('.dk-stepper-up')).toBeVisible();
};

/**
 * Presses a button with focus on it, and reads whether it is marked off as the press's events
 * end, in the same task.
 */
const press = (page: Page, button: '.dk-stepper-up' | '.dk-stepper-down') =>
    page.locator(button).evaluate((pressed: HTMLButtonElement) => {
        pressed.focus();
        pressed.click();
        return pressed.getAttribute('aria-disabled') === 'true';
    });

/** Past the moment the line puts a press's words in, as the stepper's own timer ends the run. */
const putIn = (page: Page) => page.clock.runFor(PUT_IN_AFTER + 50);

/** What the page holds by the name given. */
const shown = <K extends keyof Shown>(page: Page, name: K) =>
    page.evaluate((which) => (window as unknown as Shown)[which], name);

/** Runs a call of the plain page's with the argument given. */
const call = (page: Page, name: 'takeDownOn' | 'onStep', what: string) =>
    page.evaluate(
        ([which, given]) => {
            (window as unknown as Shown)[which](given);
        },
        [name, what] as const
    );

for (const react of [false, true])
    test(`refuses a press whose dk-step the page cancels, and fires dk-step for its buttons alone (${react ? 'React' : 'plain'})`, async ({
        page,
    }) => {
        await open(page, react, react ? '?value=8&veto' : '?value=8');
        await press(page, '.dk-stepper-up');
        await expect(page.locator('#bid')).toHaveValue('9');
        await page.evaluate(() => {
            (window as unknown as Shown).veto();
        });
        // Refused inside the wait for the words of the press taken, which are still said, once.
        const off = await press(page, '.dk-stepper-up');
        await putIn(page);
        expect(await shown(page, 'heard')).toEqual(['9']);
        // Refused with nothing waiting, which says nothing.
        await press(page, '.dk-stepper-up');
        await putIn(page);
        expect(await shown(page, 'heard')).toEqual(['9']);
        expect(off).toBe(false);
        await expect(page.locator('#bid')).toHaveValue('9');
        await expect(page.locator('.dk-stepper-up')).not.toHaveAttribute('aria-disabled');
        const asked = ['9 true', '10 true', '10 true'];
        expect(await shown(page, 'steps')).toEqual(asked);
        if (react) {
            expect(await shown(page, 'beforeInputs')).toBe(0);
            // Only the press taken reaches onChange.
            expect(await shown(page, 'changes')).toBe(1);
        } else
            expect(await shown(page, 'log')).toEqual([
                'dk-step 9 true',
                'input 9',
                'change 9',
                'dk-step 10 true',
                'dk-step 10 true',
            ]);
        // The field's own key steps it as the browser does, asking nothing.
        await page.locator('#bid').focus();
        await page.keyboard.press('ArrowUp');
        await expect(page.locator('#bid')).toHaveValue('10');
        expect(await shown(page, 'steps')).toEqual(asked);
    });

test('steps no further and says nothing once a dk-step listener takes it down', async ({
    page,
}) => {
    await open(page, false);
    await call(page, 'takeDownOn', 'dk-step');
    await press(page, '.dk-stepper-up');
    await putIn(page);
    expect(await shown(page, 'heard')).toEqual([]);
    await expect(page.locator('#bid')).toHaveValue('5');
    expect(await shown(page, 'log')).toEqual(['dk-step 6 true']);
    await expect(page.locator('.dk-stepper')).toBeFocused();
    await expect(page.locator('.dk-stepper-up')).toBeHidden();
    await expect(page.locator('.dk-stepper-down')).toBeHidden();
});

test('leaves a field drawn past its limit as drawn, with nothing said, when the page cancels the press', async ({
    page,
}) => {
    await open(page, false, '?value=12');
    await expect(page.locator('.dk-stepper-range')).toBeVisible();
    await page.evaluate(() => {
        (window as unknown as Shown).veto();
    });
    const changed = await page.locator('.dk-stepper-down').evaluate((lower: HTMLButtonElement) => {
        const input = document.querySelector<HTMLInputElement>('#bid');
        const error = document.querySelector<HTMLElement>('.dk-stepper-range');
        const watch = new MutationObserver(() => undefined);
        if (input) watch.observe(input, { attributeFilter: ['aria-invalid', 'aria-describedby'] });
        if (error)
            watch.observe(error, {
                attributes: true,
                childList: true,
                characterData: true,
                subtree: true,
            });
        lower.focus();
        lower.click();
        return watch.takeRecords().length;
    });
    expect(changed).toBe(0);
    await putIn(page);
    expect(await shown(page, 'heard')).toEqual([]);
    expect(await shown(page, 'log')).toEqual(['dk-step 10 false']);
    await expect(page.locator('#bid')).toHaveValue('12');
    await expect(page.locator('.dk-stepper-range')).toBeVisible();
    await expect(page.locator('#bid')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('.dk-stepper-up')).toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator('.dk-stepper-down')).not.toHaveAttribute('aria-disabled');
});

/**
 * A field as a row draws it, from the query given and what a script then sets, and whether a raise
 * changes its value, which is where it fires `dk-step`.
 */
const rows = [
    { name: 'a value a script set', query: '', set: { value: '3' }, fires: true },
    { name: 'blank, with a least value of 0', query: '?value=', set: {}, fires: true },
    { name: '5, between steps of 2 from 0', query: '', set: { step: '2' }, fires: true },
    { name: 'at its greatest value', query: '?value=10', set: {}, fires: false },
    { name: 'a step of any', query: '', set: { step: 'any' }, fires: false },
] as const;

test('fires dk-step once a press would change the value, with the value the field then takes, to a form that listens', async ({
    page,
}) => {
    for (const row of rows) {
        await test.step(row.name, async () => {
            await open(page, false, row.query);
            await page.locator('#bid').evaluate((input: HTMLInputElement, set) => {
                Object.assign(input, set);
            }, row.set);
            const before = await page.locator('#bid').inputValue();
            await press(page, '.dk-stepper-up');
            const after = await page.locator('#bid').inputValue();
            const log = await shown(page, 'log');
            expect(after !== before).toBe(row.fires);
            if (!row.fires) expect(log).toEqual([]);
            else {
                expect(log).toEqual([`dk-step ${after} true`, `input ${after}`, `change ${after}`]);
                expect(await shown(page, 'reached')).toEqual({
                    bubbles: true,
                    cancelable: true,
                    composed: false,
                });
            }
        });
    }
});

/** What a row's `dk-step` listener does, without canceling the press. */
const stops = {
    off: 'turns the field off',
    step: 'gives the field a step that lands the press elsewhere',
    '10': 'sets a value of its own',
} as const;

for (const what of ['off', 'step', '10'] as const)
    test(`stops a press whose dk-step listener ${stops[what]}, saying only the words still waiting`, async ({
        page,
    }) => {
        await open(page, false);
        await press(page, '.dk-stepper-up');
        await call(page, 'onStep', what);
        await press(page, '.dk-stepper-up');
        await putIn(page);
        // The words of the press taken before it, read as its events ended.
        expect(await shown(page, 'heard')).toEqual(['6']);
        expect(await shown(page, 'log')).toEqual([
            'dk-step 6 true',
            'input 6',
            'change 6',
            'dk-step 7 true',
        ]);
        await expect(page.locator('#bid')).toHaveValue(what === '10' ? '10' : '6');
        // Off for a field turned off, raise off at the greatest value, and both on at 6 by 2.
        const up = page.locator('.dk-stepper-up');
        const down = page.locator('.dk-stepper-down');
        if (what === 'step') await expect(up).not.toHaveAttribute('aria-disabled');
        else await expect(up).toHaveAttribute('aria-disabled', 'true');
        if (what === 'off') await expect(down).toHaveAttribute('aria-disabled', 'true');
        else await expect(down).not.toHaveAttribute('aria-disabled');
    });

test('reports letters left in the field by a press the page cancels, as their blur would have', async ({
    page,
}) => {
    await open(page, false, '?value=');
    await page.evaluate(() => {
        (window as unknown as Shown).veto();
    });
    await page.locator('#bid').focus();
    // A letter every engine takes in a number field, leaving it blank with input it cannot read.
    await page.keyboard.type('e');
    expect(
        await page.locator('#bid').evaluate((input: HTMLInputElement) => input.validity.badInput)
    ).toBe(true);
    // By the pointer, so the button is pressed as the field's blur comes, which leaves the letters
    // to the press.
    await page.locator('.dk-stepper-up').click();
    await putIn(page);
    const range = page.locator('.dk-stepper-range');
    await expect(range).toBeVisible();
    await expect(page.locator('#bid')).toHaveAttribute('aria-invalid', 'true');
    const error = (await range.textContent())?.trim() ?? '';
    expect(await shown(page, 'heard')).toEqual([`Bid: ${error}`]);
    // Asked once, and refused, so no change fires, beside the input the letter typed fired.
    expect(await shown(page, 'steps')).toEqual(['1 true']);
    expect((await shown(page, 'log')).filter((type) => type.startsWith('change'))).toEqual([]);
});

test('leaves letters the field still has focus on unreported for a press the page cancels', async ({
    page,
}) => {
    await open(page, false, '?value=');
    await page.evaluate(() => {
        (window as unknown as Shown).veto();
    });
    await page.locator('#bid').focus();
    await page.keyboard.type('e');
    // Clicked by a script, so focus stays in the field, whose blur never comes.
    await page.locator('.dk-stepper-up').evaluate((up: HTMLButtonElement) => {
        up.click();
    });
    await putIn(page);
    await expect(page.locator('#bid')).toBeFocused();
    await expect(page.locator('.dk-stepper-range')).toBeHidden();
    await expect(page.locator('#bid')).not.toHaveAttribute('aria-invalid', 'true');
    expect(await shown(page, 'heard')).toEqual([]);
    expect(await shown(page, 'steps')).toEqual(['1 true']);
});

test("says the page's reason for a press it refuses after the letters it reports, through the same say", async ({
    page,
}) => {
    await open(page, false, '?value=&say');
    await page.evaluate(() => {
        (window as unknown as Shown).veto('Wait for the save to finish.');
    });
    await page.locator('#bid').focus();
    await page.keyboard.type('e');
    // By the pointer, so the field's blur leaves the letters to the press.
    await page.locator('.dk-stepper-up').click();
    await putIn(page);
    await expect(page.locator('.dk-stepper-range')).toBeVisible();
    await expect(page.locator('#bid')).toHaveAttribute('aria-invalid', 'true');
    expect(await shown(page, 'heard')).toEqual(['Wait for the save to finish.']);
});

test("says the page's reason for a refused press in place of a taken press's waiting words, as newer words on the same say do", async ({
    page,
}) => {
    await open(page, false, '?say');
    await press(page, '.dk-stepper-up');
    await page.evaluate(() => {
        (window as unknown as Shown).veto('Wait for the save to finish.');
    });
    await press(page, '.dk-stepper-up');
    await putIn(page);
    expect(await shown(page, 'heard')).toEqual(['Wait for the save to finish.']);
    await expect(page.locator('#bid')).toHaveValue('6');
});

test('says the value and leaves no error for a press the page takes straight after letters', async ({
    page,
}) => {
    await open(page, false, '?value=');
    await page.locator('#bid').focus();
    await page.keyboard.type('e');
    await page.locator('.dk-stepper-up').click();
    await putIn(page);
    await expect(page.locator('#bid')).toHaveValue('1');
    await expect(page.locator('.dk-stepper-range')).toBeHidden();
    await expect(page.locator('#bid')).not.toHaveAttribute('aria-invalid', 'true');
    expect(await shown(page, 'heard')).toEqual(['1']);
});

for (const react of [false, true])
    test(`leaves a blank field the page puts back after letters with no error (${react ? 'React' : 'plain'})`, async ({
        page,
    }) => {
        await open(page, react, react ? '?value=&saving' : '?value=');
        if (!react)
            await page.evaluate(() => {
                (window as unknown as Shown).putBack();
            });
        await page.locator('#bid').focus();
        await page.keyboard.type('e');
        // By the pointer, so the field's blur leaves the letters to the press.
        await page.locator('.dk-stepper-up').click();
        await putIn(page);
        await expect(page.locator('#bid')).toHaveValue('');
        await expect(page.locator('.dk-stepper-range')).toBeHidden();
        await expect(page.locator('#bid')).not.toHaveAttribute('aria-invalid', 'true');
        expect(await shown(page, 'heard')).toEqual([]);
    });

test('follows a value a dk-step listener sets after letters, with no error left over it', async ({
    page,
}) => {
    await open(page, false, '?value=');
    await call(page, 'onStep', '3');
    await page.locator('#bid').focus();
    await page.keyboard.type('e');
    // By the pointer, so the field's blur leaves the letters to the press.
    await page.locator('.dk-stepper-up').click();
    await putIn(page);
    await expect(page.locator('#bid')).toHaveValue('3');
    await expect(page.locator('.dk-stepper-range')).toBeHidden();
    await expect(page.locator('#bid')).not.toHaveAttribute('aria-invalid', 'true');
    expect(await shown(page, 'heard')).toEqual([]);
});
