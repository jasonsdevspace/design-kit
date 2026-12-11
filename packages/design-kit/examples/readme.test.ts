import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { EXAMPLES } from './examples.js';
import { htmlOf, markedIn, writtenReadme } from './readme.js';

const README = new URL('../README.md', import.meta.url);
const REFERENCE = new URL('../REFERENCE.md', import.meta.url);
const { version } = JSON.parse(
    readFileSync(new URL('../package.json', import.meta.url), 'utf8')
) as { version: string };

describe('the reference', () => {
    it('writes each block of markup from its example, so `npm run examples` brings it up to date', async () => {
        const readme = readFileSync(REFERENCE, 'utf8');
        await expect(await writtenReadme(readme)).toMatchFileSnapshot(fileURLToPath(REFERENCE));
    });

    it('marks a block for every example, each once, so none is left out or skipped', () => {
        const readme = readFileSync(REFERENCE, 'utf8');
        const marked = markedIn(readme);
        expect([...new Set(marked)]).toEqual(marked);
        expect(new Set(marked)).toEqual(new Set(Object.keys(EXAMPLES)));
        // A marker with no block right after it would be passed over, so each has one.
        expect(marked).toHaveLength(readme.split('<!-- example: ').length - 1);
    });

    it('closes an empty block at its own fence, and keeps the words after it', async () => {
        const readme =
            '<!-- example: panelRaised -->\n\n```html\n```\n\nWords after.\n\n```tsx\nx\n```\n';
        const written = await writtenReadme(readme);
        // A raised panel names the one thing to pick up again, so its title is a heading at the
        // screen's next level.
        expect(written).toContain('<h2 class="dk-panel-title">');
        expect(written).toContain('\n```\n\nWords after.\n\n```tsx\nx\n```\n');
    });

    it('reads and keeps the line endings of a checkout that ends lines with a carriage return', async () => {
        const readme = '<!-- example: panel -->\r\n\r\n```html\r\n<p></p>\r\n```\r\n';
        const written = await writtenReadme(readme);
        // A panel in an explainer's section starts a part of it, under the section's h2.
        expect(written).toContain('<h3 class="dk-panel-title">');
        expect(written.replaceAll('\r\n', '')).not.toContain('\n');
    });

    it('writes a space that does not break as `&nbsp;`, so a page written by hand sees it', async () => {
        const footer = await htmlOf('footer');
        // A dot between two of the footer's links is held to the link before it by the space.
        expect(footer).toContain('<span aria-hidden="true">&nbsp;· </span>');
        expect(footer).not.toContain('\u00a0');
    });

    it('refuses a marker that names no example', async () => {
        await expect(
            writtenReadme('<!-- example: nothing -->\n\n```html\n<p></p>\n```')
        ).rejects.toThrow('nothing');
    });
});

/*
 * The package README is the package's page on npm, which shows no other file of the repository. It
 * links the reference and the accessibility notes at the tag of the release it ships with, so a
 * reader on npm reads the reference that version was written to, and a release that moves the
 * version moves every one of those links with it.
 */
describe('the package README', () => {
    const readme = readFileSync(README, 'utf8');
    /** Every link target in the README, outside its code blocks. */
    const targets = [
        ...readme
            .replaceAll(/^```[\s\S]*?^```/gm, '')
            .matchAll(/\]\(<?([^)\s>]+)>?(?:\s[^)]*)?\)/g),
    ].map(([, target = '']) => target);

    it('makes only links a reader on npm can follow, since npm shows no other file of the repository', () => {
        expect(targets.filter((target) => !/^(?:https:\/\/|#)/.test(target))).toEqual([]);
    });

    it("links every tagged page, and the reference always, at the tag of the package's own version", () => {
        const tags = [...readme.matchAll(/\/blob\/design-kit-v([^/]+)\//g)].map(([, tag]) => tag);
        expect(tags.length).toBeGreaterThan(0);
        expect(tags.filter((tag) => tag !== version)).toEqual([]);
        const reference = targets.filter((target) => target.includes('REFERENCE.md'));
        expect(reference.length).toBeGreaterThan(0);
        const pinned = `https://github.com/jasonsdevspace/design-kit/blob/design-kit-v${version}/packages/design-kit/REFERENCE.md`;
        expect(reference.filter((target) => target.split('#')[0] !== pinned)).toEqual([]);
    });
});
