import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { withoutComments } from '../examples/palette.js';

/*
 * A row of fields sizes each field by a length, never by its content, as record 25 has it, and no
 * rule reaches inside a field from the row, since a rule on a field's own parts would be content
 * reaching a width again. The one exception is a field with a button beside its control, whose
 * least width is a length too, and whose control and button share that width with room to spare. A check that looked
 * for the forms such a rule can take was walked around three times, so the rules that name the row
 * are listed here instead, each whole, and the sheets must hold exactly those. A rule that names
 * the row anywhere, in a selector, a list, a nested rule or an at-rule, fails until it is added to
 * the list on purpose, by someone who has read the record. The rules for what the row holds
 * directly are short enough to read, and are held to how a field flexes from a length, to a least
 * width that is a length or the whole row, and, inside a field, to how its control and its button
 * flex.
 */

/** The rules that name a row of fields, each as its selector and declarations on one line. */
const LISTED: readonly string[] = [
    // The measure, which the row holds to as a field does, as do a field's intro and a callout
    // beside a field or a row.
    ':where(:is(.dk-page, .dk-band, .dk-stack) :is(.dk-field, .dk-fields, .dk-field-intro, form .dk-callout, :is(.dk-field, .dk-fields) ~ .dk-callout, .dk-callout:has(~ :is(.dk-field, .dk-fields))):not(.dk-dialog *, dialog *, [popover] *)) { max-width: var(--dk-field-measure, var(--dk-measure)) }',
    // The row itself.
    ':where(.dk-fields) { display: flex; flex-wrap: wrap; align-items: end; gap: var(--dk-space-4) }',
    // The row's wrapped lines as far apart as the blocks around it, where a container sets a step.
    ':where(:is(.dk-explainer, .dk-page, .dk-band, .dk-stack, :is(.dk-explainer, .dk-page, .dk-band, .dk-sections) > section, .dk-panel, .dk-app-body, .dk-dialog) > .dk-fields) { row-gap: var(--dk-flow-step) }',
    // What the row holds directly: every field from one length, and a line each for two kinds.
    ':where(.dk-fields > .dk-field) { flex: 1 1 var(--dk-fields-least, 10rem) }',
    // A field with a button's least width, more than its control's start, the gap and its button's.
    // A dated control is left out, here and below, since each browser draws one at its own width.
    ":where(.dk-fields > .dk-field:has(> .dk-field-action > :is(.dk-input, .dk-select, .dk-value):not([type^='date'], [type='month'], [type='week'], [type='time']))) { min-width: min(100%, calc(4.125 * var(--dk-space-8))) }",
    ':where(.dk-fields > :is(.dk-stepper-inline, .dk-choice-field, .dk-field:not(fieldset, .dk-choice-field):has(> .dk-choice, > .dk-choices))) { flex-basis: 100% }',
    // A short field with a button grows past its measure outside a row alone, so in a row it
    // keeps to the least width the row gives it.
    ':where(:is(.dk-page, .dk-band, .dk-stack) :is(.dk-field-short, .dk-field-short .dk-field):not(.dk-field-full, .dk-field-full .dk-field:not(.dk-field-short)):has(> .dk-field-action):not(.dk-dialog *, dialog *, [popover] *, .dk-fields *)) { max-width: max(var(--dk-field-measure, var(--dk-measure)), var(--dk-measure)) }',
    ':where(:is(.dk-page, .dk-band, .dk-stack) :is(.dk-field-short, .dk-field-short .dk-field):not(.dk-field-full, .dk-field-full .dk-field:not(.dk-field-short)) > .dk-field-action > :not(.dk-button):not(.dk-dialog *, dialog *, [popover] *, .dk-fields *)) { flex: 0 1 auto; width: var(--dk-field-measure) }',
    // What the control starts from in the field.
    ":where(.dk-fields > .dk-field > .dk-field-action > :is(.dk-input, .dk-select, .dk-value):not([type^='date'], [type='month'], [type='week'], [type='time'])) { flex-basis: calc(2 * var(--dk-space-8)); align-self: end }",
    // In a row a short field's control holds to its measure, and never runs past its field.
    ":where(:is(.dk-page, .dk-band, .dk-stack) :is(.dk-field-short, .dk-field-short .dk-field):not(.dk-field-full, .dk-field-full .dk-field:not(.dk-field-short)):is(.dk-fields > *):not(.dk-dialog *, dialog *, [popover] *) > .dk-field-action > :is(.dk-input, .dk-select, .dk-value):not([type^='date'], [type='month'], [type='week'], [type='time'])) { width: 100%; max-width: var(--dk-field-measure) }",
    // A plain form's step, which the row takes as one of the kit's blocks, as a field's intro does.
    ":where(form:not([class]) > :is(.dk-field, .dk-field-intro, .dk-fields, .dk-actions, .dk-callout):not(.dk-visually-hidden, .dk-hidden-until-focus:not(:focus-within), [hidden]:not([hidden='until-found' i]), .dk-callout[data-empty], :root[data-theme='dark'] .dk-only-light, :root[data-theme='light'] .dk-only-dark, dialog:not(.dk-picture[inert] *), [popover]) ~ :is(.dk-field, .dk-field-intro, .dk-fields, .dk-actions, .dk-callout):not(.dk-visually-hidden, .dk-hidden-until-focus:not(:focus-within), [hidden]:not([hidden='until-found' i]), .dk-callout[data-empty], :root[data-theme='dark'] .dk-only-light, :root[data-theme='light'] .dk-only-dark, dialog:not(.dk-picture[inert] *), [popover])) { margin-block-start: var(--dk-space-4) }",
    // The button's share, after the cap on any button with a label.
    ":where(.dk-fields > .dk-field > .dk-field-action:has(> :is(.dk-input, .dk-select, .dk-value):not([type^='date'], [type='month'], [type='week'], [type='time'])) > .dk-button) { flex: 999 1 calc(1.5 * var(--dk-space-8)); max-width: max-content; overflow-wrap: anywhere }",
];

