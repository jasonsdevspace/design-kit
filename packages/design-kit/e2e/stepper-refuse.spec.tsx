import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { PUT_IN_AFTER } from '../src/put-in.js';
import { StatusLine, StepperField } from '../src/react.js';
import { bundle } from './bundle.js';
import { hearing, ORIGIN, servePage, stillClock } from './page.js';

/*
 * A stepper press the page puts back, as a controlled React field refusing a change does, which
 * says nothing and leaves the buttons marked for the value kept, beside presses the page takes,
 * which are said as ever. A plain page puts the value back from an `input` listener, and a React
 * page refuses the change while it saves. Each starts at `?value=`, 5 unless given. With `?line`
 * the plain page's stepper speaks on the page's own line, where the listener that puts the value
 * back can say why as polite words. Both lines are heard. The plain page can put the value back
 * from a change listener too, and attach its stepper again with new words, `Taken.`, on demand.
 * With `?required` its field is required.
 */

const BODY = renderToStaticMarkup(
    <main>
        <h1>Bid</h1>
        <StepperField id="bid" label="Bid" min={0} max={10} />
        <StatusLine className="page-status" />
    </main>
);

const SCRIPT = `import { attachStatus, attachStepper } from './controls.js';
const query = new URLSearchParams(location.search);
const stepper = document.querySelector('.dk-stepper');
const input = document.querySelector('#bid');
const line = document.querySelector('.page-status');
input.defaultValue = query.get('value') ?? '5';
input.required = query.has('required');
${hearing('.dk-stepper-status, .page-status')}const say = attachStatus(line);
const detach = attachStepper(stepper, query.has('line') ? { status: line } : {});
const log = [];
for (const type of ['input', 'change'])
    input.addEventListener(type, () => {
        log.push(type + ' ' + input.value);
    });
window.log = log;
window.putBack = (why) => {
    const kept = input.value;
    input.addEventListener('input', () => {
        input.value = kept;
        if (why) say(why, { polite: true });
    });
};
window.putBackOnChange = () => {
    const kept = input.value;
    input.addEventListener('change', () => {
        input.value = kept;
    });
};
window.reattach = () => {
    const options = query.has('line') ? { status: line } : {};
    attachStepper(stepper, { ...options, words: () => 'Taken.' });
};
window.takeDownOn = (type) => {
    input.addEventListener(type, () => {
        detach();
    });
};`;

