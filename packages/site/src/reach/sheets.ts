/*
 * The places a sheet names a file: each `@import`, each `url()` and `src()`, and each string of an
 * `image-set()`. A sheet is read by its tokens, so a comment or a string holds nothing, and what
 * the reader cannot be sure of, an escape where a name or a path is, or an `@import` of a form it
 * does not know, is a problem rather than a guess.
 */

/** A path a sheet names, where it is written, and whether it is another sheet. */
export interface SheetRef {
    readonly spec: string;
    readonly at: readonly [number, number];
    readonly sheet: boolean;
}

export interface SheetRead {
    readonly refs: readonly SheetRef[];
    readonly problems: readonly { readonly at: string; readonly why: string }[];
}

/** A string at an index, its text and where it ends, or nothing where it holds an escape. */
const stringAt = (css: string, index: number): { text: string; end: number } | undefined => {
    const quote = css[index];
    const end = css.indexOf(quote ?? '', index + 1);
    if (end === -1) return undefined;
    const text = css.slice(index + 1, end);
    return /[\\\n]/.test(text) ? undefined : { text, end: end + 1 };
};

/** The index past the spaces and comments from an index. */
const pastSpace = (css: string, index: number): number => {
    let at = index;
    for (;;) {
        if (/\s/.test(css[at] ?? '')) at += 1;
        else if (css.startsWith('/*', at)) {
            const end = css.indexOf('*/', at + 2);
            at = end === -1 ? css.length : end + 2;
        } else return at;
    }
};

const isQuote = (char: string | undefined): boolean => char === '"' || char === "'";

/** The URL of a `url(` whose name ends before an index, and where the function ends. */
const urlAt = (
    css: string,
    index: number
): { spec: string; at: [number, number]; end: number } | undefined => {
    const start = pastSpace(css, index + 1);
    if (isQuote(css[start])) {
        const string = stringAt(css, start);
        if (string === undefined) return undefined;
        const close = pastSpace(css, string.end);
        return css[close] === ')'
            ? { spec: string.text, at: [start, string.end], end: close + 1 }
            : undefined;
    }
    const close = css.indexOf(')', start);
    if (close === -1) return undefined;
    const spec = css.slice(start, close).trim();
    return /["'(\\\s]/.test(spec) ? undefined : { spec, at: [start, close], end: close + 1 };
};

/** The strings of an `image-set(` whose name ends before an index, and where it ends. */
const imageSetAt = (css: string, index: number): { refs: SheetRef[]; end: number } | undefined => {
    const refs: SheetRef[] = [];
    let depth = 1;
    let at = index + 1;
    while (at < css.length && depth > 0) {
        const char = css[at];
        if (isQuote(char)) {
            const string = stringAt(css, at);
            if (string === undefined) return undefined;
            refs.push({ spec: string.text, at: [at, string.end], sheet: false });
            at = string.end;
            continue;
        }
        if (char === '(') depth += 1;
        if (char === ')') depth -= 1;
        at += 1;
    }
    return depth === 0 ? { refs, end: at } : undefined;
};

/** What an `@import` names, from just past the keyword, and where it ends. */
const importAt = (css: string, index: number): { ref: SheetRef; end: number } | undefined => {
    const start = pastSpace(css, index);
    if (isQuote(css[start])) {
        const string = stringAt(css, start);
        return string === undefined
            ? undefined
            : { ref: { spec: string.text, at: [start, string.end], sheet: true }, end: string.end };
    }
    if (!/^url\(/i.test(css.slice(start))) return undefined;
    const url = urlAt(css, start + 3);
    return url === undefined
        ? undefined
        : { ref: { spec: url.spec, at: url.at, sheet: true }, end: url.end };
};

/** One step of the reader at an index: the refs it found there and where it goes on. */
type Step = { refs: SheetRef[]; end: number } | { why: string };

const atRuleStep = (css: string, index: number): Step => {
    const name = /^@(?:[\w-]|\\.)*/.exec(css.slice(index))?.[0] ?? '@';
    if (name.includes('\\')) return { why: 'an at-rule the walk cannot read' };
    if (name.toLowerCase() !== '@import') return { refs: [], end: index + name.length };
    const found = importAt(css, index + name.length);
    return found === undefined
        ? { why: 'an @import the walk cannot read' }
        : { refs: [found.ref], end: found.end };
};

const nameStep = (css: string, index: number): Step => {
    const name = /^(?:[\w-]|\\.)+/.exec(css.slice(index))?.[0] ?? css[index] ?? '';
    const end = index + name.length;
    if (css[end] !== '(') return { refs: [], end };
    if (name.includes('\\')) return { why: 'a function the walk cannot read' };
    const lower = name.toLowerCase();
    if (lower === 'url' || lower === 'src') {
        const url = urlAt(css, end);
        return url === undefined
            ? { why: 'a url() the walk cannot read' }
            : { refs: [{ spec: url.spec, at: url.at, sheet: false }], end: url.end };
    }
    if (!lower.endsWith('image-set')) return { refs: [], end };
    return imageSetAt(css, end) ?? { why: 'an image-set() the walk cannot read' };
};

const step = (css: string, index: number): Step => {
    const char = css[index] ?? '';
    if (css.startsWith('/*', index)) {
        const end = css.indexOf('*/', index + 2);
        return { refs: [], end: end === -1 ? css.length : end + 2 };
    }
    if (isQuote(char)) {
        const string = stringAt(css, index);
        return string === undefined
            ? { why: 'a string the walk cannot read' }
            : { refs: [], end: string.end };
    }
    if (char === '@') return atRuleStep(css, index);
    if (/[\w\\-]/.test(char)) return nameStep(css, index);
    return { refs: [], end: index + 1 };
};

/** Every path a sheet names, or the first place the reader cannot be sure of. */
export const readSheet = (css: string): SheetRead => {
    const refs: SheetRef[] = [];
    for (let index = 0; index < css.length;) {
        const next = step(css, index);
        if ('why' in next)
            return { refs, problems: [{ at: css.slice(index, index + 80), why: next.why }] };
        refs.push(...next.refs);
        index = next.end;
    }
    return { refs, problems: [] };
};
