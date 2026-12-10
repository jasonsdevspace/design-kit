import { format, resolveConfig } from 'prettier';

/*
 * Markup laid out as the repository's formatter lays out HTML, for the reference's blocks and for
 * the site's. It imports nothing of the kit's, so the site lays out what the version it pins draws.
 */

/**
 * A space beside a tag, such as the one after the hidden "Error:", held as a character the
 * formatter treats as a word while markup is laid out, so it is kept rather than trimmed.
 */
const KEPT = '';

/** A `pre` or a `textarea`, whole, whose every space is read, so the parts between them alternate. */
const WHOLE_SPACES = /(<(?:pre|textarea)\b[\s\S]*?<\/(?:pre|textarea)>)/;

/**
 * A link with words of a sentence beside it, such as a line that links the terms before a consent
 * box, which free markup would otherwise start on a line of its own, parting it from the space or
 * the comma after it. Its words may sit in inline elements of their own, such as an `em`.
 */
const LINK = String.raw`<a\b[^>]*>(?:(?!<\/?a\b)[\s\S])*?<\/a>`;
const IN_SENTENCE = new RegExp(String.raw`(?<=[^\s>] ?)${LINK}|${LINK}(?= ?[^\s<])`, 'g');

/**
 * What holds the place of a link in a sentence while markup is laid out: its number between two
 * marks, padded to the link's own length, so the formatter takes it as one word as wide as the
 * link and measures the line truly.
 */
const HELD = '';
const PAD = '';
const PLACE = new RegExp(String.raw`${HELD}(\d+)${HELD}${PAD}*`, 'g');

/**
 * Markup with each link in a sentence held as one word as wide as the link, and the links held,
 * in the order their places number them. Exported for its tests alone.
 */
export const hold = (markup: string): { held: string; links: readonly string[] } => {
    if (markup.includes(HELD) || markup.includes(PAD)) {
        throw new Error('the markup holds a character held links use');
    }
    const links: string[] = [];
    const held = markup.replaceAll(IN_SENTENCE, (link) => {
        const mark = `${HELD}${String(links.push(link) - 1)}${HELD}`;
        return mark.padEnd(link.length, PAD);
    });
    return { held, links };
};

/**
 * Laid out markup with each held link put back in its place, refused when a place holds no link,
 * a link is put back twice or never, or a mark is left over. Exported for its tests alone.
 */
export const restore = (formatted: string, links: readonly string[]): string => {
    const restored = new Set<number>();
    const laid = formatted.replaceAll(PLACE, (_, at: string) => {
        const index = Number(at);
        const link = links[index];
        if (link === undefined || restored.has(index)) {
            throw new Error(`the formatter changed the place held for link ${at}`);
        }
        restored.add(index);
        return link;
    });
    if (restored.size !== links.length || laid.includes(HELD) || laid.includes(PAD)) {
        throw new Error('the formatter lost the place held for a link');
    }
    return laid;
};

/**
 * Markup laid out. Markup with no words beside a tag where a space would be read is `free`, so the
 * formatter starts each element on a line of its own, as a page written by hand starts it, and
 * keeps a link in a sentence beside its words. Other markup, such as a sentence of links, breaks a
 * line only where a space already is.
 */
export const laidOut = async (markup: string, free: boolean): Promise<string> => {
    const config = (await resolveConfig(import.meta.filename)) ?? {};
    if (markup.includes(KEPT)) throw new Error('the markup holds the character kept spaces use');
    if (markup.includes(HELD) || markup.includes(PAD)) {
        throw new Error('the markup holds a character held links use');
    }
    const { held, links } = free ? hold(markup) : { held: markup, links: [] };
    const formatted = await format(free ? held.replaceAll(/ (?=<)|(?<=>) /g, KEPT) : held, {
        ...config,
        parser: 'html',
        htmlWhitespaceSensitivity: free ? 'ignore' : 'css',
    });
    // A line that holds nothing but kept spaces is dropped, and a kept space that starts or ends a
    // line goes, since the break beside it is read as a space. Inside a `pre` or a `textarea`, whose
    // every space is read, each kept space stays.
    const unlined = formatted
        .split(WHOLE_SPACES)
        .map((part, at) =>
            at % 2 === 1
                ? part
                : part
                      .replaceAll(new RegExp(String.raw`\n *${KEPT}+(?=\n)`, 'g'), '')
                      .replaceAll(new RegExp(String.raw`(?<=\n *)${KEPT}+|${KEPT}+(?=\n)`, 'g'), '')
        )
        .join('');
    return restore(unlined, links).replaceAll(KEPT, ' ').trimEnd();
};
