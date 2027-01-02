import {
    Button,
    Callout,
    CheckboxField,
    type Choice,
    ChoiceField,
    CopyButton,
    CopyStatus,
    ErrorSummary,
    type ErrorSummaryProps,
    InputField,
    PortfolioStrip,
    Progress,
    SelectField,
    SliderField,
    StatusLine,
    StepperField,
    type SummaryError,
    TextareaField,
    ValueField,
    type ArrivalKey,
    type FocusAfterDraw,
    type ProgressProps,
    StatusProvider,
    type StatusProviderProps as ProviderProps,
    ThemeSwitch,
    Toast,
    useArrivalFocus,
    useBusy,
    useFocusAfterDraw,
    useFormRefusal,
    useKeptFocus,
    usePopover,
    useProgress,
    useRoving,
    useSaid,
    useStatus,
} from '@jasonsdevspace/design-kit/react';
import {
    activeOf,
    attachBusy,
    attachContents,
    attachCopyButton,
    attachForm,
    type Failure,
    type FailureWords,
    type FieldFailure,
    attachPanel,
    attachPopover,
    attachProgress,
    attachRemoteScreen,
    attachRoving,
    attachSiteHeader,
    attachSitePages,
    attachStatus,
    attachStepper,
    attachThemeSwitch,
    focusOnArrival,
    keepFocus,
    moveFocus,
    pageWindow,
    waitOf,
    type PageGap,
    type ArrivalOptions,
    type AttachOptions,
    type BusyOptions,
    type CopyOptions,
    type CopySayOptions,
    type FocusTarget,
    type FormOptions,
    type KeptFocusOptions,
    type MoveFocusOptions,
    type PanelControl,
    type ProgressOptions,
    type Refuse,
    type RemoteKey,
    type RemoteOptions,
    type RemotePointer,
    type RemoteScreen,
    type RovingOptions,
    type RovingOrientation,
    type Say,
    type SayOptions,
    type SetPanel,
    type StepperOptions,
    type StepperStep,
} from '@jasonsdevspace/design-kit/controls';
import { type Theme, THEME_KEY, themeScript, THEMES } from '@jasonsdevspace/design-kit/theme';
import {
    browserFloor,
    lightningcssFloor,
    themeScriptHash,
    themeScriptPlugin,
} from '@jasonsdevspace/design-kit/vite';
import '@jasonsdevspace/design-kit/arrival-presses';
import { createElement, createRef, type RefCallback } from 'react';
import type { UserConfig } from 'vite';

/*
 * Compiled in the same empty project as consumer.mjs, against the installed package, once as Node
 * resolves it and once as a bundler does. It fails if the types do not ship or do not resolve, or
 * if a theme's type, the plugin's or a component's props have quietly become `any`. The bare
 * import of the presses for focus on arrival fails too if its entry does not resolve. Declaration
 * files are skipped, since the plugin's types name Vite's, and Vite's own need Node's types and a
 * newer library than this check compiles against.
 */

export const first: Theme = THEMES[0];
export const key: string = THEME_KEY;
export const inline: string = `<script>${themeScript}</script>`;
export const source: string = themeScriptHash;

// The floor goes straight into a Vite build's target, and into Lightning CSS's targets.
export const config: UserConfig = {
    build: { target: browserFloor() },
    css: { transformer: 'lightningcss', lightningcss: { targets: lightningcssFloor() } },
};

// @ts-expect-error The floor is a list of strings, so its entries are real rather than `any`.
export const notATarget: number = browserFloor()[0];

// @ts-expect-error A theme is light or dark, so the types are real rather than `any`.
export const wrong: Theme = 'sepia';

// @ts-expect-error The plugin is a Vite plugin, so its name is a string rather than `any`.
export const notAName: number = themeScriptPlugin().name;

// @ts-expect-error The strip needs the demo's explainer and source, so its props are real too.
export const stripWithout = PortfolioStrip({});

