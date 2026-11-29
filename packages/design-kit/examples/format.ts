import { format, resolveConfig } from 'prettier';

/*
 * Markup laid out as the repository's formatter lays out HTML, for the reference's blocks and for
 * the site's. It imports nothing of the kit's, so the site lays out what the version it pins draws.
 */

/**
 * A space beside a tag, such as the one that ends the hidden "Error: ", held as a character the
 * formatter treats as a word while markup is laid out, so it is kept rather than trimmed.
 */
const KEPT = '';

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
    const links: string[] = [];
    const held = free
        ? markup.replaceAll(IN_SENTENCE, (link) => {
              const mark = `${HELD}${String(links.push(link) - 1)}${HELD}`;
              return mark.padEnd(link.length, PAD);
          })
        : markup;
    const formatted = await format(free ? held.replaceAll(/ (?=<)|(?<=>) /g, KEPT) : held, {
        ...config,
        parser: 'html',
        htmlWhitespaceSensitivity: free ? 'ignore' : 'css',
    });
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
    return laid.replaceAll(KEPT, ' ').trimEnd();
};
