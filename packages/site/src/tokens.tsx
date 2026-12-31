import { Fragment, type ReactNode } from 'react';

import {
    colorOf,
    contrast,
    declaredIn,
    PAIRS,
    ROLES,
    type Theme,
    THEMES,
} from '../../design-kit/examples/palette.js';

/** The custom properties the tokens sheet declares, by name. */
export type Declared = ReturnType<typeof declaredIn>;

const THEME_NAMES = { light: 'Light', dark: 'Dark' } as const;

/** A role's value, a `light-dark()` of two colors, as the palette reads one. */
const TWO_COLORS = /^light-dark\(\s*#[\da-f]{6}\s*,\s*#[\da-f]{6}\s*\)$/i;

/**
 * The color roles the sheet itself declares, so the page shows the version it pins even when the
 * kit's sources have since gained or lost a role, each with what it draws where the palette says.
 */
export const rolesIn = (declared: Declared) =>
    [...declared]
        .filter(([, value]) => TWO_COLORS.test(value))
        .map(([name]) => {
            const role = name.replace(/^--dk-/, '');
            return { role, draws: ROLES.find(([each]) => each === role)?.[1] ?? '' };
        });

/**
 * The color roles by family, each under a heading of its own on the tokens page, by the id each
 * family is known by, the name its heading shows and the roles it holds, so a role a later version
 * adds joins the roles it is drawn beside.
 */
export const FAMILIES = [
    { id: 'backgrounds', name: 'Backgrounds', roles: ['bg', 'surface', 'raised'] },
    { id: 'text', name: 'Text', roles: ['fg', 'muted'] },
    { id: 'lines-and-controls', name: 'Lines and controls', roles: ['line', 'control', 'bar'] },
    { id: 'accent', name: 'Accent', roles: ['accent', 'on-accent', 'highlight'] },
    {
        id: 'status',
        name: 'Status',
        roles: ['success', 'success-bg', 'danger', 'danger-bg', 'warning', 'warning-bg'],
    },
] as const satisfies readonly { id: string; name: string; roles: readonly string[] }[];

/**
 * The family of a role. A role no family names stops the build, so a role a release adds is placed
 * in a family rather than shown under a heading of its own name.
 */
export const familyOf = (role: string): (typeof FAMILIES)[number] => {
    const found = FAMILIES.find(({ roles }) => (roles as readonly string[]).includes(role));
    if (found === undefined) throw new Error(`--dk-${role} is in no family of the tokens page`);
    return found;
};

/**
 * A column of a table, what its header shows where that is more than its name, and whether it holds
 * figures, which sit to the right.
 */
interface Column {
    readonly name: string;
    readonly label?: ReactNode;
    readonly figures?: boolean;
}

/**
 * A table the kit draws, titled, in a frame that scrolls inside itself on a narrow screen, with a
 * class of the site's where the page sizes it, and its first column pinned where each row's names
 * should stay in view as the rest scrolls under them.
 */
export const Table = ({
    id,
    title,
    columns,
    className,
    pinned = false,
    children,
}: {
    readonly id: string;
    readonly title: string;
    readonly columns: readonly Column[];
    readonly className?: string;
    readonly pinned?: boolean;
    readonly children: ReactNode;
}) => (
    <>
        <p className="dk-table-title" id={id}>
            {title}
        </p>
        <div className="dk-table-scroll" role="region" aria-labelledby={id} tabIndex={0}>
            <table
                className={['dk-table', pinned && 'dk-table-pinned', className]
                    .filter(Boolean)
                    .join(' ')}
                aria-labelledby={id}
            >
                <thead>
                    <tr>
                        {columns.map(({ name, label = name, figures = false }) => (
                            <th
                                key={name}
                                scope="col"
                                className={figures ? 'dk-table-number' : undefined}
                            >
                                {label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>{children}</tbody>
            </table>
        </div>
    </>
);

/**
 * Each color role as a card, under its family's heading: a swatch of it in light beside one in
 * dark, its name, what it draws, and its value in each theme under that theme's swatch, named by
 * the theme. The swatches say nothing a reader does not hear in the values, so a screen reader
 * passes them by. Each family's heading and list sit straight in the section, where design-kit
 * sizes a section's heading. A family the sheet declares no role of is left out.
 */
export const Colors = ({ declared }: { readonly declared: Declared }) => {
    const roles = rolesIn(declared);
    const families = new Set(roles.map(({ role }) => familyOf(role).id));
    return FAMILIES.filter(({ id }) => families.has(id)).map(({ id, name }) => (
        <Fragment key={id}>
            <h3>{name}</h3>
            <ul className="site-roles" role="list">
                {roles
                    .filter(({ role }) => familyOf(role).id === id)
                    .map(({ role, draws }) => (
                        <li key={role}>
                            <span className="site-role-swatches" aria-hidden="true">
                                {THEMES.map((theme) => (
                                    <span
                                        key={theme}
                                        className={`site-swatch site-swatch-${role} site-${theme}`}
                                    />
                                ))}
                            </span>
                            <code className="site-role-name">--dk-{role}</code>
                            <span className="site-role-draws">{draws}</span>
                            <span className="site-role-values dk-muted">
                                {THEMES.map((theme) => (
                                    <span key={theme} className={`site-role-${theme}`}>
                                        <span className="site-role-theme">
                                            {THEME_NAMES[theme]}
                                        </span>{' '}
                                        <code>{colorOf(declared, role, theme)}</code>
                                    </span>
                                ))}
                            </span>
                        </li>
                    ))}
            </ul>
        </Fragment>
    ));
};

/** A ratio to the two places the page shows, rounded down, so a pairing is never shown passing. */
const shown = (ratio: number) => Math.floor(ratio * 100) / 100;

/** The least a pairing has to spare in either theme, as a share of what it needs. */
const spareOf = (declared: Declared, front: string, back: string, needs: number) =>
    Math.min(
        ...THEMES.map((theme) =>
            shown(contrast(colorOf(declared, front, theme), colorOf(declared, back, theme)))
        )
    ) / needs;

/**
 * Each pairing whose colors the sheet declares, the drawn colors and the grounds it pairs them on,
 * each in the order of its tightest pairing in either theme, the least to spare first, so both
 * themes' grids keep one order, and what each drawn color needs, which is one ratio for every
 * ground it sits on.
 */
const gridOf = (declared: Declared) => {
    const roles = new Set(rolesIn(declared).map(({ role }) => role));
    const pairs = PAIRS.filter(([front, back]) => roles.has(front) && roles.has(back)).map(
        ([front, back, needs]) => ({
            front,
            back,
            needs,
            spare: spareOf(declared, front, back, needs),
        })
    );
    /** Each name the pairings give, in the order of its tightest pairing. */
    const tightestFirst = (name: (pair: (typeof pairs)[number]) => string) =>
        [...new Set(pairs.map(name))]
            .map((each) => ({
                each,
                spare: Math.min(
                    ...pairs.filter((pair) => name(pair) === each).map(({ spare }) => spare)
                ),
            }))
            .sort((a, b) => a.spare - b.spare)
            .map(({ each }) => each);
    const fronts = tightestFirst(({ front }) => front);
    const needs = new Map(
        fronts.map((front) => {
            const all = new Set(pairs.filter((pair) => pair.front === front).map((p) => p.needs));
            if (all.size !== 1) throw new Error(`--dk-${front} needs more than one ratio`);
            return [front, [...all][0] ?? 0];
        })
    );
    return {
        fronts,
        backs: tightestFirst(({ back }) => back),
        needs,
        has: (front: string, back: string) =>
            pairs.some((pair) => pair.front === front && pair.back === back),
    };
};

/**
 * A role's full name, which breaks only after its prefix, so a header can take two lines and stay
 * narrow.
 */
const Role = ({ role }: { readonly role: string }) => (
    <code>
        <span>--dk-</span>
        <wbr />
        <span>{role}</span>
    </code>
);

/**
 * The contrast of every pairing the palette is meant for, as a grid for each theme, the drawn
 * colors across the top and the grounds down the side, each in the order of its tightest pairing,
 * what each color needs in the first row, and in each cell that pairing's ratio to 1, rounded
 * down. A ground and a color the kit never pairs meet in a dash, which a screen reader reads as
 * words that say so. Each grid is titled for its theme by the title given, for a page that measures
 * a palette of its own, and the grounds stay pinned as the figures scroll on a phone.
 */
export const Contrast = ({
    declared,
    title = (theme) => `Contrast in the ${theme} theme, each ratio to 1, the least to spare first`,
}: {
    readonly declared: Declared;
    readonly title?: (theme: Theme) => string;
}) => {
    const { fronts, backs, needs, has } = gridOf(declared);
    return THEMES.map((theme) => (
        <Table
            key={theme}
            id={`contrast-${theme}-title`}
            title={title(theme)}
            className="site-contrast-table"
            pinned
            columns={[
                { name: 'Ground' },
                ...fronts.map((front) => ({
                    name: `--dk-${front}`,
                    label: <Role role={front} />,
                    figures: true,
                })),
            ]}
        >
            <tr>
                <th scope="row">Needs</th>
                {fronts.map((front) => (
                    <td key={front} className="dk-table-number">
                        {needs.get(front)?.toFixed(2)}
                    </td>
                ))}
            </tr>
            {backs.map((back) => (
                <tr key={back}>
                    <th scope="row">
                        <Role role={back} />
                    </th>
                    {fronts.map((front) => (
                        <td key={front} className="dk-table-number">
                            {has(front, back) ? (
                                shown(
                                    contrast(
                                        colorOf(declared, front, theme),
                                        colorOf(declared, back, theme)
                                    )
                                ).toFixed(2)
                            ) : (
                                <>
                                    <span aria-hidden="true">–</span>
                                    <span className="dk-visually-hidden">Not a pairing</span>
                                </>
                            )}
                        </td>
                    ))}
                </tr>
            ))}
        </Table>
    ));
};

/**
 * A value on one tidy line, as a sheet written across lines would not print it, its runs of space
 * made one and none left just inside its parentheses.
 */
const tidy = (value: string) =>
    value.replace(/\s+/g, ' ').replace(/\(\s/g, '(').replace(/\s\)/g, ')');

/** A spacing step, its name the scale's and its number the step. */
const SPACE = /^--dk-space-\d+$/;

/**
 * The steps the site's sheet has a class to draw, one for each, since a size can only reach an
 * element through a class under the page's policy. A step the pinned sheet adds fails the build
 * here, rather than drawing as an empty bar, until the sheet draws it too.
 */
const DRAWN = new Set(['1', '2', '3', '4', '5', '6', '7', '8']);

/** A step's own class, or a build that fails for a step the sheet cannot draw. */
const drawnAs = (name: string) => {
    const step = name.replace(/^--dk-space-/, '');
    if (!DRAWN.has(step)) throw new Error(`the site's sheet has no class to draw ${name}`);
    return `site-space-${step}`;
};

/**
 * The spacing scale, each step drawn to size as a bar the step long beside its name and its value,
 * one step to a line. Each bar takes its length from its own token by a class, as the page's policy
 * allows, so it is drawn from the pinned sheet. The bars say what the values say, so a screen
 * reader passes them by.
 */
export const Spaces = ({ declared }: { readonly declared: Declared }) => (
    <ul className="site-spaces" role="list">
        {[...declared]
            .filter(([name]) => SPACE.test(name))
            .map(([name, value]) => (
                <li key={name}>
                    <span className="site-space-room" aria-hidden="true">
                        <span className={`site-space-drawn ${drawnAs(name)}`} />
                    </span>
                    <code>{name}</code>
                    <span className="site-space-value dk-muted">{tidy(value)}</span>
                </li>
            ))}
    </ul>
);

/** A step of the type scale, its name the scale's and its step the size. */
const TEXT = /^--dk-text-[a-z0-9-]+$/;

/**
 * The steps of the type scale the site's sheet has a class to draw, one for each, as with the
 * spacing scale. A step the pinned sheet adds fails the build here until the sheet draws it too.
 * Code takes its size from the words around it, so it is drawn inside a sentence by the kit's own
 * rule for code, and the numeral by the kit's own class for it, with no class of the site's.
 */
const TEXT_DRAWN = new Set([
    'caption',
    'small',
    'body',
    'lead',
    'title',
    'heading',
    'display',
    'hero',
    'numeral',
    'code',
]);

/** A type step's sample, drawn at its size, or a build that fails for a step the sheet cannot draw. */
const sampleOf = (name: string) => {
    const step = name.replace(/^--dk-text-/, '');
    if (!TEXT_DRAWN.has(step)) throw new Error(`the site's sheet has no class to draw ${name}`);
    if (step === 'code') {
        return (
            <span className="site-type-sample">
                Run <code>npm test</code> first
            </span>
        );
    }
    if (step === 'numeral') return <span className="site-type-sample dk-numeral">212</span>;
    return <span className={`site-type-sample site-text-${step}`}>Round 3 is saved</span>;
};

/**
 * The type scale, each step drawn as words at its size beside its name and its value, each taking
 * its size from its own token by a class, as the page's policy allows, so it is drawn from the
 * pinned sheet. The words say nothing the name and value do not, so a screen reader passes them by.
 */
export const TypeScale = ({ declared }: { readonly declared: Declared }) => (
    <ul className="site-type" role="list">
        {[...declared]
            .filter(([name]) => TEXT.test(name))
            .map(([name, value]) => (
                <li key={name}>
                    <span className="site-type-room" aria-hidden="true">
                        {sampleOf(name)}
                    </span>
                    <code>{name}</code>
                    <span className="site-type-value dk-muted">{tidy(value)}</span>
                </li>
            ))}
    </ul>
);

/**
 * The groups the tokens the color roles and the spacing scale leave out are shown in, by the id
 * each heading carries, its name, the title of its table and the tokens it holds. The type scale's
 * own steps are drawn rather than listed, so the type table holds the rest of the type tokens.
 */
export const SCALE_GROUPS = [
    {
        id: 'type',
        name: 'Type',
        title: 'Line heights, weights, tracking and faces',
        holds: /^--dk-(leading|weight|tracking|font)-/,
    },
    { id: 'radius', name: 'Radius', title: 'Every radius', holds: /^--dk-radius(-|$)/ },
    {
        id: 'motion',
        name: 'Motion and waits',
        title: 'Every duration and wait',
        holds: /^--dk-(duration-|wait$)/,
    },
    {
        id: 'sizes',
        name: 'Sizes',
        title: 'Every other size',
        worked: 'Every size worked out from other tokens or the screen',
        holds: /^--dk-(ring|indicator|field|button-block|target|strip|measure|column|app|dialog|space-\d+-held|safe|sticky|band|card|icon|flow)(-|$)/,
    },
    {
        id: 'layers',
        name: 'Shadows, stacking and grounds',
        title: 'Every shadow, stack and ground',
        holds: /^--dk-(shadow-|scrim$|stack-|ground(-|$))/,
    },
] as const;

export type ScaleGroup = (typeof SCALE_GROUPS)[number]['id'];

/** A group that splits its sizes worked out from the rest, with a title of their own. */
type WorkedGroup = Extract<(typeof SCALE_GROUPS)[number], { worked: string }>['id'];

/**
 * The group a token is shown in, or a build that fails for one no group holds, rather than a token
 * the page leaves out.
 */
const groupOfToken = (name: string): ScaleGroup => {
    const found = SCALE_GROUPS.find(({ holds }) => holds.test(name));
    if (found === undefined) throw new Error(`the tokens page shows ${name} in no group`);
    return found.id;
};

/**
 * A value worked out from other tokens or from the screen, rather than set directly: one that calls
 * a function of CSS's, such as a token by var(), or that is sized by the viewport.
 */
const WORKED = /\b(?:var|env|calc|min|max|minmax|clamp|round)\(|\d[dsl]?v[wh]\b/;

/** Whether a value is worked out from other tokens or from the screen. */
export const workedOut = (value: string) => WORKED.test(value);

/** The title of a group's sizes worked out, or a build that fails for a group with none. */
const workedTitleOf = (group: WorkedGroup) => {
    const found = SCALE_GROUPS.find(({ id }) => id === group);
    if (found === undefined || !('worked' in found)) {
        throw new Error(`the ${group} group has no title for its sizes worked out`);
    }
    return found.worked;
};

/**
 * Every token of a group the color roles, the spacing scale and the type scale leave out, by name,
 * with its value on one tidy line. A group with a title for its sizes worked out from other tokens
 * or the screen can show only the rest, set directly, or only those, under that title.
 */
export const Scale = (
    props: { readonly declared: Declared } & (
        | { readonly group: ScaleGroup; readonly show?: 'all' }
        | { readonly group: WorkedGroup; readonly show: 'set' | 'worked' }
    )
) => {
    const { declared, group, show = 'all' } = props;
    const title =
        props.show === 'worked'
            ? workedTitleOf(props.group)
            : (SCALE_GROUPS.find(({ id }) => id === group) ?? SCALE_GROUPS[0]).title;
    return (
        <Table
            id={show === 'worked' ? `${group}-worked-title` : `${group}-title`}
            title={title}
            className="site-scale-table"
            columns={[{ name: 'Token' }, { name: 'Value' }]}
        >
            {[...declared]
                .filter(
                    ([name, value]) =>
                        !TWO_COLORS.test(value) &&
                        !SPACE.test(name) &&
                        !TEXT.test(name) &&
                        groupOfToken(name) === group &&
                        (show === 'all' || workedOut(value) === (show === 'worked'))
                )
                .map(([name, value]) => (
                    <tr key={name}>
                        <th scope="row">
                            <code>{name}</code>
                        </th>
                        <td>
                            <code>{tidy(value)}</code>
                        </td>
                    </tr>
                ))}
        </Table>
    );
};