// @ts-expect-error Switches in the strip need the name their landmark is read by.
export const unnamedTools = PortfolioStrip({ about: './about/', source: './', tools: 'Tour' });
export const namedTools = PortfolioStrip({
    about: './about/',
    source: './',
    tools: 'Tour',
    toolsLabel: 'Settings',
});

// The switch, the copy button, the status line and the toast take a ref and a page's class.
export const switchRef = ThemeSwitch({ ref: createRef<HTMLDivElement>(), className: 'site' });
export const copyRef = CopyButton({ name: 'email', ref: createRef<HTMLButtonElement>() });
export const statusRef = CopyStatus({ ref: createRef<HTMLParagraphElement>() });
export const lineRef = StatusLine({ ref: createRef<HTMLParagraphElement>(), className: 'screen' });
export const toastRef = Toast({ ref: createRef<HTMLDivElement>(), className: 'site' });
// A label that is more than words needs a subject, so the buttons are named for their field.
const boldLabel = createElement('b', null, 'Bid');
// @ts-expect-error The buttons would be named Lower and Raise alone.
export const unnamedStepper = StepperField({ label: boldLabel, min: 0, max: 10 });
export const namedStepper = StepperField({ label: boldLabel, subject: 'the bid', min: 0, max: 10 });
export const stepperRef = StepperField({
    label: 'Bid',
    min: 0,
    max: 10,
    ref: createRef<HTMLInputElement>(),
});

// A slider names its words, and hands the value to a page once the visitor lets go.
export const slider = SliderField({
    label: 'Picture quality',
    words: 'High',
    min: 1,
    max: 4,
    defaultValue: 3,
    onCommit: (quality: number) => quality,
    ref: createRef<HTMLInputElement>(),
});
// @ts-expect-error A slider's value in words is the page's, so it is never left out.
export const wordless = SliderField({ label: 'Picture quality', min: 1, max: 4 });
// A slider always holds a value, so it is marked optional or not at all.
export const optionalSlider = SliderField({ label: 'Volume', words: 'Half', mark: 'optional' });
// @ts-expect-error ARIA gives a slider no aria-required, so it is never marked required.
export const requiredSlider = SliderField({ label: 'Volume', words: 'Half', mark: 'required' });
// @ts-expect-error The field draws a range input, so its type is not a page's to set.
export const typed = SliderField({ label: 'Volume', words: 'Half', type: 'number' });

// @ts-expect-error A copy button's ref is the button drawn, not some other element.
export const wrongCopy = CopyButton({ name: 'email', ref: createRef<HTMLDivElement>() });

// @ts-expect-error A field needs its label, so its props are real too.
export const fieldWithout = InputField({});

// @ts-expect-error The one action a view leads with is not a switch.
export const accentToggle = Button({ accent: true, pressed: true });

// @ts-expect-error The one action a view leads with is not drawn as a link.
export const accentText = Button({ accent: true, text: true });

// A large button and a text button take their props, and a wrapper can hand each on as undefined.
const grown: boolean | undefined = undefined;
export const wayIn = Button({ large: grown, children: 'Try it' });
export const link = Button({ text: true, children: 'Show the markup' });
export const linkOrNot = Button({ text: grown, children: 'Show the markup' });

// @ts-expect-error A text button is not a toggle.
export const textToggle = Button({ text: true, pressed: true });

// The current place takes current, as a button or drawn as a link.
export const currentPage = Button({ current: 'page', children: '2' });
export const currentLink = Button({ text: true, current: 'step', children: 'Delivery' });

// @ts-expect-error The current place is not a switch.
export const currentToggle = Button({ current: 'page', pressed: true });

// @ts-expect-error The one action a view leads with is not a place.
export const currentAccent = Button({ accent: true, current: 'page' });

// @ts-expect-error A button says it is the current place by current, not aria-current.
export const nativeCurrent = Button({ pressed: true, 'aria-current': 'page' });

// @ts-expect-error A text button is not large.
export const textLarge = Button({ text: true, large: true });

