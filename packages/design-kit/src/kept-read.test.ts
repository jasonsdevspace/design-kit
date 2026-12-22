// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { keepFocus } from './kept.js';

/*
 * How many times kept focus reads the control for one move of focus, in jsdom, which fires
 * `focusout` with where focus goes and then `focusin`, as a browser does. Each read of a control
 * inside a watched part ends by reading that part's homes, which asks the document for its main
 * content once, so the calls to `querySelector('main')` on the document count the reads.
 */

describe('a move of focus between two controls', () => {
    const stops: (() => void)[] = [];

    afterEach(() => {
        for (const stop of stops.splice(0)) stop();
        document.body.replaceChildren();
        vi.restoreAllMocks();
    });

    /** How many reads of a part's homes the spy on the document's `querySelector` saw. */
    const reads = (asked: { mock: { calls: unknown[][] } }) =>
        asked.mock.calls.filter(([selector]) => selector === 'main').length;

    /** Two controls in a part inside as many watched parts as asked, the innermost first. */
    const page = (parts: number) => {
        const [from, to] = [document.createElement('button'), document.createElement('button')];
        let part = document.createElement('div');
        part.append(from, to);
        for (let depth = 0; depth < parts; depth += 1) {
            stops.push(keepFocus(part, 'place'));
            const around = document.createElement('div');
            around.append(part);
            part = around;
        }
        document.body.append(part);
        return [from, to] as const;
    };

    it.each([
        ['in one watched part', 1],
        ['in a part nested in another', 2],
    ])('reads the control once %s', (_where, parts) => {
        const [from, to] = page(parts);
        from.focus();
        const asked = vi.spyOn(document, 'querySelector');
        to.focus();
        expect(document.activeElement).toBe(to);
        expect(reads(asked)).toBe(1);
    });

    it('reads focus that comes into the part from outside every watched part', () => {
        const [, to] = page(1);
        const outside = document.createElement('button');
        document.body.append(outside);
        outside.focus();
        const asked = vi.spyOn(document, 'querySelector');
        to.focus();
        expect(reads(asked)).toBe(1);
    });

    it('reads a control in an open root inside the part as focus arrives on it', () => {
        const [from] = page(1);
        const host = document.createElement('div');
        const inner = document.createElement('button');
        host.attachShadow({ mode: 'open' }).append(inner);
        from.after(host);
        from.focus();
        const asked = vi.spyOn(document, 'querySelector');
        inner.focus();
        // The `focusout` names the host, and the `focusin` then reads the control inside it.
        expect(host.shadowRoot!.activeElement).toBe(inner);
        expect(reads(asked)).toBe(2);
    });
});
