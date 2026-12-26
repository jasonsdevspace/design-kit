// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';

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
