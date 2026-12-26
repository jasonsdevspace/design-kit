import { createHash } from 'node:crypto';

import type { Plugin } from 'vite';

import { themeScript } from './theme.js';

/**
 * The oldest browser of each engine design-kit draws in, by name, major version and minor. Baseline
 * widely available sets the floor, read from baseline-browser-mapping on 2026-12-04 and read again
 * at each release batch. It covers the `light-dark()` the colors are written with. A build aimed
 * lower rewrites each one into switches set once on the root, so any part of a page set to the
 * other scheme keeps the page's colors. A build that takes the floor from here moves as design-kit
 * raises it.
 */
const FLOOR = [
    ['chrome', 125, 0],
    ['edge', 125, 0],
    ['firefox', 126, 0],
    ['safari', 17, 5],
] as const;

/** A browser the floor names. */
type Engine = (typeof FLOOR)[number][0];

/**
 * Returns the oldest browsers design-kit draws in, as targets for Vite's `build.target`, such as
 * `'chrome125'`. `build.cssTarget` follows it unless the page sets that itself. A lower target
 * breaks a part of a page set to the other color scheme.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#jasonsdevspacedesign-kitvite
 */
export const browserFloor = (): string[] =>
    // A new array each call, so a page may change its own without changing another's.
    FLOOR.map(
        ([name, major, minor]) => `${name}${String(major)}${minor === 0 ? '' : `.${String(minor)}`}`
    );

/**
 * Returns the same browsers as targets for `css.lightningcss.targets`. A page whose
 * `css.transformer` is `'lightningcss'` needs it as well as `browserFloor`, since Vite gives that
 * transformer lower targets of its own.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#jasonsdevspacedesign-kitvite
 */
export const lightningcssFloor = (): Record<Engine, number> =>
    Object.fromEntries(
        FLOOR.map(([name, major, minor]) => [name, (major << 16) | (minor << 8)])
    ) as Record<Engine, number>;

/**
 * The comment a page writes in its head, where `themeScriptPlugin` puts the theme script.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#jasonsdevspacedesign-kitvite
 */
export const THEME_PLACEHOLDER = '<!-- theme-script -->';

/**
 * The theme script's hash as a Content Security Policy source, already quoted, for a page whose
 * policy allows inline script only by its hash. It holds while nothing after `themeScriptPlugin`
 * rewrites the script, as an HTML minifier would.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#the-theme-contract
 */
export const themeScriptHash = `'sha256-${createHash('sha256').update(themeScript).digest('base64')}'`;

/**
 * Returns a Vite plugin that writes the theme script inline into every page, in place of the
 * `<!-- theme-script -->` comment in its head. A page without that comment, or with it twice, fails
 * the build.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#jasonsdevspacedesign-kitvite
 */
export const themeScriptPlugin = (): Plugin => ({
    name: 'design-kit-theme-script',
    transformIndexHtml: {
        order: 'pre',
        handler: (html) => {
            const asks = html.split(THEME_PLACEHOLDER).length - 1;
            if (asks === 0) {
                throw new Error(`a page has no place for the theme script: ${THEME_PLACEHOLDER}`);
            }
            if (asks > 1) {
                throw new Error(
                    `a page asks for the theme script more than once: ${THEME_PLACEHOLDER}`
                );
            }
            // A function, so nothing in the script reads as a replacement pattern.
            return html.replace(THEME_PLACEHOLDER, () => `<script>${themeScript}</script>`);
        },
    },
});
