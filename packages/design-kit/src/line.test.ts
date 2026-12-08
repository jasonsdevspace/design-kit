import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SAID_FOR, say, sayOn, unsay } from './line.js';
import { PUT_IN_AFTER } from './put-in.js';

/*
 * The status line's speech in plain Node, on a stand-in clock: a line is only an element that
 * takes an element for each message and gives them up as they leave, so an object that keeps a
 * list of them, read as one text, stands in. The browser tests hold what a visitor hears.
 */

/** A line that keeps the elements put in it, its text theirs, and the words of each as it came. */
const lineFor = (): HTMLElement & { readonly added: string[] } => {
    const nodes: { textContent: string }[] = [];
    const added: string[] = [];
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
        getAttribute: () => 'log',
        hasAttribute: () => false,
        ownerDocument: { createElement: make },
        append: (node: { textContent: string }) => {
            nodes.push(node);
            added.push(node.textContent);
        },
        added,
        get textContent() {
            return nodes.map((node) => node.textContent).join('');
        },
    } as unknown as HTMLElement & { readonly added: string[] };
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
    it('keeps polite words held while firm words said in the same task as a message leaves are put in', () => {
        const line = lineFor();
        const [saving, upload, copy] = [{}, {}, {}];
        // Said in the task before the first message leaves, so firm words are said in that moment.
        window.setTimeout(() => {
            say(line, copy, 'Copied.');
        }, PUT_IN_AFTER + SAID_FOR);
        say(line, saving, 'Saved.');
        // Held behind the firm words on the line, said in a moment of its own.
        vi.advanceTimersByTime(1);
        say(line, upload, 'Upload done.', { polite: true });
        vi.advanceTimersByTime(PUT_IN_AFTER + SAID_FOR + PUT_IN_AFTER + SAID_FOR + PUT_IN_AFTER);
        expect(line.added).toEqual(['Saved.', 'Copied.', 'Upload done.']);
    });

    it("drops a part's polite words and notice held for the line once that part says firm words", () => {
        const line = lineFor();
        const [saving, upload] = [{}, {}];
        say(line, saving, 'Saved.');
        vi.advanceTimersByTime(1);
        say(line, upload, () => 'Uploading.', { polite: true });
        say(line, upload, 'Uploading, 90%.', { polite: true });
        vi.advanceTimersByTime(1);
        say(line, upload, 'Upload failed.');
        vi.advanceTimersByTime(4 * (PUT_IN_AFTER + SAID_FOR));
        expect(line.added).toEqual(['Saved.', 'Upload failed.']);
    });
    it('says polite words held once a moment of firm words ends with none of them left on the line', () => {
        const line = lineFor();
        const [saving, upload, copy] = [{}, {}, {}];
        // Firm words said and taken back in the task before the first message leaves.
        window.setTimeout(() => {
            say(line, copy, 'Copied.');
            unsay(line, copy);
        }, PUT_IN_AFTER + SAID_FOR);
        say(line, saving, 'Saved.');
        vi.advanceTimersByTime(1);
        say(line, upload, 'Upload done.', { polite: true });
        vi.advanceTimersByTime(PUT_IN_AFTER + SAID_FOR + PUT_IN_AFTER);
        expect(line.added).toEqual(['Saved.', 'Upload done.']);
    });

    /*
     * A polite count that settles for 400, said by one part while another part's firm words are on
     * the line, said at 0, put in at 100 and leaving at 2100. Each row says what it says at the
     * times given, and expects the words put in and when.
     */
    const [counter, copier] = [{}, {}];
    const settled = { settle: 400, polite: true };
    /** Another part's firm words, and the count's new words said in the same moment. */
    const savedWith = (speak: (line: HTMLElement) => unknown) => (line: HTMLElement) => {
        say(line, {}, 'Saved.');
        speak(line);
    };
    const rows: readonly {
        readonly name: string;
        readonly said: readonly (readonly [number, (line: HTMLElement) => unknown])[];
        readonly heard: readonly string[];
    }[] = [
        {
            name: 'a run of changes inside the firm words, said once they leave',
            said: [200, 300, 400].map((at, index) => [
                at,
                (line: HTMLElement) => sayOn(line, counter, `${String(index + 1)} left`, settled),
            ]),
            heard: ['2200 3 left'],
        },
        {
            name: 'a run ending inside its settle as the firm words leave, said once it ends',
            said: [1800, 1900, 2000].map((at, index) => [
                at,
                (line: HTMLElement) => sayOn(line, counter, `${String(index + 1)} left`, settled),
            ]),
            heard: ['2500 3 left'],
        },
        {
            name: 'changes held behind the firm words and then settling, the newest said once',
            said: [1500, 2000].map((at, index) => [
                at,
                (line: HTMLElement) => sayOn(line, counter, `${String(index + 1)} left`, settled),
            ]),
            heard: ['2500 2 left'],
        },
        {
            name: "a settle ending while another part's firm words settle, held, not dropped",
            said: [
                [1000, (line: HTMLElement) => sayOn(line, counter, '1 left', settled)],
                [1200, (line: HTMLElement) => sayOn(line, {}, 'Copied.', { settle: 400 })],
            ],
            heard: ['1700 Copied.', '3800 1 left'],
        },
        {
            name: "a settle ending in the task another part's firm words are said, held",
            said: [
                [1000, (line: HTMLElement) => sayOn(line, counter, '1 left', settled)],
                [1400, (line: HTMLElement) => say(line, {}, 'Copied.')],
            ],
            heard: ['1500 Copied.', '3600 1 left'],
        },
        {
            name: 'a settle ending while firm words said during it are on the line, held',
            said: [
                [2200, (line: HTMLElement) => sayOn(line, counter, '1 left', settled)],
                [2400, (line: HTMLElement) => say(line, {}, 'Copied.')],
            ],
            heard: ['2500 Copied.', '4600 1 left'],
        },
        {
            name: 'a polite notice that settles, read once its settle ends and the line is free',
            said: [[1800, (line: HTMLElement) => sayOn(line, counter, () => 'Saving.', settled)]],
            heard: ['2300 Saving.'],
        },
        {
            name: "settled words that give way drop the part's own held, and keep another part's",
            said: [
                [1000, (line: HTMLElement) => sayOn(line, counter, '1 left', settled)],
                [1000, (line: HTMLElement) => say(line, {}, 'Upload done.', { polite: true })],
                [1600, savedWith((line) => sayOn(line, counter, '2 left', settled))],
            ],
            heard: ['1700 Saved.', '3800 Upload done.'],
        },
        {
            name: "words said at once that give way drop the part's own held",
            said: [
                [1000, (line: HTMLElement) => say(line, counter, '1 left', { polite: true })],
                [1600, savedWith((line) => say(line, counter, '2 left', { polite: true }))],
            ],
            heard: ['1700 Saved.'],
        },
        {
            name: "a settled notice that gives way drops the part's own notice held",
            said: [
                [1000, (line: HTMLElement) => sayOn(line, counter, () => 'Saving 1.', settled)],
                [1600, savedWith((line) => sayOn(line, counter, () => 'Saving 2.', settled))],
            ],
            heard: ['1700 Saved.'],
        },
        {
            name: "a change said while another part's firm words settle, held and said after them",
            said: [
                [2200, (line: HTMLElement) => sayOn(line, copier, 'Copied.', { settle: 1000 })],
                [2400, (line: HTMLElement) => sayOn(line, counter, '1 left', settled)],
            ],
            heard: ['3300 Copied.', '5400 1 left'],
        },
        {
            name: 'words held behind a firm settle taken back, said once it is',
            said: [
                [2200, (line: HTMLElement) => sayOn(line, counter, '1 left', settled)],
                [2300, (line: HTMLElement) => sayOn(line, copier, 'Copied.', { settle: 1000 })],
                [2800, (line: HTMLElement) => unsay(line, copier)],
            ],
            heard: ['2900 1 left'],
        },
    ];

    it.each(rows)('waits out a polite settle behind firm words: $name', ({ said, heard }) => {
        vi.setSystemTime(0);
        const line = lineFor();
        const put: string[] = [];
        const append = line.append.bind(line);
        line.append = (node: Node) => {
            append(node);
            put.push(`${String(Date.now())} ${String(node.textContent)}`);
        };
        // Set before the count's own timers, so words due at the same time are said first.
        for (const [at, speak] of said) window.setTimeout(() => speak(line), at);
        say(line, page, 'Loaded.');
        vi.advanceTimersByTime(6000);
        expect(put).toEqual(['100 Loaded.', ...heard]);
    });
});
