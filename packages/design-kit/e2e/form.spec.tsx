import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { Button, ChoiceField, InputField, StatusLine } from '../src/react.js';
import { bundle } from './bundle.js';
import { FORMS, OneForm } from './form-view.js';
import { frames, hear, heardWhereWritten, hearing, servePage, stillClock } from './page.js';
import { doubled } from './text-size.js';

/*
 * A refused submit by `attachForm` and React's `useFormRefusal`: focus on the first field in error,
 * a radio set's checked radio, or a summary the page names, and one message on the status line,
 * nothing where focus moves to a summary, and otherwise, the summary already focused among them,
 * the first field's name and error with how many need attention where more are wrong, with a
 * second refusal heard again, "Form cleared." where a reset follows a refusal, and a
 * field's error the page draws again with new words while a refusal through the hook stands. A
 * refused field is brought into view with its label or legend and its error, clear of a pinned
 * header and inside a dialog that scrolls, by the least scroll, and only where the refusal lands. A
 * form in a dialog says its message on a line inside the dialog, where a screen reader can hear it.
 */

const FORM = renderToStaticMarkup(
    <main>
        <form id="rule" noValidate>
            <InputField id="name" label="Rule name" />
            <ChoiceField
                id="match"
                label="Match"
                name="match"
                choices={[
                    { value: 'all', label: 'All' },
                    { value: 'any', label: 'Any', defaultChecked: true },
                ]}
            />
            <ChoiceField
                id="tags"
                label="Tags"
                name="tags"
                type="checkbox"
                choices={[
                    { value: 'new', label: 'New' },
                    { value: 'sale', label: 'Sale' },
                ]}
            />
            <InputField id="code" label="Code" disabled />
            <button type="submit">Save rule</button>
        </form>
        <div id="summary" tabIndex={-1} hidden>
            Two fields need attention.
        </div>
        <StatusLine className="screen-status" />
    </main>
);

/** Marks a field or a set wrong as the kit's field draws it, and refuses through the attach. */
const SCRIPT = `import { attachForm } from './controls.js';
const form = document.querySelector('#rule');
const line = document.querySelector('.screen-status');
${hearing('.screen-status')}window.markWrong = (id, words) => {
    const holder = document.getElementById(id);
    const error = document.createElement('p');
    error.className = 'dk-field-error';
    error.id = id + '-error';
    error.innerHTML = '<span class="dk-visually-hidden">Error:</span> ' + words;
    holder.before(error);
    holder.setAttribute('aria-describedby', error.id);
    holder.setAttribute('aria-invalid', 'true');
};
window.summarised = false;
window.attach = () =>
    attachForm(form, {
        status: line,
        summary: () => (window.summarised ? document.querySelector('#summary') : null),
    });
window.refuse = () => {
    window.attach()();
};
window.ready = true;`;

type Form = {
    heard: string[];
    markWrong: (id: string, words: string) => void;
    refuse: () => void;
    attach: () => void;
    summarised: boolean;
};

/** The page with its controls loaded, on a clock that stands still where `clock` is set. */
const open = async (page: Page, { clock = false }: { readonly clock?: boolean } = {}) => {
    if (clock) await stillClock(page.clock);
    await servePage(page, { title: 'Form', body: FORM, script: SCRIPT });
    await page.waitForFunction(() => 'ready' in window);
};

const refuse = (page: Page, wrong: readonly (readonly [string, string])[]) =>
    page.evaluate((marks) => {
        const form = window as unknown as Form;
        for (const [id, words] of marks) form.markWrong(id, words);
        form.refuse();
    }, wrong);

test('focuses the first field in error and says its name and error and how many need attention', async ({
    page,
}) => {
    await open(page);
    await page.getByRole('button', { name: 'Save rule' }).focus();
    await refuse(page, [
        ['name', 'Give the rule a name.'],
        ['match', 'Choose how rules match.'],
    ]);
    await expect(page.locator('#name')).toBeFocused();
    await expect(page.locator('.screen-status')).toHaveText(
        'Rule name: Error: Give the rule a name. 2 fields need attention.'
    );
});

test("says the field's name and error where the field already had focus, and again on a second refusal", async ({
    page,
}) => {
    await open(page);
    await page.locator('#name').focus();
    await refuse(page, [['name', 'Give the rule a name.']]);
    await expect(page.locator('.screen-status')).toHaveText(
        'Rule name: Error: Give the rule a name.'
    );
    await refuse(page, []);
    await expect
        .poll(() => page.evaluate(() => (window as unknown as Form).heard))
        .toEqual([
            'Rule name: Error: Give the rule a name.',
            'Rule name: Error: Give the rule a name.',
        ]);
    await expect(page.locator('#name')).toBeFocused();
});