// A small button is a text button, and a wrapper can hand its prop on.
export const showMore = Button({ text: true, small: true, children: 'Show more' });
export const showMoreOrNot = Button({ text: true, small: grown, children: 'Show more' });

// @ts-expect-error A small button is a text button.
export const smallAlone = Button({ small: true, children: 'Show more' });

// @ts-expect-error A quiet button keeps its square, so it is never small.
export const smallQuiet = Button({ text: true, quiet: true, small: true });

// A quiet button is a text button, and a wrapper can hand its prop on.
export const close = Button({ text: true, quiet: true, children: 'Close' });
export const closeOrNot = Button({ text: true, quiet: grown, children: 'Close' });

// @ts-expect-error A quiet button is a text button.
export const quietAlone = Button({ quiet: true });

// @ts-expect-error A Close always closes, so a quiet button is never off.
export const quietOff = Button({ text: true, quiet: true, off: true });

// A tall button takes its prop alone or with the large button's, and a wrapper can hand it on.
export const tallLead = Button({
    tall: true,
    large: grown,
    accent: true,
    children: 'Save the round',
});

// @ts-expect-error A text button is not tall.
export const textTall = Button({ text: true, tall: true });

// A full button goes with the accent, large and tall, and a wrapper can hand its prop on.
export const panelAction = Button({ full: true, accent: true, large: true, children: 'Continue' });
export const panelActionOrNot = Button({ full: grown, children: 'Continue' });

// @ts-expect-error A text button keeps its link's width, so it is never full.
export const textFull = Button({ text: true, full: true });

// A page moves focus to a button through its ref, which the props name as the button drawn.
export const opener = Button({ ref: createRef<HTMLButtonElement>(), children: 'Tour' });

// @ts-expect-error A button's ref is the button drawn, not some other element.
export const wrongRef = Button({ ref: createRef<HTMLInputElement>(), children: 'Tour' });

// A page moves focus to a field through its ref, which the props name as the control drawn.
export const nameField = InputField({ ref: createRef<HTMLInputElement>(), label: 'Name' });
export const sizeField = SelectField({ ref: createRef<HTMLSelectElement>(), label: 'Size' });
export const noteField = TextareaField({ ref: createRef<HTMLTextAreaElement>(), label: 'Note' });

// @ts-expect-error A textarea field's ref is the textarea drawn, not some other element.
export const wrongNote = TextareaField({ ref: createRef<HTMLInputElement>(), label: 'Note' });

// A value's ref is the textarea drawn, and it is read only and one row by its nature.
export const roundValue = ValueField({ ref: createRef<HTMLTextAreaElement>(), label: 'Round' });

// @ts-expect-error A value's ref is the textarea drawn, not some other element.
export const wrongValue = ValueField({ ref: createRef<HTMLInputElement>(), label: 'Round' });

// @ts-expect-error A value is read only by its nature, so it takes no readOnly.
export const editableValue = ValueField({ label: 'Round', readOnly: false });

// @ts-expect-error An input field's ref is the input drawn, not some other element.
export const wrongField = InputField({ ref: createRef<HTMLSelectElement>(), label: 'Name' });

// @ts-expect-error A select field's ref is the select drawn, not some other element.
export const wrongSelect = SelectField({ ref: createRef<HTMLInputElement>(), label: 'Size' });

// A choice field needs its name and its choices beside its label, and its ref is the fieldset drawn.
export const rules = ChoiceField({
    ref: createRef<HTMLFieldSetElement>(),
    label: 'Rule',
    name: 'rule',
    choices: [{ value: 'pin', label: 'Pin' }],
});

// @ts-expect-error A choice field needs its choices, so its props are real too.
export const choicesWithout = ChoiceField({ label: 'Rule', name: 'rule' });

export const roledChoices = ChoiceField({
    label: 'Rule',
    name: 'rule',
    choices: [],
    // @ts-expect-error The set's role follows its type.
    role: 'group',
});

// A checkbox field needs only its label, and its ref is the box drawn.
export const setting = CheckboxField({
    ref: createRef<HTMLInputElement>(),
    label: 'Score the last round double',
    hint: 'Every bid in round 10 counts twice',
});

