/*
 * The palette as a page reads it, from the tokens sheet itself, and each pairing it is meant for,
 * at the ratio WCAG asks of it. The sheet is passed in rather than read here, so the kit's tests
 * measure the sources and the site measures the sheet of the version it pins, and this module
 * imports nothing.
 */

export const THEMES = ['light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

/** A sheet without its comments, so a name a comment mentions is not read as declared. */
export const withoutComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '');

/**
 * The grounds the kit's containers set, a panel's or a dialog's, which a piece reads with a fallback
 * to the page's own where no container holds it. They are tokens, though the sheets read them as
 * they read a property a page sets.
 */
export const CONTAINER_GROUNDS: ReadonlySet<string> = new Set(['--dk-ground', '--dk-ground-step']);

/**
 * The properties a page sets to change how a piece draws, as record 16 has them: every name the
 * sheets read with a fallback, which the kit leaves unset on the root, but for the containers'
 * grounds. They are read from the sheets themselves, so the list follows the version a reader is
 * given.
 */
export const pagePropertiesIn = (sheets: string): ReadonlySet<string> =>
    new Set(
        [...withoutComments(sheets).matchAll(/var\(\s*(--dk-[\w-]+)\s*,/g)]
            .map(([, name = '']) => name)
            .filter((name) => !CONTAINER_GROUNDS.has(name))
    );

/**
 * The older name of each property a page sets that has been renamed, by its new name. The sheets
 * still read the older one where the new one is unset, so a page that sets it draws as it did.
 */
export const OLDER_NAMES: ReadonlyMap<string, string> = new Map([
    ['--dk-badge-color', '--dk-badge-text'],
    ['--dk-hero-picture-size', '--dk-band-hero-picture'],
    ['--dk-subject-picture-size', '--dk-subject-picture'],
]);

/**
 * The properties a page sets, each by the one name to write: every one the sheets given read, but
 * for an older name whose new one they read too. Sheets from before a rename keep the older name.
 */
export const namedPropertiesIn = (sheets: string): ReadonlySet<string> => {
    const all = pagePropertiesIn(sheets);
    const older = [...OLDER_NAMES].filter(([name]) => all.has(name)).map(([, old]) => old);
    return new Set([...all].filter((name) => !older.includes(name)));
};

/**
 * Whether a rule's selector is the root's, where the sheet declares its tokens, alone or with a
 * shadow root's host and a widget's container, which take them too, and with a look, which works
 * the values worked out from them out again.
 */
const isRoot = (selector: string): boolean =>
    /^(?::where\(\s*:root\s*(?:,\s*:host\s*,\s*\.dk-widget\s*)?(?:,\s*\.dk-look\s*)?\)|:root)$/.test(
        selector.trim()
    );

/**
 * Every token the sheets given declare, by name, with its value as written. A token's value is the
 * one the root rule declares first, so a piece that sets a token again for itself, as a picture
 * sets the safe area to nothing, or a rule for a narrow screen, never stands in for it. A token
 * only pieces set, such as the step between what a column holds, takes every value they give it,
 * joined by "or". A property whose name starts with `--_dk-` is the kit's own working value, and a
 * property a page sets is the page's to choose even where a piece of the kit's sets its own
 * default, as a tall grid of buttons does, so neither is a token and both are left out. A property
 * set back to `initial`, as a widget's container sets each one a page sets, gives no value and is
 * left out too. Give it every sheet, so it finds every property a page sets.
 */
export const declaredIn = (sheets: string): ReadonlyMap<string, string> => {
    const page = pagePropertiesIn(sheets);
    const all = [...withoutComments(sheets).matchAll(/([^{}]*)\{([^{}]*)\}/g)].flatMap(
        ([, selector = '', body = '']) =>
            [...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(([, name = '', value = '']) => ({
                root: isRoot(selector),
                name,
                value: value.trim(),
            }))
    );
    const tokens = all.filter(
        ({ name, value }) => !name.startsWith('--_dk-') && !page.has(name) && value !== 'initial'
    );
    /** The values the rules given declare for a name, each once, in the order written. */
    const valuesOf = (name: string, root: boolean): string[] => [
        ...new Set(
            tokens.filter((one) => one.name === name && one.root === root).map((one) => one.value)
        ),
    ];
    return new Map(
        [...new Set(tokens.map(({ name }) => name))].map((name) => [
            name,
            valuesOf(name, true)[0] ?? valuesOf(name, false).join(' or '),
        ])
    );
};

/** The roles the sheets read with a fallback, unset unless a page sets them, and that fallback. */
export const FALLBACKS: Readonly<Record<string, string>> = { focus: 'accent' };

/** A color role's value in the theme given, from its `light-dark()`, or its fallback's. */
export const colorOf = (
    declared: ReadonlyMap<string, string>,
    role: string,
    theme: Theme
): string => {
    // A role a page sets only where it differs, as the focus color, takes its fallback's colors.
    const fallback = FALLBACKS[role];
    const written = declared.get(`--dk-${role}`);
    if (written === undefined && fallback !== undefined) return colorOf(declared, fallback, theme);
    const pair = /^light-dark\(\s*(#[\da-f]{6})\s*,\s*(#[\da-f]{6})\s*\)$/i.exec(written ?? '');
    if (!pair?.[1] || !pair[2]) throw new Error(`--dk-${role} is not a light-dark() of two colors`);
    return theme === 'light' ? pair[1] : pair[2];
};

/** The relative luminance WCAG defines, 0 for black and 1 for white. */
export const luminance = (hex: string): number => {
    const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
        const channel = parseInt(hex.slice(at, at + 2), 16) / 255;
        return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** The contrast WCAG defines between two colors. */
export const contrast = (a: string, b: string): number => {
    const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return ((high ?? 0) + 0.05) / ((low ?? 0) + 0.05);
};

/**
 * Each color role a pairing is measured from, and what a page draws with it. The scrim is left out,
 * since it is a translucent black rather than a color a pairing is measured against.
 */
export const ROLES: readonly (readonly [string, string])[] = [
    ['bg', 'The page itself'],
    ['surface', 'A card on the page'],
    ['raised', 'What floats over the page and its cards, such as a menu'],
    ['fg', 'Text'],
    ['muted', 'Text that steps back'],
    ['line', 'The lines between things'],
    ['control', 'The edge of a field or button'],
    ['bar', "The fill of a bar with its amount written across it, and a slider's empty track"],
    ['accent', 'Links and the one action a page leads with'],
    ['focus', 'The focus ring, and the edge a pointer brings to a button'],
    ['on-accent', 'Text on the accent'],
    ['highlight', 'What is chosen or pointed at'],
    ['success', 'What went right'],
    ['success-bg', 'The background of a callout for what went right'],
    ['danger', 'What went wrong'],
    ['danger-bg', 'The background of a callout for what went wrong'],
    ['warning', 'What needs care before it goes wrong, such as stock running low'],
    ['warning-bg', 'The background of a callout for what needs care'],
];

/** What a page is drawn on: the page itself, a card on it, and what floats over both. */
const GROUNDS = ['bg', 'surface', 'raised'];

/**
 * Each pairing the palette is meant for, at its ratio: text at 4.5 to 1, and at 3 to 1 the edge a
 * visitor has to see to use a control and the focus ring, which is in a role of its own so a page
 * can ring in another color than its accent.
 */
export const PAIRS: readonly (readonly [string, string, number])[] = [
    ...GROUNDS.flatMap((ground) => [
        ['fg', ground, 4.5] as const,
        ['muted', ground, 4.5] as const,
        ['accent', ground, 4.5] as const,
        ['success', ground, 4.5] as const,
        ['danger', ground, 4.5] as const,
        ['warning', ground, 4.5] as const,
        ['control', ground, 3] as const,
        ['focus', ground, 3] as const,
    ]),
    ['on-accent', 'accent', 4.5],
    // A callout's own ground, and what is chosen, carry text, its quieter line, a link, the edge of
    // a button or field drawn inside the callout and a current button's foot line.
    ...['highlight', 'success-bg', 'danger-bg', 'warning-bg'].flatMap((ground) => [
        ['fg', ground, 4.5] as const,
        ['muted', ground, 4.5] as const,
        ['accent', ground, 4.5] as const,
        ['control', ground, 3] as const,
    ]),
    ['success', 'success-bg', 4.5],
    ['danger', 'danger-bg', 4.5],
    ['warning', 'warning-bg', 4.5],
    // A bar's drawn part on a track in the page's ground or a card's, and a label in the text
    // color across both. The label on the track is text on a ground, above.
    ...['bg', 'surface'].map((track) => ['bar', track, 3] as const),
    ['fg', 'bar', 4.5],
];
