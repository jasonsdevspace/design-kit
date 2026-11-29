/*
 * The places a page names a file: each attribute that holds a URL, each style attribute, and the
 * scripts and sheets written in the page. Comments are blanked, so they hold nothing and every
 * offset stays where it is. What the reader cannot be sure of, a tag it cannot read, a character
 * reference it does not know, a base, an import map or a frame's own markup, is a problem rather
 * than a guess.
 */

/** A path a page names, where it is written, and whether the page runs it. */
export interface PageRef {
    readonly spec: string;
    readonly at: readonly [number, number];
    readonly tag: string;
    readonly runs: boolean;
}

/** A script or a sheet the page writes, or a style attribute, with where its text starts. */
export interface Inline {
    readonly kind: 'script' | 'sheet';
    readonly text: string;
    readonly offset: number;
}

export interface PageRead {
    readonly refs: readonly PageRef[];
    readonly inline: readonly Inline[];
    readonly problems: readonly { readonly at: string; readonly why: string }[];
}

const ENTITIES = new Map([
    ['amp', '&'],
    ['lt', '<'],
    ['gt', '>'],
    ['quot', '"'],
    ['apos', "'"],
]);

const REFERENCE = /&(#x[\da-f]+|#\d+|\w+);?/gi;

/** The character a reference names, or nothing where the walk does not know it. */
const characterOf = (name: string): string | undefined => {
    const code = /^#x/i.test(name)
        ? Number.parseInt(name.slice(2), 16)
        : name.startsWith('#')
          ? Number.parseInt(name.slice(1), 10)
          : undefined;
    if (code === undefined) return ENTITIES.get(name.toLowerCase());
    return code <= 0x10ffff ? String.fromCodePoint(code) : undefined;
};

/** An attribute's value with its character references read, or nothing where one is unknown. */
const decoded = (value: string): string | undefined => {
    const names = [...value.matchAll(REFERENCE)].map((match) => match[1] ?? '');
    if (names.some((name) => characterOf(name) === undefined)) return undefined;
    return value.replace(REFERENCE, (_, name: string) => characterOf(name) ?? '');
};

/** The attributes that name a file, each as one URL. */
const ONE_URL = new Set([
    'src',
    'href',
    'xlink:href',
    'poster',
    'data',
    'action',
    'formaction',
    'background',
    'manifest',
    'cite',
    'longdesc',
    'icon',
]);

/** The URLs an attribute holds, as the attribute lists them. */
const urlsOf = (name: string, value: string): string[] => {
    if (name === 'srcset' || name === 'imagesrcset')
        return value.split(',').map((each) => each.trim().split(/\s+/)[0] ?? '');
    if (name === 'ping' || name === 'archive') return value.split(/\s+/);
    return ONE_URL.has(name) ? [value] : [];
};

const TAG =
    /<([a-zA-Z][^\s/<>]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/y;
const ATTRIBUTE = /\s+([^\s"'<>/=]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'=<>`]+))?/gy;

interface Attribute {
    readonly name: string;
    readonly value: string | undefined;
    readonly at: readonly [number, number];
    readonly written: string;
}

/** Every attribute of a tag, in order, the same name twice kept twice, as a page may write it. */
const attributesOf = (list: string, offset: number): Attribute[] =>
    [...list.matchAll(ATTRIBUTE)].map((match) => ({
        name: (match[1] ?? '').toLowerCase(),
        value: decoded((match[2] ?? '').replace(/^["']|["']$/g, '')),
        at: [offset + match.index, offset + match.index + match[0].length],
        written: match[0],
    }));

/** A tag's first value of an attribute, lowercased, as the browser reads it. */
const firstOf = (attributes: readonly Attribute[], name: string): string =>
    (attributes.find((each) => each.name === name)?.value ?? '').toLowerCase();

/** The types of script the reader parses as a module. */
const SCRIPTS = new Set(['', 'module', 'text/javascript', 'application/javascript']);

interface Reader {
    readonly refs: PageRef[];
    readonly inline: Inline[];
    readonly problems: { at: string; why: string }[];
}

/** Reads a tag's attributes into the reader. */
const readAttributes = (reader: Reader, name: string, attributes: readonly Attribute[]) => {
    const rel = firstOf(attributes, 'rel').split(/\s+/);
    for (const attribute of attributes) {
        if (attribute.value === undefined) {
            reader.problems.push({
                at: attribute.written,
                why: 'a character reference in it the walk cannot read',
            });
            continue;
        }
        if (attribute.name === 'srcdoc')
            reader.problems.push({
                at: attribute.written,
                why: 'a frame whose markup the walk does not read',
            });
        if (attribute.name === 'style')
            reader.inline.push({ kind: 'sheet', text: attribute.value, offset: -1 });
        const runs =
            (name === 'script' && attribute.name === 'src') ||
            (name === 'link' && rel.includes('modulepreload'));
        for (const spec of urlsOf(attribute.name, attribute.value))
            reader.refs.push({ spec, at: attribute.at, tag: attribute.written, runs });
    }
    if (name === 'base' && attributes.some((each) => each.name === 'href'))
        reader.problems.push({ at: '<base>', why: 'a base the walk does not follow' });
};

/** Reads the text of a script or a style element into the reader, and where it ends. */
const readBody = (
    reader: Reader,
    text: string,
    tag: { name: string; type: string; end: number; written: string }
): number => {
    const close = text.toLowerCase().indexOf(`</${tag.name}`, tag.end);
    if (close === -1) {
        reader.problems.push({
            at: tag.written,
            why: `a ${tag.name} the walk cannot find the end of`,
        });
        return text.length;
    }
    const body = text.slice(tag.end, close);
    if (tag.name === 'style') reader.inline.push({ kind: 'sheet', text: body, offset: tag.end });
    else if (tag.type === 'importmap')
        reader.problems.push({ at: tag.written, why: 'an import map the walk does not follow' });
    else if (SCRIPTS.has(tag.type)) {
        if (body.trim() !== '') reader.inline.push({ kind: 'script', text: body, offset: tag.end });
    } else if (!tag.type.endsWith('json'))
        reader.problems.push({ at: tag.written, why: 'a script of a type the walk cannot read' });
    return close;
};

/** Every path a page names, the scripts and sheets it writes, and what the reader cannot read. */
export const readPage = (html: string): PageRead => {
    const reader: Reader = { refs: [], inline: [], problems: [] };
    const text = html.replace(/<!--[\s\S]*?-->/g, (comment) => ' '.repeat(comment.length));
    if (text.includes('<!--'))
        return {
            ...reader,
            problems: [{ at: '<!--', why: 'a comment the walk cannot find the end of' }],
        };
    for (let index = text.indexOf('<'); index !== -1; index = text.indexOf('<', index + 1)) {
        if (!/[a-zA-Z]/.test(text[index + 1] ?? '')) continue;
        TAG.lastIndex = index;
        const tag = TAG.exec(text);
        if (tag === null) {
            reader.problems.push({
                at: text.slice(index, index + 80),
                why: 'a tag the walk cannot read',
            });
            continue;
        }
        const name = (tag[1] ?? '').toLowerCase();
        const attributes = attributesOf(tag[2] ?? '', index + 1 + (tag[1] ?? '').length);
        readAttributes(reader, name, attributes);
        if (name === 'script' || name === 'style')
            index = readBody(reader, text, {
                name,
                type: firstOf(attributes, 'type'),
                end: TAG.lastIndex,
                written: tag[0],
            });
    }
    return reader;
};
