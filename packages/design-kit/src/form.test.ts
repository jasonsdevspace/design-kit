// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { attachForm, type FieldFailure } from './form.js';

/*
 * A refused form in jsdom, which runs no layout and gives an element no `scrollIntoView`, so the
 * refusal scrolls nothing there and still moves focus. The browser tests hold what is scrolled.
 */

afterEach(() => {
    document.body.innerHTML = '';
});

/** Past the frame a refusal waits. */
const frame = () =>
    new Promise<void>((done) => {
        requestAnimationFrame(() => {
            done();
        });
    });

describe("a refused form in a page's unit test", () => {
    it('focuses the field in error where an element has no scrollIntoView', async () => {
        expect((Element.prototype as Partial<Element>).scrollIntoView).toBeUndefined();
        document.body.innerHTML =
            '<form><label for="name">Name</label><input id="name" required>' +
            '<button type="submit">Save</button></form>';
        const form = document.querySelector('form');
        const button = document.querySelector('button');
        if (!form || !button) throw new Error('the form should be drawn');
        const said: string[] = [];
        attachForm(form, {
            say: (message) => {
                said.push(typeof message === 'function' ? (message() ?? '') : message);
            },
        });
        button.focus();
        button.click();
        await frame();
        expect(said).toEqual(['Name: Error: Enter a value.']);
        expect(document.activeElement).toBe(document.querySelector('#name'));
    });

    // The older name alone is what a page written for an earlier release gives.
    for (const { given, called } of [
        { given: ['invalid'], called: ['invalid'] },
        { given: ['onInvalid'], called: ['onInvalid'] },
        { given: ['invalid', 'onInvalid'], called: ['onInvalid'] },
        { given: [], called: [] },
    ] as const)
        it(`hands its failures to ${called[0] ?? 'no one, and draws the error itself'}, given ${given.join(' and ') || 'neither name'}`, () => {
            document.body.innerHTML =
                '<form><label for="name">Name</label><input id="name" required>' +
                '<button type="submit">Save</button></form>';
            const form = document.querySelector('form');
            if (!form) throw new Error('the form should be drawn');
            const calls: string[] = [];
            const hears = (name: string) => (failures: readonly FieldFailure[]) => {
                calls.push(name, ...failures.map(({ control }) => control.id));
            };
            attachForm(form, Object.fromEntries(given.map((name) => [name, hears(name)])));
            document.querySelector('button')?.click();
            expect(calls).toEqual(called.flatMap((name) => [name, 'name']));
            expect(document.querySelector('.dk-field-error') === null).toBe(called.length > 0);
        });

    for (const name of ['invalid', 'onInvalid'] as const)
        it(`calls ${name} written as a method on the options it is given in`, () => {
            document.body.innerHTML =
                '<form><label for="name">Name</label><input id="name" required>' +
                '<button type="submit">Save</button></form>';
            const form = document.querySelector('form');
            if (!form) throw new Error('the form should be drawn');
            const heard: unknown[] = [];
            const options = {
                [name]() {
                    heard.push(this);
                },
            };
            attachForm(form, options);
            document.querySelector('button')?.click();
            expect(heard).toEqual([options]);
        });
});

const FIELD = (id: string, tied = '') =>
    `<label for="${id}">${id}</label><input id="${id}" required ${tied}>`;

const TIED = 'form="f"';

/** An element of the page a test drew. */
const the = (selector: string): HTMLElement => {
    const found = document.querySelector<HTMLElement>(selector);
    if (!found) throw new Error(`${selector} should be drawn`);
    return found;
};

