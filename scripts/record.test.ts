import { existsSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { packageRecord, pagesRecord, recorded, recordedTable } from './record.mjs';

/*
 * The records of what the package weighs and how the site's pages score: each says when, at which
 * commit, on which machine and Node it ran, beside the raw results, and the README links each.
 */

const RECORDED = {
    date: '2026-11-09',
    commit: 'abc1234',
    machine: 'Apple M2 Max, 12 cores',
    node: 'v24.22.2',
};

describe('a record', () => {
    it('names when and where it ran', () => {
        const now = recorded();
        // The local date the run was made, not the date in UTC.
        expect(now.date).toBe(new Date().toLocaleDateString('en-CA'));
        expect(now.commit).toMatch(/^[0-9a-f]{7,}$|^unknown$/);
        expect(now.machine).toMatch(/, \d+ cores$/);
        expect(now.node).toBe(process.version);
        expect(recordedTable(RECORDED)).toContain(
            '| 2026-11-09 | `abc1234` | Apple M2 Max, 12 cores | v24.22.2 |'
        );
    });

    it('records the sheets a page loads, then the modules a build imports, then the rest', () => {
        const { markdown, json } = packageRecord(
            {
                name: '@jasonsdevspace/design-kit',
                version: '0.1.0-next.6',
                size: 40960,
                sheets: 1024,
                files: [
                    { path: 'CHANGELOG.md', size: 9000, gzip: 3000 },
                    { path: 'dist/react.js', size: 10240, gzip: 3072 },
                    { path: 'dist/tokens.css', size: 6144, gzip: 2048 },
                    { path: 'dist/vite.js', size: 3072, gzip: 1024 },
                ],
            },
            RECORDED
        );
        expect(markdown).toContain('npm run bench:package');
        expect(markdown).toContain('[package-size.json](package-size.json)');
        expect(markdown).toContain('`@jasonsdevspace/design-kit@0.1.0-next.6`');
        expect(markdown).toContain('40.0 KB');
        expect(markdown).toContain('| dist/tokens.css | 6.0 KB | 2.0 KB |\n');
        expect(markdown).not.toContain('Without comments');
        expect(markdown).toContain('| dist/react.js | 10.0 KB | 3.0 KB |\n');
        expect(markdown).toContain('The sheets a page loads come to 1.0 KB gzipped together.');
        const at = (text: string) => markdown.indexOf(text);
        expect(at('The sheets a page loads')).toBeLessThan(at('dist/tokens.css'));
        expect(at('dist/tokens.css')).toBeLessThan(at('The modules a page'));
        expect(at('The modules a page')).toBeLessThan(at('dist/vite.js'));
        expect(at('dist/vite.js')).toBeLessThan(at('Every other file'));
        expect(at('Every other file')).toBeLessThan(at('CHANGELOG.md'));
        // Each table ends before the sentence after it, as Markdown needs.
        expect(markdown).not.toMatch(/\|\n[A-Z]/);
        expect(JSON.parse(json)).toMatchObject({ recorded: RECORDED, size: 40960 });
    });

    it("records each page's scores, paint, shift and downloads, reproduced by the audit", () => {
        const { markdown, json } = pagesRecord(
            [
                {
                    path: '/design-kit/',
                    accessibility: 100,
                    performance: 99,
                    paint: 912.4,
                    shift: 0.0012,
                    bytes: 81920,
                    requests: 7,
                },
            ],
            RECORDED,
            { lighthouse: '13.5.0', chrome: '141', kit: '0.1.0' }
        );
        expect(markdown).toContain('npm run bench:pages');
        expect(markdown).toContain('npm run lighthouse');
        expect(markdown).toContain('[site-pages.json](site-pages.json)');
        expect(markdown).toContain('| /design-kit/ | 100 | 99 | 912 ms | 0.001 | 80.0 KB | 7 |');
        expect(markdown).toContain(
            "It runs the audits `npm run lighthouse` runs, but traces every page five times, and writes the record only when every page's medians pass."
        );
        expect(markdown).toContain(
            'Measured with Lighthouse 13.5.0 in Chrome 141, the site drawing from version 0.1.0 of design-kit.'
        );
        expect(markdown).toContain(
            "CI holds every page to accessibility of a hundred, performance of at least ninety, a largest paint within 2,500 ms and layout shift within 0.1. Each page's accessibility is audited once and its performance traced five times. Its performance, largest paint and layout shift here are the medians of the five, each figure taken on its own, so one slow trace does not decide and a row's figures can come from different traces. CI's audit takes one trace of a page, and two more where the first misses a performance gate, and judges it on the middle of the three. The local server gzips"
        );
        expect(JSON.parse(json)).toMatchObject({
            recorded: RECORDED,
            tools: { lighthouse: '13.5.0', chrome: '141', kit: '0.1.0' },
            traces: 5,
            pages: [{ path: '/design-kit/', performance: 99 }],
        });
    });
});

describe('a record that follows another', () => {
    it('says what changed since the record before', () => {
        const packaged = packageRecord(
            {
                name: '@jasonsdevspace/design-kit',
                version: '0.6.0',
                size: 54272,
                sheets: 9216,
                files: [{ path: 'dist/components.css', size: 6144, gzip: 2048 }],
                since: {
                    date: '2026-11-12',
                    commit: '7048d11',
                    machine: RECORDED.machine,
                    version: '0.5.0',
                    size: 52828,
                    sheets: 7987,
                },
            },
            RECORDED
        );
        expect(packaged.markdown).toContain(
            'packed. The sheets a page loads come to 9.0 KB gzipped together. Since the record of version 0.5.0 on 2026-11-12 at `7048d11`, it packs 53.0 KB where it packed 51.6 KB, and the sheets together came to 7.8 KB.'
        );
        expect(JSON.parse(packaged.json)).toHaveProperty('since.version', '0.5.0');
        const paged = pagesRecord(
            [
                {
                    path: '/design-kit/',
                    accessibility: 100,
                    performance: 99,
                    paint: 900,
                    shift: 0,
                    bytes: 20480,
                    requests: 4,
                },
            ],
            RECORDED,
            { lighthouse: '13.0.0', chrome: '140', kit: '0.6.0' },
            {
                date: '2026-11-12',
                commit: '7048d11',
                machine: RECORDED.machine,
                lighthouse: '13.0.0',
                kit: '0.5.0',
                bytes: 18432,
            }
        );
        expect(paged.markdown).toContain(
            'Since the record on 2026-11-12 at `7048d11`, when the site drew from version 0.5.0 of design-kit, the pages download 20.0 KB together where they downloaded 18.0 KB.'
        );
        expect(JSON.parse(paged.json)).toHaveProperty('since.bytes', 18432);
    });
});

describe('a record taken elsewhere than the one before', () => {
    const PAGE = {
        path: '/design-kit/',
        accessibility: 100,
        performance: 100,
        paint: 903,
        shift: 0,
        bytes: 20480,
        requests: 4,
    };
    const BEFORE = { date: '2026-12-28', commit: '3a1a0937', kit: '0.9.24', bytes: 18432 };
    const TOOLS = { lighthouse: '13.8.0', chrome: '159', kit: '0.9.25' };

    it.each([
        ['machine', 'Intel Core i7, 8 cores', '13.8.0', ', taken on Intel Core i7, 8 cores,'],
        ['Lighthouse', RECORDED.machine, '13.0.0', ', taken with Lighthouse 13.0.0,'],
        [
            'machine and Lighthouse',
            'Intel Core i7, 8 cores',
            '13.0.0',
            ', taken with Lighthouse 13.0.0 on Intel Core i7, 8 cores,',
        ],
    ])(
        'names the earlier %s in its since sentence where it differs',
        (_, machine, lighthouse, named) => {
            const { markdown } = pagesRecord([PAGE], RECORDED, TOOLS, {
                ...BEFORE,
                machine,
                lighthouse,
            });
            expect(markdown).toContain(
                `Since the record on 2026-12-28 at \`3a1a0937\`${named} when the site drew from version 0.9.24 of design-kit, the pages download`
            );
        }
    );

    it('says nothing more where the machine and Lighthouse match', () => {
        const { markdown } = pagesRecord([PAGE], RECORDED, TOOLS, {
            ...BEFORE,
            machine: RECORDED.machine,
            lighthouse: '13.8.0',
        });
        expect(markdown).toContain('Since the record on 2026-12-28 at `3a1a0937`, when the site');
        expect(markdown).not.toContain(', taken');
    });

    it('writes nothing for a figure the record before does not hold', () => {
        const { markdown } = pagesRecord([PAGE], RECORDED, TOOLS, {
            ...BEFORE,
            machine: 'Intel Core i7, 8 cores',
        });
        expect(markdown).toContain(
            'Since the record on 2026-12-28 at `3a1a0937`, taken on Intel Core i7, 8 cores, when the site'
        );
        expect(markdown).not.toContain('undefined');
    });

    it('names the earlier machine in the package record where it differs, and only there', () => {
        const packed = (machine: string) =>
            packageRecord(
                {
                    name: '@jasonsdevspace/design-kit',
                    version: '0.9.25',
                    size: 54272,
                    sheets: 9216,
                    files: [],
                    since: {
                        date: '2026-12-28',
                        commit: '3b9b6571',
                        machine,
                        version: '0.9.24',
                        size: 52828,
                        sheets: 7987,
                    },
                },
                RECORDED
            ).markdown;
        expect(packed('Intel Core i7, 8 cores')).toContain(
            'Since the record of version 0.9.24 on 2026-12-28 at `3b9b6571`, taken on Intel Core i7, 8 cores, it packs'
        );
        expect(packed(RECORDED.machine)).toContain(
            'Since the record of version 0.9.24 on 2026-12-28 at `3b9b6571`, it packs'
        );
    });

    it('calls design-kit by its name in every sentence it writes', () => {
        const pages = pagesRecord([PAGE], RECORDED, TOOLS, {
            ...BEFORE,
            machine: 'Intel Core i7, 8 cores',
            lighthouse: '13.0.0',
        }).markdown;
        const packed = packageRecord(
            {
                name: '@jasonsdevspace/design-kit',
                version: '0.9.25',
                size: 54272,
                files: [],
            },
            RECORDED
        ).markdown;
        for (const markdown of [pages, packed]) {
            expect(markdown).not.toMatch(/\bthe kit\b/i);
            expect(markdown).toContain('design-kit');
        }
    });
});

describe('the records in the repository', () => {
    const at = (path: string) => new URL(`../${path}`, import.meta.url);

    it.each(['package-size', 'site-pages'])(
        'keeps %s beside its raw results, recorded and dated',
        (name) => {
            expect(existsSync(at(`docs/benchmarks/${name}.json`))).toBe(true);
            const markdown = readFileSync(at(`docs/benchmarks/${name}.md`), 'utf8');
            expect(markdown).toContain(`(${name}.json)`);
            const raw = JSON.parse(readFileSync(at(`docs/benchmarks/${name}.json`), 'utf8')) as {
                recorded: Record<string, string>;
            };
            expect(Object.keys(raw.recorded).sort()).toEqual(['commit', 'date', 'machine', 'node']);
            expect(markdown).toContain(`\`${raw.recorded['commit'] ?? ''}\``);
        }
    );

    it('links each record from the README', () => {
        const readme = readFileSync(at('README.md'), 'utf8');
        expect(readme).toContain('(docs/benchmarks/package-size.md)');
        expect(readme).toContain('(docs/benchmarks/site-pages.md)');
    });
});
