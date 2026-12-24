import { recordedTable } from '../../../scripts/record.mjs';
import { table } from '../../../scripts/summary.mjs';
import { median, PULLS, quantile } from './kept-focus-record.ts';

/**
 * The sheets record, written from its raw results alone.
 */

/** The rounds that count, and those before them that do not. */
export const ROUNDS = 180;
export const WARM = 6;
/** How many times slower the processor runs. */
export const THROTTLE = 4;
/** What the opened selectors have to save to stay, in milliseconds, as record 58 sets it. */
export const BAR = 10;

/** The source again is the control, which shows how far two pages of one form differ. */
export const FORMS = ['source', 'control', 'shipped'] as const;
type Form = (typeof FORMS)[number];

/** One round's time on styles in each form's page, in milliseconds. */
export type Times = Readonly<Record<Form, number>>;

/** The raw results: when and where the run was, and the pull request its branch is squashed into. */
export type SheetsRecord = {
    readonly recorded: {
        readonly date: string;
        readonly commit: string;
        readonly machine: string;
        readonly node: string;
    };
    readonly chromium: string;
    readonly pullRequest: number;
    readonly elements: number;
    readonly rounds: readonly Times[];
};

/** What a form saves beside the source in the same round, its median and the middle half. */
export const savedOf = (
    rounds: readonly Times[],
    form: Form
): { readonly median: number; readonly quartiles: readonly [number, number] } => {
    const saved = rounds.map((times) => times.source - times[form]);
    return { median: median(saved), quartiles: [quantile(saved, 0.25), quantile(saved, 0.75)] };
};

const ms = (value: number): string => `${value.toFixed(1)} ms`;

const NAMES: Readonly<Record<Form, string>> = {
    source: 'As the source writes them',
    control: 'The source again, as a control',
    shipped: 'As they ship',
};

/** The record's page, from its raw results. */
export const sheetsMarkdown = ({
    recorded,
    chromium,
    pullRequest,
    elements,
    rounds,
}: SheetsRecord): string => `# Sheets

Run \`npm run bench:sheets\` to reproduce it, with nothing else running. The raw results are in [sheets.json](sheets.json).

What a page saves by the form design-kit's sheets ship in. The build opens the selectors of \`base.css\` and \`components.css\`, as [record 58](../decisions/0058-the-build-opens-the-sheets-selectors.md) sets out, so a browser passes over more of the rules that cannot match an element. The benchmark draws every example the reference shows on one page of ${elements.toLocaleString('en-US')} elements, takes the body out and puts it back, and reads the time Chromium spends working out the styles of every element from new. The processor is slowed ${String(THROTTLE)} times, as Lighthouse slows a phone, and no sheet is read again, so the time to read one is not in it. A page saves this once, as its elements are first styled, and not on each press or key.

Each round times every form, the form that goes first taking turns, and ${String(ROUNDS)} rounds count after ${String(WARM)} that do not. A form's saving is the source's time less its own in the same round, given as the median and the middle half of the rounds. The control is the source's own sheets on a page of their own, so its saving is what chance gives. Record 58 takes the opened selectors out again where they save under ${String(BAR)} ms here and nothing in WebKit.

${recordedTable(recorded)}
Measured in Chromium ${chromium} at \`${recorded.commit}\` in [#${String(pullRequest)}](${PULLS}${String(pullRequest)}).

${table(
    ['Sheets', 'Time on styles', 'Saved', 'Middle half'],
    FORMS.map((form) => {
        const saved = savedOf(rounds, form);
        return [
            NAMES[form],
            ms(median(rounds.map((times) => times[form]))),
            form === 'source' ? '' : ms(saved.median),
            form === 'source' ? '' : saved.quartiles.map(ms).join(' to '),
        ];
    })
)}`;