describe('a field tied to a refused form from outside', () => {
    let said: string[] = [];
    const say = (message: string | (() => string | null)) => {
        said.push(typeof message === 'function' ? (message() ?? '') : message);
    };

    beforeEach(() => {
        said = [];
    });

    for (const { where, html, first, words } of [
        {
            where: 'alone in error',
            html: `<form id="f"><button>Save</button></form>${FIELD('after', TIED)}`,
            first: 'after',
            words: 'after: Error: Enter a value.',
        },
        {
            where: 'before the form, with one inside in error too',
            html: `${FIELD('before', TIED)}<form id="f">${FIELD('inside')}<button>Save</button></form>`,
            first: 'before',
            words: 'before: Error: Enter a value. 2 fields need attention.',
        },
        {
            where: 'after the form, with one inside in error too',
            html: `<form id="f">${FIELD('inside')}<button>Save</button></form>${FIELD('after', TIED)}`,
            first: 'inside',
            words: 'inside: Error: Enter a value. 2 fields need attention.',
        },
        {
            where: 'as a set whose fieldset is not tied itself',
            html:
                '<form id="f"><button>Save</button></form><fieldset><legend>Seat</legend>' +
                `<label><input type="radio" name="seat" id="north" required ${TIED}>North</label>` +
                `<label><input type="radio" name="seat" id="south" required ${TIED}>South</label>` +
                '</fieldset>',
            first: 'north',
            words: 'Seat: Error: Choose an option.',
        },
    ])
        it(`is focused and counted in the page's order, ${where}`, async () => {
            document.body.innerHTML = html;
            attachForm(the('form'), { say });
            the('button').focus();
            the('button').click();
            await frame();
            expect(said).toEqual([words]);
            expect(document.activeElement?.id).toBe(first);
        });

    it('is counted beside what a page marks inside that is no field of the form', async () => {
        document.body.innerHTML =
            `<form id="f"><div id="grid" role="group" aria-label="Grid" aria-invalid="true"></div>` +
            `<fieldset aria-invalid="true"><legend>Seat</legend><input type="radio" name="s">` +
            `</fieldset></form><input id="after" aria-invalid="true" ${TIED}>`;
        const refuse = attachForm(the('form'), { say });
        refuse();
        await frame();
        expect(said).toEqual(['Grid: 3 fields need attention.']);
    });

    it("is counted beside a component whose own `form` is words and not the form it's in", async () => {
        document.body.innerHTML =
            '<form id="f"><my-field id="own" tabindex="0" aria-label="Own" aria-invalid="true">' +
            `</my-field></form><input id="after" aria-invalid="true" ${TIED}>`;
        Object.assign(the('#own'), { form: '' });
        const refuse = attachForm(the('form'), { say });
        refuse();
        await frame();
        expect(said).toEqual(['Own: 2 fields need attention.']);
        expect(document.activeElement?.id).toBe('own');
    });

    it('is marked not in error as the form is attached, until the form is taken down', async () => {
        document.body.innerHTML =
            `<form id="f"></form>${FIELD('stays', TIED)}${FIELD('unties', TIED)}` + FIELD('other');
        const down = new AbortController();
        attachForm(the('form'), { signal: down.signal });
        const marks = () =>
            ['stays', 'unties', 'other'].map((id) => the(`#${id}`).getAttribute('aria-invalid'));
        expect(marks()).toEqual(['false', 'false', null]);
        the('#unties').removeAttribute('form');
        down.abort();
        // A teardown runs a microtask after its signal aborts.
        await Promise.resolve();
        expect(marks()).toEqual([null, null, null]);
    });

    it('is no error once it leaves the form or the page before the refusal lands', async () => {
        document.body.innerHTML =
            `${FIELD('unties', TIED)}${FIELD('leaves', TIED)}<form id="f"><button>Save</button>` +
            `</form>${FIELD('stays', TIED)}`;
        attachForm(the('form'), { say });
        the('button').click();
        the('#unties').removeAttribute('form');
        the('#leaves').remove();
        await frame();
        expect(said).toEqual(['stays: Error: Enter a value.']);
        expect(document.activeElement).toBe(the('#stays'));
    });

    it('is refused with the whole form and left alone by a refusal for a part of it', async () => {
        document.body.innerHTML =
            `<input id="before" aria-label="Before" aria-invalid="true" ${TIED}><form id="f">` +
            '<div><input id="inside" aria-label="Inside" aria-invalid="true"></div></form>';
        const whole = attachForm(the('form'), { say });
        const part = attachForm(the('div'), { say });
        whole();
        await frame();
        expect(document.activeElement).toBe(the('#before'));
        part();
        await frame();
        expect(document.activeElement).toBe(the('#inside'));
        expect(said).toEqual([
            'Before: 2 fields need attention.',
            'Inside: 1 field needs attention.',
        ]);
    });
});