test('says the field, its error and how many more need attention where the field already had focus', async ({
    page,
}) => {
    await open(page);
    await page.locator('#name').focus();
    await refuse(page, [
        ['name', 'Give the rule a name.'],
        ['match', 'Choose how rules match.'],
    ]);
    await expect(page.locator('.screen-status')).toHaveText(
        'Rule name: Error: Give the rule a name. 2 fields need attention.'
    );
});

test('passes over a field that cannot take focus, and counts a set of checkboxes once', async ({
    page,
}) => {
    await open(page);
    await page.getByRole('button', { name: 'Save rule' }).focus();
    await page.evaluate(() => {
        // The kit marks each checkbox of a set invalid, and a disabled field can be marked too.
        for (const box of document.querySelectorAll('#tags input'))
            box.setAttribute('aria-invalid', 'true');
    });
    await refuse(page, [['code', 'Enter the code.']]);
    await expect(page.getByRole('checkbox', { name: 'New' })).toBeFocused();
    // The box reads no error of its own, so the set is named with the count.
    await expect
        .poll(() => page.evaluate(() => (window as unknown as Form).heard))
        .toEqual(['Tags: 2 fields need attention.']);
});

test('passes over a control marked off at the head of a set in error', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'Save rule' }).focus();
    await page.evaluate(() => {
        const why = document.createElement('button');
        why.type = 'button';
        why.textContent = 'Why are tags off?';
        why.setAttribute('aria-disabled', 'true');
        document.querySelector('#tags')?.prepend(why);
        for (const box of document.querySelectorAll('#tags input'))
            box.setAttribute('aria-invalid', 'true');
    });
    await refuse(page, []);
    await expect(page.getByRole('checkbox', { name: 'New' })).toBeFocused();
});

test('keeps focus and says the error where no field in error can take focus', async ({ page }) => {
    await open(page, { clock: true });
    await page.getByRole('button', { name: 'Save rule' }).focus();
    await page.evaluate(() => {
        // The whole set is marked off on its fieldset, so none of its choices can take focus.
        document.querySelector('#tags')?.setAttribute('aria-disabled', 'true');
        for (const box of document.querySelectorAll('#tags input'))
            box.setAttribute('aria-invalid', 'true');
    });
    await refuse(page, []);
    // Past the refusal's frame and the moment the line puts words in.
    await page.clock.runFor(300);
    await expect(page.getByRole('button', { name: 'Save rule' })).toBeFocused();
    await expect
        .poll(() => page.evaluate(() => (window as unknown as Form).heard))
        .toEqual(['Tags: 1 field needs attention.']);
});

