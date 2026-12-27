import { expect, type Page, test } from '@playwright/test';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
    Button,
    CheckboxField,
    ChoiceField,
    InputField,
    SelectField,
    StatusLine,
    StepperField,
} from '../src/react.js';
import { expectNoFindings } from './audit.js';
import { bundle } from './bundle.js';
import { frames, hearing, servePage, sideways } from './page.js';
import { doubled } from './text-size.js';

/*
 * The error summary of a refused form, in plain markup and drawn by `ErrorSummary` in React. From
 * two fields in error up focus goes to its heading, which counts them, and the status line stays
 * quiet, with a line for each in the form's order. With one, focus goes to the field as it does in
 * a form with no summary. Following a line shows the field's label, its error and its control clear
 * of a pinned header, in a closed section too, and leaves the address alone. It is held in a
 * dialog, passed over outside an open one, fits a phone at twice the text size, and leaves a
 * summary a page built by hand, with no `dk-error-summary`, as it was. What empties the list is in
 * src/form.test.ts.
 */

/** The summary a page writes first inside its form. */
const Summary = () => (
    <div className="dk-callout dk-callout-danger dk-error-summary" id="problems" hidden>
        <div className="dk-callout-body">
            <h2 className="dk-callout-title" tabIndex={-1} />
            {/* The role keeps the list a list in Safari, which drops one drawn with no bullets. */}
            <ul className="dk-stack dk-stack-pair" role="list" />
        </div>
    </div>
);

const Invite = () => (
    <form id="invite">
        <Summary />
        <InputField id="name" name="name" label="Name" required />
        <InputField id="email" name="email" label="Email address" type="email" required />
        <ChoiceField
            id="game"
            name="game"
            label="Game"
            choices={[
                { value: 'chess', label: 'Chess', required: true },
                { value: 'go', label: 'Go', required: true },
            ]}
        />
        <Button type="submit">Send</Button>
    </form>
);

/** Attaches the form and every stepper, with the page's submits counted and its line heard. */
const SCRIPT = `import { attachForm, attachStepper } from './controls.js';
const form = document.querySelector('form');
const status = document.querySelector('.screen-status');
${hearing('.screen-status')}window.submits = 0;
form.addEventListener('submit', (event) => {
    event.preventDefault();
    window.submits += 1;
});
for (const stepper of document.querySelectorAll('.dk-stepper')) attachStepper(stepper, { status });
window.refuse = attachForm(form, { status, summary: () => document.querySelector('#problems') });
window.ready = true;`;

type Kept = { heard: string[]; submits: number; refuse: () => void };

const open = async (
    page: Page,
    body: ReactNode = <Invite />,
    {
        before = '',
        css = '',
        theme,
    }: {
        readonly before?: string;
        readonly css?: string;
        readonly theme?: 'light' | 'dark';
    } = {}
) => {
    await servePage(page, {
        title: 'Invite a player',
        body: renderToStaticMarkup(
            <main className="dk-page">
                <h1>Invite a player</h1>
                {body}
                <StatusLine className="screen-status" />
            </main>
        ),
        script: before + SCRIPT,
        css,
        ...(theme && { theme }),
    });
    await page.waitForFunction(() => 'ready' in window);
};

const heard = (page: Page) => page.evaluate(() => (window as unknown as Kept).heard);
const submits = (page: Page) => page.evaluate(() => (window as unknown as Kept).submits);
const summary = (page: Page) => page.locator('#problems');
const heading = (page: Page) => summary(page).getByRole('heading');
const lines = (page: Page) => summary(page).getByRole('link');

/** Presses Send, and waits out the frame a refusal lands in and the moment a line takes words. */
const send = async (page: Page) => {
    await page.getByRole('button', { name: 'Send' }).press('Enter');
    await frames(page);
    await page.waitForTimeout(200);
};

