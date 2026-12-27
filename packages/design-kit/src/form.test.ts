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