/** A rule's selector, with what each `:has()` in it asks for left out. */
const selectorOf = (rule: string): string => {
    let selector = rule.slice(0, rule.lastIndexOf(' { '));
    for (let at = selector.indexOf(':has('); at >= 0; at = selector.indexOf(':has(')) {
        let depth = 0;
        let end = at + ':has'.length;
        do {
            if (selector[end] === '(') depth += 1;
            if (selector[end] === ')') depth -= 1;
            end += 1;
        } while (depth > 0 && end < selector.length);
        selector = selector.slice(0, at) + selector.slice(end);
    }
    return selector;
};

/** The listed rules for what the row holds directly and for what is inside that. */
const IN_THE_ROW = LISTED.filter((rule) => /\.dk-fields > /.test(rule));

/** The listed rules for the control and the button of a field in the row. */
const FOR_ITS_PARTS = IN_THE_ROW.filter((rule) => selectorOf(rule).includes('.dk-field-action'));

/** The listed rules for a field in the row that holds a button, by what the field holds. */
const FOR_A_BUTTON = IN_THE_ROW.filter(
    (rule) => rule.includes('.dk-field-action') && !FOR_ITS_PARTS.includes(rule)
);

/** The listed rules for what the row holds directly, which alone set how a field flexes. */
const FOR_ITS_FIELDS = IN_THE_ROW.filter((rule) => !rule.includes('.dk-field-action'));

const BEFORE_ADDING =
    'A rule that names a row of fields is not in the list in src/fields.test.ts, or a listed one ' +
    'changed. Read decision record 25 before adding one: the row sizes each field by a length ' +
    'and reaches inside a field only for the control and the button of a field with both.';

const ROW = /\.dk-fields(?![\w-])/g;

/** How many times a text names the row. */
const names = (text: string): number => [...text.matchAll(ROW)].length;

/** A text on one line, with no space inside a parenthesis's ends. */
const onOneLine = (text: string): string =>
    text.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim();

/** Where the block that opens at the place given closes, or the text's end where it never does. */
const closeOf = (css: string, open: number): number => {
    let depth = 0;
    for (let at = open; at < css.length; at += 1) {
        if (css[at] === '{') depth += 1;
        if (css[at] === '}') depth -= 1;
        if (css[at] === '}' && depth === 0) return at;
    }
    return css.length;
};

