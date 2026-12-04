import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PUT_IN_AFTER, SAID_FOR, say } from './line.js';

/*
 * The status line's speech in plain Node, on a stand-in clock: a line is only an element that
 * takes an element for each message and gives them up as they leave, so an object that keeps a
 * list of them, read as one text, stands in. The browser tests hold what a visitor hears.
 */

/** A line that keeps the elements put in it, its text theirs. */
const lineFor = (): HTMLElement => {
    const nodes: { textContent: string }[] = [];
    const make = () => {
        const node = {
            textContent: '',
            remove: () => {
                nodes.splice(nodes.indexOf(node), 1);
            },
        };
        return node;
    };
    return {
        tagName: 'DIV',
        ownerDocument: { createElement: make },
        append: (node: { textContent: string }) => nodes.push(node),
        get textContent() {
            return nodes.map((node) => node.textContent).join('');
        },
    } as unknown as HTMLElement;
};

/** The part of the page that speaks in these tests, the page's own function. */
const page = {};

describe('a status line', () => {
    const reported: unknown[] = [];

    beforeEach(() => {
        reported.length = 0;
        vi.useFakeTimers();
        // The line sets its timers on the window, which Node keeps on the global object.
        vi.stubGlobal('window', globalThis);
        vi.stubGlobal('reportError', (error: unknown) => reported.push(error));
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.useRealTimers();
    });

    it("says a later polite message after a page's function throws, and reports the error", () => {
        const line = lineFor();
        const failure = new Error('words that throw');
        // Firm words given as a function, as a stepper says its value with a page's words.
        say(line, page, () => {
            throw failure;
        });
        vi.advanceTimersByTime(PUT_IN_AFTER);
        expect(reported).toEqual([failure]);
        expect(line.textContent).toBe('');
        // Polite words wait for firm words the line is saying, so a line still claimed by the
        // words that threw would hold these for good.
        say(line, page, 'Saved', { polite: true });
        vi.advanceTimersByTime(PUT_IN_AFTER);
        expect(line.textContent).toBe('Saved');
        vi.advanceTimersByTime(SAID_FOR);
        expect(line.textContent).toBe('');
    });

    it('says the polite words that waited behind words that throw', () => {
        const line = lineFor();
        const failure = new Error('words that throw');
        say(line, page, () => {
            throw failure;
        });
        // Said a task later, so they wait for the firm words rather than give way to them.
        vi.advanceTimersByTime(1);
        say(line, page, 'Saved', { polite: true });
        vi.advanceTimersByTime(PUT_IN_AFTER - 1);
        expect(reported).toEqual([failure]);
        vi.advanceTimersByTime(PUT_IN_AFTER);
        expect(line.textContent).toBe('Saved');
    });
});
