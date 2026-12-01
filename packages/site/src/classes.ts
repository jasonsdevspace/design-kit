import { APP, CHROME, EXPLAINER, LAYOUTS } from '../../design-kit/examples/pieces.js';
import { type Control, CONTROLS } from '../../design-kit/examples/states.js';

/*
 * The kit's classes a state's card lists after the class or attribute that makes it, so find in
 * page lands on the card by any class of its own piece, and only those, so the list stays short.
 * A class belongs to a piece by its first word, so `dk-app-dock` is the app frame's and
 * `dk-toast-close` the toast's, and a plural is the same piece, so `dk-rows` and `dk-row-title`
 * are one piece's.
 */

/** The piece a kit class belongs to: its first word past the prefix, with no plural s. */
export const pieceOf = (name: string) => (name.split('-')[1] ?? '').replace(/s$/, '');

/** The kit's classes an attribute names, such as both in `class="dk-button dk-button-accent"`. */
const classesNamedBy = (attribute: string) =>
    attribute.split(/[\s"=]+/).filter((name) => name.startsWith('dk-'));

/** The pieces a section shows, those of each class its states' attributes name. */
export const piecesOf = (control: Pick<Control, 'states'>): ReadonlySet<string> =>
    new Set(control.states.flatMap(({ attribute }) => classesNamedBy(attribute).map(pieceOf)));

/** The pieces with a section of their own on a page of states. */
export const SECTIONED: ReadonlySet<string> = new Set(
    [CONTROLS, APP, CHROME, EXPLAINER, LAYOUTS].flat().flatMap((control) => [...piecesOf(control)])
);

/**
 * Whether a card in a section of the pieces given lists a class: one of those pieces', or one of
 * no piece with a section of its own, but never one another section shows, and never the class
 * that hides words for a screen reader, which every piece uses.
 */
export const listedIn = (own: ReadonlySet<string>, name: string) =>
    name !== 'dk-visually-hidden' && (own.has(pieceOf(name)) || !SECTIONED.has(pieceOf(name)));

/**
 * The kit's classes a state's markup uses past the ones its attribute names that its card lists,
 * in the order they first appear.
 *
 * @param own the pieces of the section the state is in
 */
export const kitClassesIn = (markup: string, attribute: string, own: ReadonlySet<string>) => {
    const named = new Set(attribute.split(/[\s"=]+/));
    const used = [...markup.matchAll(/(?<=\s)class="([^"]*)"/g)].flatMap(([, value = '']) =>
        value.split(/\s+/)
    );
    return [...new Set(used)].filter(
        (name) => name.startsWith('dk-') && !named.has(name) && listedIn(own, name)
    );
};
