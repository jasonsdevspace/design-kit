import { APP, CHROME, EXPLAINER, LAYOUTS } from '../../design-kit/examples/pieces.js';
import { type Control, CONTROLS } from '../../design-kit/examples/states.js';
import { OWN_PIECES } from './own-palette.js';

/*
 * The kit's classes a state's card lists after the class or attribute that makes it, so find in
 * page lands on the card by any class of its own section, and only those, so the list stays short.
 * A section owns each class its states' attributes name. A class no section names belongs to the
 * sections that name its longest start followed by a hyphen, so the button grid owns
 * `dk-button-grid-tall` and Buttons owns `dk-button-quiet`. A class a section names is shared with
 * the sections of its longest other start only where a section that names it names that start
 * too, as Stepper names `dk-field` and `dk-field-error`, so Fields owns `dk-field-error` as well.
 * A class no section owns, such as `dk-input`, is listed on every card that uses it, since find in
 * page has nowhere else to land for it.
 */

/** A name as an id, its words joined by hyphens, as a section's heading and a card take theirs. */
export const idOf = (name: string) =>
    name
        .toLowerCase()
        .replaceAll(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

/** The kit's classes an attribute names, such as both in `class="dk-button dk-button-accent"`. */
const classesNamedBy = (attribute: string) =>
    attribute.split(/[\s"'=]+/).filter((name) => name.startsWith('dk-'));

/** The classes a section names: each one its states' attributes name. */
export const piecesOf = (control: Pick<Control, 'states'>): ReadonlySet<string> =>
    new Set(control.states.flatMap(({ attribute }) => classesNamedBy(attribute)));

/** Each section on a page of states, by its heading's id, and the classes it names. */
export const SECTIONS: ReadonlyMap<string, ReadonlySet<string>> = new Map([
    ...[CONTROLS, APP, CHROME, EXPLAINER, LAYOUTS]
        .flat()
        .map((control) => [idOf(control.name), piecesOf(control)] as const),
    ['its-palette', piecesOf(OWN_PIECES)],
]);

/** Every class a section names. */
const NAMED = new Set([...SECTIONS.values()].flatMap((pieces) => [...pieces]));

/** The longest class a section names that a class starts with, followed by a hyphen. */
const startOf = (name: string) =>
    [...NAMED]
        .filter((start) => name.startsWith(`${start}-`))
        .reduce<string | undefined>(
            (longest, start) => (start.length > (longest?.length ?? 0) ? start : longest),
            undefined
        );

/** Whether a section that names the classes given owns a class, by the rule above. */
const ownedBy = (pieces: ReadonlySet<string>, name: string) => {
    if (pieces.has(name)) return true;
    const start = startOf(name);
    if (start === undefined || !pieces.has(start)) return false;
    const namers = [...SECTIONS.values()].filter((each) => each.has(name));
    return namers.length === 0 || namers.some((each) => each.has(start));
};

/**
 * Whether a card in a section that names the classes given lists a class: one its section owns,
 * or one no section owns, but never one only another section owns, and never the class that hides
 * words for a screen reader, which every piece uses.
 */
export const listedIn = (own: ReadonlySet<string>, name: string) =>
    name !== 'dk-visually-hidden' &&
    (ownedBy(own, name) || ![...SECTIONS.values()].some((pieces) => ownedBy(pieces, name)));

/**
 * The kit's classes a state's markup uses past the ones its attribute names that its card lists,
 * in the order they first appear.
 *
 * @param own the classes the section the state is in names
 */
export const kitClassesIn = (markup: string, attribute: string, own: ReadonlySet<string>) => {
    const named = new Set(classesNamedBy(attribute));
    const used = [...markup.matchAll(/(?<=^|\s)class=(["'])(.*?)\1/g)].flatMap(([, , value = '']) =>
        value.split(/\s+/)
    );
    return [...new Set(used)].filter(
        (name) => name.startsWith('dk-') && !named.has(name) && listedIn(own, name)
    );
};
