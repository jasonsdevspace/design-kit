import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import { describe, expect, it } from 'vitest';

import {
    colorOf,
    contrast,
    declaredIn,
    FALLBACKS,
    PAIRS,
    ROLES,
    THEMES,
} from '../../design-kit/examples/palette.js';

/*
 * The own palette page answers for its own contrast, as any page with a palette of its own does, so
 * every pairing design-kit is meant for is measured in its palette, over the version the site pins.
 */

const released = (name: string) =>
    readFileSync(createRequire(import.meta.url).resolve(`design-kit-release/${name}`), 'utf8');
const sheets = ['tokens.css', 'base.css', 'components.css'].map(released).join('\n');
const ownCss = readFileSync(new URL('own-palette.css', import.meta.url), 'utf8');
const own = declaredIn(ownCss);
const declared = new Map([...declaredIn(sheets), ...own]);

/**
 * The roles design-kit's sources declare and the colors given do not, the pinned version's with
 * any the own palette sets, with no fallback to draw in their place. The site may not read the
 * sources' sheets, so their roles are the palette's own list, which design-kit's tests hold to the
 * source sheet.
 */
const gained = (read: ReadonlyMap<string, string>): readonly string[] =>
    ROLES.map(([role]) => role).filter(
        (role) => !read.has(`--dk-${role}`) && FALLBACKS[role] === undefined
    );

/**
 * Each pairing short of its ratio in either theme, over the colors given. A pairing that names a
 * role the pinned version has not gained waits for the pin, and colorOf throws on every other
 * pairing it cannot read.
 */
const shortOf = (read: ReadonlyMap<string, string>): readonly string[] => {
    const waits = new Set(gained(read));
    return PAIRS.filter(([front, back]) => !waits.has(front) && !waits.has(back)).flatMap(
        ([front, back, needs]) =>
            THEMES.filter(
                (theme) => contrast(colorOf(read, front, theme), colorOf(read, back, theme)) < needs
            ).map((theme) => `${front} on ${back} in ${theme}`)
    );
};

describe("the own palette page's palette", () => {
    it('sets its own accent, highlight and focus ring, each in both themes', () => {
        for (const role of ['accent', 'on-accent', 'highlight', 'focus']) {
            expect(own.get(`--dk-${role}`), role).toMatch(/^light-dark\(/);
        }
    });

    it('keeps every pairing design-kit is meant for at the ratio it needs, in both themes', () => {
        expect(shortOf(declared)).toEqual([]);
    });

    it('waits only on the roles the pinned version lacks', () => {
        expect(gained(declared)).toEqual(['bar']);
        // The pin alone leaves the focus ring unset, which falls back to the accent and so waits
        // on nothing.
        expect(gained(declaredIn(sheets))).toEqual(['bar']);
    });

    it('refuses a role of its own written as anything but two hex colors', () => {
        const odd = declaredIn(
            ownCss.replace(
                /--dk-on-accent:\s*light-dark\([^)]*\)/,
                '--dk-on-accent: light-dark(#ffffff, rgb(18 18 18))'
            )
        );
        expect(odd.get('--dk-on-accent')).toBe('light-dark(#ffffff, rgb(18 18 18))');
        expect(() => shortOf(new Map([...declaredIn(sheets), ...odd]))).toThrow(
            '--dk-on-accent is not a light-dark() of two colors'
        );
    });
});
