import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import * as theme from '../packages/design-kit/src/theme.js';
import { bundledOf, packagedOf } from './parts.mjs';

/*
 * The controls' budgets are held by size-limit, on the built package. The theme script the theme
 * module exports goes inline in a page's head and is dropped from the controls by a bundler, so it
 * is held to a budget of its own here, and a bundle of the theme names the controls import is read
 * from the package laid out as npm ships it.
 */

/* The theme script with room to grow, since a page sends it whole on every visit. */
const SCRIPT_BUDGET = 1024;

/* The theme module's names, which the controls import, without the script that goes inline. */
const THEME_NAMES = Object.keys(theme).filter((name) => name !== 'themeScript');

describe('the controls', () => {
    let packaged = '';
    beforeAll(async () => {
        packaged = await packagedOf(
            fileURLToPath(new URL('../packages/design-kit', import.meta.url))
        );
    });
    afterAll(() => {
        rmSync(packaged, { recursive: true, force: true });
    });

    // A minifier writes the theme script, which runs over many lines, between backticks, so a
    // backtick no longer marks the script. It is looked for by its own lines, those with no quote,
    // backslash or value put in, which a bundle that keeps the script holds as written, and which
    // are found in a bundle that names it.
    it('bundle the theme names the controls import with nothing of the theme script', async () => {
        const lines = theme.themeScript
            .split('\n')
            .map((line) => line.trim())
            .filter((line) => line.length > 20 && !/["\\`$]/.test(line));
        // Enough of the script to look for, so neither check below passes on no lines at all.
        expect(lines.length).toBeGreaterThan(20);
        const kept = await bundledOf(join(packaged, 'dist', 'theme.js'), ['themeScript']);
        expect(lines.filter((line) => kept.includes(line))).toEqual(lines);
        const bundled = await bundledOf(join(packaged, 'dist', 'theme.js'), THEME_NAMES);
        expect(lines.filter((line) => bundled.includes(line))).toEqual([]);
    }, 60_000);

    it(`keep the theme script a page puts inline within ${String(SCRIPT_BUDGET / 1024)} KB gzipped`, () => {
        expect(gzipSync(theme.themeScript).length).toBeLessThanOrEqual(SCRIPT_BUDGET);
    });
});
