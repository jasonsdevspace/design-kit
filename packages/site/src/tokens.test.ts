import { describe, expect, it } from 'vitest';

import { familyOf, workedOut } from './tokens.js';

/*
 * Which values of the tokens page's sizes are worked out from other tokens or the screen, and so
 * fold under the sizes set directly.
 */
describe('a size worked out from other tokens or the screen', () => {
    it.each([
        'var(--dk-space-4)',
        'env(safe-area-inset-top, 0px)',
        'calc(var(--dk-column-inset) + 1rem)',
        'min(var(--dk-space-4), 16px)',
        'max(0px, (100% - var(--dk-column)) / 2)',
        'clamp(1rem, 2vw, 2rem)',
        'round(up, 1.3rem, 1px)',
        'minmax(10rem, 1fr)',
        '100vw',
        '50vh',
        '100dvh',
        '100svh',
        '100lvh',
    ])('folds %s', (value) => {
        expect(workedOut(value)).toBe(true);
    });

    it.each(['2px', '2.25rem', '0.9em', 'auto', '1.25rem or 1.5rem', '999px', '400ms'])(
        'sets %s directly',
        (value) => {
            expect(workedOut(value)).toBe(false);
        }
    );
});

/* The family each color role's card is listed under on the tokens page. */
describe("a color role's family", () => {
    it('is the one that names the role', () => {
        expect(familyOf('control').name).toBe('Lines and controls');
    });

    it('stops the build for a role no family names, by its name', () => {
        expect(() => familyOf('shade')).toThrow('--dk-shade is in no family of the tokens page');
    });
});
