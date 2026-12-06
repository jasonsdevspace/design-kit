import { describe, expect, it, vi } from 'vitest';

import { attachDialog } from './dialog.js';

/*
 * A dialog on a fake element in plain Node with no `getAnimations` and a box of all zeros, the two
 * ways jsdom's dialog differs on this path. It holds the guard, not jsdom itself. The browser tests
 * hold what a press on the scrim does.
 */

describe('a dialog in a unit test', () => {
    it('closes on a press outside its box where the element has no getAnimations', () => {
        const listeners = new Map<string, (event: object) => void>();
        const dialog = {
            getAttribute: () => null,
            setAttribute: () => undefined,
            removeAttribute: () => undefined,
            addEventListener: (type: string, listener: (event: object) => void) =>
                listeners.set(type, listener),
            getBoundingClientRect: () => ({ left: 0, right: 0, top: 0, bottom: 0 }),
            close: vi.fn(),
        };
        attachDialog(dialog as unknown as HTMLDialogElement);
        const outside = { target: dialog, clientX: 10, clientY: 10 };
        expect(() => listeners.get('pointerdown')?.(outside)).not.toThrow();
        listeners.get('click')?.(outside);
        expect(dialog.close).toHaveBeenCalledOnce();
    });
});
