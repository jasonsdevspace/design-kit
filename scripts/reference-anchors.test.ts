import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

/*
 * The reference's contents list is held to its headings, so a heading added, renamed or moved is
 * listed where it stands.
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
