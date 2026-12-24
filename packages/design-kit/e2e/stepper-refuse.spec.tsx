import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { PUT_IN_AFTER } from '../src/put-in.js';
import { StatusLine, StepperField } from '../src/react.js';
import { bundle } from './bundle.js';
import { hearing, ORIGIN, servePage, stillClock, tabKey } from './page.js';

/*
 * A stepper press the page puts back, as a controlled React field refusing a change does, which
 * says nothing and leaves the buttons marked for the value kept, beside presses the page takes,
 * which are said as ever. A plain page puts the value back from an `input` listener, and a React
 * page refuses the change while it saves. Each starts at `?value=`, 5 unless given. With `?line`
 * the plain page's stepper speaks on the page's own line, where the listener that puts the value
 * back can say why as polite words. Both lines are heard. The plain page can put the value back
 * from a change listener too, and attach its stepper again with new words, `Taken.`, on demand.
 * With `?required` its field is required. A press is judged by the number the field holds as its
 * events end, whatever text the page writes it in, and the words of a press the page took are still
 * said where a later press is put back.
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

/** Puts every press back to the text given, as a page that writes its own number does. */
const putBackAs = (page: Page, text: string) =>
    page.locator('#bid').evaluate((input: HTMLInputElement, text) => {
        input.addEventListener('input', () => {
            input.value = text;
        });
    }, text);

for (const [typed, text] of [
    ['09', '9'],
    ['9.0', '9'],
    ['-0', '0'],
] as const)
    test(`says nothing for a press put back to the same number written another way, ${typed} as ${text}`, async ({
        page,
    }) => {
        await open(page, false);
        await page.locator('#bid').fill(typed);
        await expect(page.locator('#bid')).toHaveValue(typed);
        await putBackAs(page, text);
        await press(page, '.dk-stepper-up');
        await putIn(page);
        await expect(page.locator('#bid')).toHaveValue(text);
        expect(await heard(page)).toEqual([]);
    });

test("says the page's reason for a press put back past the limit, its error kept (React)", async ({
    page,
}) => {
    await open(page, true, '?value=15&saving&why');
    await press(page, '.dk-stepper-down');
    await putIn(page);
    expect(await heard(page)).toEqual(['Wait for the save to finish']);
    await expect(page.locator('#bid')).toHaveValue('15');
    await expect(page.locator('.dk-stepper-range')).toBeVisible();
    await expect(page.locator('#bid')).toHaveAttribute('aria-invalid', 'true');
});

/** What `openWith` leaves on the page: the words its `say` puts in, and what starts a refusal. */
type Own = { said: string[]; refuse: () => void };

/** A page whose stepper is given the options written, and which puts presses back once told to. */
const openWith = async (page: Page, options: string, before = '') => {
    await stillClock(page.clock);
    await servePage(page, {
        title: 'Bid',
        body: BODY,
        script: `import { attachStepper } from './controls.js';
const input = document.querySelector('#bid');
input.value = '5';
${hearing('.dk-stepper-status')}window.said = [];
let kept = null;
window.refuse = () => { kept = input.value; };
input.addEventListener('change', () => { if (kept !== null) input.value = kept; });
${before}
attachStepper(document.querySelector('.dk-stepper'), ${options});`,
    });
    await expect(page.locator('.dk-stepper-up')).toBeVisible();
};
const refuse = (page: Page) =>
    page.evaluate(() => {
        (window as unknown as Own).refuse();
    });

test('says the words of a press the page took through a say that puts them in late, a later press put back', async ({
    page,
}) => {
    await openWith(
        page,
        `{ say: (message) => {
    clearTimeout(window.late);
    window.late = setTimeout(() => {
        const words = typeof message === 'function' ? message() : message;
        if (words !== null) window.said.push(words);
    }, 400);
} }`
    );
    await press(page, '.dk-stepper-up');
    await page.clock.runFor(PUT_IN_AFTER + 50);
    await refuse(page);
    await press(page, '.dk-stepper-up');
    await page.clock.runFor(1000);
    expect(await page.evaluate(() => (window as unknown as Own).said)).toEqual(['6']);
});

test('says the last press the page took where a listener stops every input event', async ({
    page,
}) => {
    await openWith(
        page,
        '{}',
        `document.addEventListener('input', (event) => { event.stopPropagation(); }, true);`
    );
    // Closer together than the words wait, so each comes before the words of the last are in.
    for (let taken = 0; taken < 2; taken += 1) {
        await press(page, '.dk-stepper-up');
        await page.clock.runFor(60);
    }
    await refuse(page);
    await press(page, '.dk-stepper-up');
    await putIn(page);
    expect(await heard(page)).toEqual(['7']);
});

