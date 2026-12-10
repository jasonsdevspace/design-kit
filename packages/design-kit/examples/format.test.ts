import { describe, expect, it } from 'vitest';

import { hold, laidOut, restore } from './format.js';

describe('markup laid out', () => {
    it('keeps a link in a sentence beside the words around it', async () => {
        for (const [sentence, words] of [
            ['<a href="/terms">Read the terms</a> before you agree to them.', 'a space'],
            ['<a href="/license">Read the license</a>, the terms it is offered under.', 'a comma'],
            ['Agree to <a href="/terms">the terms</a>.', 'a word before it'],
            ['Agree to <a href="/terms"><em>the terms</em></a>, then go on.', 'words inside it'],
        ] as const) {
            const laid = await laidOut(`<p>${sentence}</p><div class="dk-field"></div>`, true);
            expect(laid, words).toBe(`<p>${sentence}</p>\n<div class="dk-field"></div>`);
        }
    });

    it('measures a link in a sentence at its full width, so no line runs past its width', async () => {
        const link = `<a href="/terms-of-use-for-every-player-at-the-table">Read the terms of use</a>`;
        const laid = await laidOut(
            `<p>Every player at the table agrees once, ${link} before you agree to them, then start.</p>`,
            true
        );
        expect(laid).toContain(link);
        for (const line of laid.split('\n')) expect(line.length, line).toBeLessThanOrEqual(100);
    });

    it('lets the break between two elements stand for the spaces between them', async () => {
        expect(
            await laidOut(
                '<li><strong class="dk-steps-title">It waits.</strong> <span class="dk-steps-note">Behind any order for the same product.</span></li>',
                true
            )
        ).toBe(
            '<li>\n    <strong class="dk-steps-title">It waits.</strong>\n    <span class="dk-steps-note">Behind any order for the same product.</span>\n</li>'
        );
        expect(
            await laidOut(
                '<li><strong class="dk-steps-title">It waits.</strong>  <span class="dk-steps-note">Behind any order for the same product.</span></li>',
                true
            )
        ).toBe(
            '<li>\n    <strong class="dk-steps-title">It waits.</strong>\n    <span class="dk-steps-note">Behind any order for the same product.</span>\n</li>'
        );
    });

    it('lets a break stand for the space between hidden words and the words they lead', async () => {
        expect(
            await laidOut(
                '<p class="dk-field-error"><span class="dk-visually-hidden">Error:</span> Enter an email address</p>',
                true
            )
        ).toBe(
            '<p class="dk-field-error">\n    <span class="dk-visually-hidden">Error:</span>\n    Enter an email address\n</p>'
        );
        expect(
            await laidOut(
                '<span class="dk-row-figure">1,204 <span class="dk-visually-hidden">results</span></span>',
                true
            )
        ).toBe(
            '<span class="dk-row-figure">\n    1,204\n    <span class="dk-visually-hidden">results</span>\n</span>'
        );
    });

    it('keeps every space at the start of a line inside a pre or a textarea', async () => {
        expect(await laidOut('<pre>npm install\n <b>--save</b></pre>', true)).toBe(
            '<pre>npm install\n <b>--save</b></pre>'
        );
    });

    it('still starts a link that stands alone on a line of its own', async () => {
        expect(await laidOut('<ul><li><a href="#home">Home</a></li></ul>', true)).toBe(
            '<ul>\n    <li><a href="#home">Home</a></li>\n</ul>'
        );
    });
});

describe('the links held while markup is laid out', () => {
    const sentence = '<p>Read <a href="/terms">the terms</a> first.</p>';

    it('puts each held link back where its place is', () => {
        const { held, links } = hold(sentence);
        expect(held).not.toContain('<a');
        expect(restore(held, links)).toBe(sentence);
    });

    it('refuses a place whose number holds no link', () => {
        const { held, links } = hold(sentence);
        expect(() => restore(held.replace('0', '1'), links)).toThrow(
            'the formatter changed the place held for link 1'
        );
    });

    it('refuses a place restored twice', () => {
        const { held, links } = hold(sentence);
        expect(() => restore(`${held}${held}`, links)).toThrow(
            'the formatter changed the place held for link 0'
        );
    });

    it('refuses markup that never restores a held link', () => {
        const { links } = hold(sentence);
        expect(() => restore('<p>Read first.</p>', links)).toThrow(
            'the formatter lost the place held for a link'
        );
    });

    it('refuses markup with a mark left over', () => {
        expect(() => restore('<p>Read  first.</p>', [])).toThrow(
            'the formatter lost the place held for a link'
        );
        expect(() => restore('<p>Read  first.</p>', [])).toThrow(
            'the formatter lost the place held for a link'
        );
    });
});
