import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { format, resolveConfig } from 'prettier';
import { describe, expect, it } from 'vitest';

import {
    keptFocusMarkdown,
    type KeptRecord,
} from '../packages/design-kit/bench/kept-focus-record.js';

/*
 * The kept focus record is written from its raw results, so the page in docs/benchmarks is the one
 * the next `npm run bench:kept` would write from the same results.
 */

const PAGE = fileURLToPath(new URL('../docs/benchmarks/kept-focus.md', import.meta.url));
const RAW = new URL('../docs/benchmarks/kept-focus.json', import.meta.url);

const record = JSON.parse(readFileSync(RAW, 'utf8')) as KeptRecord;

/** The page as the run leaves it once prettier has formatted the records. */
const written = async (from: KeptRecord) =>
    format(keptFocusMarkdown(from), { ...(await resolveConfig(PAGE)), filepath: PAGE });

describe('the kept focus record', () => {
    it('is the page its raw results write', async () => {
        expect(await written(record)).toBe(readFileSync(PAGE, 'utf8'));
    });

    it("says the run compares a change's branch with main", () => {
        expect(keptFocusMarkdown(record).split('\n')[2]).toBe(
            "Run `npm run bench:kept` on a change's branch to compare that branch with `origin/main`. The raw results are in [kept-focus.json](kept-focus.json)."
        );
    });

    it('says a branch with no pull request yet has none, and leaves a scene that does not say empty', () => {
        const page = keptFocusMarkdown({
            ...record,
            scenes: record.scenes.map((scene) =>
                scene.scene === 'Tab'
                    ? { ...scene, pullRequest: null }
                    : scene.scene === 'A2'
                      ? (({ pullRequest: _pullRequest, ...rest }) => rest)(scene)
                      : scene
            ),
        });
        expect(page).toMatch(/\| `1d342495` \| None yet \|/);
        expect(page).toMatch(/\| `04c87d9e` \| {2}\|/);
    });

    it('writes the runs paragraph as the record holds it, and none where it holds none', () => {
        expect(keptFocusMarkdown(record)).toContain(`\n\n${record.combined ?? ''}\n\n`);
        const { combined: _combined, ...rest } = record;
        const page = keptFocusMarkdown(rest);
        expect(page).not.toContain('This record combines');
        expect(page).toContain(
            'Measured in Chromium 159.0.8154.6, against `origin/main` at `cfd46afb`.'
        );
    });
});
