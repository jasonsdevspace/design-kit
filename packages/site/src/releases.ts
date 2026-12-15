import { readFileSync } from 'node:fs';

/*
 * The Releases pages: each version of the kit the changelog holds, from the version the site pins
 * down to the first one the release workflow staged, with the first sentence of its entry's opening
 * and a link to its release on GitHub, ten to a page. The build, the unit tests, the browser tests
 * and the Lighthouse audit all page through `releasePages`, so none of them counts the pages. The
 * audit runs this module in Node as it is written, so it imports none of the site's own and is
 * given the first page's address.
 */

/** The kit's changelog at the commit the site is built at, read as the explainer's links are. */
export const CHANGELOG = new URL('../../design-kit/CHANGELOG.md', import.meta.url);

/** The changelog's text. */
export const readChangelog = () => readFileSync(CHANGELOG, 'utf8');

/** How many versions a page lists. */
export const PER_PAGE = 10;

/**
 * The oldest version listed. The one before it was published by hand and has no release on GitHub,
 * as the changelog's own opening says, so every version listed links its release.
 */
export const OLDEST = '0.1.0-next.1';

/** One version: its number, the tag its release on GitHub is under and its opening's first sentence. */
export interface Release {
    readonly version: string;
    readonly tag: string;
    /** Plain words and code spans, each span between backticks as the changelog writes it. */
    readonly sentence: string;
}

/** One page of versions, by its number among them all. */
export interface ReleasePage {
    readonly number: number;
    readonly total: number;
    /** The address a visitor asks for, `/releases/` for the first and `/releases/N/` after it. */
    readonly path: string;
    /** The HTML file the build writes it to, relative to the site. */
    readonly file: string;
    /** Its h1, which names the page and the total where there is more than one. */
    readonly heading: string;
    /** Its title, the h1 and the site's name. */
    readonly title: string;
    readonly lead: string;
    readonly description: string;
    readonly releases: readonly Release[];
}

/**
 * The first sentence of a paragraph: up to the first full stop outside a code span that the
 * paragraph's end or a space follows, so a full stop in a version such as 0.9.13, in a code span or
 * not, ends nothing. A paragraph with no such full stop is a sentence whole.
 */
export const firstSentence = (paragraph: string): string => {
    let inCode = false;
    for (let index = 0; index < paragraph.length; index++) {
        const character = paragraph[index];
        if (character === '`') inCode = !inCode;
        else if (character === '.' && !inCode) {
            const next = paragraph[index + 1];
            if (next === undefined || /\s/.test(next)) return paragraph.slice(0, index + 1);
        }
    }
    return paragraph;
};

/**
 * Whether a paragraph holds plain words and code spans alone, as an entry's opening is written:
 * no other markdown, such as emphasis, a link or a list, outside its code spans, and every code
 * span closed.
 */
export const isPlain = (paragraph: string): boolean => {
    if ((paragraph.match(/`/g)?.length ?? 0) % 2 !== 0) return false;
    const words = paragraph.replaceAll(/`[^`]*`/g, '');
    return !/[*_[\]<>#\\|]/.test(words) && !/^\s*([-+]|\d+\.)\s/.test(words);
};

/** A version's heading in the changelog. */
const HEADING = /^## (\S+)\s*$/;

/**
 * Each version the changelog holds from `pin` down to the oldest listed, newest first, as its
 * headings order them. A heading above the pin, such as a release the changelog holds before the
 * site's pin moves, is left out, so no version is listed that npm and GitHub do not have yet. A pin
 * with no heading, or a version whose opening holds other markdown than code spans, fails by name.
 */
export const releasesIn = (changelog: string, pin: string): readonly Release[] => {
    const lines = changelog.split('\n');
    const entries = lines.flatMap((line, index) => {
        const version = HEADING.exec(line)?.[1];
        if (version === undefined) return [];
        const after = lines.slice(index + 1);
        const start = after.findIndex((each) => each.trim() !== '');
        const rest = start === -1 ? [] : after.slice(start);
        const end = rest.findIndex((each) => each.trim() === '');
        const opening = (end === -1 ? rest : rest.slice(0, end))
            .map((each) => each.trim())
            .join(' ');
        return [{ version, opening }];
    });
    const from = entries.findIndex(({ version }) => version === pin);
    if (from === -1) throw new Error(`the changelog has no heading for ${pin}, the pinned version`);
    const to = entries.findIndex(({ version }) => version === OLDEST);
    if (to === -1 || to < from) throw new Error(`the changelog has no heading for ${OLDEST}`);
    return entries.slice(from, to + 1).map(({ version, opening }) => {
        if (opening === '' || opening.startsWith('## ') || !isPlain(opening)) {
            throw new Error(`the opening of ${version} holds more than plain words and code`);
        }
        return { version, tag: `design-kit-v${version}`, sentence: firstSentence(opening) };
    });
};

/** A list in pages of `size`, every item on exactly one, in order, the last holding what is left. */
export const pagesOf = <Item>(items: readonly Item[], size = PER_PAGE): Item[][] =>
    Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
        items.slice(index * size, (index + 1) * size)
    );

/** A page's address by its number, under the first page's. */
export const pathOf = (first: string, number: number) =>
    number === 1 ? first : `${first}${String(number)}/`;

/** The HTML file a page is built to, by its number. */
export const fileOf = (number: number) =>
    number === 1 ? 'releases/index.html' : `releases/${String(number)}/index.html`;

/** The versions a page lists, as words: the one, or the newest to the oldest. */
const rangeOf = (releases: readonly Release[]) => {
    const newest = releases[0]?.version ?? '';
    const oldest = releases.at(-1)?.version ?? '';
    return newest === oldest ? `Version ${newest}` : `Versions ${newest} to ${oldest}`;
};

/**
 * The versions from the pin down, in pages, each with its address under the first page's, its
 * names and its words.
 */
export const releasePages = (
    changelog: string,
    pin: string,
    first: string
): readonly ReleasePage[] => {
    const pages = pagesOf(releasesIn(changelog, pin));
    const total = pages.length;
    return pages.map((releases, index) => {
        const number = index + 1;
        const heading =
            total === 1 ? 'Releases' : `Releases, page ${String(number)} of ${String(total)}`;
        const range = rangeOf(releases);
        return {
            number,
            total,
            path: pathOf(first, number),
            file: fileOf(number),
            heading,
            title: `${heading} · The design kit`,
            lead: `The first sentence of what changed in each version of the design kit, from its changelog, with a link to its full notes on GitHub. ${range}, newest first.`,
            description: `The first sentence of what changed in each version of the design kit, with a link to its full notes on GitHub. ${range}, newest first.`,
            releases,
        };
    });
};