/** A block of a sheet: what stands before each brace around it, outermost first, and its own. */
type Block = { readonly around: readonly string[]; readonly declarations: readonly string[] };

/** Every block in a sheet, a nested one after the block it is in. */
const blocksIn = (css: string, around: readonly string[] = []): Block[] => {
    const blocks: Block[] = [];
    const declarations: string[] = [];
    let from = 0;
    for (let at = 0; at < css.length; at += 1) {
        if (css[at] === ';') {
            declarations.push(css.slice(from, at));
            from = at + 1;
        }
        if (css[at] !== '{') continue;
        const close = closeOf(css, at);
        blocks.push(
            ...blocksIn(css.slice(at + 1, close), [...around, onOneLine(css.slice(from, at))])
        );
        at = close;
        from = close + 1;
    }
    declarations.push(css.slice(from));
    return [{ around, declarations: declarations.map(onOneLine).filter(Boolean) }, ...blocks];
};

/**
 * Every rule in the sheets given that names the row, in what stands before its own brace or
 * before one around it, a layer's name left out. The sheet's text is searched for the row's name
 * first, and every place found must be one a rule here holds, so a name the reading missed, in a
 * value for one, fails instead of passing unread.
 */
const namingTheRow = (sheets: string): string[] => {
    const css = withoutComments(sheets);
    const blocks = blocksIn(css);
    // Each block is opened by the last of what stands around it, so each is counted once.
    const read = blocks.reduce((sum, { around }) => sum + names(around.at(-1) ?? ''), 0);
    if (read !== names(css))
        throw new Error('the sheets name a row of fields outside any rule this test reads');
    return blocks
        .filter(
            ({ around, declarations }) => declarations.length > 0 && names(around.join(' ')) > 0
        )
        .map(
            ({ around, declarations }) =>
                `${around.filter((one) => !one.startsWith('@layer')).join(' { ')} { ${declarations.join('; ')} }`
        );
};

/** The rules that name the row in the sheets given and are not in the list. */
const unlisted = (sheets: string): string[] =>
    namingTheRow(sheets).filter((rule) => !LISTED.includes(rule));

/** A basis a field's content sets, or a keyword that leaves the basis to one. */
const FROM_CONTENT =
    /(?:^|[\s(,])(?:auto|none|content|(?:-webkit-|-moz-)?(?:max|min|fit)-content|initial|unset|revert|revert-layer|inherit)(?![\w-])/i;

/** What is wrong with a listed rule for what the row holds directly, or nothing. */
const faultsOf = (rule: string): string[] =>
    (/\{ (.*) \}$/.exec(rule)?.[1] ?? '').split('; ').flatMap((declaration) => {
        const [name = '', value = ''] = declaration.split(/:(.*)/s).map((part) => part.trim());
        if (!['flex', 'flex-basis', 'flex-grow', 'flex-shrink'].includes(name))
            return [`sets ${name}, not how a field flexes`];
        return FROM_CONTENT.test(value) || /var\([^,)]*,?\s*\)/.test(value)
            ? [`takes its basis from its content, by ${declaration}`]
            : [];
    });

/**
 * A length a rule for a field with a button may write: one in rem, or a `calc()` that counts it in
 * steps of the space tokens, so the field's, its control's and its button's keep to one unit where
 * a widget sets its steps again.
 */
const STEP = String.raw`(?:\d+(?:\.\d+)? \* )?var\(--dk-space-\d\)`;
const LENGTH = String.raw`(?:\d+(?:\.\d+)?rem|calc\(${STEP}(?: \+ ${STEP})*\))`;

/** A least width a row may ask for a field: a length, or the whole row where that is less. */
const LEAST = new RegExp(String.raw`^min\(100%, ${LENGTH}\)$`);

/** What a part may start from: such a length, after how it grows and shrinks from one. */
const PART_BASIS = new RegExp(String.raw`^(?:\d+ \d+ )?(${LENGTH})$`);

/** Each declaration of a rule on one line, as its name and its value. */
const declarationsOf = (rule: string): (readonly [string, string])[] =>
    (/ \{ ([^{}]*) \}$/.exec(rule)?.[1] ?? '').split('; ').map((declaration) => {
        const colon = declaration.indexOf(':');
        return [declaration.slice(0, colon).trim(), declaration.slice(colon + 1).trim()];
    });