for (const theme of ['light', 'dark'] as const)
    test(`moves focus to a heading that counts the fields, over a line for each in the form's order, and says nothing, in the ${theme} theme`, async ({
        page,
    }) => {
        await open(page, undefined, { theme });
        await page.getByLabel('Email address').fill('ana@');
        await send(page);
        await expect(heading(page)).toBeFocused();
        await expect(heading(page)).toHaveText('Error: 3 fields need attention');
        await expect(summary(page)).toMatchAriaSnapshot(`
            - 'heading "Error: 3 fields need attention" [level=2]'
            - list:
                - listitem:
                    - 'link "Name: Enter a value."':
                        - /url: "#name"
                - listitem:
                    - 'link "Email address: Enter an email address like name@example.com here."':
                        - /url: "#email"
                - listitem:
                    - 'link "Game: Choose an option."':
                        - /url: "#game"
        `);
        expect(await heard(page)).toEqual([]);
        expect(await submits(page)).toBe(0);
        await expectNoFindings(page);
    });

test('leaves one field in error to the field, as a form with no summary does', async ({ page }) => {
    await open(page);
    await page.getByLabel('Name').fill('Ana');
    await page.getByLabel('Go', { exact: true }).check();
    await send(page);
    await expect(page.getByLabel('Email address')).toBeFocused();
    await expect(summary(page)).toBeHidden();
    expect(await heard(page)).toEqual(['Email address: Error: Enter a value.']);
});

test('keeps its lines until the next submit, and goes once one field or none is left in error', async ({
    page,
}) => {
    await open(page);
    await send(page);
    await expect(lines(page)).toHaveCount(3);
    // Typed right, a field keeps its line, as it keeps its own error, so nothing moves.
    await page.getByLabel('Name').fill('Ana');
    await expect(lines(page)).toHaveCount(3);
    await page.getByLabel('Go', { exact: true }).check();
    await send(page);
    await expect(page.getByLabel('Email address')).toBeFocused();
    await expect(summary(page)).toBeHidden();
    await page.getByLabel('Email address').fill('ana@example.com');
    await send(page);
    expect(await submits(page)).toBe(1);
    await expect(summary(page)).toBeHidden();
    await expect(page.locator('#problems li')).toHaveCount(0);
});

test('says the first field and the count on a submit made again from the heading', async ({
    page,
}) => {
    await open(page);
    await send(page);
    await expect(heading(page)).toBeFocused();
    await page.evaluate(() => document.querySelector('form')?.requestSubmit());
    await expect
        .poll(() => heard(page))
        .toEqual(['Name: Error: Enter a value. 3 fields need attention.']);
    await expect(heading(page)).toBeFocused();
});

/** Room taller than any screen, so each field a line leads to is off it. */
const ROOM = '.room { block-size: 200vh; }';

const HEADER = `document.body.insertAdjacentHTML('afterbegin', '<header class="dk-site-header dk-site-header-pinned"><a class="dk-site-brand" href="/">Scorekeeper</a><nav aria-label="Site"><ul class="dk-pills" role="list"><li><a class="dk-pill" href="/about/">About</a></li></ul></nav></header>');
`;

/**
 * Whether the name, the error and the control of the field that has focus each stand whole on the
 * screen and below the pinned header. A scroll lands on a whole pixel, so a box may stand less than
 * a pixel past an edge.
 */
const shown = (page: Page) =>
    page.evaluate(() => {
        const control = document.activeElement as HTMLInputElement | null;
        const set = control?.closest('fieldset');
        const described = (set ?? control)?.getAttribute('aria-describedby')?.split(' ') ?? [];
        const top = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
        const inside = (part: Element | null | undefined) => {
            const drawn = part?.getBoundingClientRect();
            return (
                !!drawn &&
                drawn.height > 0 &&
                drawn.top > top - 1 &&
                drawn.bottom < window.innerHeight + 1
            );
        };
        return {
            name: inside(set?.querySelector(':scope > legend') ?? control?.labels?.[0]),
            error: inside(
                described
                    .map((id) => document.getElementById(id))
                    .find((part) => part?.matches('.dk-field-error:not([hidden])'))
            ),
            control: inside(control),
        };
    });

