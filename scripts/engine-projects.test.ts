// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { matchesGlob } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import config from '../playwright.config.js';

/*
 * A spec path typed wrong or left behind by a rename in an engine's testMatch would drop that spec
 * out of WebKit or Firefox with no error, and a tag misspelled would leave its test in the engine,
 * or out of it where the engine runs a spec's tagged tests only.
 */
const PACKAGES = new URL('../packages/', import.meta.url);
const SPECS = ['design-kit/e2e/', 'site/e2e/'].flatMap((dir) =>
    readdirSync(new URL(dir, PACKAGES))
        .filter((file) => /\.spec\.tsx?$/.test(file))
        .map((file) => new URL(`${dir}${file}`, PACKAGES))
);

describe('the engine projects', () => {
    for (const project of (config.projects ?? []).filter(({ name }) => name !== 'chromium'))
        it(`match one spec with each path ${String(project.name)} lists`, () => {
            for (const pattern of [project.testMatch ?? []].flat()) {
                const matched = SPECS.filter((spec) =>
                    matchesGlob(fileURLToPath(spec), `**/${String(pattern)}`)
                );
                expect(matched, String(pattern)).toHaveLength(1);
            }
        });

    it('tag a test only by an engine they run', () => {
        const tags = SPECS.flatMap((spec) =>
            (readFileSync(spec, 'utf8').match(/@no-[\w-]+|'@[\w-]+'/g) ?? []).map((tag) =>
                tag.replaceAll("'", '')
            )
        );
        expect(
            tags.filter((tag) => !['@no-webkit', '@no-firefox', '@webkit'].includes(tag))
        ).toEqual([]);
    });
});
