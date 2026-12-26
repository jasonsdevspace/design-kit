import { readFileSync } from 'node:fs';

/*
 * The code the documents show, read from their own text, so a test runs or compiles what a reader
 * copies rather than a copy of it.
 */

const textOf = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

const REFERENCE = textOf('../REFERENCE.md');

/** A fenced block of a document. */
export interface Fence {
    /** The document, from the root of the repository. */
    readonly document: string;
    /** The document's line the code starts on. */
    readonly line: number;
    readonly language: string;
    readonly code: string;
}

/** Each fenced block of a document's text, in order. */
export const fencesIn = (document: string, text: string): Fence[] =>
    [...text.matchAll(/^```(.*)\n([\s\S]*?)^```/gm)].map(
        ({ index, 1: language = '', 2: code = '' }) => ({
            document,
            line: text.slice(0, index).split('\n').length + 1,
            language,
            code,
        })
    );

/** Each fenced block of the reference and of the two READMEs. */
export const FENCES: readonly Fence[] = [
    ...fencesIn('packages/design-kit/REFERENCE.md', REFERENCE),
    ...fencesIn('packages/design-kit/README.md', textOf('../README.md')),
    ...fencesIn('README.md', textOf('../../../README.md')),
];

/** Each block of TSX in the reference. */
const REACT = fencesIn('', REFERENCE).flatMap(({ language, code }) =>
    language === 'tsx' ? [code] : []
);

/** The one block of React in the reference that exports a component of this name. */
export const reactExporting = (component: string): string => {
    const found = REACT.filter((code) => code.includes(`export const ${component} = `));
    const [only] = found;
    if (only === undefined || found.length > 1)
        throw new Error(`the reference exports ${component} in ${String(found.length)} blocks`);
    return only;
};

/** A marked example's markup and the plain JavaScript that follows it in the same section. */
export const plainOf = (example: string): { readonly html: string; readonly js: string } => {
    const after = REFERENCE.split(`<!-- example: ${example} -->`)[1]?.split(/^#{2,6} /m)[0] ?? '';
    const [html = '', js = ''] = ['html', 'js'].map(
        (language) =>
            new RegExp(`^\`\`\`${language}\\n([\\s\\S]*?)^\`\`\``, 'm').exec(after)?.[1] ?? ''
    );
    if (html === '' || js === '') throw new Error(`${example} shows no markup or no JavaScript`);
    return { html, js };
};