const refused = (selector: string) =>
    `document.querySelector('${selector}').setCustomValidity('Choose another.');\n`;

for (const { to, field, focus, before = '', line } of [
    {
        to: 'a text field',
        field: <InputField id="asked" name="asked" label="Asked" required />,
        focus: '#asked',
        line: 'Asked: Enter a value.',
    },
    {
        to: 'a select',
        field: (
            <SelectField id="asked" name="asked" label="Asked" required defaultValue="">
                <option value="">Choose one</option>
            </SelectField>
        ),
        focus: '#asked',
        line: 'Asked: Choose an option.',
    },
    {
        to: 'a checkbox field',
        field: <CheckboxField id="asked" name="asked" label="Asked" required />,
        focus: '#asked',
        line: 'Asked: Check the box to go on.',
    },
    {
        to: 'a set of radios with none checked',
        field: (
            <ChoiceField
                id="asked"
                name="asked"
                label="Asked"
                choices={[
                    { value: 'a', label: 'A', required: true },
                    { value: 'b', label: 'B', required: true },
                ]}
            />
        ),
        focus: '#asked [value="a"]',
        line: 'Asked: Choose an option.',
    },
    {
        to: "a set of radios' checked one",
        field: (
            <ChoiceField
                id="asked"
                name="asked"
                label="Asked"
                choices={[
                    { value: 'a', label: 'A' },
                    { value: 'b', label: 'B', defaultChecked: true },
                ]}
            />
        ),
        before: refused('#asked [value="b"]'),
        focus: '#asked [value="b"]',
        line: 'Asked: Choose another.',
    },
    {
        to: "a set of checkboxes' first",
        field: (
            <ChoiceField
                id="asked"
                name="asked"
                label="Asked"
                type="checkbox"
                choices={[
                    { value: 'a', label: 'A' },
                    { value: 'b', label: 'B' },
                ]}
            />
        ),
        before: refused('#asked [value="b"]'),
        focus: '#asked [value="a"]',
        line: 'Asked: Choose another.',
    },
    {
        to: "a stepper's value",
        field: (
            <StepperField
                id="asked"
                name="asked"
                label="Asked"
                min={0}
                max={10}
                defaultValue={99}
            />
        ),
        focus: '#asked',
        line: 'Asked: Enter a whole number from 0 to 10.',
    },
    {
        to: 'a field in a closed section inside another',
        field: (
            <details>
                <summary>More</summary>
                <details>
                    <summary>More still</summary>
                    <InputField id="asked" name="asked" label="Asked" required />
                </details>
            </details>
        ),
        focus: '#asked',
        line: 'Asked: Enter a value.',
    },
    {
        to: 'a field tied to the form from outside it',
        field: <InputField id="asked" name="asked" label="Asked" form="long" required />,
        focus: '#asked',
        line: 'Asked: Enter a value.',
    },
])
    test(`brings the label, the error and the control of ${to} clear of a pinned header as its line is followed`, async ({
        page,
    }) => {
        const tied = to.includes('outside');
        await open(
            page,
            <>
                <form id="long">
                    <Summary />
                    <InputField id="first" name="first" label="First" required />
                    <Button type="submit">Send</Button>
                    <div className="room" />
                    {tied ? null : field}
                    <div className="room" />
                </form>
                {tied ? field : null}
                <div className="room" />
            </>,
            { before: HEADER + before, css: ROOM }
        );
        await send(page);
        await expect(heading(page)).toBeFocused();
        const address = page.url();
        await lines(page).filter({ hasText: line }).press('Enter');
        await expect(page.locator(focus)).toBeFocused();
        expect(await shown(page)).toEqual({ name: true, error: true, control: true });
        // Read again two frames later, so a scroll an engine runs after the focus would show.
        await frames(page);
        expect(await shown(page)).toEqual({ name: true, error: true, control: true });
        expect(page.url()).toBe(address);
    });