test("refuses a form the page wrote without noValidate, rather than leaving it to the browser's own check", async ({
    page,
}) => {
    // The page's own form, with a required field and no noValidate, which the kit refuses.
    const body = FORM.replace(/\snovalidate=""/i, '').replace('id="name"', 'id="name" required=""');
    expect(body).not.toMatch(/novalidate/i);
    await servePage(page, {
        title: 'Form',
        body,
        script: `${SCRIPT}
attachForm(form, { status: line });
form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (document.querySelector('#name').value === '') window.markWrong('name', 'Enter a rule name.');
    attachForm(form)();
});`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await expect(page.locator('#name')).toHaveAttribute('required', '');
    expect(
        await page.locator('#rule').evaluate((form) => (form as HTMLFormElement).noValidate)
    ).toBe(true);
    await page.getByRole('button', { name: 'Save rule' }).click();
    await expect(page.getByLabel('Rule name')).toBeFocused();
    await expect(page.getByLabel('Rule name')).toHaveAttribute('aria-invalid', 'true');
    // The field's name and error are said, since VoiceOver on iOS reads the error only as a hint.
    await expect
        .poll(() => page.evaluate(() => (window as unknown as Form).heard))
        .toEqual(['Rule name: Error: Enter a value.']);
});

test("says the field's name and the count where the only field in error has no error drawn", async ({
    page,
}) => {
    await open(page);
    await page.getByRole('button', { name: 'Save rule' }).focus();
    await page.evaluate(() =>
        document.querySelector('#name')?.setAttribute('aria-invalid', 'true')
    );
    await refuse(page, []);
    await expect(page.getByLabel('Rule name')).toBeFocused();
    await expect
        .poll(() => page.evaluate(() => (window as unknown as Form).heard))
        .toEqual(['Rule name: 1 field needs attention.']);
});

test("says a set's name and error where focus moves to a choice its error does not describe", async ({
    page,
}) => {
    await open(page);
    await page.getByRole('button', { name: 'Save rule' }).focus();
    // Written by hand, the set is described on its fieldset alone, which a choice does not read.
    await page.evaluate(() => {
        for (const radio of document.querySelectorAll('#match input'))
            radio.removeAttribute('aria-describedby');
    });
    await refuse(page, [['match', 'Choose how rules match.']]);
    await expect(page.getByRole('radio', { name: 'Any' })).toBeFocused();
    await expect
        .poll(() => page.evaluate(() => (window as unknown as Form).heard))
        .toEqual(['Match: Error: Choose how rules match.']);
});

/** Puts a Start over button in the form, and attaches it with nothing wrong, which says nothing. */
const withReset = (page: Page) =>
    page.evaluate(() => {
        const form = document.querySelector('#rule');
        const reset = document.createElement('button');
        reset.type = 'reset';
        reset.textContent = 'Start over';
        form?.append(reset);
        (window as unknown as Form).attach();
    });

test("says the form is cleared where a reset takes away the kit's errors", async ({ page }) => {
    await open(page);
    await withReset(page);
    await page.locator('#name').evaluate((name) => name.setAttribute('required', ''));
    await page.getByRole('button', { name: 'Save rule' }).click();
    await expect(page.locator('#name')).toBeFocused();
    await expect
        .poll(() => page.evaluate(() => (window as unknown as Form).heard))
        .toEqual(['Rule name: Error: Enter a value.']);
    // By Enter, since Safari leaves a button a pointer presses without focus.
    await page.getByRole('button', { name: 'Start over' }).focus();
    await page.keyboard.press('Enter');
    await expect
        .poll(() => page.evaluate(() => (window as unknown as Form).heard))
        .toEqual(['Rule name: Error: Enter a value.', 'Form cleared.']);
    await expect(page.locator('#name')).not.toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByRole('button', { name: 'Start over' })).toBeFocused();
});

test(
    'says nothing on a reset with no refusal standing, and the form is cleared on one after the page refused',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await open(page, { clock: true });
        await withReset(page);
        // A reset with nothing wrong, as after a save, says nothing.
        await page.getByRole('button', { name: 'Start over' }).click();
        // Past the task the reset waits, which would call off a refusal asked before it comes.
        await page.clock.runFor(100);
        expect(await page.evaluate(() => (window as unknown as Form).heard)).toEqual([]);
        // A refusal stands whoever drew its errors, the page's own among them, so a reset after it says
        // the form is cleared.
        await refuse(page, [['name', 'Give the rule a name.']]);
        await page.clock.runFor(300);
        expect(await page.evaluate(() => (window as unknown as Form).heard)).toEqual([
            'Rule name: Error: Give the rule a name.',
        ]);
        await page.getByRole('button', { name: 'Start over' }).click();
        // Past the task a reset waits and the moment the line would put words in.
        await page.clock.runFor(500);
        expect(await page.evaluate(() => (window as unknown as Form).heard)).toEqual([
            'Rule name: Error: Give the rule a name.',
            'Form cleared.',
        ]);
    }
);

test('leaves focus where it is when nothing is wrong', async ({ page }) => {
    await open(page, { clock: true });
    await page.getByRole('button', { name: 'Save rule' }).focus();
    await refuse(page, []);
    // Past the refusal's frame and the moment the line would put words in.
    await page.clock.runFor(300);
    await expect(page.getByRole('button', { name: 'Save rule' })).toBeFocused();
    await expect(page.locator('.screen-status')).toHaveText('');
});

test("focuses a radio set's checked radio, and a summary the page names", async ({ page }) => {
    await open(page, { clock: true });
    await page.getByRole('button', { name: 'Save rule' }).focus();
    // Marked as `ChoiceField` draws a set's error, on the fieldset and on each choice, and its
    // name and error are said all the same, since VoiceOver on iOS reads a description only as a
    // hint.
    await page.evaluate(() => {
        for (const radio of document.querySelectorAll('#match input'))
            radio.setAttribute('aria-describedby', 'match-error');
    });
    await refuse(page, [['match', 'Choose how rules match.']]);
    await page.clock.runFor(100);
    await expect(page.getByRole('radio', { name: 'Any' })).toBeFocused();
    // A second refusal calls off words not yet said, so the first is given time to speak.
    await page.clock.runFor(1000);
    await page.getByRole('button', { name: 'Save rule' }).focus();
    await page.evaluate(() => {
        const summary = document.querySelector<HTMLElement>('#summary');
        if (summary) summary.hidden = false;
        (window as unknown as Form).summarised = true;
    });
    await refuse(page, []);
    await page.clock.runFor(100);
    await expect(page.locator('#summary')).toBeFocused();
    // Moving focus reads the summary, so the line says nothing over it, and refused again from
    // the summary, the line says the first field's name and error, since focus that stays reads
    // nothing.
    await refuse(page, []);
    await page.clock.runFor(300);
    await expect
        .poll(() => page.evaluate(() => (window as unknown as Form).heard))
        .toEqual([
            'Match: Error: Choose how rules match.',
            'Match: Error: Choose how rules match.',
        ]);
});

