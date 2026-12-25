// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { matchesGlob } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import config from '../playwright.config.js';

/*
 * A spec path typed wrong or left behind by a rename in an engine's testMatch would drop that spec
 * out of WebKit or Firefox with no error, and a tag misspelled would leave its test in the engine,
 * or out of it where the engine runs a spec's tagged tests only. A test tagged for an engine in a
 * spec that engine does not list would never run there. A test tagged for an engine's quarantine
 * left in that engine's own project would still block, one its quarantine project missed would run
 * nowhere in that engine, and one left out of another engine would lose its blocking run there.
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

    it('run a test tagged to leave Chromium in an engine that lists its spec', () => {
        const others = (config.projects ?? []).filter(
            ({ name }) => !String(name).startsWith('chromium')
        );
        const listed = (file: URL) =>
            others.some((project) =>
                [project.testMatch ?? []]
                    .flat()
                    .some((pattern) => matchesGlob(fileURLToPath(file), `**/${String(pattern)}`))
            );
        const tagged = SPECS.filter((file) => readFileSync(file, 'utf8').includes('@no-chromium'));
        expect(tagged.filter((file) => !listed(file)).map((file) => fileURLToPath(file))).toEqual(
            []
        );
    });

    it.each(['webkit', 'firefox'])(
        'run a test tagged for %s, or for its quarantine, only from a spec it lists',
        (engine) => {
            const tag = new RegExp(`@(?:quarantine-)?${engine}\\b`);
            const patterns = (config.projects ?? [])
                .filter(({ name }) => name === engine)
                .flatMap(({ testMatch }) => testMatch ?? []);
            expect(patterns).not.toEqual([]);
            const unrun = SPECS.filter(
                (file) =>
                    tag.test(readFileSync(file, 'utf8')) &&
                    !patterns.some((pattern) =>
                        matchesGlob(fileURLToPath(file), `**/${String(pattern)}`)
                    )
            );
            expect(unrun.map((file) => fileURLToPath(file))).toEqual([]);
        }
    );

    it('tag a test only by an engine they run', () => {
        const tags = SPECS.flatMap((file) =>
            (readFileSync(file, 'utf8').match(/@no-[\w-]+|'@[\w-]+'/g) ?? []).map((tag) =>
                tag.replaceAll("'", '')
            )
        );
        expect(
            tags.filter(
                (tag) =>
                    ![
                        '@no-chromium',
                        '@no-webkit',
                        '@no-firefox',
                        '@webkit',
                        '@quarantine-chromium',
                        '@quarantine-webkit',
                        '@quarantine-firefox',
                    ].includes(tag)
            )
        ).toEqual([]);
    });
});

describe('the quarantine', () => {
    const projects = config.projects ?? [];
    const engines = projects.filter(({ name }) => !String(name).endsWith('-quarantine'));
    const matches = (patterns: RegExp | RegExp[] | undefined, title: string): boolean =>
        [patterns ?? []].flat().some((pattern) => pattern.test(title));
    const runs = (project: (typeof projects)[number] | undefined, title: string): boolean =>
        project !== undefined &&
        !matches(project.grepInvert, title) &&
        (project.grep === undefined || matches(project.grep, title));

    it('has a project for each engine', () => {
        expect(engines.map(({ name }) => name)).toEqual(['chromium', 'webkit', 'firefox']);
    });

    for (const project of engines) {
        const engine = String(project.name);
        const quarantine = projects.find(({ name }) => name === `${engine}-quarantine`);
        const tag = `@quarantine-${engine}`;
        // A kit spec, the site's install spec, a site test tagged for WebKit, and a site test
        // WebKit's project leaves out, each named as Playwright names a test to its patterns.
        const titles = [
            `${engine} design-kit/e2e/focus.spec.tsx a test`,
            `${engine} site/e2e/install.spec.ts a test`,
            `${engine} site/e2e/tokens.spec.ts a test @webkit`,
            `${engine} site/e2e/tokens.spec.ts a test`,
        ];

        it(`gives ${engine}'s quarantine the specs and settings of ${engine}`, () => {
            expect(quarantine?.testMatch).toEqual(project.testMatch);
            expect(quarantine?.use).toEqual(project.use);
        });

        it.each(titles)(
            `holds a test tagged for ${engine} out of ${engine} and runs it in its quarantine: %s`,
            (title) => {
                expect(runs(project, `${title} ${tag}`)).toBe(false);
                expect(runs(quarantine, `${title} ${tag}`)).toBe(runs(project, title));
                expect(runs(quarantine, title)).toBe(false);
                for (const other of engines.filter(({ name }) => name !== engine)) {
                    const theirs = `${title} @quarantine-${String(other.name)}`;
                    expect(runs(project, theirs)).toBe(runs(project, title));
                    expect(runs(quarantine, theirs)).toBe(false);
                }
            }
        );
    }

    it('runs only the tests its engine runs', () => {
        const webkit = projects.find(({ name }) => name === 'webkit');
        const quarantine = projects.find(({ name }) => name === 'webkit-quarantine');
        const outside = 'webkit site/e2e/tokens.spec.ts a test';
        const inside = 'webkit design-kit/e2e/focus.spec.tsx a test';
        expect(runs(webkit, outside)).toBe(false);
        expect(runs(quarantine, `${outside} @quarantine-webkit`)).toBe(false);
        expect(runs(webkit, inside)).toBe(true);
        expect(runs(quarantine, `${inside} @quarantine-webkit`)).toBe(true);
    });
});
