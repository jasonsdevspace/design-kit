import { readFileSync } from 'node:fs';

/*
 * The code the reference shows beside a marked example, read from its own text, so a test runs or
 * compiles what a reader copies rather than a copy of it.
 */

const REFERENCE = readFileSync(new URL('../REFERENCE.md', import.meta.url), 'utf8');

/** Each block of TSX in the reference. */
const REACT = [...REFERENCE.matchAll(/^```tsx\n([\s\S]*?)^```/gm)].map(([, code = '']) => code);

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