export const typedSetting = CheckboxField({
    label: 'Score the last round double',
    // @ts-expect-error A checkbox field's type is a checkbox.
    type: 'radio',
});

export const wrongSetting = CheckboxField({
    // @ts-expect-error A checkbox field's ref is the box drawn, not a fieldset.
    ref: createRef<HTMLFieldSetElement>(),
    label: 'Score the last round double',
});

// A choice that is off for now keeps its place, and a wrapper can hand its prop on.
export const offChoices = ChoiceField({
    label: 'Brand',
    name: 'brand',
    type: 'checkbox',
    choices: [
        { value: 'acme', label: 'Acme', disabled: grown },
        { value: 'bolt', label: 'Bolt', off: grown },
    ],
});

export const offAndDisabled = ChoiceField({
    label: 'Brand',
    name: 'brand',
    choices: [
        // @ts-expect-error A choice is off for now or never, not both.
        { value: 'bolt', label: 'Bolt', off: true, disabled: true },
    ],
});

// A checkbox field that is off for now keeps its place, and a wrapper can hand its prop on.
export const offSetting = CheckboxField({ label: 'Let a player skip a round', off: grown });

// @ts-expect-error A checkbox field is off for now or never, not both.
export const offAndDisabledSetting = CheckboxField({ label: 'Skip', off: true, disabled: true });

/** A wrapper's own props, handing on whether a choice is off and whether it is disabled. */
const handed: { readonly off: boolean; readonly disabled: boolean } = {
    off: grown === true,
    disabled: grown === false,
};

export const handedChoices = ChoiceField({
    label: 'Brand',
    name: 'brand',
    choices: [
        // @ts-expect-error Two booleans handed on could both be true.
        { value: 'bolt', label: 'Bolt', off: handed.off, disabled: handed.disabled },
    ],
});

// @ts-expect-error Two booleans handed on could both be true.
export const handedSetting = CheckboxField({ label: 'Skip', ...handed });

/** A choice with its gloss taken out, by an omit that keeps the union's two forms apart. */
type Without<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
const kept: Without<Choice, 'hint'> = { value: 'bolt', label: 'Bolt', off: grown };
const merged: Omit<Choice, 'hint'> = { value: 'bolt', label: 'Bolt', off: grown };

// An omit that distributes over the union keeps a choice a choice.
export const keptChoices = ChoiceField({ label: 'Brand', name: 'brand', choices: [kept] });

export const mergedChoices = ChoiceField({
    label: 'Brand',
    name: 'brand',
    // @ts-expect-error A plain Omit merges the union's two forms into one a choice does not take.
    choices: [merged],
});

// @ts-expect-error A read-only checkbox field is never off, since nothing presses it.
export const offShown = CheckboxField({ label: 'Skip', readOnly: true, off: true });

export const wrongChoices = ChoiceField({
    // @ts-expect-error A choice field's ref is the fieldset drawn, not a control.
    ref: createRef<HTMLInputElement>(),
    label: 'Rule',
    name: 'rule',
    choices: [],
});

// @ts-expect-error A callout's tone is one of four.
export const loud = Callout({ tone: 'sepia' });

// A wrapper hands on an optional prop it may not have been given, as undefined, and it compiles.
const given: 'about' | undefined = undefined;
export const handedOn = PortfolioStrip({ about: './about/', source: './', current: given });

// A callout takes an id, a page's class and a ref, as a button and a field do.
export const summary = Callout({
    ref: createRef<HTMLDivElement>(),
    id: 'problems',
    className: 'summary',
    title: 'Two problems',
});

// A wrapper hands on a button's accent as it got it, and it compiles.
const lead: true | undefined = undefined;
export const handedAccent = Button({ accent: lead, children: 'Save rule' });

// A panel's button returns the set that opens or closes the panel and the detach that lets it go.
export const panelOf = (button: HTMLButtonElement): PanelControl => attachPanel(button);
export const setOf = (button: HTMLButtonElement): SetPanel => attachPanel(button).set;