test("says a summary's line where it already has focus and no field is marked", async ({
    page,
}) => {
    await open(page, { clock: true });
    await page.getByRole('button', { name: 'Save rule' }).focus();
    await page.evaluate(() => {
        const summary = document.querySelector<HTMLElement>('#summary');
        if (summary) summary.hidden = false;
        (window as unknown as Form).summarised = true;
    });
    await refuse(page, []);
    await page.clock.runFor(100);
    await expect(page.locator('#summary')).toBeFocused();
    // Refused again from the summary with no field marked, so its own line is what is said.
    await refuse(page, []);
    await page.clock.runFor(300);
    await expect
        .poll(() => page.evaluate(() => (window as unknown as Form).heard))
        .toEqual(['Two fields need attention.']);
});

/*
 * A summary that cannot take focus is passed over, as a field is: hidden itself, by an ancestor or
 * by a style, made inert, or with no tabindex and not focusable by nature.
 */
for (const how of ['hidden', 'ancestor', 'style', 'inert', 'not focusable'] as const)
    test(`passes over a summary that cannot take focus, ${how}, to the first field in error`, async ({
        page,
    }) => {
        await open(page);
        await page.getByRole('button', { name: 'Save rule' }).focus();
        await page.evaluate((way) => {
            const summary = document.querySelector<HTMLElement>('#summary');
            if (!summary) return;
            summary.hidden = way === 'hidden';
            if (way === 'ancestor') {
                const holder = document.createElement('div');
                holder.hidden = true;
                summary.replaceWith(holder);
                holder.append(summary);
            }
            if (way === 'style') summary.style.display = 'none';
            summary.inert = way === 'inert';
            if (way === 'not focusable') summary.removeAttribute('tabindex');
            (window as unknown as Form).summarised = true;
        }, how);
        await refuse(page, [['name', 'Give the rule a name.']]);
        await expect(page.locator('#name')).toBeFocused();
        await expect(page.locator('.screen-status')).toHaveText(
            'Rule name: Error: Give the rule a name.'
        );
    });

/** A form drawn inside a frame of the page's own origin and attached from the page. */
const IN_FRAME = renderToStaticMarkup(
    <form id="seats" noValidate>
        <InputField id="seat" label="Seat" required />
        <button type="submit">Save seats</button>
    </form>
);

