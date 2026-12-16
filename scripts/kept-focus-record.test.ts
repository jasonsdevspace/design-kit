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

    it('says a branch with no pull request yet has none', () => {
        const page = keptFocusMarkdown({
            ...record,
            scenes: record.scenes.map((scene) =>
                scene.commit === record.recorded.commit ? { ...scene, pullRequest: null } : scene
            ),
        });
        expect(page).toContain(
            'Only Tab was rerun, at `1d342495` on a branch with no pull request yet,'
        );
        expect(page).toMatch(/\| `1d342495` \| None yet \|/);
    });

    it('combines no runs where every scene ran at the commit recorded', () => {
        const { why: _why, commits: _commits, ...rest } = record;
        const page = keptFocusMarkdown({
            ...rest,
            scenes: record.scenes.map((scene) => ({
                ...scene,
                commit: record.recorded.commit,
                against: record.against,
                pullRequest: 1346,
            })),
        });
        expect(page).not.toContain('This record combines');
        expect(page).toContain(
            'Measured in Chromium 159.0.8154.6, against `origin/main` at `cfd46afb`.'
        );
    });
});
