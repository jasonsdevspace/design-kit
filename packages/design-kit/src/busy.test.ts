// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { attachBusy } from './busy.js';
import { waitOf } from './wait.js';

/*
 * The wait `waitOf` reads from an element's computed `--dk-wait`, one time in seconds or
 * milliseconds as CSS writes a number, and no wait for any other value, a `calc()` the sheets
 * resolve included, and a busy button that waits for it whatever its own delay.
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

describe('a busy button', () => {
    afterEach(() => {
        document.body.replaceChildren();
        document.head.replaceChildren();
        vi.useRealTimers();
    });

    // Neither button's own delay is the wait: a plain one has none, and the page's rule takes the
    // dk-button's away.
    it.each([
        ['a plain button', '', ''],
        [
            "a dk-button whose delay a page's rule resets",
            'dk-button',
            ':where(.dk-button[data-busy]) { transition-delay: var(--dk-wait); } ' +
                '.dk-button { transition-delay: 0s; }',
        ],
    ])('says the words of %s once its --dk-wait has passed', (_, className, rule) => {
        vi.useFakeTimers();
        const sheet = document.head.appendChild(document.createElement('style'));
        sheet.textContent = `:root { --dk-wait: 150ms; } ${rule}`;
        const button = document.body.appendChild(document.createElement('button'));
        button.className = className;
        button.setAttribute('data-busy', 'Saving the rule.');
        const said: (string | null)[] = [];
        attachBusy(button, {
            say: (message) => said.push(typeof message === 'string' ? message : message()),
        });
        vi.advanceTimersByTime(149);
        expect(said).toEqual([]);
        vi.advanceTimersByTime(1);
        expect(said).toEqual(['Saving the rule.']);
    });
});