/** What is wrong with a listed rule for a field with a button in the row, or nothing. */
const faultsOfLeast = (rule: string): string[] =>
    declarationsOf(rule).flatMap(([name, value]) => {
        if (name !== 'min-width') return [`sets ${name}, not a least width`];
        return LEAST.test(value) ? [] : [`takes its least width from ${value}, not a length`];
    });

/** The control of a field, as a rule for the row may name it: any but a date, a month or a time. */
const CONTROL =
    ":is(.dk-input, .dk-select, .dk-value):not([type^='date'], [type='month'], [type='week'], [type='time'])";

/** The control and the button, the only parts a rule for the row may name. */
const PARTS: readonly string[] = [CONTROL, '.dk-button'];

/**
 * What a rule for a part may set, none of which gives the field a width. A control may be as wide as
 * its field too, which keeps a long option inside it, and a button may break a long word, which keeps
 * bare words inside it.
 */
const FOR_A_PART: readonly string[] = [
    'flex',
    'flex-basis',
    'flex-grow',
    'align-self',
    'max-width',
];

/** What is wrong with a listed rule for a part of a field in the row, or nothing. */
const faultsOfPart = (rule: string): string[] => {
    const part = / > \.dk-field-action > (.*)\)$/.exec(selectorOf(rule))?.[1] ?? '';
    return [
        ...(PARTS.includes(part) ? [] : [`reaches ${part}, not the control or the button`]),
        ...declarationsOf(rule).flatMap(([name, value]) => {
            if (part === CONTROL && name === 'width' && value === '100%') return [];
            if (part === '.dk-button' && name === 'overflow-wrap' && value === 'anywhere')
                return [];
            if (!FOR_A_PART.includes(name)) return [`sets ${name} on a part`];
            if (name.startsWith('flex') && FROM_CONTENT.test(value))
                return [`takes a part's basis from its content, by ${value}`];
            const starts = name === 'flex' || name === 'flex-basis';
            return starts && !PART_BASIS.test(value)
                ? [`starts a part from ${value}, not a length`]
                : [];
        }),
    ];
};

/** A length of a rule for a field with a button in rem, each space token at the value given it. */
const inRem = (length: string, tokens: string): number =>
    length
        .replace(/^calc\((.*)\)$/, '$1')
        .split(' + ')
        .reduce((sum, term) => {
            const [, times = '1', step] =
                /^(?:(\d+(?:\.\d+)?) \* )?var\((--dk-space-\d)\)$/.exec(term) ?? [];
            const rem = step
                ? new RegExp(`${step}: (\\d+(?:\\.\\d+)?)rem`).exec(tokens)?.[1]
                : /^(\d+(?:\.\d+)?)rem$/.exec(term)?.[1];
            if (!rem) throw new Error(`expected a length in rem or in steps, got ${length}`);
            return sum + Number(times) * Number(rem);
        }, 0);

/**
 * The room to spare in a field with a button, in rem: its least width, less what its control and
 * its button start from and the gap between them.
 */
const spareIn = (rules: readonly string[], tokens: string): number => {
    const found = (pattern: RegExp): number[] =>
        rules.flatMap(declarationsOf).flatMap(([name, value]) => {
            const length = pattern.exec(`${name}: ${value}`)?.[1];
            return length ? [inRem(length, tokens)] : [];
        });
    const leasts = found(new RegExp(String.raw`^min-width: min\(100%, (${LENGTH})\)$`));
    const starts = found(new RegExp(String.raw`^flex(?:-basis)?: (?:\d+ \d+ )?(${LENGTH})$`));
    if (leasts.length !== 1 || starts.length !== 2)
        throw new Error('expected one least width, and a start for the control and the button');
    return (
        (leasts[0] ?? 0) -
        starts.reduce((sum, start) => sum + start, 0) -
        inRem('calc(var(--dk-space-2))', tokens)
    );
};

