import type { ReactNode } from 'react';

/*
 * The drawing on the page for an address the site does not have: design-kit's pieces in a grid,
 * with one place empty and its tile lying outside it. Its colors are tokens, so it follows the
 * theme. Everything in it, the turned tile too, is inside the frame, so it scrolls no page sideways.
 */

type Color =
    | 'accent'
    | 'on-accent'
    | 'highlight'
    | 'success'
    | 'danger'
    | 'fg'
    | 'bg'
    | 'surface'
    | 'line'
    | 'control';

const paint = (color: Color) => `var(--dk-${color})`;

/** A tile's side, and how far each tile starts from the one before it. */
const TILE = 100;
const STEP = 108;

interface BoxProps {
    readonly at: readonly [x: number, y: number];
    readonly size: readonly [width: number, height: number];
    readonly fill: Color;
    readonly radius?: number;
    /** The color of its edge, none unless set. */
    readonly edge?: Color;
}

const Box = ({ at: [x, y], size: [width, height], fill, radius = 3, edge }: BoxProps) => (
    <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={radius}
        fill={paint(fill)}
        stroke={edge === undefined ? undefined : paint(edge)}
        strokeWidth={edge === undefined ? undefined : 1.5}
    />
);

/** A bar that stands for a line of words. */
const Words = ({
    at,
    width,
    fill = 'control',
}: Pick<BoxProps, 'at'> & { readonly width: number; readonly fill?: Color }) => (
    <Box at={at} size={[width, 4]} fill={fill} radius={2} />
);

/** The lines inside a drawn page or table. */
const Rules = ({ path }: { readonly path: string }) => (
    <path d={path} stroke={paint('control')} strokeWidth={1.5} />
);

/** What each tile in place shows, in the order the grid reads. */
const PIECES: readonly (readonly [name: string, drawn: ReactNode])[] = [
    [
        'colors',
        (['accent', 'highlight', 'success', 'danger', 'fg'] as const).map((color, index) => (
            <Box key={color} at={[14 + index * 15, 34]} size={[12, 32]} fill={color} />
        )),
    ],
    [
        'type',
        <>
            <text
                x={50}
                y={54}
                textAnchor="middle"
                fontSize={34}
                fontWeight={600}
                fill={paint('fg')}
            >
                Aa
            </text>
            <Words at={[28, 66]} width={44} />
        </>,
    ],
    [
        'buttons',
        <>
            <Box at={[24, 22]} size={[52, 24]} fill="accent" radius={4} />
            <Words at={[37, 32]} width={26} fill="on-accent" />
            <Box at={[24, 54]} size={[52, 24]} fill="bg" radius={4} edge="control" />
            <Words at={[37, 64]} width={26} fill="fg" />
        </>,
    ],
    [
        'checkboxes',
        <>
            <Box at={[24, 26]} size={[18, 18]} fill="accent" />
            <path
                d="m28.5 35 3.5 3.5 6-7"
                fill="none"
                stroke={paint('on-accent')}
                strokeWidth={2.5}
            />
            <Words at={[50, 33]} width={26} />
            <Box at={[24, 56]} size={[18, 18]} fill="bg" edge="control" />
            <Words at={[50, 63]} width={26} />
        </>,
    ],
    [
        'steps',
        [28, 50, 72].map((y, index) => (
            <g key={y}>
                <circle
                    cx={24}
                    cy={y}
                    r={5}
                    fill={paint(index === 0 ? 'accent' : 'surface')}
                    stroke={paint('accent')}
                    strokeWidth={2}
                />
                <Words at={[38, y - 2]} width={42} />
            </g>
        )),
    ],
    [
        'columns',
        <>
            <Box at={[16, 20]} size={[68, 14]} fill="accent" />
            {[16, 40, 64].map((x) => (
                <Box key={x} at={[x, 42]} size={[20, 38]} fill="control" />
            ))}
        </>,
    ],
    [
        'page',
        <>
            <Box at={[16, 18]} size={[68, 64]} fill="bg" radius={4} edge="control" />
            <Rules path="M16 34h68" />
            <Words at={[23, 24]} width={16} fill="accent" />
            <Words at={[24, 44]} width={50} />
            <Words at={[24, 56]} width={36} />
        </>,
    ],
    [
        'table',
        <>
            <Box at={[14, 20]} size={[72, 60]} fill="bg" radius={4} edge="control" />
            <Rules path="M14 35h72M14 50h72M14 65h72" />
            {[25.5, 40.5, 55.5, 70.5].map((y, index) => (
                <g key={y}>
                    <Words at={[21, y]} width={24} fill={index === 0 ? 'fg' : 'control'} />
                    <Words at={[65, y]} width={14} fill={index === 0 ? 'fg' : 'accent'} />
                </g>
            ))}
        </>,
    ],
];

/** The drawing and its caption. */
export const LooseTile = () => (
    <figure className="site-loose-tile">
        <svg
            viewBox="0 0 364 364"
            role="img"
            aria-label="A grid of design-kit pieces with one space empty, and a tile marked 404 lying outside it."
            focusable="false"
        >
            {PIECES.map(([name, drawn], index) => (
                <g
                    key={name}
                    transform={`translate(${String((index % 3) * STEP + 1)} ${String(Math.floor(index / 3) * STEP + 1)})`}
                >
                    <rect
                        width={TILE}
                        height={TILE}
                        rx={6}
                        fill={paint('surface')}
                        stroke={paint('line')}
                    />
                    {drawn}
                </g>
            ))}
            <rect
                x={2 * STEP + 1}
                y={2 * STEP + 1}
                width={TILE}
                height={TILE}
                rx={6}
                fill="none"
                stroke={paint('control')}
                strokeWidth={1.5}
                strokeDasharray="7 5"
            />
            <g transform="translate(305 305) rotate(14)">
                <rect x={-48} y={-48} width={96} height={96} rx={6} fill={paint('accent')} />
                <text
                    y={11}
                    textAnchor="middle"
                    fontSize={32}
                    fontWeight={600}
                    fill={paint('on-accent')}
                >
                    404
                </text>
            </g>
        </svg>
        <figcaption className="dk-muted">A little outside the grid.</figcaption>
    </figure>
);
