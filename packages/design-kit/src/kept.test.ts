import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { keepFocus, letGo } from './kept.js';

/*
 * The landing a kept part asks, in plain Node, with the browser's frames held back as a page out of
 * sight holds them, and its timers on a clock the test moves, so a landing whose frames never come
 * can be seen to end.
 */

describe('a landing whose frames never come', () => {
    /** The observers made, by their callbacks. */
    let observers: (() => void)[];
    /** The frames asked for, by the number each was given, none of them ever run. */
    let frames: Map<number, () => void>;
    let next: number;

    beforeEach(() => {
        vi.useFakeTimers();
        observers = [];
        frames = new Map();
        next = 0;
        vi.stubGlobal(
            'MutationObserver',
            class {
                constructor(changed: () => void) {
                    observers.push(changed);
                }
                observe() {
                    return undefined;
                }
                disconnect() {
                    return undefined;
                }
            }
        );
        vi.stubGlobal('document', { hidden: false, activeElement: null });
        vi.stubGlobal('window', {
            requestAnimationFrame: (frame: () => void) => (frames.set((next += 1), frame), next),
            cancelAnimationFrame: (id: number) => frames.delete(id),
            setTimeout: (timer: () => void, delay?: number) => setTimeout(timer, delay),
            clearTimeout: (id: ReturnType<typeof setTimeout>) => {
                clearTimeout(id);
            },
        });
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    /**
     * A part on the page, its document holding no window, no main content and nothing focused, and
     * the part matching no selector and sitting in no parent, as the walks read them.
     */
    const partOf = () => {
        const doc = Object.assign(new EventTarget(), {
            nodeType: 9,
            body: null,
            querySelector: () => null,
        });
        return Object.assign(new EventTarget(), {
            isConnected: true,
            ownerDocument: doc,
            parentNode: null,
            getRootNode: () => doc,
            matches: () => false,
        });
    };

    it('ends within ten seconds once the hook lets the part go, and leaves no frame or timer', async () => {
        const part = partOf();
        keepFocus(part as unknown as Element, 'results');
        // A control in the part's document, whose roots the watch observes while it keeps it.
        const control = {
            isConnected: true,
            parentNode: part,
            ownerDocument: part.ownerDocument,
            getRootNode: () => part.ownerDocument,
        };
        class Focused extends Event {
            override get target() {
                return control as unknown as EventTarget;
            }
            override composedPath() {
                return [control as unknown as EventTarget, part];
            }
        }
        part.dispatchEvent(new Focused('focusin'));
        control.isConnected = false;
        for (const changed of observers) changed();
        expect(frames.size).toBe(1);
        // The hook lets go with focus on the blank body, and the part leaves the page.
        letGo(part as unknown as Element, () => false);
        part.isConnected = false;
        await Promise.resolve();
        await Promise.resolve();
        vi.advanceTimersByTime(10_001);
        expect(frames.size).toBe(0);
        vi.advanceTimersByTime(1000);
        expect(vi.getTimerCount()).toBe(0);
    });
});