// @ts-expect-error A panel opens or closes by a boolean.
export const setByWord = (set: SetPanel) => set('open');

// A button whose panel opens under it returns the function that takes it down, and takes a signal.
export const popoverOf = (button: HTMLButtonElement, signal: AbortSignal): (() => void) =>
    attachPopover(button, { signal });

// A site header's pages button returns the function that takes it down, and takes a signal.
export const sitePagesOf = (button: HTMLButtonElement, signal: AbortSignal): (() => void) =>
    attachSitePages(button, { signal });

// A page's contents return the function that takes them down, and take a signal.
export const contentsOf = (nav: HTMLElement, signal: AbortSignal): (() => void) =>
    attachContents(nav, { signal });

// A pinned site header returns the function that takes it down, and takes a signal.
export const siteHeaderOf = (header: HTMLElement, signal: AbortSignal): (() => void) =>
    attachSiteHeader(header, { signal });

// A copy button's options can be built apart from the call, as their type is exported.
const copying: CopyOptions = { source: () => document.body, status: document.body };
export const copyOf = (button: HTMLButtonElement): (() => void) =>
    attachCopyButton(button, copying);

// A theme switch and a copy button take the signal that takes them down, which may be undefined.
const until: AttachOptions = { signal: undefined };
export const switchUntil = (element: HTMLElement, signal: AbortSignal): (() => void) =>
    attachThemeSwitch(element, { signal });
export const switchKept = (element: HTMLElement): (() => void) => attachThemeSwitch(element, until);
export const copyUntil = (button: HTMLButtonElement, signal: AbortSignal): (() => void) =>
    attachCopyButton(button, { ...copying, signal });

// @ts-expect-error A copy button's status is an element, never its words.
export const copyingWords: CopyOptions = { source: () => document.body, status: 'Copied.' };

// A copy button speaks through a page's own say in place of a line, or beside a line it leaves
// unused, and a page whose say may be undefined gives its line too.
export const copySaying = (button: HTMLButtonElement, say: Say, line: HTMLElement): void => {
    const saying: CopySayOptions = { source: () => document.body, say };
    attachCopyButton(button, saying);
    attachCopyButton(button, { ...saying, status: null });
    attachCopyButton(button, { ...saying, status: line });
};
export const copyMaybeSaying = (button: HTMLButtonElement, say: Say | undefined): (() => void) =>
    attachCopyButton(button, { ...copying, say });

// A copy button with nothing to speak through would copy in silence.
const silent = { source: () => document.body };
export const copySilent = (button: HTMLButtonElement): void => {
    // @ts-expect-error It takes a line or a say.
    attachCopyButton(button, silent);
};

// A page's own options can extend a copy button's and read its line as an element.
interface OwnCopyOptions extends CopyOptions {
    readonly name: string;
}
export const copyOwn = (button: HTMLButtonElement, options: OwnCopyOptions): string => {
    attachCopyButton(button, options);
    return options.status.className;
};

// A stepper takes a page's own line and its words after the value, and returns what takes it away.
const tricks: StepperOptions = { status: null, words: (value: string) => `${value} in all.` };
export const stepperOf = (stepper: HTMLElement): (() => void) => attachStepper(stepper, tricks);

// A stepper's line and words may be undefined, as a page's optional ones are, and it speaks
// through a page's own say.
export const stepperSaying = (
    stepper: HTMLElement,
    line: HTMLElement | undefined,
    words: ((value: string) => string) | undefined,
    say: Say
): (() => void) => attachStepper(stepper, { status: line, words, say });

// A field's dk-step listener reads the press it asks about with no cast, and cannot change it.
export const stepAsked = (field: HTMLInputElement): void => {
    field.addEventListener('dk-step', (event) => {
        const asked: StepperStep = event.detail;
        const value: string = event.detail.value;
        const raise: boolean = event.detail.raise;
        if (raise && value === asked.value) event.preventDefault();
        // @ts-expect-error The press's detail is read only.
        event.detail.value = '';
    });
};