describe('a field inside one form tied to another', () => {
    const COUPON = `${FIELD('coupon', 'form="promo"')}<button form="promo" id="apply">Apply</button>`;
    const SET =
        '<fieldset><legend>Gift</legend>' +
        '<label><input type="radio" name="gift" id="card" required form="promo">Card</label>' +
        '<label><input type="radio" name="gift" id="wrap" required form="promo">Wrap</label>' +
        '</fieldset><button form="promo" id="apply">Apply</button>';

    /** Draws a checkout holding the fields given, with the form they are tied to after it. */
    const drawTwo = (inside: string) => {
        document.body.innerHTML =
            `<form id="checkout">${inside}${FIELD('name')}<button id="pay">Pay</button></form>` +
            '<form id="promo"></form>';
    };

    for (const { what, inside, first, words } of [
        { what: 'field', inside: COUPON, first: 'coupon', words: 'coupon: Error: Enter a value.' },
        { what: 'set', inside: SET, first: 'card', words: 'Gift: Error: Choose an option.' },
    ])
        it(`leaves a ${what} the other form refused out of its own refusal`, async () => {
            drawTwo(inside);
            const said: string[] = [];
            for (const id of ['#checkout', '#promo'])
                attachForm(the(id), {
                    say: (message) => {
                        said.push(typeof message === 'function' ? (message() ?? '') : message);
                    },
                });
            the('#apply').click();
            await frame();
            expect(document.activeElement?.id).toBe(first);
            the('#pay').click();
            await frame();
            expect(said).toEqual([words, 'name: Error: Enter a value.']);
            expect(document.activeElement?.id).toBe('name');
        });

    it('keeps the mark its own form sets as the form around it is taken down', async () => {
        drawTwo(COUPON);
        const down = new AbortController();
        attachForm(the('#checkout'), { signal: down.signal });
        attachForm(the('#promo'));
        down.abort();
        // A teardown runs a microtask after its signal aborts.
        await Promise.resolve();
        expect(the('#name').getAttribute('aria-invalid')).toBeNull();
        expect(the('#coupon').getAttribute('aria-invalid')).toBe('false');
    });
});

describe('the name of a field whose label wraps it', () => {
    for (const { control, markup } of [
        {
            control: 'a select',
            markup: '<select required><option value="">Choose one</option><option>France</option></select>',
        },
        {
            control: 'a text area',
            markup: '<textarea data-error-custom-error="No.">Old</textarea>',
        },
        {
            control: 'a box with a list',
            markup: '<input required list="towns"><datalist id="towns"><option>Paris</option></datalist>',
        },
    ])
        it(`leaves out the words inside ${control}, as it is said, listed and handed over`, async () => {
            document.body.innerHTML = `<form><label>Country ${markup}</label><button>Save</button></form>`;
            document.querySelector('textarea')?.setCustomValidity('No.');
            const said: string[] = [];
            const names: string[] = [];
            const refuse = attachForm(the('form'), {
                say: (words) => {
                    said.push(typeof words === 'function' ? (words() ?? '') : words);
                },
                onInvalid: (failures) => {
                    names.push(...failures.map(({ name }) => name));
                    refuse();
                },
            });
            the('button').click();
            await frame();
            expect(names).toEqual(['Country']);
            expect(said).toHaveLength(1);
            expect(said[0]).toMatch(/^Country: /);
        });

    it('keeps the words of a legend that stand in a button', () => {
        document.body.innerHTML =
            '<form><fieldset><legend><button type="button">Your game</button></legend>' +
            '<label><input type="radio" name="game" required>Chess</label></fieldset>' +
            '<button id="save">Save</button></form>';
        const names: string[] = [];
        attachForm(the('form'), {
            onInvalid: (failures) => {
                names.push(...failures.map(({ name }) => name));
            },
        });
        the('#save').click();
        expect(names).toEqual(['Your game']);
    });
});

