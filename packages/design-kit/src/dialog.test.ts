import { describe, expect, it, vi } from 'vitest';

import { attachDialog } from './dialog.js';

/*
 * A dialog as a page's unit tests hand it over, on a fake element in plain Node, since jsdom's
 * dialog has no `getAnimations` and gives every box as all zeros. The browser tests hold what a
 * press on the scrim does.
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