// Opening one of two sections that share a name closes the other, so where one stands inside the
// other the field cannot be shown, and the page must still answer.
test('leaves a line to the browser where the sections around its field close each other', async ({
    page,
}) => {
    test.setTimeout(20_000);
    await open(page);
    await page.locator('#email').evaluate((field) => {
        const [outer, inner] = ['More', 'Still more'].map((words) => {
            const section = document.createElement('details');
            section.name = 'one-open';
            const title = document.createElement('summary');
            title.textContent = words;
            section.append(title);
            return section;
        });
        const holder = field.closest('.dk-field');
        if (!outer || !inner || !holder) throw new Error('the field should be drawn');
        holder.before(outer);
        outer.append(inner);
        inner.append(holder);
    });
    await send(page);
    await expect(heading(page)).toBeFocused();
    await lines(page).filter({ hasText: 'Email address' }).click({ timeout: 5_000 });
    // A page caught in the sections would never give its address.
    await expect(page).toHaveURL(/#email$/, { timeout: 5_000 });
});

test("lists the errors a check of the page's own drew, and empties as that check runs again", async ({
    page,
}) => {
    await open(page);
    // The page marks its fields and draws its errors, then refuses, as the reference has it.
    await page.evaluate(() => {
        const form = document.querySelector('form');
        form?.addEventListener('submit', () => {
            for (const id of ['name', 'email']) {
                const field = document.querySelector(`#${id}`);
                if (!field || field.hasAttribute('aria-describedby')) continue;
                field.insertAdjacentHTML(
                    'beforebegin',
                    `<p class="dk-field-error" id="${id}-taken"><span class="dk-visually-hidden">Error:</span> Already invited.</p>`
                );
                field.setAttribute('aria-describedby', `${id}-taken`);
                field.setAttribute('aria-invalid', 'true');
            }
            (window as unknown as Kept).refuse();
        });
    });
    await page.getByLabel('Name').fill('Ana');
    await page.getByLabel('Email address').fill('ana@example.com');
    await page.getByLabel('Go', { exact: true }).check();
    await send(page);
    await expect(heading(page)).toBeFocused();
    await expect(lines(page)).toHaveText([
        'Name: Already invited.',
        'Email address: Already invited.',
    ]);
    expect(await heard(page)).toEqual([]);
});

/** A dialog that scrolls, with the form in it and its own line, over a page that scrolls too. */
const inDialog = (within: ReactNode, outside: ReactNode) => (
    <>
        {outside}
        <div className="room" />
        <dialog className="dk-dialog" id="ask" aria-labelledby="ask-title">
            <h2 className="dk-dialog-title" id="ask-title">
                Invite
            </h2>
            <form>
                {within}
                <InputField id="name" name="name" label="Name" required />
                <div className="room" />
                <InputField id="email" name="email" label="Email address" required />
                <Button type="submit">Send</Button>
            </form>
        </dialog>
    </>
);

const showDialog = (page: Page) =>
    page.evaluate(() => document.querySelector<HTMLDialogElement>('#ask')?.showModal());

test('shows its heading and brings a field in inside a modal dialog that scrolls, with the page behind it left alone', async ({
    page,
}) => {
    await open(page, inDialog(<Summary />, null), { css: ROOM });
    await showDialog(page);
    await send(page);
    await expect(heading(page)).toBeFocused();
    await expect(heading(page)).toBeInViewport({ ratio: 1 });
    await lines(page).nth(1).press('Enter');
    await expect(page.getByLabel('Email address')).toBeFocused();
    expect(await shown(page)).toEqual({ name: true, error: true, control: true });
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('is passed over outside an open modal dialog, where focus goes to the field', async ({
    page,
}) => {
    await open(page, inDialog(null, <Summary />), { css: ROOM });
    await showDialog(page);
    await send(page);
    await expect(page.getByLabel('Name')).toBeFocused();
    expect(await heard(page)).toEqual(['Name: Error: Enter a value. 2 fields need attention.']);
});

for (const text of [1, 2])
    test(`fits a phone 320 pixels wide at ${String(text)} times the text size, with its heading in view`, async ({
        page,
        browserName,
    }) => {
        await page.setViewportSize({ width: 320, height: 640 });
        await open(page);
        if (text === 2) await doubled(page, browserName);
        await page.getByLabel('Email address').fill('ana@');
        await send(page);
        await expect(heading(page)).toBeFocused();
        await expect(heading(page)).toBeInViewport({ ratio: 1 });
        expect(await sideways(page)).toBe(0);
        const past = await summary(page).evaluate(
            (box) =>
                [...box.querySelectorAll('a')].filter(
                    (link) =>
                        link.getBoundingClientRect().right > box.getBoundingClientRect().right ||
                        link.scrollWidth > box.clientWidth
                ).length
        );
        expect(past).toBe(0);
    });

test.describe('drawn by ErrorSummary in React', () => {
    let app = '';
    test.beforeAll(async () => {
        test.setTimeout(120_000);
        app = await bundle('error-summary-page.tsx', { development: true });
    });
    const draw = async (page: Page) => {
        await servePage(page, {
            title: 'Invite',
            body: '<main><h1>Invite</h1><div id="root"></div></main>',
            script: app,
            css: ROOM,
        });
        await expect(page.locator('form')).toBeVisible();
    };
    const line = (page: Page) => page.locator('#root [role="log"]');

    test('takes focus on its heading, brings in the field a line leads to, and goes with one left in error', async ({
        page,
    }) => {
        await draw(page);
        const address = page.url();
        await send(page);
        await expect(heading(page)).toBeFocused();
        await expect(heading(page)).toHaveText('Error: 3 fields need attention');
        await expect(line(page)).toBeEmpty();
        await expect(lines(page)).toHaveText([
            'From: Enter a value.',
            'To: Enter a value.',
            'Game: Choose an option.',
        ]);
        await expectNoFindings(page);
        await lines(page).nth(2).press('Enter');
        await expect(page.getByLabel('Chess')).toBeFocused();
        expect(await shown(page)).toEqual({ name: true, error: true, control: true });
        expect(page.url()).toBe(address);
        await page.getByLabel('Chess').check();
        await page.getByLabel('From').fill('a');
        await send(page);
        await expect(page.getByLabel('To')).toBeFocused();
        await expect(summary(page)).toHaveCount(0);
        await expect(line(page)).toHaveText('To: Error: Enter a value.');
    });

    test("lists a check of the page's own by each field's id", async ({ page }) => {
        await draw(page);
        await page.getByLabel('From').fill('a');
        await page.getByLabel('To').fill('a');
        await page.getByLabel('Chess').check();
        await send(page);
        await expect(heading(page)).toBeFocused();
        await expect(lines(page)).toHaveText([
            'From: Enter two different addresses.',
            'To: Enter two different addresses.',
        ]);
        await lines(page).nth(1).click();
        await expect(page.getByLabel('To')).toBeFocused();
        await page.getByLabel('To').fill('b');
        await send(page);
        await expect(page.locator('#sent')).toHaveText('1');
        await expect(summary(page)).toHaveCount(0);
    });
});

test.describe('built by hand in React, as the 0.9.23 reference wrote it', () => {
    let app = '';
    test.beforeAll(async () => {
        test.setTimeout(120_000);
        app = await bundle('hand-summary-page.tsx');
    });

    test('takes focus itself, for one field too, and leaves its links to the browser', async ({
        page,
    }) => {
        await servePage(page, { title: 'Player', body: '<div id="root"></div>', script: app });
        const box = page.locator('#summary');
        const add = page.getByRole('button', { name: 'Add the player' });
        await add.press('Enter');
        await expect(box).toBeFocused();
        await expect(box.getByRole('link')).toHaveText(['Enter your name.', 'Enter your name.']);
        await frames(page);
        await expect(page.locator('#root [role="log"]')).toBeEmpty();
        await box.getByRole('link').first().press('Enter');
        await expect(page).toHaveURL(/#player$/);
        await page.getByLabel('Name').fill('Ana');
        await add.press('Enter');
        await expect(box).toBeFocused();
        await expect(box.getByRole('link')).toHaveCount(1);
    });
});
