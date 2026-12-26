import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

/*
 * The reference's contents list is held to its headings, so a heading added, renamed or moved is
 * listed where it stands. The links into it from the source's comments, which an editor shows a
 * developer, are held to them too.
 */

const reference = readFileSync(
    new URL('../packages/design-kit/REFERENCE.md', import.meta.url),
    'utf8'
);

/** A page with its code blocks taken out, so a heading shown as code is not read. */
const withoutCode = (markdown: string): string => markdown.replaceAll(/^```[\s\S]*?^```/gm, '');

/** A heading's id as GitHub writes it: lower case, punctuation dropped, each space a hyphen. */
const slug = (heading: string): string =>
    heading
        .trim()
        .toLowerCase()
        .replaceAll(/[^\p{L}\p{M}\p{N}\s_-]/gu, '')
        .replaceAll(/\s/g, '-');

/** A heading of the reference: its level, its words and the id a link reaches it by. */
interface Heading {
    readonly level: number;
    readonly title: string;
    readonly id: string;
}

/** The headings of a page outside its code blocks, a repeated id numbered as GitHub numbers it. */
const headingsOf = (markdown: string): Heading[] => {
    const seen = new Map<string, number>();
    return [...withoutCode(markdown).matchAll(/^(#+) (.+)$/gm)].map(
        ([, hashes = '', title = '']) => {
            const id = slug(title);
            const count = seen.get(id) ?? 0;
            seen.set(id, count + 1);
            return { level: hashes.length, title, id: count === 0 ? id : `${id}-${String(count)}` };
        }
    );
};

/*
 * A link from one section to another is held to a heading too, since GitHub follows one that names
 * none by staying where the reader is, with nothing said.
 */
describe("the reference's links to its own sections", () => {
    /** Each link in a page to a section of the same page, by the id it names. */
    const linked = (markdown: string): string[] =>
        [...withoutCode(markdown).matchAll(/\]\(#([^\s)]*)\)/g)].map(([, id = '']) => id);

    /** The links in a page that lead to none of its headings. */
    const lost = (markdown: string): string[] => {
        const ids = new Set(headingsOf(markdown).map(({ id }) => id));
        return linked(markdown).filter((id) => !ids.has(id));
    };

    it('leads each to a heading the reference has', () => {
        // The links are there to read, so the check cannot pass on a page with none.
        expect(linked(reference)).toContain('a-stepper-in-a-row');
        expect(lost(reference)).toEqual([]);
    });

    it('finds a link to a heading that is not there, one wrapped over two lines among them', () => {
        const page = '## Rows\n\n[rows](#rows), [a\nrow](#row) and [none](#)\n';
        expect(lost(page)).toEqual(['row', '']);
    });
});

describe("the reference's contents", () => {
    /** The contents list, from the line after its heading to the next heading. */
    const listed = (markdown: string): string[] => {
        const start = markdown.indexOf('\n## Contents\n');
        const end = markdown.indexOf('\n#', start + 1);
        return start === -1
            ? []
            : (markdown.slice(start, end === -1 ? undefined : end).match(/^ *- .+$/gm) ?? []);
    };

    /** The list a page's headings make, each heading below the contents indented under its own. */
    const wanted = (markdown: string): string[] =>
        headingsOf(markdown)
            .filter(({ level, title }) => level > 1 && title !== 'Contents')
            .map(({ level, title, id }) => `${'    '.repeat(level - 2)}- [${title}](#${id})`);

    it('lists every heading under its own, in the order the page has them', () => {
        expect(listed(reference).length).toBeGreaterThan(0);
        expect(listed(reference)).toEqual(wanted(reference));
    });

    it('reads a repeated heading by the id GitHub numbers it with, and no heading inside a code block', () => {
        const page = '## Rows\n\n```md\n## Inside\n```\n\n### Rows\n\n## A `dk-row`, at last\n';
        expect(headingsOf(page).map(({ id }) => id)).toEqual([
            'rows',
            'rows-1',
            'a-dk-row-at-last',
        ]);
    });
});

describe("the source's links into the reference", () => {
    const folder = new URL('../packages/design-kit/src/', import.meta.url);
    const sources = readdirSync(folder)
        .filter((file) => /\.tsx?$/.test(file) && !/\.test\./.test(file))
        .map((file) => [file, readFileSync(new URL(file, folder), 'utf8')] as const);

    /** Each link in a source to a section of the reference, by the id it names. */
    const linked = (source: string): string[] =>
        [...source.matchAll(/\bREFERENCE\.md#([^\s)'"`]*)/g)].map(([, id = '']) => id);

    /** The links in a source that lead to no heading of a page. */
    const lost = (source: string, markdown: string): string[] => {
        const ids = new Set(headingsOf(markdown).map(({ id }) => id));
        return linked(source).filter((id) => !ids.has(id));
    };

    it('leads each to a heading the reference has', () => {
        // The links are there to read, so the check cannot pass on a source with none.
        expect(sources.flatMap(([, source]) => linked(source))).toContain('stepper');
        expect(
            sources.flatMap(([file, source]) =>
                lost(source, reference).map((id) => `${file} #${id}`)
            )
        ).toEqual([]);
    });

    it('finds a link to a heading that is not there, and one that names none', () => {
        const source =
            '/** @see REFERENCE.md#rows */\n/** @see REFERENCE.md#row */\n// REFERENCE.md#\n';
        expect(lost(source, '## Rows\n')).toEqual(['row', '']);
    });
});
