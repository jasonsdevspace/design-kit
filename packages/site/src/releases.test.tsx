import kit from 'design-kit-release/package.json' with { type: 'json' };
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Releases } from './pages.js';
import {
    firstSentence,
    isPlain,
    OLDEST,
    pagesOf,
    PER_PAGE,
    readChangelog,
    releasePages,
    releasesIn,
} from './releases.js';
import { RELEASES } from './routes.js';

/*
 * The Releases pages, read from the kit's changelog. The browser tests open the pages the build
 * writes from these, and these hold how the changelog is read and paged.
 */

const CHANGELOG = readChangelog();

/** The changelog's version headings, in its order. */
const HEADINGS = [...CHANGELOG.matchAll(/^## (\S+)$/gm)].map((match) => match[1]);

/** A changelog of the versions given, newest first, each with an opening of its own. */
const changelogOf = (
    versions: readonly string[],
    opening = (version: string) => `${version} came out.`
) =>
    [
        '# Changelog',
        '',
        'What changed.',
        '',
        ...versions.flatMap((version) => [
            `## ${version}`,
            '',
            opening(version),
            '',
            '- **Sheets.** A rule.',
            '',
        ]),
    ].join('\n');

/** Versions 1.0.N, newest first, down to the oldest listed. */
const versions = (count: number) => [
    ...Array.from({ length: count - 1 }, (_, index) => `1.0.${String(count - 1 - index)}`),
    OLDEST,
];

describe("the kit's versions", () => {
    it('are the changelog’s headings from the pin down to the oldest listed, newest first', () => {
        const listed = releasesIn(CHANGELOG, kit.version);
        const from = HEADINGS.indexOf(kit.version);
        expect(from).toBeGreaterThanOrEqual(0);
        expect(listed.map(({ version }) => version)).toEqual(
            HEADINGS.slice(from, HEADINGS.indexOf(OLDEST) + 1)
        );
        expect(listed.at(-1)?.version).toBe(OLDEST);
        for (const { version, sentence } of listed) expect(sentence.trim(), version).not.toBe('');
    });

    it('leave out a heading above the pin and the first prerelease', () => {
        const changelog = changelogOf(['1.0.2', '1.0.1', OLDEST, '0.1.0-next.0']);
        expect(releasesIn(changelog, '1.0.1').map(({ version }) => version)).toEqual([
            '1.0.1',
            OLDEST,
        ]);
    });

    it('fail by the pin where the changelog has no heading for it', () => {
        expect(() => releasesIn(changelogOf(['1.0.1', OLDEST]), '1.0.2')).toThrow(/1\.0\.2/);
    });

    it('fail by name where an opening holds markdown other than code spans', () => {
        for (const opening of [
            'A **bold** change.',
            'A [link](https://example.test) change.',
            'An _emphasized_ change.',
            'A `span that never closes.',
            '- **Sheets.** A bullet with no opening before it.',
        ]) {
            const changelog = changelogOf(['1.0.1', OLDEST], (version) =>
                version === '1.0.1' ? opening : 'Fine.'
            );
            expect(() => releasesIn(changelog, '1.0.1'), opening).toThrow(/1\.0\.1/);
        }
    });

    it('link each to its release on GitHub by its tag', () => {
        for (const { version, tag } of releasesIn(CHANGELOG, kit.version))
            expect(tag).toBe(`design-kit-v${version}`);
    });
});

describe('the openings in the changelog', () => {
    it('hold plain words and code spans alone, as the changes folder’s README asks', () => {
        const openings = [...CHANGELOG.matchAll(/^## (\S+)\n\n((?:.+\n)+)/gm)].map(
            ([, version = '', opening = '']) => [version, opening.replaceAll('\n', ' ')] as const
        );
        expect(openings.map(([version]) => version)).toEqual(HEADINGS);
        for (const [version, opening] of openings) expect(isPlain(opening), version).toBe(true);
    });

    it('find markdown other than code spans', () => {
        expect(isPlain('Plain words with `code` and `more_code*`.')).toBe(true);
        for (const opening of ['*a*', '[a](b)', '_a_', '<b>', '# a', '`a', 'a \\ b', '1. a'])
            expect(isPlain(opening), opening).toBe(false);
    });
});

describe('the first sentence of an opening', () => {
    it('ends at a full stop the end or a space follows', () => {
        expect(firstSentence('One thing changed. Another did too.')).toBe('One thing changed.');
        expect(firstSentence('One thing changed.')).toBe('One thing changed.');
        expect(firstSentence('No full stop')).toBe('No full stop');
    });

    it('does not end at a full stop in a code span', () => {
        expect(firstSentence('The code of `0.9.14-rc.0. Still code`, so nothing. More.')).toBe(
            'The code of `0.9.14-rc.0. Still code`, so nothing.'
        );
    });

    it('does not end inside a version number, and ends at the full stop after one', () => {
        expect(firstSentence('Nothing is renamed since 0.9.13. The script is the same.')).toBe(
            'Nothing is renamed since 0.9.13.'
        );
        expect(firstSentence('Since 0.9.13 the sheet is smaller. More.')).toBe(
            'Since 0.9.13 the sheet is smaller.'
        );
    });
});

describe('the pages', () => {
    it('hold ten each, every item once in order, the last what is left', () => {
        const items = Array.from({ length: 23 }, (_, index) => index);
        const pages = pagesOf(items);
        expect(PER_PAGE).toBe(10);
        expect(pages.map((page) => page.length)).toEqual([10, 10, 3]);
        expect(pages.flat()).toEqual(items);
    });

    it('make no empty page at a multiple of ten, and a new page one past it', () => {
        expect(
            pagesOf(Array.from({ length: 20 }, (_, index) => index)).map((page) => page.length)
        ).toEqual([10, 10]);
        expect(
            pagesOf(Array.from({ length: 21 }, (_, index) => index)).map((page) => page.length)
        ).toEqual([10, 10, 1]);
    });

    it('are addressed and named by their number and the total', () => {
        const pages = releasePages(changelogOf(versions(21)), '1.0.20', RELEASES);
        expect(pages.map(({ path }) => path)).toEqual([
            '/releases/',
            '/releases/2/',
            '/releases/3/',
        ]);
        expect(pages.map(({ file }) => file)).toEqual([
            'releases/index.html',
            'releases/2/index.html',
            'releases/3/index.html',
        ]);
        expect(pages.map(({ heading }) => heading)).toEqual([
            'Releases, page 1 of 3',
            'Releases, page 2 of 3',
            'Releases, page 3 of 3',
        ]);
        expect(pages[1]?.title).toBe('Releases, page 2 of 3 · The design kit');
        expect(pages[0]?.lead).toContain('Versions 1.0.20 to 1.0.11, newest first.');
        expect(pages[0]?.description).toContain('Versions 1.0.20 to 1.0.11, newest first.');
        expect(pages[2]?.lead).toContain(`Version ${OLDEST}, newest first.`);
        expect(pages.flatMap(({ releases }) => releases.map(({ version }) => version))).toEqual(
            versions(21)
        );
    });

    it('are one page named Releases alone where ten or fewer versions are listed', () => {
        for (const count of [1, 10]) {
            const pages = releasePages(
                changelogOf(versions(count)),
                versions(count)[0] ?? '',
                RELEASES
            );
            expect(pages, String(count)).toHaveLength(1);
            expect(pages[0]?.heading).toBe('Releases');
            expect(pages[0]?.title).toBe('Releases · The design kit');
            expect(pages[0]?.total).toBe(1);
        }
    });

    it('list every version from the pin once across the real changelog', () => {
        const pages = releasePages(CHANGELOG, kit.version, RELEASES);
        expect(pages.flatMap(({ releases }) => releases)).toEqual(
            releasesIn(CHANGELOG, kit.version)
        );
        for (const page of pages) expect(page.total).toBe(pages.length);
    });
});

describe('a page of releases', () => {
    /** A page of releases drawn as the build draws it, from the changelog given. */
    const drawn = (changelog: string, pin: string, number: number) =>
        renderToStaticMarkup(
            <Releases
                build={{
                    version: kit.version,
                    tokens: '',
                    sheets: '',
                    ownPalette: '',
                    commit: 'main',
                    markup: {},
                    releases: releasePages(changelog, pin, RELEASES),
                }}
                number={number}
            />
        );

    /** The inside of the row of page numbers a page draws. */
    const rowOf = (markup: string) =>
        /<nav class="dk-page-numbers" aria-label="Release pages">(.*?)<\/nav>/.exec(markup)?.[1];

    it('draws a row of every page’s number, its own marked as the current page', () => {
        const markup = drawn(changelogOf(versions(21)), '1.0.20', 2);
        const row = rowOf(markup);
        expect(row).toBe(
            [
                '<a class="dk-button" href="/releases/" aria-label="Page 1">1</a>',
                '<a class="dk-button" href="/releases/2/" aria-label="Page 2" aria-current="page">2</a>',
                '<a class="dk-button" href="/releases/3/" aria-label="Page 3">3</a>',
            ].join('')
        );
    });

    it('draws the first, the last and the pages around its own, with words for each run left out', () => {
        const markup = drawn(changelogOf(versions(71)), '1.0.70', 4);
        expect(rowOf(markup)).toBe(
            [
                '<a class="dk-button" href="/releases/" aria-label="Page 1">1</a>',
                '<span class="dk-page-gap"><span class="dk-visually-hidden">Page 2 skipped</span></span>',
                '<a class="dk-button" href="/releases/3/" aria-label="Page 3">3</a>',
                '<a class="dk-button" href="/releases/4/" aria-label="Page 4" aria-current="page">4</a>',
                '<a class="dk-button" href="/releases/5/" aria-label="Page 5">5</a>',
                '<span class="dk-page-gap"><span class="dk-visually-hidden">Pages 6 to 7 skipped</span></span>',
                '<a class="dk-button" href="/releases/8/" aria-label="Page 8">8</a>',
            ].join('')
        );
    });

    it('draws no row and no count where the list fits on one page', () => {
        const markup = drawn(changelogOf(versions(10)), '1.0.9', 1);
        expect(markup).not.toContain('Release pages');
        expect(markup).toContain('<h1>Releases</h1>');
    });
});