describe('an error summary', () => {
    const BOX = (title = '') =>
        '<div class="dk-callout dk-callout-danger dk-error-summary" id="problems" hidden>' +
        `<div class="dk-callout-body"><h2 class="dk-callout-title" tabindex="-1">${title}</h2>` +
        '<ul role="list"></ul></div></div>';
    const BUTTONS =
        '<button id="save">Save</button><button id="draft" formnovalidate>Draft</button>' +
        '<button id="reset" type="reset">Reset</button>';

    let said: string[] = [];
    const say = (message: string | (() => string | null)) => {
        said.push(typeof message === 'function' ? (message() ?? '') : message);
    };
    const box = () => the('#problems');
    const lines = () => [...box().querySelectorAll('li')].map((line) => line.textContent);

    /** The words of the error a field is described by. */
    const errorOf = (field: Element) =>
        document.getElementById(field.getAttribute('aria-describedby') ?? '')?.textContent;

    /** Draws a form with the summary given and two fields, one with no id, and attaches it. */
    const draw = (summary = BOX(), options: Parameters<typeof attachForm>[1] = {}) => {
        document.body.innerHTML =
            `<form>${summary}${FIELD('name')}<label>Town <input data-town required></label>` +
            `${BUTTONS}</form>`;
        the('form').addEventListener('submit', (event) => {
            event.preventDefault();
        });
        return attachForm(the('form'), { say, summary: () => box(), ...options });
    };
    const press = async (id: string) => {
        the(id).focus();
        the(id).click();
        await frame();
        // A reset is read in a task after it, once the page has had its say.
        await new Promise((done) => setTimeout(done));
    };

    beforeEach(() => {
        said = [];
    });

    it('takes focus on its heading, which counts the fields, and says nothing', async () => {
        draw();
        await press('#save');
        expect(box().hidden).toBe(false);
        expect(document.activeElement).toBe(the('#problems h2'));
        expect(the('#problems h2').textContent).toBe('Error: 2 fields need attention');
        expect(lines()).toEqual(['name: Enter a value.', 'Town: Enter a value.']);
        expect(said).toEqual([]);
    });

    for (const { by, does, left } of [
        { by: 'a submit that passes', left: 0, does: () => press('#save') },
        { by: 'a submit marked formnovalidate', left: 0, does: () => press('#draft') },
        { by: 'a reset', left: 0, does: () => press('#reset') },
        {
            by: 'a reset the page calls off',
            left: 2,
            does: () => {
                the('form').addEventListener('reset', (event) => {
                    event.preventDefault();
                });
                return press('#reset');
            },
        },
    ])
        it(`${left === 0 ? 'is emptied and hidden by' : 'stays whole through'} ${by}`, async () => {
            draw();
            await press('#save');
            for (const field of document.querySelectorAll('input')) field.value = 'x';
            expect(lines()).toHaveLength(2);
            await does();
            expect(lines()).toHaveLength(left);
            expect(box().hidden).toBe(left === 0);
            expect(the('#problems h2').textContent === '').toBe(left === 0);
        });

    it('is emptied as the form is taken down', async () => {
        const down = new AbortController();
        draw(BOX(), { signal: down.signal });
        const before = box().outerHTML;
        await press('#save');
        down.abort();
        // A teardown runs a microtask after its signal aborts.
        await Promise.resolve();
        expect(box().outerHTML).toBe(before);
    });

    it('keeps the words a page wrote in its heading', async () => {
        draw(BOX('There is a problem'));
        await press('#save');
        expect(document.activeElement?.textContent).toBe('There is a problem');
        expect(lines()).toHaveLength(2);
        await press('#reset');
        expect(the('#problems h2').textContent).toBe('There is a problem');
        expect(box().hidden).toBe(true);
    });

    it('is left to the page to draw where the page draws its errors, and takes focus', async () => {
        const refuse = draw(BOX(), {
            onInvalid: (_, shown) => {
                the('#problems h2').textContent = 'Two to fix';
                the('#problems ul').innerHTML = '<li><a href="#name">Name</a></li>';
                box().hidden = false;
                expect(shown.map(({ name }) => name)).toEqual(['name', 'Town']);
                refuse();
            },
        });
        await press('#save');
        expect(document.activeElement).toBe(the('#problems h2'));
        expect(the('#problems h2').textContent).toBe('Two to fix');
        expect(lines()).toEqual(['Name']);
        the('#problems a').click();
        expect(document.activeElement).toBe(the('#name'));
    });

    /** Follows the first line, and says whether the browser was left to follow it. */
    const followed = (held: MouseEventInit = {}) =>
        the('#problems a').dispatchEvent(
            new MouseEvent('click', { bubbles: true, cancelable: true, ...held })
        );

    it('takes a plain click on a line itself, and opens a closed section around its field', async () => {
        draw();
        const section = document.createElement('details');
        the('#name').before(section);
        section.append(the('#name'));
        await press('#save');
        expect(followed()).toBe(false);
        expect(section.open).toBe(true);
        expect(document.activeElement).toBe(the('#name'));
    });

    for (const key of ['ctrlKey', 'metaKey', 'shiftKey', 'altKey'] as const)
        it(`leaves a click with ${key} held on a line to the browser`, async () => {
            draw();
            await press('#save');
            expect(followed({ [key]: true })).toBe(true);
            expect(document.activeElement).toBe(the('#problems h2'));
        });

    it('leaves a line to a field hidden by more than a closed section to the browser', async () => {
        draw();
        await press('#save');
        the('#name').hidden = true;
        expect(followed()).toBe(true);
        expect(document.activeElement).toBe(the('#problems h2'));
    });

    it('links to an id the page wrote, a field or its first choice, and lists one with neither unlinked', async () => {
        draw();
        the('#save').insertAdjacentHTML(
            'beforebegin',
            '<fieldset><legend>Game</legend><label><input type="radio" id="chess" name="game" required>' +
                'Chess</label></fieldset>'
        );
        await press('#save');
        expect(
            [...box().querySelectorAll('li')].map((line) => [
                line.textContent,
                line.querySelector('a')?.getAttribute('href'),
            ])
        ).toEqual([
            ['name: Enter a value.', '#name'],
            ['Town: Enter a value.', undefined],
            ['Game: Choose an option.', '#chess'],
        ]);
        expect(the('[data-town]').hasAttribute('id')).toBe(false);
        expect(the('fieldset').hasAttribute('id')).toBe(false);
    });

    it('gives a field with none no id, and a field that joins the errors takes no error of another', async () => {
        document.body.innerHTML =
            `<form>${BOX()}` +
            ['A', 'B', 'C'].map((name) => `<label>${name} <input required></label>`).join('') +
            `${BUTTONS}</form>`;
        attachForm(the('form'), { say, summary: () => box() });
        const [a, b, c] = [...document.querySelectorAll('input')];
        if (!a || !b || !c) throw new Error('the fields should be drawn');
        a.value = 'x';
        await press('#save');
        a.value = '';
        for (const again of ['joined', 'submitted again']) {
            await press('#save');
            expect(
                [a, b, c].filter((field) => field.hasAttribute('id')),
                again
            ).toEqual([]);
            for (const field of [a, b, c])
                expect(errorOf(field), again).toBe('Error: Enter a value.');
            expect(document.querySelectorAll('.dk-field-error'), again).toHaveLength(3);
        }
    });

    /** A summary as a server draws it, on show with a line of its own. */
    const SHOWN = BOX('There is a problem')
        .replace(' hidden', '')
        .replace('</ul>', '<li><a href="#name">Old line</a></li></ul>');

    it('is hidden with one field in error, where a server had it on show', async () => {
        draw(SHOWN);
        the('[data-town]').setAttribute('value', 'x');
        await press('#save');
        expect(document.activeElement).toBe(the('#name'));
        expect(said).toEqual(['name: Error: Enter a value.']);
        expect(box().hidden).toBe(true);
    });

    for (const id of ['#save', '#draft'])
        it(`is emptied by a submit from ${id} that goes through, where a server had it on show`, async () => {
            draw(SHOWN);
            for (const field of document.querySelectorAll('input')) field.value = 'x';
            await press(id);
            expect(box().hidden).toBe(true);
            expect(lines()).toEqual([]);
            expect(the('#problems h2').textContent).toBe('There is a problem');
        });

    for (const { by, does } of [
        { by: 'a refusal with no field in error', does: (refuse: () => void) => refuse() },
        { by: 'a reset', does: () => the('#reset').click() },
    ])
        it(`is emptied of what a page wrote in it by ${by}, since it is design-kit's`, async () => {
            const refuse = draw(BOX('There is a problem'));
            the('#problems ul').innerHTML = '<li>The server is busy.</li>';
            box().hidden = false;
            does(refuse);
            await frame();
            await new Promise((done) => setTimeout(done));
            expect(box().hidden).toBe(true);
            expect(lines()).toEqual([]);
        });

    it('is emptied of its own lines where a page refuses with no field in error any more', async () => {
        const refuse = draw();
        await press('#save');
        for (const field of document.querySelectorAll('input'))
            field.setAttribute('aria-invalid', 'false');
        refuse();
        await frame();
        expect(box().hidden).toBe(true);
        expect(lines()).toEqual([]);
    });

    it('has its lines followed before any refusal, and once the form is attached again', async () => {
        const down = new AbortController();
        // The page draws the lines, so a takedown leaves them on show.
        const options = { onInvalid: () => undefined };
        draw(SHOWN, { ...options, signal: down.signal });
        expect(followed()).toBe(false);
        expect(document.activeElement).toBe(the('#name'));
        down.abort();
        await Promise.resolve();
        the('#save').focus();
        expect(followed()).toBe(true);
        expect(document.activeElement).toBe(the('#save'));
        attachForm(the('form'), { say, summary: () => box(), ...options });
        expect(followed()).toBe(false);
        expect(document.activeElement).toBe(the('#name'));
    });

    it('is never filled or followed outside the form, where focus goes to the field', async () => {
        draw();
        the('form').before(box());
        const before = box().outerHTML;
        await press('#save');
        expect(document.activeElement).toBe(the('#name'));
        expect(said).toEqual(['name: Error: Enter a value. 2 fields need attention.']);
        expect(box().outerHTML).toBe(before);
    });

    // A page written for 0.9.23 or before, whose summary carries no class of design-kit's.
    it('a page built with no dk-error-summary is never filled or followed', async () => {
        const own =
            '<div id="problems" tabindex="-1"><h2>There is a problem</h2>' +
            '<ul><li><a href="#name">Fix it</a></li></ul></div>';
        const refuse = draw(own);
        const before = box().outerHTML;
        await press('#save');
        // Where the form draws the errors itself, focus goes to the field, and it is said.
        expect(document.activeElement).toBe(the('#name'));
        expect(said).toEqual(['name: Error: Enter a value. 2 fields need attention.']);
        expect(the('[data-town]').hasAttribute('id')).toBe(false);
        the('#save').focus();
        refuse();
        await frame();
        expect(document.activeElement).toBe(box());
        expect(said).toHaveLength(1);
        expect(followed()).toBe(true);
        expect(document.activeElement).toBe(box());
        expect(box().outerHTML).toBe(before);
    });
});
