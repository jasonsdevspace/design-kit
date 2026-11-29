import { readFileSync, statSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

/*
 * Every npm script the contributing guide runs is one the repository has, every issue template the
 * guide, the security policy or the accessibility statement opens is there, and the statement sends
 * a reader who meets a barrier to the bug template.
 */

const GUIDE = '.github/CONTRIBUTING.md';
const STATEMENT = 'docs/ACCESSIBILITY.md';
const FILES = [GUIDE, '.github/SECURITY.md', STATEMENT];
const REPOSITORY = 'jasonsdevspace/design-kit';

const at = (path: string) => new URL(`../${path}`, import.meta.url);
const read = (path: string) => readFileSync(at(path), 'utf8');
const isFile = (path: string) => statSync(at(path), { throwIfNoEntry: false })?.isFile() === true;

/** Markdown with its fenced code blocks taken out, so an example is never read as a heading or link. */
const prose = (markdown: string) => markdown.replaceAll(/^(```|~~~)[\s\S]*?^\1/gm, '');

/** What a reader sees as prose, with inline code taken out too, so a link shown as code is not read. */
const linkable = (markdown: string) => prose(markdown).replaceAll(/`(?:[^`\n]|\n(?!\n))*`/g, '');

/** A template name as GitHub reads it, with any percent-encoding undone. */
const decoded = (text: string) => {
    try {
        return decodeURIComponent(text);
    } catch {
        return text;
    }
};

/** A link that opens a new issue here, with the template its `template` parameter names. */
const TEMPLATE = new RegExp(
    `github\\.com/${REPOSITORY}/issues/new\\?(?:[^)\\s#]*&)?template=([^&)\\s#]+)`,
    'g'
);

/** The issue templates a file's links open, outside its code. */
const templatesIn = (file: string) =>
    [...linkable(read(file)).matchAll(TEMPLATE)].map(([, template = '']) => decoded(template));

describe('the community files', () => {
    it('runs only npm scripts the repository has, however a line wraps them', () => {
        const scripts = Object.keys(
            (JSON.parse(read('package.json')) as { scripts: Record<string, string> }).scripts
        );
        const named = [...read(GUIDE).matchAll(/npm\s+run\s+([\w:-]+)/g)].map(
            ([, script]) => script ?? ''
        );
        expect(named.length).toBeGreaterThan(0);
        expect(named.filter((script) => !scripts.includes(script))).toEqual([]);
    });

    it.each(FILES)('opens only issue templates the repository has, from %s', (file) => {
        expect(
            templatesIn(file).filter(
                (template) =>
                    template === 'config.yml' || !isFile(`.github/ISSUE_TEMPLATE/${template}`)
            )
        ).toEqual([]);
    });

    it('sends a reader who meets a barrier to the bug template, from the accessibility statement', () => {
        expect(templatesIn(STATEMENT)).toContain('3-bug.md');
    });
});