// A status line says at once, or waits for its words to settle, and says nothing back.
export const sayOf = (line: HTMLElement): Say => attachStatus(line);
export const settled = (say: Say): void => {
    say('3 tricks still to enter.', { settle: 700 });
};

// @ts-expect-error A settle is a number of milliseconds.
export const settledByWord = (say: Say) => say('Saved.', { settle: 'soon' });

// Focus moves to an element or an id, with fallbacks, and the request can be called off.
export const cancelOf = (heading: HTMLElement): (() => void) =>
    moveFocus('remove-ben', { fallbacks: [heading, null] });

// A view's heading takes focus on an arrival a press brought, from where focus was as it began.
export const arrivalOf = (heading: HTMLElement, from: Element | null): (() => void) =>
    focusOnArrival(() => heading, { from });

// A view drawn before whose key changed takes focus for a press still standing, Back or Forward.
export const changedOf = (heading: HTMLElement): (() => void) =>
    focusOnArrival(heading, { changed: true, fallbacks: [null] });

// An arrival always scrolls to where it puts focus.
export const stillArrivalOf = (heading: HTMLElement): (() => void) =>
    // @ts-expect-error A new view brings focus into view, so an arrival takes no preventScroll.
    focusOnArrival(heading, { preventScroll: true });

// A part keeps focus on the page once its focused control goes, with fallbacks and a signal, and
// gives back what takes its watch down.
export const keptOf = (
    part: HTMLElement,
    heading: HTMLElement,
    signal: AbortSignal
): (() => void) => {
    const options: KeptFocusOptions = {
        fallbacks: ['results', null],
        preventScroll: 'fallbacks',
        signal,
    };
    return keepFocus(part, () => heading, options);
};

// @ts-expect-error A kept part lands only where focus was lost, so it takes no from.
export const keptFrom = (part: HTMLElement) => keepFocus(part, 'results', { from: null });

// The numbers a row of page numbers shows, each a page or the first and last of a run left out.
export const shownOf = (current: number, total: number): readonly (number | PageGap)[] =>
    pageWindow(current, total);

// @ts-expect-error A run left out holds its first and last page alone.
export const gapOf: PageGap = [2, 3, 4];

// A form refused once its errors are drawn, said on a line or through a page's own say.
export const refuseOf = (form: HTMLElement, line: HTMLElement): Refuse =>
    attachForm(form, { status: line, summary: () => null });

// A refusal made later than it was asked, from where focus stood then, inside a shadow root too.
export const laterRefusalOf = (refuse: Refuse, from: Element | null = activeOf()): (() => void) =>
    refuse({ from });

// A form's failures take the page's words, or go to a page that draws them itself.
export const checkedOf = (form: HTMLFormElement, words: FailureWords): Refuse =>
    attachForm(form, {
        errorWords: { ...words, rangeUnderflow: (control) => `At least ${control.id}.` },
        invalid: (failures: readonly FieldFailure[]) => {
            const first: Failure | undefined = failures[0]?.failure;
            void first;
        },
    });

// A page that builds a summary takes a second list, every failure with the words its field shows.
export const summedOf = (form: HTMLFormElement, listed: string[]): Refuse =>
    attachForm(form, {
        invalid: (failures: readonly FieldFailure[], shown: readonly FieldFailure[]) => {
            listed.splice(0, listed.length, ...shown.map(({ words }) => words));
            void failures;
        },
    });

// The same failures by the name to write, whose second list holds failures too.
export const heardOf = (form: HTMLFormElement, listed: string[]): Refuse =>
    attachForm(form, {
        onInvalid: (failures, shown) => {
            listed.splice(0, listed.length, ...[...failures, ...shown].map(({ words }) => words));
        },
    });

export const onlyWords: FormOptions = {
    // @ts-expect-error The second list holds failures, not words.
    onInvalid: (_: readonly FieldFailure[], shown: readonly string[]) => shown,
};