type Shown = {
    heard: string[];
    log: string[];
    putBack: (why?: string) => void;
    putBackOnChange: () => void;
    reattach: () => void;
    takeDownOn: (type: string) => void;
    save: () => void;
    refuse: () => void;
    attaches: number;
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

/** Runs a call of the page's. */
const call = (page: Page, name: 'putBack' | 'save' | 'refuse') =>
    page.evaluate((which) => {
        (window as unknown as Shown)[which]();
    }, name);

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

const heard = (page: Page) => page.evaluate(() => (window as unknown as Shown).heard);
const log = (page: Page) => page.evaluate(() => (window as unknown as Shown).log);

for (const react of [false, true])
    test(`says nothing for a press the page puts back, and never leaves its buttons marked for a value refused (${react ? 'React' : 'plain'})`, async ({
        page,
    }) => {
        await open(page, react, react ? '?value=9&saving' : '?value=9');
        if (!react) await call(page, 'putBack');
        const off = await press(page, '.dk-stepper-up');
        await putIn(page);
        expect(await heard(page)).toEqual([]);
        expect(off).toBe(false);
        await expect(page.locator('#bid')).toHaveValue('9');
        await expect(page.locator('.dk-stepper-up')).not.toHaveAttribute('aria-disabled');
        if (!react) expect(await log(page)).toEqual(['input 10', 'change 9']);
    });

for (const react of [false, true])
    test(`says a press the page takes, on its own line and through the page's say (${react ? 'React' : 'plain'})`, async ({
        page,
    }) => {
        await open(page, react);
        await press(page, '.dk-stepper-up');
        await putIn(page);
        expect(await heard(page)).toEqual(['6']);
        await expect(page.locator('#bid')).toHaveValue('6');
    });

test('says the value a press left as its events ended, though the page changes it inside the wait', async ({
    page,
}) => {
    await open(page, false);
    await press(page, '.dk-stepper-up');
    await page.clock.runFor(50);
    // Set by the page with no event, as a value a timer sets is.
    await page.locator('#bid').evaluate((input: HTMLInputElement) => {
        input.value = '7';
    });
    await putIn(page);
    expect(await heard(page)).toEqual(['6']);
});

test('says the value taken once for a press put back after it, where the page attaches the stepper again with new options in between', async ({
    page,
}) => {
    await open(page, false);
    await press(page, '.dk-stepper-up');
    await page.evaluate(() => {
        (window as unknown as Shown).reattach();
    });
    await call(page, 'putBack');
    await press(page, '.dk-stepper-up');
    await putIn(page);
    expect(await heard(page)).toEqual(['6. Taken.']);
    await expect(page.locator('#bid')).toHaveValue('6');
});

test("says the page's words from state its change sets after the press's events (React, a transition)", async ({
    page,
}) => {
    await open(page, true, '?left');
    await press(page, '.dk-stepper-up');
    // Drawn after the press's events, as a transition is.
    await expect(page.locator('#left')).toHaveText('4 left');
    await putIn(page);
    expect(await heard(page)).toEqual(['6. 4 left']);
});

test("says a press lands on a limit the page sets after the press's events (React, a transition)", async ({
    page,
}) => {
    await open(page, true, '?raise');
    await press(page, '.dk-stepper-up');
    // Drawn after the press's events, as a transition is.
    await expect(page.locator('#bid')).toHaveAttribute('max', '6');
    await putIn(page);
    expect(await heard(page)).toEqual(['6, the most']);
});

test('says the value a taken run came back to for a press put back after it', async ({ page }) => {
    await open(page, false);
    await press(page, '.dk-stepper-up');
    await press(page, '.dk-stepper-down');
    await call(page, 'putBack');
    await press(page, '.dk-stepper-up');
    await putIn(page);
    expect(await heard(page)).toEqual(['5']);
    await expect(page.locator('#bid')).toHaveValue('5');
});

test('says the value once for a press refused inside the wait after one the page took', async ({
    page,
}) => {
    await open(page, false);
    await press(page, '.dk-stepper-up');
    await call(page, 'putBack');
    await press(page, '.dk-stepper-up');
    await putIn(page);
    expect(await heard(page)).toEqual(['6']);
    expect(await log(page)).toEqual(['input 6', 'change 6', 'input 7', 'change 6']);
});

test('says the last value of a run of presses, and nothing for a run the page puts back', async ({
    page,
}) => {
    await open(page, false);
    await press(page, '.dk-stepper-up');
    await press(page, '.dk-stepper-down');
    await putIn(page);
    expect(await heard(page)).toEqual(['5']);
    await call(page, 'putBack');
    await press(page, '.dk-stepper-up');
    await press(page, '.dk-stepper-down');
    await putIn(page);
    expect(await heard(page)).toEqual(['5']);
    await expect(page.locator('#bid')).toHaveValue('5');
});

test('steps no further and says nothing once an input listener takes it down', async ({ page }) => {
    await open(page, false);
    await page.evaluate(() => {
        (window as unknown as Shown).takeDownOn('input');
    });
    await press(page, '.dk-stepper-up');
    await putIn(page);
    expect(await heard(page)).toEqual([]);
    await expect(page.locator('.dk-stepper')).toBeFocused();
    await expect(page.locator('.dk-stepper-up')).toBeHidden();
    await expect(page.locator('.dk-stepper-down')).toBeHidden();
    // The takedown hides the buttons, so the second press is the click a script would make.
    await press(page, '.dk-stepper-up');
    await putIn(page);
    await expect(page.locator('#bid')).toHaveValue('6');
    expect(await log(page)).toEqual(['input 6', 'change 6']);
});

for (const defer of [50, 300])
    test(`leaves a value the page accepts after the press's events unsaid, its buttons following it (React, drawn at 9 of 10, accepted after ${String(defer)} ms)`, async ({
        page,
    }) => {
        await open(page, true, `?value=9&defer=${String(defer)}`);
        await press(page, '.dk-stepper-up');
        await page.clock.runFor(defer);
        await expect(page.locator('#bid')).toHaveValue('10');
        await putIn(page);
        expect(await heard(page)).toEqual([]);
        const raise = page.locator('.dk-stepper-up');
        // Taken before the run ends, the buttons follow it then, and taken after, at the next focus.
        if (defer > PUT_IN_AFTER) {
            await expect(raise).not.toHaveAttribute('aria-disabled');
            await page.locator('#bid').focus();
        }
        await expect(raise).toHaveAttribute('aria-disabled', 'true');
    });

test('ends a press the page puts back on a field drawn past its limit with its error as drawn and nothing said', async ({
    page,
}) => {
    await open(page, false, '?value=12');
    const range = page.locator('.dk-stepper-range');
    await expect(range).toBeVisible();
    await call(page, 'putBack');
    const ended = await page.locator('.dk-stepper-down').evaluate((lower: HTMLButtonElement) => {
        const input = document.querySelector<HTMLInputElement>('#bid');
        const error = document.querySelector<HTMLElement>('.dk-stepper-range');
        lower.focus();
        lower.click();
        return {
            hidden: error?.hidden,
            invalid: input?.getAttribute('aria-invalid'),
            described: input
                ?.getAttribute('aria-describedby')
                ?.split(' ')
                .includes(error?.id ?? ''),
        };
    });
    expect(ended).toEqual({ hidden: false, invalid: 'true', described: true });
    await putIn(page);
    expect(await heard(page)).toEqual([]);
    expect(await log(page)).toEqual(['input 10', 'change 12']);
    await expect(page.locator('#bid')).toHaveValue('12');
    await expect(page.locator('.dk-stepper-up')).toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator('.dk-stepper-down')).not.toHaveAttribute('aria-disabled');
});

