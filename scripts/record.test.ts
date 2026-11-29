import { existsSync, readFileSync } from 'node:fs';

import { format } from 'prettier';
import { describe, expect, it } from 'vitest';

import { packageRecord, pagesRecord, recorded, recordedTable, sinceOf } from './record.mjs';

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

    it('records the sheets a page loads, without comments too, then the modules a build imports, then the rest', () => {
        const { markdown, json } = packageRecord(
            {
                name: '@jasonsdevspace/design-kit',
                version: '0.1.0-next.6',
                size: 40960,
                files: [
                    { path: 'CHANGELOG.md', size: 9000, gzip: 3000 },
                    { path: 'dist/react.js', size: 10240, gzip: 3072 },
                    { path: 'dist/tokens.css', size: 6144, gzip: 2048, stripped: 1024 },
                    { path: 'dist/vite.js', size: 3072, gzip: 1024 },
                ],
            },
            RECORDED
        );
        expect(markdown).toContain('npm run bench:package');
        expect(markdown).toContain('[package-size.json](package-size.json)');
        expect(markdown).toContain('`@jasonsdevspace/design-kit@0.1.0-next.6`');
        expect(markdown).toContain('40.0 KB');
        // A sheet's row ends with its size without comments, which the sheets' budget holds.
        expect(markdown).toContain('| File | Raw | Gzipped | Without comments |');
        expect(markdown).toContain('| dist/tokens.css | 6.0 KB | 2.0 KB | 1.0 KB |');
        expect(markdown).toContain('| dist/react.js | 10.0 KB | 3.0 KB |\n');
        expect(markdown).toContain('without its comments and blank lines');
        // A record taken before the sheets were measured without comments keeps its three columns.
        const earlier = packageRecord(
            {
                name: '@jasonsdevspace/design-kit',
                version: '0.1.0',
                size: 40960,
                files: [{ path: 'dist/tokens.css', size: 6144, gzip: 2048 }],
            },
            RECORDED
        ).markdown;
        expect(earlier).toContain('| File | Raw | Gzipped |\n');
        expect(earlier).not.toContain('Without comments');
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
        expect(markdown).toContain('only when every page passes');
        expect(markdown).toContain(
            'Measured with Lighthouse 13.5.0 in Chrome 141, the site drawing from version 0.1.0 of the kit.'
        );
        expect(JSON.parse(json)).toMatchObject({
            recorded: RECORDED,
            tools: { lighthouse: '13.5.0', chrome: '141', kit: '0.1.0' },
            pages: [{ path: '/design-kit/', performance: 99 }],
        });
    });
});

describe('a package record that measures its parts', () => {
    it('names the costliest piece and function, and tables each, after the files', () => {
        const { markdown } = packageRecord(
            {
                name: '@jasonsdevspace/design-kit',
                version: '0.6.0',
                size: 40960,
                files: [{ path: 'dist/tokens.css', size: 6144, gzip: 2048, stripped: 1024 }],
                pieces: [
                    { piece: 'button', rules: 30, gzip: 600 },
                    { piece: 'app frame', rules: 20, gzip: 500 },
                    { piece: 'theme switch', rules: 10, gzip: 400 },
                    { piece: 'panel', rules: 2, gzip: 40 },
                ],
                functions: [
                    { name: 'attachToast', alone: 1600, added: 1000 },
                    { name: 'attachStepper', alone: 1400, added: 990 },
                    { name: 'chooseTheme', alone: 800, added: 4 },
                ],
            },
            RECORDED
        );
        expect(markdown).toContain('The costliest are button, app frame and theme switch.');
        expect(markdown).toContain('| Piece | Rules | Costs |');
        expect(markdown).toContain('| panel | 2 | 40 B |');
        expect(markdown).toContain('The costliest added are `attachToast` and `attachStepper`.');
        expect(markdown).toContain('| `chooseTheme` | 800 B | 4 B |');
    });

    it('says the functions were measured minified only where the record measured them so', () => {
        const parts = {
            name: '@jasonsdevspace/design-kit',
            version: '0.9.6',
            size: 40960,
            files: [],
            pieces: [{ piece: 'button', rules: 30, gzip: 600 }],
            functions: [{ name: 'attachToast', alone: 1600, added: 1000 }],
        };
        const minified = packageRecord({ ...parts, minified: true }, RECORDED).markdown;
        expect(minified).toContain(
            "as its bundler sends them minified, as a site's production build minifies them, and gzipped:"
        );
        expect(minified).not.toContain('without comments and gzipped:');
        // A record taken before the functions were measured minified says how it measured them.
        const earlier = packageRecord(parts, RECORDED).markdown;
        expect(earlier).toContain('as its bundler takes them without comments and gzipped:');
        expect(earlier).not.toContain('minified, as');
    });
});

