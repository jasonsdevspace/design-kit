// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { keepFocus } from './kept.js';

/*
 * A watched part the page moves into another document, here a frame of the page's own origin,
 * which the record of the document it left still has to let go of.
 */

describe('a watched part moved into another document', () => {
    /** Puts the window's own `addEventListener` back. */
    let added = () => {};

    afterEach(() => {
        added();
        document.body.replaceChildren();
        vi.restoreAllMocks();
    });

    it("lets the left document's record take its window listener off once the watch stops in the task of the move", async () => {
        document.body.innerHTML =
            '<main><section id="part"><button id="control">Go</button></section></main>';
        const frame = document.createElement('iframe');
        document.body.append(frame);
        const inner = frame.contentDocument!;
        const on = new Set<AbortSignal>();
        // jsdom gives the window its own pair rather than its prototype's, so it is wrapped there.
        const view = document.defaultView!;
        const add: typeof view.addEventListener = Reflect.get(view, 'addEventListener');
        added = () => Object.assign(view, { addEventListener: add });
        Object.assign(view, {
            addEventListener(...args: Parameters<typeof add>) {
                const [type, , options] = args;
                const signal = typeof options === 'object' ? options.signal : undefined;
                if (type === 'focus' && signal) on.add(signal);
                add.apply(view, args);
            },
        });
        vi.spyOn(document, 'hasFocus').mockReturnValue(false);
        const part = document.getElementById('part')!;
        const stop = keepFocus(part, 'control');
        document.getElementById('control')!.focus();
        expect([...on].some((signal) => !signal.aborted)).toBe(true);
        inner.body.append(part);
        stop();
        await Promise.resolve();
        await new Promise((resolve) => setTimeout(resolve));
        expect([...on].filter((signal) => !signal.aborted)).toHaveLength(0);
    });
});