test('says nothing for a refused press after the page spoke through the same say over a taken press (React, refused at 9 of 10)', async ({
    page,
}) => {
    await open(page, true, '?value=8');
    await press(page, '.dk-stepper-up');
    await call(page, 'save');
    await putIn(page);
    await expect(page.locator('#bid')).toHaveValue('9');
    const off = await press(page, '.dk-stepper-up');
    await putIn(page);
    expect(await heard(page)).toEqual(['Saving']);
    expect(off).toBe(false);
    await expect(page.locator('#bid')).toHaveValue('9');
    await expect(page.locator('.dk-stepper-up')).not.toHaveAttribute('aria-disabled');
});

test('says the value taken once for a press put back after it, where the page attaches the stepper again with new words in between (React, an inline words function)', async ({
    page,
}) => {
    await open(page, true, '?held');
    await press(page, '.dk-stepper-up');
    await expect(page.locator('#bid')).toHaveValue('6');
    await expect.poll(() => page.evaluate(() => (window as unknown as Shown).attaches)).toBe(2);
    await call(page, 'refuse');
    await press(page, '.dk-stepper-up');
    await putIn(page);
    expect(await heard(page)).toEqual(['6. Taken.']);
    await expect(page.locator('#bid')).toHaveValue('6');
});

for (const react of [false, true])
    test(`says the page's own words for a press it puts back, through the same say or as polite words on the same line (${react ? 'React' : 'plain'})`, async ({
        page,
    }) => {
        await open(page, react, react ? '?value=9&saving&why' : '?value=9&line');
        if (!react)
            await page.evaluate(() => {
                (window as unknown as Shown).putBack('Wait for the save to finish');
            });
        await press(page, '.dk-stepper-up');
        await putIn(page);
        expect(await heard(page)).toEqual(['Wait for the save to finish']);
        await expect(page.locator('#bid')).toHaveValue('9');
    });

test('draws the error for a value a change listener puts back past the limit, with nothing said', async ({
    page,
}) => {
    await open(page, false, '?value=12');
    await page.evaluate(() => {
        (window as unknown as Shown).putBackOnChange();
    });
    await press(page, '.dk-stepper-down');
    await putIn(page);
    expect(await heard(page)).toEqual([]);
    expect(await log(page)).toEqual(['input 10', 'change 10']);
    await expect(page.locator('#bid')).toHaveValue('12');
    await expect(page.locator('.dk-stepper-range')).toBeVisible();
    await expect(page.locator('#bid')).toHaveAttribute('aria-invalid', 'true');
});

test('leaves a required field drawn blank without an error for a press the page puts back', async ({
    page,
}) => {
    await open(page, false, '?value=&required');
    await call(page, 'putBack');
    await press(page, '.dk-stepper-up');
    await putIn(page);
    expect(await heard(page)).toEqual([]);
    await expect(page.locator('#bid')).toHaveValue('');
    await expect(page.locator('.dk-stepper-range')).toBeHidden();
    await expect(page.locator('#bid')).not.toHaveAttribute('aria-invalid', 'true');
});
