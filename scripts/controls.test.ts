import { readdirSync, readFileSync, rmSync } from 'node:fs';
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

/*
 * Focus is read from the page down in one place, the deep reader the shared state defines so the
 * module that hears presses reads focus as it enters a frame, which the focus module gives again.
 * Beside those two, only the dialog and the toast, which keep a place to hand focus back to, and a
 * focus request, which keeps where focus was as it was asked so a move inside a frame counts, call
 * the deep reader or the place it gives by name, and every other module reaches the deep read only
 * through the one view, as `seenNow`, `isFocused` and `mayHandBack` give it, or through where a
 * request keeps focus was, as the React hooks take it. `activeOf`, the shallow read a page may
 * call, is called by no module but the one that defines it, so no piece reads focus as the page
 * alone sees it. The reader the controls had before it is gone.
 */
describe("the controls' reads of focus", () => {
    const sources = fileURLToPath(new URL('../packages/design-kit/src', import.meta.url));
    const files = readdirSync(sources).filter((name) => /^[^.]+\.tsx?$/.test(name));
    const textOf = (name: string) => readFileSync(join(sources, name), 'utf8');

    it('call the deep reader or the place it gives by name outside the focus and state modules only in the dialog, the toast and a request', () => {
        const callers = files.filter(
            (name) =>
                !['focus.ts', 'state.ts'].includes(name) &&
                /\b(?:deepActive|placeNow)\(/.test(textOf(name))
        );
        expect(callers.sort()).toEqual(['dialog.ts', 'request.ts', 'toast.ts']);
    });

    it('call the shallow reader only in the focus module', () => {
        const callers = files.filter(
            (name) => name !== 'focus.ts' && /\bactiveOf\(/.test(textOf(name))
        );
        expect(callers).toEqual([]);
    });

    it('have no reader of focus named focusedNow', () => {
        expect(files.filter((name) => textOf(name).includes('focusedNow'))).toEqual([]);
    });
});

/*
 * A document gives each named element as a property of its own, so `'host' in` a document is true
 * on a page with a form named host, which held a walk out through the hosts forever, and a frame
 * named host hands back its window. A shadow root is told by its node type, 11, as `rootOf` tells
 * it.
 */
describe("the controls' tests for a shadow root", () => {
    const sources = fileURLToPath(new URL('../packages/design-kit/src', import.meta.url));
    const files = readdirSync(sources).filter((name) => /^[^.]+\.tsx?$/.test(name));

    it("never ask whether a root has a host with 'in'", () => {
        const askers = files.filter((name) =>
            /['"]host['"]\s+in\b/.test(readFileSync(join(sources, name), 'utf8'))
        );
        expect(
            askers,
            "tell a shadow root by its node type, 11, since a document's named elements answer for 'host' in it"
        ).toEqual([]);
    });
});