for (const required of [false, true])
    test(`${required ? 'keeps the error of a required field left blank' : 'clears the error for letters, and its words,'} by a press put back straight after Tab`, async ({
        page,
        browserName,
    }) => {
        await open(page, false, required ? '?value=&required' : '?value=');
        await page.locator('#bid').focus();
        await page.keyboard.type(browserName === 'firefox' ? 'abc' : 'e');
        await page.keyboard.press(tabKey(browserName));
        await expect(page.locator('.dk-stepper-up')).toBeFocused();
        await expect(page.locator('.dk-stepper-range')).toBeVisible();
        await putBackAs(page, '');
        await page.keyboard.press('Enter');
        await putIn(page);
        await expect(page.locator('#bid')).toHaveValue('');
        await expect(page.locator('.dk-stepper-range')).toBeVisible({ visible: required });
        expect(await heard(page)).toEqual(
            required ? ['Bid: Error: Enter a whole number from 0 to 10.'] : []
        );
    });

test('leaves no error, and says nothing, for letters a press put back takes out of a required field', async ({
    page,
    browserName,
}) => {
    await open(page, false, '?value=&required');
    await page.locator('#bid').focus();
    await page.keyboard.type(browserName === 'firefox' ? 'abc' : 'e');
    await putBackAs(page, '');
    await page.locator('.dk-stepper-up').click();
    await putIn(page);
    await expect(page.locator('#bid')).toHaveValue('');
    await expect(page.locator('.dk-stepper-range')).toBeHidden();
    expect(await heard(page)).toEqual([]);
});

test('keeps a mark the page writes on the field in its own listener as a press comes back inside the limit', async ({
    page,
}) => {
    await open(page, false, '?value=12');
    const read = await page.evaluate(() => {
        const input = document.querySelector<HTMLInputElement>('#bid');
        const read: (string | null)[] = [];
        // Above the field, so each is heard after the stepper's own listeners.
        for (const type of ['input', 'change'])
            document.querySelector('main')?.addEventListener(type, () => {
                read.push(input?.getAttribute('aria-invalid') ?? null);
                if (type === 'change') input?.setAttribute('aria-invalid', 'true');
            });
        document.querySelector<HTMLElement>('.dk-stepper-down')?.click();
        return read;
    });
    // The stepper's own mark is gone by the time the page's listeners read it.
    expect(read).toEqual([null, null]);
    await putIn(page);
    await expect(page.locator('#bid')).toHaveValue('10');
    await expect(page.locator('#bid')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('.dk-stepper-range')).toBeHidden();
});

for (const back of ['layout', 'transition'] as const)
    test(`says nothing for a press React puts back in a ${back === 'layout' ? 'layout effect' : 'transition'}`, async ({
        page,
    }) => {
        await open(page, true, `?back=${back}`);
        await press(page, '.dk-stepper-up');
        await putIn(page);
        await expect(page.locator('#bid')).toHaveValue('5');
        expect(await heard(page)).toEqual([]);
    });

test('says a value the page puts back in an effect, after the press has ended (React)', async ({
    page,
}) => {
    await open(page, true, '?back=effect');
    await press(page, '.dk-stepper-up');
    await putIn(page);
    await expect(page.locator('#bid')).toHaveValue('5');
    expect(await heard(page)).toEqual(['6']);
});

for (const react of [false, true])
    test(`says ${react ? "the page's reason through the same say in place of" : "the page's reason on its line after"} the words of a press taken just before`, async ({
        page,
    }) => {
        const why = 'Wait for the save to finish';
        await open(page, react, react ? '?why' : '?line');
        await press(page, '.dk-stepper-up');
        await page.clock.runFor(50);
        if (react) await call(page, 'refuse');
        else
            await page.evaluate((why) => {
                (window as unknown as Shown).putBack(why);
            }, why);
        await press(page, '.dk-stepper-up');
        // Past the time the line keeps the first words, which polite ones wait out.
        await page.clock.runFor(3000);
        expect(await heard(page)).toEqual(react ? [why] : ['6', why]);
    });

test('says the last value of presses taken, put back and taken', async ({ page }) => {
    await open(page, false);
    await press(page, '.dk-stepper-up');
    await page.locator('#bid').evaluate((input: HTMLInputElement) => {
        input.addEventListener(
            'input',
            () => {
                input.value = '6';
            },
            { once: true }
        );
    });
    await press(page, '.dk-stepper-up');
    await press(page, '.dk-stepper-up');
    await putIn(page);
    expect(await heard(page)).toEqual(['7']);
});

test('says the first press of a held key once where the page puts the rest back', async ({
    page,
}) => {
    await open(page, false);
    await page.locator('.dk-stepper-up').focus();
    await page.keyboard.down('Enter');
    await call(page, 'putBack');
    // A key held down is pressed again and again, for longer than the words wait.
    for (let repeat = 0; repeat < 6; repeat += 1) {
        await page.clock.runFor(30);
        await page.keyboard.down('Enter');
    }
    await page.keyboard.up('Enter');
    await putIn(page);
    await expect(page.locator('#bid')).toHaveValue('6');
    expect(await heard(page)).toEqual(['6']);
});