export const wordsOnly: FormOptions = {
    // @ts-expect-error The second list holds failures, not words.
    invalid: (_: readonly FieldFailure[], shown: readonly string[]) => shown,
};

// A summary takes the failures as they are handed, or an error a page writes by its field's id.
export const listed = (shown: readonly FieldFailure[], props: ErrorSummaryProps) => {
    const own: SummaryError = { field: 'email', name: 'Email', words: 'Already invited.' };
    const names: readonly string[] = shown.map(({ name }) => name);
    return [
        ErrorSummary({ ...props, errors: [...shown, own], title: names[0], headingLevel: 3 }),
        // @ts-expect-error A summary takes its role from nowhere, since nothing in it is live.
        ErrorSummary({ errors: shown, role: 'alert' }),
        // @ts-expect-error An error says what is wrong.
        ErrorSummary({ errors: [{ field: 'email' }] }),
    ];
};

// @ts-expect-error A failure is named as validity names it.
export const misnamed: FailureWords = { missing: 'Enter it.' };

// A group of cells takes its orientation, its current cell and what to do as focus moves.
const tabs: RovingOptions = {
    orientation: 'horizontal',
    current: () => null,
    onMove: () => undefined,
};
export const rovingOf = (group: HTMLElement): (() => void) => attachRoving(group, tabs);

// @ts-expect-error A group is laid out as a grid, a row or a column.
export const diagonal: RovingOptions = { orientation: 'diagonal' };

// A button is busy with words of its own or with the default, and its attach says them.
export const busyNamed = Button({ busy: 'Saving the rule.', children: 'Save rule' });
export const busyPlain = Button({ busy: true, children: 'Save rule' });
const quiet: BusyOptions = { status: null };
export const busyOf = (button: HTMLElement): (() => void) => attachBusy(button, quiet);

/** The wait a busy button and a loading line keep, for a script that times a change to it. */
export const waitFor: (element: Element) => number = waitOf;

// Progress has a label, an amount out of a whole and words, and its attach says it at steps.
export const importing = Progress({
    label: 'Importing products',
    value: 12,
    max: 40,
    words: '12 of 40',
});
export const waiting = Progress({ label: 'Importing products' });
const quarters: ProgressOptions = { steps: 4, done: 'Imported 40 products.', status: null };
export const progressOf = (bar: HTMLProgressElement): (() => void) => attachProgress(bar, quarters);

// A remote screen hands each key to the page and returns what takes and gives back control.
const sent: RemoteKey[] = [];
const remoteOptions: RemoteOptions = { onKey: (key) => sent.push(key), chord: ['Control', 'Alt'] };
export const remoteOf = (remote: HTMLElement): RemoteScreen =>
    attachRemoteScreen(remote, remoteOptions);
export const pictureOf = (remote: HTMLElement): void => {
    attachRemoteScreen(remote).picture(true);
};
// It hands each press, move, lift and wheel to the page, at no place under Pointer Lock.
const pointed: (number | null)[] = [];
export const pointerOf = (remote: HTMLElement): RemoteScreen =>
    attachRemoteScreen(remote, {
        onPointer: ({ x, mode }: RemotePointer) => pointed.push(x, mode),
        pointerLock: true,
    });

// @ts-expect-error A remote screen's chord is a list of keys.
export const chordByWord = (remote: HTMLElement) => attachRemoteScreen(remote, { chord: 'Alt' });

// @ts-expect-error Progress is named by its label.
export const unnamed = Progress({ value: 1, words: '1 of 1' });

// @ts-expect-error A bar with an amount carries the words that say it.
export const unsaid = Progress({ label: 'Importing products', value: 12, max: 40 });

// A field is marked required or optional in words, apart from the native required.
export const markedField = InputField({ label: 'Rule name', mark: 'required', required: true });

// @ts-expect-error A field's mark is required or optional.
export const wrongMark = InputField({ label: 'Rule name', mark: 'needed' });

// A field takes a named measure, short for a few figures or full for the column.
export const shortField = InputField({ label: 'Quantity', measure: 'short' });
export const fullField = InputField({ label: 'Address', measure: 'full' });

