import { createRequire } from 'node:module';

/*
 * A selector list reduced to the plain chains it stands for, so the form a sheet's source writes and
 * the form the build ships can be told to be the same selectors. Lightning CSS reads each selector,
 * never the reader in `scripts/sheets.mjs`, so a mistake there is not made twice.
 */

/** The part of a selector Lightning CSS gives that this reads. */
interface Component {
    readonly type: string;
    readonly kind?: string;
    readonly value?: unknown;
    /** Null for a pseudo-class that can take a list and has none, as `:host` can. */
    readonly selectors?: readonly Selector[] | null;
}
type Selector = readonly Component[];

/** The part of Lightning CSS the tests of the shipped sheets call. */
interface LightningCss {
    readonly transform: (options: {
        readonly filename: string;
        readonly code: Uint8Array;
        readonly minify?: boolean;
        readonly targets?: Readonly<Record<string, number>>;
        readonly visitor?: {
            readonly Rule: {
                readonly style: (rule: {
                    readonly value: { readonly selectors: readonly Selector[] };
                }) => void;
            };
        };
    }) => { readonly code: Uint8Array };
}

const fromVite = createRequire(import.meta.resolve('vite'));

/** Lightning CSS as Vite brings it, so it is the version a site's build runs. */
export const { transform } = fromVite('lightningcss') as LightningCss;

/** PostCSS as Vite brings it, which the build reads a sheet with. */
export const { parse } = fromVite('postcss') as Pick<typeof import('postcss'), 'parse'>;

/** The selectors of a list, as Lightning CSS reads them. */
const selectorsIn = (list: string): readonly Selector[] => {
    const read: (readonly Selector[])[] = [];
    transform({
        filename: 'list.css',
        code: Buffer.from(`${list}{color:red}`),
        visitor: { Rule: { style: ({ value }) => void read.push(value.selectors) } },
    });
    const [only] = read;
    if (read.length !== 1 || !only) throw new Error(`expected one rule from ${list}`);
    return only;
};

/** A chain's parts, each what one element has to be, and the combinator before each but the first. */
interface Chain {
    readonly parts: readonly Selector[];
    readonly joins: readonly string[];
}

/** A selector's own parts. A pseudo-element stays with the element it is drawn on. */
const partsIn = (selector: Selector): Chain => {
    const parts: Component[][] = [[]];
    const joins: string[] = [];
    for (const component of selector)
        if (component.type === 'combinator' && component.value !== 'pseudo-element') {
            joins.push(String(component.value));
            parts.push([]);
        } else parts.at(-1)?.push(component);
    return { parts, joins };
};

const isList = ({ type, kind }: Component): boolean =>
    type === 'pseudo-class' && (kind === 'where' || kind === 'is');

/**
 * Every plain chain one part stands for, with its first `:where()` or `:is()` opened. A chain inside
 * one opens only where nothing stands before the part, since the elements of a chain further along
 * can be ones before it too, and is kept whole there.
 */
const chainsOfPart = (part: Selector, first: boolean): readonly Chain[] => {
    const at = part.findIndex(isList);
    if (at === -1) return [{ parts: [part], joins: [] }];
    const rest = part.filter((_, index) => index !== at);
    return (part[at]?.selectors ?? []).flatMap((selector) =>
        partsIn(selector).parts.length > 1 && !first
            ? [{ parts: [[{ type: 'chain', value: selector }, ...rest]], joins: [] }]
            : chainsOf([...selector, ...rest], first)
    );
};

/** Every plain chain a selector stands for. */
const chainsOf = (selector: Selector, first = true): readonly Chain[] => {
    const { parts, joins } = partsIn(selector);
    return parts.reduce<readonly Chain[]>(
        (chains, part, at) => {
            const join = joins[at - 1];
            const next = chainsOfPart(part, first && at === 0);
            return chains.flatMap((chain) =>
                next.map((one) => ({
                    parts: [...chain.parts, ...one.parts],
                    joins: [...chain.joins, ...(join === undefined ? [] : [join]), ...one.joins],
                }))
            );
        },
        [{ parts: [], joins: [] }]
    );
};

/** Whether a selector is one `:where()` round a list or a chain, the form the build opens. */
const isClosed = (selector: Selector): boolean => {
    const [head] = selector;
    if (head?.kind !== 'where' || partsIn(selector).joins.length > 0) return false;
    const inside = head.selectors ?? [];
    return inside.length > 1 || inside.some((one) => partsIn(one).joins.length > 0);
};

/** Whether any selector of a list is still in the form the build opens. */
export const holdsClosed = (list: string): boolean => selectorsIn(list).some(isClosed);

/** What a selector holds outside every `:where()`, which is all that gives it weight. */
const weightOf = (selector: Selector): string =>
    JSON.stringify(
        selector.filter(
            ({ type, kind }) => type !== 'combinator' && type !== 'universal' && kind !== 'where'
        )
    );

/** A chain as text, each part's names in one order, and a `*` left out, since it asks nothing. */
const textOf = ({ parts, joins }: Chain): string =>
    parts
        .map((part, at) => {
            const names = part
                .filter(({ type }) => type !== 'universal')
                .map((component) => JSON.stringify(component));
            return `${joins[at - 1] ?? ''} ${[...new Set(names)].sort().join(' ')}`;
        })
        .join(' ');

/** Every plain chain a selector list stands for beside its weight, each once and in one order. */
export const plainChains = (list: string): readonly string[] =>
    [
        ...new Set(
            selectorsIn(list).flatMap((selector) =>
                chainsOf(selector).map((chain) => `${weightOf(selector)} ${textOf(chain)}`)
            )
        ),
    ].sort();

/** Whether any selector inside a component meets a test, at any depth. */
const someInside = ({ selectors }: Component, test: (selector: Selector) => boolean): boolean =>
    (selectors ?? []).some(
        (selector) => test(selector) || selector.some((component) => someInside(component, test))
    );

/** Whether a component counts an element's neighbors, or is a `:has()` that looks ahead to one. */
const counts = (component: Component): boolean =>
    component.kind?.startsWith('nth-') === true ||
    (component.kind === 'has' &&
        (component.selectors ?? []).some(
            ([, join]) => join?.value === 'next-sibling' || join?.value === 'later-sibling'
        )) ||
    someInside(component, (selector) => selector.some(counts));

/** Whether each element a part matches has a class or an element's name the part gives, or stands in one. */
const names = (part: Selector): boolean =>
    part.some(
        (component) =>
            component.type === 'class' ||
            component.type === 'type' ||
            (isList(component) && (component.selectors ?? []).every(names))
    );

/**
 * Whether a selector's last part counts neighbors or looks ahead to one and names no class and no
 * element of its own to be checked first. A name inside an `:nth-child()`, a `:has()` or a `:not()`
 * is no such name.
 */
export const countsUnnamed = (selector: string): boolean =>
    selectorsIn(selector).some((one) => {
        const last = partsIn(one).parts.at(-1) ?? [];
        return last.some(counts) && !names(last);
    });