test('focuses the field in error inside a frame, where the page attached the form', async ({
    page,
}) => {
    await servePage(page, {
        title: 'Form',
        body: `<main><iframe title="Seats" srcdoc="<!doctype html><title>Seats</title>"></iframe>${renderToStaticMarkup(
            <StatusLine className="screen-status" />
        )}</main>`,
        script: `import { attachForm } from './controls.js';
const frame = document.querySelector('iframe');
if (frame.contentDocument?.title !== 'Seats')
    await new Promise((loaded) => frame.addEventListener('load', loaded, { once: true }));
frame.contentDocument.body.innerHTML = ${JSON.stringify(IN_FRAME)};
attachForm(frame.contentDocument.querySelector('form'), {
    status: document.querySelector('.screen-status'),
});
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    const inner = page.frameLocator('iframe');
    await inner.getByRole('button', { name: 'Save seats' }).click();
    const seat = inner.locator('#seat');
    await expect(seat).toHaveAttribute('aria-invalid', 'true');
    await expect(seat).toBeFocused();
    await expect(page.locator('iframe')).toBeFocused();
    // The kit's error drawn in the frame, its words the kit's, and the field described by it.
    const error = inner.locator('.dk-field-error');
    await expect(error).toHaveText('Error: Enter a value.');
    const errorId = await error.getAttribute('id');
    expect(errorId).toBeTruthy();
    await expect(seat).toHaveAttribute(
        'aria-describedby',
        new RegExp(`(^| )${errorId ?? ''}( |$)`)
    );
    await expect(page.locator('.screen-status')).toHaveText('Seat: Error: Enter a value.');
});

test.describe('in React', () => {
    let app = '';
    test.beforeAll(async () => {
        test.setTimeout(120_000);
        app = await bundle('form-page.tsx');
    });

    test("refuses a submit through the screen's status line", async ({ page }) => {
        await servePage(page, { title: 'Form', body: '<div id="root"></div>', script: app });
        await page.getByRole('button', { name: 'Add' }).click();
        await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused();
        await expect(page.getByRole('textbox', { name: 'Name' })).toHaveAttribute(
            'aria-invalid',
            'true'
        );
        await expect(page.locator('#root [role="log"]')).toHaveText(/^Name: Error: /);
    });

    test('refuses after an await, though the frame comes before the render that draws the error', async ({
        page,
    }) => {
        await servePage(page, { title: 'Form', body: '<div id="root"></div>', script: app });
        // A frame due at once, as one late under load is, comes before React draws the error the
        // page set, which it draws in a task of its own.
        await page.evaluate(() => {
            window.requestAnimationFrame = (callback) => {
                queueMicrotask(() => {
                    callback(performance.now());
                });
                return 0;
            };
        });
        await page.getByRole('button', { name: 'Save' }).click();
        await expect(page.getByRole('textbox', { name: 'Player' })).toBeFocused();
        await expect(page.locator('#root [role="log"]')).toHaveText(/^Player: Error: /);
    });

    test('refuses the second of two refusals once the first is called off', async ({ page }) => {
        await servePage(page, { title: 'Form', body: '<div id="root"></div>', script: app });
        await page.evaluate(() => {
            (window as unknown as { refuseTwice: () => void }).refuseTwice();
        });
        await expect(page.getByRole('textbox', { name: 'Player' })).toBeFocused();
        await expect(page.locator('#root [role="log"]')).toHaveText(/^Player: Error: /);
    });

    test("keeps a field's error working as the page draws it again while a refusal stands", async ({
        page,
    }) => {
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        // A still clock, run past the frame a refusal waits and the moment the line waits to put
        // its words in, so words on their way have landed before the line is read as silent.
        await stillClock(page.clock);
        await servePage(page, { title: 'Form', body: '<div id="root"></div>', script: app });
        // Every set of words the screen's status line is given, by a watch on the document matched
        // by the line's selector, so the same words said again are kept again.
        await expect(page.locator('#root [role="log"]')).toHaveCount(1);
        await page.evaluate(hear, { line: '#root [role="log"]' });
        const heard = () => page.evaluate(() => (window as unknown as { heard: string[] }).heard);
        const seat = page.getByRole('textbox', { name: 'Seat' });
        const error = page.locator('[id="seat-error"]');
        await page.getByRole('button', { name: 'Book' }).click();
        // The error is drawn as React commits, which is when the refusal asks for its frame, so
        // the clock runs only once that frame is there to run.
        await expect(error).toHaveText('Error: Enter a value.');
        await page.clock.runFor(300);
        await expect(seat).toBeFocused();
        expect(await heard()).toEqual(['Seat: Error: Enter a value.']);
        // New words from the page while the refusal stands, plain and then with an address React
        // draws in parts, so its children change as well as its text.
        for (const words of ['Pick a seat.', 'Pick a seat, or ask box@example.com.']) {
            await page.evaluate((next) => {
                (window as unknown as { seatError: (words: string) => void }).seatError(next);
            }, words);
            await expect(error).toHaveCount(1);
            await expect(error).toBeVisible();
            await expect(error).toHaveText(`Error: ${words}`);
            await expect(seat).toHaveAccessibleDescription(`Error: ${words}`);
            await expect(seat).toHaveAttribute('aria-invalid', 'true');
            // Nothing more is said for the error drawn again, the refusal's words among them.
            await page.clock.runFor(300);
            expect(await heard(), words).toEqual(['Seat: Error: Enter a value.']);
        }
        expect(errors).toEqual([]);
    });

    test('leaves focus where the visitor moved it before the error was drawn', async ({ page }) => {
        await stillClock(page.clock);
        await servePage(page, { title: 'Form', body: '<div id="root"></div>', script: app });
        await page.evaluate(() => {
            (window as unknown as { refuseAndMove: () => void }).refuseAndMove();
        });
        await expect(page.getByRole('textbox', { name: 'Player' })).toHaveAttribute(
            'aria-invalid',
            'true'
        );
        // Past the frame the refusal waits to move focus.
        await page.clock.runFor(100);
        await expect(page.locator('#elsewhere')).toBeFocused();
    });
});

/*
 * A refused field in view: its label or legend, its error and the control that takes focus, each
 * read against the edges of the screen or of the box that scrolls it, never at a pixel of its own.
 */

/** Room taller than any screen, so a form can be scrolled to either edge of it. */
const ROOM = '.room { block-size: 200vh; }';

/** The forms of form-view.tsx as static markup, which `attachForm` draws its errors into. */
const IN_VIEW = renderToStaticMarkup(
    <main>
        <div className="room" />
        {FORMS.map((one) => (
            <OneForm key={one.id} {...one} />
        ))}
        <StatusLine className="screen-status" />
    </main>
);

/** Attaches every form on the page to the screen's status line. */
const ATTACH_ALL = `import { attachForm } from './controls.js';
for (const form of document.querySelectorAll('form'))
    attachForm(form, { status: document.querySelector('.screen-status') });
window.ready = true;`;

/** Scrolls the page at once, so the top edge of the screen cuts a few pixels into the element. */
const cutByTop = (page: Page, selector: string) =>
    page
        .locator(selector)
        .first()
        .evaluate((element) => {
            window.scrollBy({ top: element.getBoundingClientRect().top + 10, behavior: 'instant' });
        });

/** Presses a button by Enter, with focus put on it where it stands, so no press scrolls. */
const pressStill = async (page: Page, name: string) => {
    await page.getByRole('button', { name }).evaluate((button) => {
        (button as HTMLElement).focus({ preventScroll: true });
    });
    await page.keyboard.press('Enter');
};

/**
 * Waits for a refusal by what the page shows, the error drawn, and then the two frames in which
 * focus lands, so what follows reads the page once, as it came to rest.
 */
const refused = async (page: Page) => {
    await expect(page.locator('.dk-field-error:visible').first()).toBeVisible();
    await frames(page);
};

/**
 * Whether each part of the field focus is in stands whole inside a box: its legend or its
 * control's label, the shown error of its form, the control itself, and the label a choice stands
 * in, with its words. The box is the screen, or the element the selector finds, and `under` is an
 * element the parts must clear at the top.
 */
const partsInside = (
    page: Page,
    { box, under }: { readonly box?: string; readonly under?: string } = {}
) =>
    page.evaluate(
        ({ within, cover }) => {
            const control = document.activeElement;
            const name =
                control?.closest('fieldset')?.querySelector(':scope > legend') ??
                (control as Partial<HTMLInputElement> | null)?.labels?.[0];
            const error = control?.closest('form')?.querySelector('.dk-field-error:not([hidden])');
            /** An edge of the element a selector finds, or nothing where none is asked for. */
            const edge = (selector: string | undefined, side: 'top' | 'bottom') =>
                selector ? document.querySelector(selector)?.getBoundingClientRect()[side] : null;
            const top = Math.max(edge(within, 'top') ?? 0, edge(cover, 'bottom') ?? 0);
            const bottom = edge(within, 'bottom') ?? window.innerHeight;
            const inside = (part: Element | null | undefined) => {
                const drawn = part?.getBoundingClientRect();
                // A browser scrolls to a whole pixel, so a box at a fraction of one may stand
                // less than a pixel past the edge it was scrolled to.
                return !!drawn && drawn.top > top - 1 && drawn.bottom < bottom + 1;
            };
            return {
                name: inside(name),
                error: inside(error),
                control: inside(control),
                words: inside(control?.closest('label') ?? control),
            };
        },
        { within: box, cover: under }
    );

const ALL_INSIDE = { name: true, error: true, control: true, words: true };

/** How far a focus ring stands outside its control, read from the two tokens that draw it. */
const ringReach = (page: Page) =>
    page.evaluate(() => {
        const token = (name: string) =>
            Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
        return token('--dk-ring-width') + token('--dk-ring-offset');
    });

test.describe('a refused field in view', () => {
    let app = '';
    test.beforeAll(async () => {
        test.setTimeout(120_000);
        app = await bundle('form-view-page.tsx');
    });

    /** The forms of form-view.tsx, attached from plain script or drawn and refused by React. */
    const openForms = async (page: Page, through: 'attachForm' | 'useFormRefusal', more = '') => {
        const css = ROOM + more;
        if (through === 'attachForm') {
            await servePage(page, { title: 'Form', body: IN_VIEW, script: ATTACH_ALL, css });
            await page.waitForFunction(() => 'ready' in window);
            return;
        }
        await servePage(page, {
            title: 'Form',
            body: '<div id="root"></div>',
            script: app,
            css,
        });
        await expect(page.locator('form')).toHaveCount(FORMS.length);
    };

    for (const through of ['attachForm', 'useFormRefusal'] as const)
        for (const { name, control, button, css } of [
            { name: 'a field the top edge cuts', control: '#title', button: 'Save title' },
            {
                // Without the jump, each scroll would start from where the page was, not from
                // where the one before left it, and the words would be left above the screen.
                name: 'a field the top edge cuts on a page that scrolls smoothly',
                control: '#title',
                button: 'Save title',
                css: 'html { scroll-behavior: smooth; }',
            },
            { name: 'a field near the bottom edge with Enter pressed in it', control: '#title' },
            // The one row whose error is not between the name and the control, since a checkbox
            // field draws it above the label that holds the box, so no other scroll brings the
            // error in and this row holds the error's own.
            { name: 'a checkbox field the top edge cuts', control: '#terms', button: 'Save terms' },
            {
                name: 'a set of choices the top edge cuts',
                control: '#size input',
                button: 'Save size',
            },
        ])
            test(`shows the label or legend, the error and the control of ${name}, through ${through}`, async ({
                page,
            }) => {
                await openForms(page, through, css);
                const focused = page.locator(control).first();
                if (button) await cutByTop(page, control);
                else
                    // The control stands just above the bottom edge with focus in it, so the error
                    // drawn above it pushes it off the screen, and focus does not move.
                    await focused.evaluate((element) => {
                        window.scrollBy({
                            top: element.getBoundingClientRect().bottom - window.innerHeight + 4,
                            behavior: 'instant',
                        });
                        (element as HTMLElement).focus({ preventScroll: true });
                    });
                const before = await page.evaluate(() => window.scrollY);
                if (button) await pressStill(page, button);
                else await page.keyboard.press('Enter');
                await refused(page);
                await expect(focused).toBeFocused();
                expect(await partsInside(page)).toEqual(ALL_INSIDE);
                // What the row rests on: the field did not fit where the page stood.
                expect(await page.evaluate(() => window.scrollY)).not.toBe(before);
                if (button) return;
                // Brought in from below, the control stops short of the edge by its ring, less the
                // part of a pixel a scroll to a whole one can leave it.
                const room = await focused.evaluate(
                    (element) => window.innerHeight - element.getBoundingClientRect().bottom
                );
                expect(room).toBeGreaterThan((await ringReach(page)) - 1);
            });

    test('leaves the page where it is for a field in view with room for its words', async ({
        page,
    }) => {
        await openForms(page, 'attachForm');
        // The field stands well inside the screen, with room above its control for the error.
        await page.locator('label[for="title"]').evaluate((label) => {
            window.scrollBy({ top: label.getBoundingClientRect().top - 200, behavior: 'instant' });
        });
        const before = await page.evaluate(() => window.scrollY);
        await pressStill(page, 'Save title');
        await expect(page.locator('#title')).toBeFocused();
        expect(await partsInside(page)).toEqual(ALL_INSIDE);
        expect(await page.evaluate(() => window.scrollY)).toBe(before);
        // Read again two frames later, so a scroll an engine runs after the focus would show.
        await frames(page);
        expect(await page.evaluate(() => window.scrollY)).toBe(before);
    });

    test('leaves the page where it is where the visitor moved focus before the refusal landed', async ({
        page,
    }) => {
        await openForms(page, 'attachForm');
        // The first form is on the screen and the last far below it, so the error drawn there moves
        // nothing on the screen.
        await page.getByRole('button', { name: 'Save title' }).scrollIntoViewIfNeeded();
        await page.getByRole('button', { name: 'Save size' }).evaluate((button) => {
            (button as HTMLElement).focus({ preventScroll: true });
        });
        const before = await page.evaluate(() => window.scrollY);
        // The submit and the visitor's move in one task, before the frame the refusal waits.
        await page.evaluate(() => {
            document.querySelector<HTMLFormElement>('#size-form')?.requestSubmit();
            document
                .querySelector<HTMLElement>('#title-form button')
                ?.focus({ preventScroll: true });
        });
        await expect(page.locator('#size-form .dk-field-error')).toHaveCount(1);
        // Past the frame the refusal waits, with frames to spare for a scroll that comes late.
        await frames(page, 6);
        await expect(page.getByRole('button', { name: 'Save title' })).toBeFocused();
        expect(await page.evaluate(() => window.scrollY)).toBe(before);
    });

    /*
     * A set taller than the screen, refused with its last radio checked and an error of the page's
     * own: with a long legend and hint over a few choices, the error and the radio fit the screen
     * together, and with many choices they do not.
     */
    for (const fits of [true, false])
        test(`shows the checked radio of a set taller than the screen, ${fits ? 'with its error where the two fit' : 'alone where its error does not fit with it'}`, async ({
            page,
            browserName,
        }) => {
            await page.setViewportSize({ width: 320, height: 640 });
            const count = fits ? 3 : 14;
            await servePage(page, {
                title: 'Form',
                css: ROOM,
                body: renderToStaticMarkup(
                    <main>
                        <div className="room" />
                        <form>
                            <ChoiceField
                                id="plan"
                                name="plan"
                                label={
                                    fits
                                        ? 'The plan this table plays by for the rest of the season'
                                        : 'Plan'
                                }
                                hint={
                                    fits
                                        ? 'A plan sets how each round is scored, who deals first and how a tie is settled at the end of a night, and it can change once a season is over.'
                                        : undefined
                                }
                                choices={Array.from({ length: count }, (_, index) => ({
                                    value: String(index + 1),
                                    label: `Plan ${String(index + 1)}`,
                                    defaultChecked: index === count - 1,
                                }))}
                            />
                            <Button type="submit">Save plan</Button>
                        </form>
                        <div className="room" />
                        <StatusLine className="screen-status" />
                    </main>
                ),
                script: `document.querySelector('input:checked').setCustomValidity('Choose a plan this table can play.');
${ATTACH_ALL}`,
            });
            await page.waitForFunction(() => 'ready' in window);
            await doubled(page, browserName);
            const radio = page.getByRole('radio', { checked: true });
            // The radio stands near the top of the screen, so the words over it are above the edge.
            await radio.evaluate((element) => {
                window.scrollBy({
                    top: element.getBoundingClientRect().top - 100,
                    behavior: 'instant',
                });
            });
            await pressStill(page, 'Save plan');
            await refused(page);
            await expect(radio).toBeFocused();
            // What the test rests on: from its legend to its checked radio the set is taller than
            // the screen, and the span from its error to that radio fits the screen in one run and
            // not in the other.
            const { set, span, screen } = await page.evaluate(() => {
                const top = (selector: string) =>
                    document.querySelector(selector)?.getBoundingClientRect().top ?? 0;
                const bottom = document.activeElement?.getBoundingClientRect().bottom ?? 0;
                return {
                    set: bottom - top('legend'),
                    span: bottom - top('.dk-field-error'),
                    screen: window.innerHeight,
                };
            });
            expect(set).toBeGreaterThan(screen);
            if (fits) expect(span).toBeLessThanOrEqual(screen);
            else expect(span).toBeGreaterThan(screen);
            // The radio comes with the label it stands in, so its words are not cut.
            expect(await partsInside(page)).toMatchObject(
                fits ? { error: true, control: true, words: true } : { control: true, words: true }
            );
        });

    test("stops a refused field's label below a pinned site header", async ({ page }) => {
        await servePage(page, {
            title: 'Form',
            css: ROOM,
            body:
                '<header class="dk-site-header dk-site-header-pinned"><a class="dk-site-brand" href="/">Scorekeeper</a>' +
                '<nav aria-label="Site"><button type="button" class="dk-button dk-site-pages-button" popovertarget="site-pages">Pages</button>' +
                '<ul class="dk-pills" role="list" id="site-pages" popover><li><a class="dk-pill" href="/" aria-current="page">Home</a></li>' +
                '<li><a class="dk-pill" href="/about/">About</a></li></ul></nav></header>' +
                IN_VIEW,
            // The header's function writes its drawn height, which the room kept under it follows.
            script: `import { attachSiteHeader } from './controls.js';
attachSiteHeader(document.querySelector('.dk-site-header-pinned'));
${ATTACH_ALL}`,
        });
        await page.waitForFunction(() => 'ready' in window);
        await frames(page);
        // The header covers the top of the control, and its label with it.
        await page.locator('#title').evaluate((control) => {
            const header = document.querySelector('.dk-site-header-pinned');
            window.scrollBy({
                top:
                    control.getBoundingClientRect().top -
                    (header?.getBoundingClientRect().bottom ?? 0) +
                    10,
                behavior: 'instant',
            });
        });
        await pressStill(page, 'Save title');
        await refused(page);
        await expect(page.locator('#title')).toBeFocused();
        expect(await partsInside(page, { under: '.dk-site-header-pinned' })).toEqual(ALL_INSIDE);
    });

    test('shows a refused field inside a modal dialog that scrolls, says it where it is heard, and leaves the page behind it', async ({
        page,
    }) => {
        const lines = (count: number) =>
            Array.from({ length: count }, (_, index) => (
                <p key={index}>Round {index + 1} of the game so far.</p>
            ));
        const [title] = FORMS;
        if (!title) throw new Error('the title form should be there');
        await servePage(page, {
            title: 'Form',
            css: ROOM,
            body: renderToStaticMarkup(
                <>
                    <main>
                        <div className="room" />
                        <div className="room" />
                    </main>
                    <dialog className="dk-dialog" id="cover" aria-labelledby="cover-title">
                        <h2 className="dk-dialog-title" id="cover-title">
                            The cover
                        </h2>
                        {lines(20)}
                        <form id={title.id}>
                            <title.Field />
                            {lines(40)}
                            <Button type="submit">{title.save}</Button>
                        </form>
                        {/* Inside the dialog, since the page behind it is inert and unheard. */}
                        <StatusLine className="screen-status" />
                    </dialog>
                </>
            ),
            script: hearing('.screen-status', { judge: true }) + ATTACH_ALL,
        });
        await page.waitForFunction(() => 'ready' in window);
        await page.evaluate(() => {
            window.scrollTo({ top: 300, behavior: 'instant' });
            document.querySelector<HTMLDialogElement>('#cover')?.showModal();
        });
        // The top edge of the dialog's box cuts the control, and its label is scrolled out above.
        const scrolled = await page.locator('#title').evaluate((control) => {
            const dialog = document.querySelector('#cover');
            if (!dialog) return 0;
            dialog.scrollTop +=
                control.getBoundingClientRect().top - dialog.getBoundingClientRect().top + 10;
            return dialog.scrollTop;
        });
        expect(scrolled).toBeGreaterThan(0);
        const before = await page.evaluate(() => window.scrollY);
        await pressStill(page, 'Save title');
        await refused(page);
        await expect(page.locator('#title')).toBeFocused();
        expect(await partsInside(page, { box: '#cover' })).toEqual(ALL_INSIDE);
        expect(await page.evaluate(() => window.scrollY)).toBe(before);
        await expect
            .poll(() => page.evaluate(() => (window as unknown as Form).heard))
            .toEqual(['Title: Error: Enter a value.']);
        await heardWhereWritten(page);
    });
});
