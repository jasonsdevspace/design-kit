import { describe, expect, it } from 'vitest';

import { laidOut } from './format.js';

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

    it('still starts a link that stands alone on a line of its own', async () => {
        expect(await laidOut('<ul><li><a href="#home">Home</a></li></ul>', true)).toBe(
            '<ul>\n    <li><a href="#home">Home</a></li>\n</ul>'
        );
    });
});
