// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';

import { waitOf } from './busy.js';

/*
 * The wait `waitOf` reads from an element's computed `--dk-wait`, one time in seconds or
 * milliseconds as CSS writes a number, and no wait for any other value, a `calc()` the sheets
 * resolve included.
 */

describe('waitOf', () => {
    afterEach(() => {
        document.body.replaceChildren();
    });

    it.each([
        ['400ms', 400],
        ['0.4s', 400],
        ['.5s', 500],
        ['1.5S', 1500],
        ['250MS', 250],
        ['1e3ms', 1000],
        ['1E-3s', 1],
        ['+1s', 1000],
        ['1.s', 0],
        ['1e999s', 0],
        ['0s', 0],
        ['0', 0],
        ['none', 0],
        ['fast', 0],
        ['-1s', 0],
        ['calc(200ms * 2)', 0],
    ])('reads %s on an ancestor as %d milliseconds', (value, wait) => {
        const holder = document.createElement('div');
        holder.style.setProperty('--dk-wait', value);
        const button = holder.appendChild(document.createElement('button'));
        document.body.append(holder);
        expect(waitOf(button)).toBe(wait);
    });

    it('reads no wait where nothing sets one', () => {
        const button = document.body.appendChild(document.createElement('button'));
        expect(waitOf(button)).toBe(0);
    });
});