// @ts-expect-error A field's measure is short or full, never a length.
export const wrongMeasure = InputField({ label: 'Quantity', measure: '8rem' });

// A select can be read only, drawn as a field with the chosen option's words.
export const fixedGame = SelectField({
    label: 'Game',
    name: 'game',
    defaultValue: 'wizard',
    readOnly: true,
    children: 'Wizard',
});

// Each hook as a component calls it, typed as the packed types give it, so a missing or broken
// hooks module fails here rather than reading as any.
export const HookTypes = (children: ProviderProps['children']): readonly unknown[] => {
    const say: Say = useStatus();
    say('Saved.', { settle: 400, polite: true });
    useSaid('3 results.', { settle: 400, polite: true });
    useSaid('');
    const focusNext: FocusAfterDraw = useFocusAfterDraw();
    const moveOptions: MoveFocusOptions = {
        fallbacks: ['players', null],
        from: null,
        preventScroll: 'fallbacks',
    };
    const target: FocusTarget = 'next';
    const cancel: () => void = focusNext(target, moveOptions);
    const key: ArrivalKey = 3;
    const heading: RefCallback<HTMLHeadingElement> = useArrivalFocus<HTMLHeadingElement>(key);
    const formOptions: FormOptions = { summary: () => null };
    const [form, refuse]: readonly [RefCallback<HTMLFormElement>, Refuse] =
        useFormRefusal<HTMLFormElement>({
            invalid: (failures: readonly FieldFailure[]) => failures.map(({ field }) => field.id),
            errorWords: { valueMissing: 'Enter your name.' },
        });
    const [summed]: readonly [RefCallback<HTMLFormElement>, Refuse] =
        useFormRefusal<HTMLFormElement>({
            invalid: (failures, shown) => {
                const words: readonly string[] = shown.map(({ words }) => words);
                const field: Element | undefined = shown[0]?.field;
                const control: HTMLElement | undefined = shown[0]?.control;
                return [failures, words, field, control];
            },
        });
    const [named]: readonly [RefCallback<HTMLFormElement>, Refuse] =
        useFormRefusal<HTMLFormElement>({
            onInvalid: (failures, shown) => [...failures, ...shown].map(({ words }) => words),
        });
    const orientation: RovingOrientation = 'grid';
    const group: RefCallback<HTMLDivElement> = useRoving<HTMLDivElement>({ orientation });
    const busy: RefCallback<HTMLButtonElement> = useBusy<HTMLButtonElement>();
    const bar: RefCallback<HTMLProgressElement> = useProgress({ steps: 4, done: 'Done.' });
    const opener: RefCallback<HTMLButtonElement> = usePopover();
    const results: RefCallback<HTMLDivElement> = useKeptFocus<HTMLDivElement>('results', {
        fallbacks: [target],
        preventScroll: true,
    });
    const provided = StatusProvider({ children });
    const sayOptions: SayOptions = { polite: true };
    const arrival: ArrivalOptions = { changed: true };
    const progressed: ProgressProps = { label: 'Importing', value: 1, max: 4, words: '1 of 4' };
    return [
        cancel,
        heading,
        formOptions,
        form,
        summed,
        named,
        refuse,
        group,
        busy,
        bar,
        results,
        provided,
        sayOptions,
        arrival,
        progressed,
    ];
};

// @ts-expect-error The form's refusal asks for onInvalid, since the page draws the errors in React.
export const refusalWithout = () => useFormRefusal<HTMLFormElement>({});

// @ts-expect-error A group of cells is laid out as a grid, a row or a column, and nothing else.
export const rovingDiagonal = () => useRoving({ orientation: 'diagonal' });

// @ts-expect-error A group of cells in React makes a signal of its own, so the hook takes none.
export const rovingSignal = () => useRoving({ signal: new AbortController().signal });

// Options typed as `attachRoving` takes them are the hook's too, as a page's own hook hands them on.
export const rovingHeld = (held: RovingOptions) => useRoving(held);
