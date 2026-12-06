// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { matchesGlob } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import config from '../playwright.config.js';

/*
 * A spec path typed wrong or left behind by a rename in an engine's testMatch would drop that spec
 * out of WebKit or Firefox with no error, and a tag misspelled would leave its test in the engine,
 * or out of it where the engine runs a spec's tagged tests only. A test tagged `@quarantine` left in
 * an engine's own project would still block a pull request, and one its quarantine project missed
 * would run nowhere.
 */
const E2E = [
    new URL('../packages/design-kit/e2e/', import.meta.url),
    new URL('../packages/site/e2e/', import.meta.url),
];
const SPECS = E2E.flatMap((folder) =>
    readdirSync(folder)
        .filter((file) => /\.spec\.tsx?$/.test(file))
        .map((file) => new URL(file, folder))
);

describe('the engine projects', () => {
    for (const project of (config.projects ?? []).filter(({ name }) => name !== 'chromium'))
        it(`match one spec with each path ${String(project.name)} lists`, () => {
            for (const pattern of [project.testMatch ?? []].flat()) {
                const matched = SPECS.filter((file) =>
                    matchesGlob(fileURLToPath(file), `**/${String(pattern)}`)
                );
                expect(matched, String(pattern)).toHaveLength(1);
            }
        });

    it('tag a test only by an engine they run', () => {
        const tags = SPECS.flatMap((file) =>
            (readFileSync(file, 'utf8').match(/@no-[\w-]+|'@[\w-]+'/g) ?? []).map((tag) =>
                tag.replaceAll("'", '')
            )
        );
        expect(
            tags.filter(
                (tag) => !['@no-webkit', '@no-firefox', '@webkit', '@quarantine'].includes(tag)
            )
        ).toEqual([]);
    });
});

describe('the quarantine', () => {
    const projects = config.projects ?? [];
    const matches = (patterns: RegExp | RegExp[] | undefined, title: string): boolean =>
        [patterns ?? []].flat().some((pattern) => pattern.test(title));
    const runs = (project: (typeof projects)[number] | undefined, title: string): boolean =>
        project !== undefined &&
        !matches(project.grepInvert, title) &&
        (project.grep === undefined || matches(project.grep, title));

    for (const project of projects.filter(({ name }) => !String(name).endsWith('-quarantine')))
        it(`holds a tagged test out of ${String(project.name)} and runs it in its quarantine`, () => {
            const quarantine = projects.find(
                ({ name }) => name === `${String(project.name)}-quarantine`
            );
            const title = `${String(project.name)} design-kit/e2e/focus.spec.tsx a test`;
            expect(quarantine?.testMatch).toEqual(project.testMatch);
            expect(quarantine?.use).toEqual(project.use);
            expect(runs(project, title)).toBe(true);
            expect(runs(project, `${title} @quarantine`)).toBe(false);
            expect(runs(quarantine, title)).toBe(false);
            expect(runs(quarantine, `${title} @quarantine`)).toBe(true);
        });
});