describe('a record that follows another', () => {
    it('compares the sheets with the record before only where it gave them together', () => {
        const before = {
            name: '@jasonsdevspace/design-kit',
            version: '0.7.0',
            size: 64102,
            files: [{ path: 'dist/components.css', size: 6144, gzip: 2048, stripped: 9216 }],
            recorded: { date: '2026-11-13', commit: '0ea7947', machine: 'x', node: 'v24' },
        };
        expect(sinceOf(before)).toEqual({
            date: '2026-11-13',
            commit: '0ea7947',
            version: '0.7.0',
            size: 64102,
            sheets: 0,
        });
        expect(sinceOf({ ...before, sheets: 10221 }).sheets).toBe(10221);
    });

    it('says what changed since the record before', () => {
        const packaged = packageRecord(
            {
                name: '@jasonsdevspace/design-kit',
                version: '0.6.0',
                size: 54272,
                sheets: 9216,
                files: [{ path: 'dist/components.css', size: 6144, gzip: 2048, stripped: 9999 }],
                since: {
                    date: '2026-11-12',
                    commit: '7048d11',
                    version: '0.5.0',
                    size: 52828,
                    sheets: 7987,
                },
            },
            RECORDED
        );
        expect(packaged.markdown).toContain(
            'packed. The sheets a page loads come to 9.0 KB gzipped together without their comments, the figure their budget holds. Since the record of version 0.5.0 on 2026-11-12 at `7048d11`, it packs 53.0 KB where it packed 51.6 KB, and the sheets together came to 7.8 KB.'
        );
        expect(JSON.parse(packaged.json)).toHaveProperty('since.version', '0.5.0');
        // A record taken before the sheets were measured without comments gives no figure for them.
        const earlier = packageRecord(
            {
                name: '@jasonsdevspace/design-kit',
                version: '0.6.0',
                size: 54272,
                files: [{ path: 'dist/components.css', size: 6144, gzip: 2048, stripped: 9216 }],
                since: {
                    date: '2026-10-01',
                    commit: 'abc1234',
                    version: '0.3.0',
                    size: 40960,
                    sheets: 0,
                },
            },
            RECORDED
        );
        expect(earlier.markdown).toContain('it packs 53.0 KB where it packed 40.0 KB.');
        // The record after one that summed its sheets gives them together, with nothing to compare.
        const next = packageRecord(
            {
                name: '@jasonsdevspace/design-kit',
                version: '0.8.0',
                size: 54272,
                sheets: 10240,
                files: [{ path: 'dist/components.css', size: 6144, gzip: 2048, stripped: 9216 }],
                since: sinceOf({
                    name: '@jasonsdevspace/design-kit',
                    version: '0.7.0',
                    size: 40960,
                    files: [],
                    recorded: { date: '2026-11-13', commit: '0ea7947', machine: 'x', node: 'v24' },
                }),
            },
            RECORDED
        );
        expect(next.markdown).toContain(
            'The sheets a page loads come to 10.0 KB gzipped together without their comments, the figure their budget holds.'
        );
        expect(next.markdown).not.toContain('sheets together came to');
        expect(earlier.markdown).not.toContain('where they came to');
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
            { date: '2026-11-12', commit: '7048d11', kit: '0.5.0', bytes: 18432 }
        );
        expect(paged.markdown).toContain(
            'Since the record on 2026-11-12 at `7048d11`, when the site drew from version 0.5.0 of the kit, the pages download 20.0 KB together where they downloaded 18.0 KB.'
        );
        expect(JSON.parse(paged.json)).toHaveProperty('since.bytes', 18432);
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

    it('keeps each page exactly as its raw results make it, so neither is edited alone', async () => {
        const read = (name: string) => readFileSync(at(`docs/benchmarks/${name}`), 'utf8');
        const made = async (markdown: string) =>
            format(markdown, { parser: 'markdown', filepath: 'record.md' });
        const packed = JSON.parse(read('package-size.json')) as Parameters<
            typeof packageRecord
        >[0] & {
            recorded: Parameters<typeof packageRecord>[1];
        };
        const { recorded: packedAt, ...packageOnly } = packed;
        expect(await made(packageRecord(packageOnly, packedAt).markdown)).toBe(
            await made(read('package-size.md'))
        );
        const pages = JSON.parse(read('site-pages.json')) as {
            recorded: Parameters<typeof pagesRecord>[1];
            tools: Parameters<typeof pagesRecord>[2];
            pages: Parameters<typeof pagesRecord>[0];
            since?: Parameters<typeof pagesRecord>[3];
        };
        expect(
            await made(pagesRecord(pages.pages, pages.recorded, pages.tools, pages.since).markdown)
        ).toBe(await made(read('site-pages.md')));
    });

    it('states the packed size the package record holds, so the README cannot keep an old one', () => {
        const { size } = JSON.parse(
            readFileSync(at('docs/benchmarks/package-size.json'), 'utf8')
        ) as { size: number };
        const stated = /(\d+) KB packed/.exec(readFileSync(at('README.md'), 'utf8'))?.[1];
        expect(stated).toBe(String(Math.round(size / 1024)));
    });

    it('links each record from the README', () => {
        const readme = readFileSync(at('README.md'), 'utf8');
        expect(readme).toContain('(docs/benchmarks/package-size.md)');
        expect(readme).toContain('(docs/benchmarks/site-pages.md)');
    });
});