const SHEETS = ['tokens.css', 'base.css', 'components.css']
    .map((name) => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8'))
    .join('\n');

/** A rule a sheet might gain, in each form a review found the earlier check to miss. */
const WAYS_AROUND = {
    'a descendant': ':where(.dk-fields .dk-stepper) { min-width: 0; }',
    'a list in :is()': ':where(:is(.dk-fields, .dk-x) > .dk-field > .dk-input) { width: 1px; }',
    'an ancestor in :has()': ':where(.dk-page:has(.dk-fields) .dk-input) { min-width: 0; }',
    'a nested rule': ':where(.dk-fields) { & > .dk-field { flex: none; } }',
    'a nested list': ':where(.dk-page) { .dk-x, .dk-fields .dk-input { width: 1px; } }',
    'a rule nested in a list': ':where(.dk-x, .dk-fields) { .dk-input { width: 1px; } }',
    'a scope': '@scope (.dk-fields) { .dk-input { width: 1px; } }',
    "a scope's limit": '@scope (.dk-page) to (.dk-fields > *) { .dk-field { flex: auto; } }',
    'a media query': '@media (width < 24rem) { :where(.dk-fields > .dk-field) { flex: 0 auto; } }',
    'a second rule for a field':
        ':where(.dk-fields > .dk-field) { flex-basis: calc(var(--dk-x)); }',
} as const;

describe('a row of fields', () => {
    it('is named only by the rules listed here', () => {
        expect(namingTheRow(SHEETS), BEFORE_ADDING).toEqual(LISTED);
    });

    it('sizes what it holds directly only by how a field flexes, from a length', () => {
        expect(FOR_ITS_FIELDS).toHaveLength(2);
        expect(FOR_ITS_FIELDS.flatMap(faultsOf)).toEqual([]);
    });

    it('asks a least width of the row only for a field with a button, by a length', () => {
        expect(FOR_A_BUTTON).toHaveLength(1);
        expect(FOR_A_BUTTON.flatMap(faultsOfLeast)).toEqual([]);
    });

    it('reaches inside a field only for its control and its button', () => {
        expect(FOR_ITS_PARTS).toHaveLength(3);
        expect(FOR_ITS_PARTS.flatMap(faultsOfPart)).toEqual([]);
    });

    it("leaves room to spare past the control's start, the gap and the button's start", () => {
        const rules = [...FOR_A_BUTTON, ...FOR_ITS_PARTS];
        // Parts that come to the least width exactly can round past it, and drop the button.
        expect(spareIn(rules, SHEETS)).toBeGreaterThan(0);
        const exact = rules.map((rule) => rule.replace('4.125 *', '3.625 *'));
        expect(spareIn(exact, SHEETS)).toBe(0);
    });

    it('finds a least width that is not a length or the whole row, a content size inside it above all', () => {
        for (const declaration of [
            'min-width: 0',
            'min-width: 16.5rem',
            'min-width: auto',
            'min-width: max-content',
            'min-width: min(100%, max-content)',
            'min-width: min(100%, min-content)',
            'min-width: min(100%, fit-content)',
            'min-width: min(100%, auto)',
            'min-width: min(100%, var(--dk-field-measure))',
            'min-width: min(100%, var(--dk-field-measure, 100%), 16.5rem)',
            'min-width: min(100%, calc(4 * var(--dk-field-measure)))',
            'min-width: min(100%, calc(var(--dk-field-measure) + var(--dk-space-2)))',
            'min-width: min(100%, calc(4 * var(--dk-fields-least) + var(--dk-space-2)))',
            'min-width: min(100%, calc(4 * var(--dk-space-8, max-content)))',
            'min-width: min(100%, calc(max-content + var(--dk-space-2)))',
            'min-width: min(100%, calc-size(min-content, size + var(--dk-space-2)))',
            'min-width: min(100%, calc(50% + var(--dk-space-2)))',
            'min-width: calc(4 * var(--dk-space-8) + var(--dk-space-2))',
            'min-width: min(100%, 16.5rem) !important',
            'min-width: max(100%, 16.5rem)',
            'width: min(100%, 16.5rem)',
            'flex-basis: 16.5rem',
        ])
            expect(
                faultsOfLeast(`:where(.dk-fields > .dk-field) { ${declaration} }`),
                declaration
            ).toHaveLength(1);
        for (const least of ['12rem', 'calc(3 * var(--dk-space-8) + var(--dk-space-2))'])
            expect(
                faultsOfLeast(`:where(.dk-fields > .dk-field) { min-width: min(100%, ${least}) }`)
            ).toEqual([]);
    });

    it('finds a rule for another part of a field, or one that gives a part a width or its content', () => {
        const inside = (part: string, declaration: string) =>
            `:where(.dk-fields > .dk-field > .dk-field-action > ${part}) { ${declaration} }`;
        for (const part of [
            '*',
            ':is(.dk-input, .dk-select, .dk-value)',
            "[type='month']",
            '.dk-button > .dk-button-label',
        ])
            expect(faultsOfPart(inside(part, 'flex-basis: 8rem')), part).toHaveLength(1);
        for (const declaration of [
            'min-width: 8rem',
            'width: 8rem',
            'width: auto',
            'overflow-wrap: break-word',
            'overflow-wrap: normal',
            'word-break: break-all',
            'width: max-content',
            'width: var(--dk-field-measure)',
            'flex: 0 1 auto',
            'flex-basis: min-content',
            'flex-basis: calc(max-content + var(--dk-space-2))',
            'flex: 1 1 calc(2 * var(--dk-x))',
            'flex-basis: calc(2 * var(--dk-field-measure))',
            'flex: 1 1 var(--dk-field-measure)',
            'flex-basis: calc(50% - var(--dk-space-2))',
        ])
            for (const part of PARTS)
                expect(
                    faultsOfPart(inside(part, declaration)),
                    `${part}, ${declaration}`
                ).toHaveLength(1);
        expect(faultsOfPart(inside(CONTROL, 'width: 100%'))).toEqual([]);
        expect(faultsOfPart(inside('.dk-button', 'width: 100%'))).toHaveLength(1);
        expect(faultsOfPart(inside('.dk-button', 'overflow-wrap: anywhere'))).toEqual([]);
        expect(faultsOfPart(inside(CONTROL, 'overflow-wrap: anywhere'))).toHaveLength(1);
    });

    for (const [way, rule] of Object.entries(WAYS_AROUND))
        it(`finds a rule that names the row by ${way}, since it is not on the list`, () => {
            expect(unlisted(`${SHEETS}\n${rule}`)).toHaveLength(1);
            expect(namingTheRow(`${SHEETS}\n${rule}`)).not.toEqual(LISTED);
        });

    it('finds a listed rule changed, and one taken away', () => {
        const changed = SHEETS.replace(
            'var(--dk-fields-least, 10rem)',
            'var(--dk-fields-least, auto)'
        );
        expect(changed).not.toBe(SHEETS);
        expect(unlisted(changed)).toHaveLength(1);
        const gone = SHEETS.replace(/:where\(\.dk-fields > \.dk-field\) \{[^}]*\}/, '');
        expect(namingTheRow(gone)).toHaveLength(LISTED.length - 1);
    });

    it('fails where the row is named outside any rule it reads', () => {
        expect(() => namingTheRow(':where(.dk-x) { content: ".dk-fields"; }')).toThrow(
            'outside any rule'
        );
    });

    it("finds a field's rule that sets more than how it flexes, or a basis its content sets", () => {
        for (const declaration of [
            'min-width: 0',
            'flex: 0 1 auto',
            'flex: none',
            'flex: 1 1 AUTO',
            'flex-basis: max-content',
            'flex-basis: -webkit-max-content',
            'flex-basis: fit-content(10rem)',
            'flex-basis: auto !important',
            'flex-basis: unset',
            'flex-basis: revert',
            'flex-basis: inherit',
            'flex: 1 1 var(--dk-fields-least, auto)',
            'flex: 1 1 var(--dk-fields-least)',
            'flex: 1 1 var(--dk-fields-least,)',
            'flex-basis: calc(var(--dk-fields-least))',
        ])
            expect(
                faultsOf(`:where(.dk-fields > .dk-field) { ${declaration} }`),
                declaration
            ).toHaveLength(1);
        expect(
            faultsOf(':where(.dk-fields > .dk-field) { flex: 1 1 10rem; flex-grow: 2 }')
        ).toEqual([]);
    });
});
