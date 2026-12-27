import {
    byId,
    CHOICE,
    fieldName,
    fieldOf,
    idsOf,
    isChecked,
    isHtml,
    namedText,
    parentElementOf,
    takesFocus,
} from './find.js';
import { focusWalk, isFocused, type MoveFocusOptions } from './focus.js';
import { speakOn } from './line.js';
import { restore, unmark } from './marks.js';
import { askedNow, land } from './request.js';
import { type CheckedForm, checkedForms, type Checker, formSteppers } from './state.js';
import type { Say } from './status.js';
import { type AttachOptions, join, keep, type Kept, teardown } from './teardown.js';
import { type Checked, type Failure, FAILURES, KIT_WORDS } from './words.js';

/*
 * The form's check of the browser's constraints, its errors, its error summary and its refusal, and
 * the check each form keeps once however many of its parts are attached, which the steppers in it
 * read from the shared state. No entry of the package names this module, so a page imports it only
 * through `./controls`.
 */

/**
 * The options of `attachForm`: where a refusal is said, an error summary to focus, words in place
 * of design-kit's, what to call where the page draws its own errors, and the `signal` that takes
 * the form down. With neither `status` nor `say`, nothing is said.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#a-refused-form
 */
export type FormOptions = AttachOptions & {
    /** The status line the refusal is said on, such as the screen's own. */
    readonly status?: HTMLElement | null | undefined;
    /** What says the refusal, for a page that has one already, such as React's `useStatus`. */
    readonly say?: Say | undefined;
    /**
     * Gives the form's error summary. One with the class `dk-error-summary` takes focus on its
     * heading on any refusal it is shown for, and has its links followed to their fields, and
     * `attachForm` fills it, from two fields in error up, unless the page draws its own errors. One
     * the page draws without the class takes focus itself, only on a refusal the page calls, as
     * `useFormRefusal` does for it, since it does not hold the errors `attachForm` draws.
     */
    readonly summary?: (() => Element | null) | undefined;
    /**
     * Words in place of design-kit's for the ways a field can fail, as a page in another language
     * gives them, each as words or as a function of the control that gives them.
     */
    readonly errorWords?: FailureWords | undefined;
    /**
     * Called on a submit that fails, for a page that draws its errors itself and then refuses. The
     * first list holds the failures to draw, and is empty where every field that fails is an
     * attached stepper showing its own error. The second holds every failure with the words its
     * field shows, for an error summary, as `ErrorSummary` takes it.
     */
    readonly onInvalid?:
        ((failures: readonly FieldFailure[], shown: readonly FieldFailure[]) => void) | undefined;
    /** The older name of `onInvalid`, which still works and is passed over where both are given. */
    readonly invalid?: FormOptions['onInvalid'];
};

/**
 * Words for the ways a field can fail, each given as words or as a function of the control.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#a-refused-form
 */
export type FailureWords = Partial<Record<Failure, string | ((control: HTMLElement) => string)>>;

/**
 * A field that fails the browser's constraints, with the control that fails, the field's name, the
 * way it fails and the words for it.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#a-refused-form
 */
export type FieldFailure = {
    /** The field, a set's fieldset where the control is one of a set's choices. */
    readonly field: Element;
    /** The control that fails. */
    readonly control: HTMLElement;
    /** The words of the field's label or its set's legend, empty where it has none. */
    readonly name: string;
    readonly failure: Failure;
    readonly words: string;
};

/**
 * The words for a field's failure: the control's own for it, as `data-error-value-missing`, else
 * its set's, else the page's for the form, else the kit's, and never the browser's, which follow
 * its language rather than the page's.
 */
const failureWords = (
    control: Checked,
    field: Element,
    failure: Failure,
    given: FailureWords | undefined
): string => {
    const name = `data-error-${failure.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
    const own = control.getAttribute(name) ?? field.getAttribute(name);
    if (own) return own;
    const page = given?.[failure];
    const words = typeof page === 'function' ? page(control) : page;
    // Words that come to nothing give way to the kit's, so a field never shows an empty error.
    return words === undefined || words === '' ? KIT_WORDS[failure](control) : words;
};

/**
 * The fields of a form that fail the browser's constraints, each set once, a group of radios with
 * no set around it among them, and none marked off, which a visitor could not put right.
 */
const failuresOf = (form: HTMLFormElement, given: FailureWords | undefined): FieldFailure[] => {
    const seen = new Set<Element | string>();
    return [...form.elements].flatMap((control) => {
        if (
            !isChecked(control) ||
            !control.willValidate ||
            control.validity.valid ||
            control.closest('[aria-disabled="true"]')
        )
            return [];
        const field = fieldOf(control);
        const key = field === control && control.type === 'radio' ? `radio ${control.name}` : field;
        if (seen.has(key)) return [];
        seen.add(key);
        const failure = FAILURES.find((one) => control.validity[one]) ?? 'customError';
        const words = failureWords(control, field, failure, given);
        return [{ field, control, name: fieldName(field), failure, words }];
    });
};

/**
 * What a field's error marks invalid and what it describes, as the kit's field marks them: a set of
 * radios on its fieldset, a set of checkboxes on each box, each choice described by the error, and
 * a field on its own control.
 */
const marksOf = (field: Element, control: Element) => {
    if (field === control) return { marked: [control], described: [control] };
    const choices = [...field.querySelectorAll(CHOICE)];
    return {
        marked: control.matches('input[type="radio"]') ? [field] : choices,
        described: [field, ...choices],
    };
};

/** An id no element of a root holds yet, from the one a field's error would take. */
const freeId = (base: string, near: Node): string => {
    let id = base;
    for (let more = 2; byId(near, id); more += 1) id = `${base}-${String(more)}`;
    return id;
};

/**
 * Error words with a break allowed after each "@", so an address too long for its line breaks
 * there, rather than at whichever letter or stop the line runs out on.
 */
const breakable = (words: string): (string | HTMLElement)[] =>
    words
        .split('@')
        .flatMap((part, at) => (at === 0 ? [part] : ['@', document.createElement('wbr'), part]));

/**
 * The words a screen reader starts an error with, so it is told from the hint by more than color,
 * and the space after them, outside the hidden span, since a name read where layout is not run,
 * as in jsdom, trims the space at a hidden span's end and runs the words together.
 */
const errorStart = (): (string | HTMLElement)[] => {
    const said = document.createElement('span');
    said.className = 'dk-visually-hidden';
    said.textContent = 'Error:';
    return [said, ' '];
};

/** The shown error of a class that a control or a set is described by. */
const shownError = (described: Element, selector: string): HTMLElement | undefined =>
    idsOf(described, 'aria-describedby')
        .map((id) => byId(described, id))
        .find(
            (part): part is HTMLElement => isHtml(part) && part.matches(selector) && !part.hidden
        );

/** The stepper's range error a control is described by, while the stepper shows it. */
const shownRange = (control: Element): HTMLElement | undefined =>
    shownError(control, '.dk-stepper-range');

/**
 * Brings each part given into view, in turn, by the least scroll that shows it, so where the screen
 * cannot hold them all the last wins. Each is a jump, on a page that scrolls smoothly too, since
 * the next measures from where the last left the page, which a smooth scroll has not reached yet.
 * The scroll stops short of each scroller's `scroll-padding`, so the words clear a pinned header.
 * Where there is no `scrollIntoView`, as in jsdom, nothing is scrolled.
 */
const scrollTo = (...parts: (Partial<Element> | null | undefined)[]) => {
    for (const part of parts) part?.scrollIntoView?.({ block: 'nearest', behavior: 'instant' });
};

/**
 * Brings a field in error into view before focus lands on it: its legend or label, then its error,
 * then the control, or the label a choice stands in, so its words come with it.
 */
const bringIn = (field: Element, control: HTMLElement) => {
    scrollTo(
        field.querySelector(':scope > legend') ?? (isChecked(field) ? field.labels?.[0] : null),
        shownError(field, '.dk-field-error'),
        control.closest('label') ?? control
    );
};

/** An error's words, without the word a screen reader alone is given to start it. */
const ownWords = (error: Element): string => {
    const copy = error.cloneNode(true) as Element;
    for (const hidden of copy.querySelectorAll('.dk-visually-hidden')) hidden.remove();
    return copy.textContent.replace(/\s+/g, ' ').trim();
};

/**
 * The error a failure is shown in, and what takes it away: an error the page already drew for the
 * field given the kit's words, else one the kit draws after the field's hint, above the control or
 * under a set's legend.
 */
const errorFor = (
    field: Element,
    control: Element,
    words: string
): { readonly error: HTMLElement; readonly takeAway: () => void } => {
    const page = field.id ? byId(field, `${field.id}-error`) : null;
    if (isHtml(page) && page.matches('.dk-field-error')) {
        const kept = [...page.childNodes];
        const hidden = page.hidden;
        page.replaceChildren(...errorStart(), ...breakable(words));
        page.hidden = false;
        return {
            error: page,
            takeAway: () => {
                page.replaceChildren(...kept);
                page.hidden = hidden;
            },
        };
    }
    const made = document.createElement('p');
    made.className = 'dk-field-error';
    made.id = freeId(`${field.id || control.id || 'dk-field'}-error`, field);
    made.append(...errorStart(), ...breakable(words));
    const set = field.matches('fieldset');
    const after = set
        ? ([...field.querySelectorAll(':scope > .dk-field-hint')].at(-1) ??
          field.querySelector(':scope > legend'))
        : null;
    const holder = field.closest('.dk-field');
    // Never inside a label that holds the control, where it would join the control's name.
    const ahead =
        holder && holder !== field
            ? ([...holder.children].find((child) => child.contains(control)) ?? control)
            : (control.closest('label') ?? control);
    if (after) after.after(made);
    else if (set) field.prepend(made);
    else ahead.before(made);
    return {
        error: made,
        takeAway: () => {
            made.remove();
        },
    };
};

/**
 * Refuses a submit once the page has drawn its errors: moves focus to the summary or the first
 * field in error, and says what is wrong. It returns a function that calls the refusal off before
 * it lands. Give `from`, where focus was at the submit, for a refusal made later than that.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#a-refused-form
 */
export type Refuse = (options?: Pick<MoveFocusOptions, 'from'>) => () => void;

const attachedForms = new WeakMap<HTMLElement, Kept<Refuse, FormOptions>>();

/**
 * Sets up the kit's check of a form, once for every attach in it. The browser's constraints are
 * checked across the whole form as it is submitted, before the page's own handler in the bubble
 * phase, which runs only where every field passes, so it can still check what they cannot express.
 * The form's own attach checks it where there is one, else the first part's, so the form's own goes
 * first and each part's after it. A reset a page calls off leaves the errors, since the values that
 * failed stay. One that goes through takes away the errors the kit drew, has each attached stepper
 * settle on its reset value, and where the form has refused since its last reset or passing submit,
 * whoever drew the errors, says so, since the errors go out of a screen reader's hearing and focus
 * stays on the button. A reset with no refusal standing, as after a save, says nothing. The last
 * attach in the form taken down takes the check away, with a reset's timer still due, and gives the
 * form back its own noValidate, so the browser checks it again.
 */
const checkForm = (own: HTMLFormElement): CheckedForm => {
    const down = teardown();
    const { signal } = down;
    const was = own.noValidate;
    const timers = new Set<number>();
    const checked: CheckedForm = { checkers: [], marks: new Set(), stop: down.stop };
    down.add(() => {
        for (const timer of timers) window.clearTimeout(timer);
        own.noValidate = was;
        unmark(checked.marks);
        // The marks are let go of, so a stepper that outlives this check leaves alone a mark a
        // later one sets.
        checked.marks.clear();
        checkedForms.delete(own);
    });
    own.addEventListener(
        'submit',
        (event) => {
            // The first attach checks the form, and the errors any other drew no longer stand.
            const [first, ...rest] = checked.checkers;
            for (const other of rest) other.clear();
            first?.check(event, own);
        },
        { capture: true, signal }
    );
    own.addEventListener(
        'reset',
        (event) => {
            const timer = window.setTimeout(() => {
                timers.delete(timer);
                if (event.defaultPrevented) return;
                // Every attach's errors go, and the first attach says so where any had a refusal
                // standing.
                const had = checked.checkers.map((one) => one.clear()).includes(true);
                // Each attached stepper settles on its reset value once the kit's errors are gone,
                // so an error of the kit's no longer holds back its own.
                for (const control of own.elements) formSteppers.get(control)?.(true);
                if (had) checked.checkers[0]?.cleared();
            });
            timers.add(timer);
        },
        { signal }
    );
    checkedForms.set(own, checked);
    return checked;
};

/**
 * Whether a refusal can hand a field focus: it is not marked off, itself or by a set around it,
 * and it takes focus. The mark is read first, since it costs no layout.
 */
const reachable = (control: Element): control is HTMLElement =>
    !control.closest('[aria-disabled="true"]') && takesFocus(control);

/** Whether an element is a form, and not a part of one, of any window. */
const isForm = (node: Element): node is HTMLFormElement =>
    isHtml(node) && node.localName === 'form';

/**
 * What a selector finds that is a form's own, or that of a part of one, in the page's order. It goes
 * by the form a field belongs to, not by where the field stands, so a form takes the fields tied to
 * it from outside and leaves one inside it that is tied to another form. A part takes only what is
 * inside it. A set outside is found by its choices, since its error marks its fieldset, which may
 * not be tied itself, and whatever holds fields belongs where they do. What has no form and holds
 * no field, such as a group a page marks, belongs to the form it stands in. The search starts from
 * the top of the tree the form is in, which is the form itself before it is on the page.
 */
const findIn = (form: HTMLElement, selector: string): Element[] => {
    const own = isForm(form) ? form : form.closest('form');
    const tied = new Set(
        own === form ? [...own.elements].flatMap((one) => [one, fieldOf(one)]) : []
    );
    return [...(form.getRootNode() as ParentNode).querySelectorAll(selector)].filter((one) => {
        if (one === form || !(form.contains(one) || tied.has(one))) return false;
        const held = [...one.querySelectorAll('input, select, textarea')];
        return (
            !own ||
            (held.length > 0 ? held : [one]).some((field) => {
                // A component's own `form` can be words, which say nothing of where it belongs.
                const theirs = (field as Partial<HTMLInputElement>).form;
                return theirs === own || theirs?.localName !== 'form';
            })
        );
    });
};

/** The fields of a refused form in error, each once, in order. */
const wrongFields = (form: HTMLElement): Element[] => [
    ...new Set(findIn(form, '[aria-invalid="true"]').map(fieldOf)),
];

/**
 * Where focus goes in a field in error: the field itself, or in a set, its checked radio, else the
 * first of its controls that can take focus. Nothing where none can.
 */
const focusIn = (field: Element): HTMLElement | null => {
    if (!field.matches('fieldset')) return reachable(field) ? field : null;
    const checked = field.querySelector('input[type="radio"]:checked');
    if (checked && reachable(checked)) return checked;
    return [...field.querySelectorAll('input, select, textarea, button')].find(reachable) ?? null;
};

/**
 * Follows a line of an error summary to its field, in place of the browser, which would put the
 * control alone at the top of the screen, with its label and its error above the edge, and change
 * the address. Each closed `details` around the field is opened first. A click held with a key that
 * opens a tab or a window or saves the link, a line to a field still hidden and one to anything
 * that takes no focus are left to the browser.
 */
const follow = (event: MouseEvent) => {
    const link = (event.target as Element).closest('a[href^="#"]');
    const { ctrlKey, metaKey, shiftKey, altKey } = event;
    if (!link || event.defaultPrevented || ctrlKey || metaKey || shiftKey || altKey) return;
    const named = byId(link, link.getAttribute('href')?.slice(1) ?? '');
    if (!named) return;
    const field = fieldOf(named);
    // Each section once, since opening one closes any other of its name, one around it among them.
    for (
        let near = field.closest('details');
        near;
        near = parentElementOf(near)?.closest('details') ?? null
    )
        near.open = true;
    const to = focusIn(field);
    if (!to) return;
    bringIn(field, to);
    if (focusWalk([to], 0)) event.preventDefault();
};

/** The words of the errors a field is described by, as a screen reader reads them. */
const errorWords = (field: Element): string =>
    namedText(field, 'aria-describedby', (part) => part.matches('.dk-field-error'));

/** How many fields a refused form has in error, as a refusal says it and a summary shows it. */
const countWords = (count: number): string =>
    count === 1 ? '1 field needs attention' : `${String(count)} fields need attention`;

/** Whether a refusal can hand a summary, or its heading, focus. */
const landsOn = (place: Element): place is HTMLElement =>
    takesFocus(place) && (place.hasAttribute('tabindex') || place.tabIndex >= 0);

/**
 * Fills an error summary with a line for each field, its name and its error in a link to the id
 * given for it, under a heading that counts them where the page wrote it no words, and shows it. It
 * returns the heading it wrote, if it did.
 */
const fillSummary = (
    box: HTMLElement,
    fields: readonly Element[],
    idOf: (field: Element) => string
): Element | null => {
    const title = box.querySelector('.dk-callout-title');
    const blank = title?.textContent.trim() === '' ? title : null;
    blank?.replaceChildren(...errorStart(), countWords(fields.length));
    box.querySelector('ul')?.replaceChildren(
        ...fields.map((field) => {
            const error = shownError(field, '.dk-field-error');
            const words = [fieldName(field), error && ownWords(error)];
            const link = document.createElement('a');
            link.href = `#${idOf(field)}`;
            link.append(...breakable(words.filter(Boolean).join(': ')));
            const line = document.createElement('li');
            line.append(link);
            return line;
        })
    );
    box.hidden = false;
    return blank;
};

/**
 * What a refusal says. Where focus moves to a summary, which reads its own words, it says nothing.
 * Elsewhere, the summary already focused among them, since focus that stays reads nothing, it says
 * the first field's name and error, with the count where more are wrong, or the summary's own words
 * where it already has focus and no field is marked, whatever the field reads itself, since
 * VoiceOver on iOS reads a field's error only as a hint, after a pause or not at all, and focus
 * moved by script may not land. A screen reader that reads the error as focus lands hears it twice,
 * which slows a visitor less than an error never heard.
 */
const refusalWords = (
    to: {
        readonly summary: Element | null;
        readonly wrong: Element | null;
    },
    focused: boolean,
    count: number
): string => {
    if (to.summary && !focused) return '';
    if (to.summary && !to.wrong) return to.summary.textContent.replace(/\s+/g, ' ').trim();
    if (!to.wrong || count === 0) return '';
    return unreachedWords(to.wrong, errorWords(to.wrong), count);
};

/**
 * What a refusal says where no field in error can take focus, as one out of sight or marked off:
 * the first field's name and error, since nothing else tells the visitor which it is, with the
 * count where more are wrong.
 */
const unreachedWords = (field: Element, words: string, count: number): string => {
    const name = fieldName(field);
    // A field with no words of error shown is named with the count, which says it needs attention.
    const said = words === '' ? `${countWords(count)}.` : words;
    const named = name === '' ? said : `${name}: ${said}`;
    return count > 1 && words !== '' ? `${named} ${countWords(count)}.` : named;
};

/**
 * Joins an attach to the kit's check of its form, and returns what takes it out again, the form's
 * check and the marks with the last attach in it.
 */
const joinForm = (form: HTMLElement, checker: Checker): (() => void) => {
    // The browser's own check would stop a submit before the page's handler runs, showing its own
    // bubble, which fades, in place of the kit's errors, so the form takes noValidate from script
    // and the kit checks the same constraints on submit. A page without script keeps the browser's
    // check.
    const own = isForm(form) ? form : form.closest('form');
    const checked = own ? (checkedForms.get(own) ?? checkForm(own)) : null;
    if (own) own.noValidate = true;
    // A field not in error says so, so a browser does not read an empty required field as invalid
    // before anything is submitted. The marks are the form's where there is one, since every
    // attach in it reads them.
    const marks = checked?.marks ?? new Set<Element>();
    for (const control of findIn(own ?? form, 'input, select, textarea, fieldset'))
        if (!control.hasAttribute('aria-invalid')) {
            control.setAttribute('aria-invalid', 'false');
            marks.add(control);
        }
    if (own === form) checked?.checkers.unshift(checker);
    else checked?.checkers.push(checker);
    return () => {
        if (!checked) {
            unmark(marks);
            return;
        }
        checked.checkers.splice(checked.checkers.indexOf(checker), 1);
        if (checked.checkers.length === 0) checked.stop();
    };
};

/**
 * Checks a form against the browser's constraints on submit, and where a field fails, stops the
 * submit, draws the errors, moves focus to the first and says it on the `status` line or through
 * the `say` given. With neither, nothing is said. Given a summary with the class
 * `dk-error-summary`, it moves focus there where two fields or more fail, and fills it first where
 * the page gives no `onInvalid`. Attach it as the form is drawn, never from its submit
 * handler. It returns the function that refuses a submit, for a check of the page's own once its
 * errors are drawn.
 *
 * It writes into the form's markup, so a form React draws uses `useFormRefusal`. Only its `signal`
 * takes it down.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#a-refused-form
 */
export const attachForm = (form: HTMLElement, options?: FormOptions): Refuse => {
    // A signal already aborted does nothing, so even new options for a form already attached are
    // not taken.
    if (options?.signal?.aborted) return () => () => undefined;
    const already = join(attachedForms, form, options);
    if (already) return already;
    const down = teardown(options?.signal, options);
    let chosen: FormOptions = options ?? {};
    // The form speaks on a line as a part of its own, so its refusal replaces only its own.
    const part = {};
    let pending: (() => void) | null = null;
    // The failures of the last submit the kit refused, said where a page that draws its own errors
    // marks none, so the refusal is still heard.
    let failed: readonly FieldFailure[] = [];
    // Whether the form has refused since its last reset or passing submit, whoever drew the
    // errors, so a reset that goes through says the form is cleared.
    let standing = false;
    /** What puts back each field the kit drew an error in, as it was before. */
    const drawn = new Map<Element, () => void>();
    const undraw = (field: Element) => {
        drawn.get(field)?.();
        drawn.delete(field);
    };
    /**
     * Draws a failure's error in its field as the kit's field draws one: after its hint, above the
     * control or under a set's legend, starting with a word a screen reader reads, and described
     * after the hint. An error the page already drew for the field takes the kit's words. An
     * attached stepper whose own error shows never reaches it, since the stepper owns that error.
     */
    const draw = ({ field, control, words }: FieldFailure) => {
        undraw(field);
        const { marked, described } = marksOf(field, control);
        const before = [...new Set([...marked, ...described])].map(
            (one) =>
                [one, one.getAttribute('aria-invalid'), idsOf(one, 'aria-describedby')] as const
        );
        const { error, takeAway } = errorFor(field, control, words);
        for (const one of marked) one.setAttribute('aria-invalid', 'true');
        for (const one of described) {
            const ids = idsOf(one, 'aria-describedby').filter((id) => id !== error.id);
            const hintsEnd =
                ids.findLastIndex((id) => byId(one, id)?.matches('.dk-field-hint')) + 1;
            ids.splice(hintsEnd, 0, error.id);
            one.setAttribute('aria-describedby', ids.join(' '));
        }
        drawn.set(field, () => {
            takeAway();
            // Only what the kit changed is put back, and only where it still holds the kit's
            // change, so a mark the page has since taken away or set stays its own.
            for (const [one, invalid, describedBy] of before) {
                if (marked.includes(one) && one.getAttribute('aria-invalid') === 'true')
                    restore(one, 'aria-invalid', invalid);
                const had = describedBy.includes(error.id);
                const rest = idsOf(one, 'aria-describedby').filter((id) => id !== error.id);
                if (!had) restore(one, 'aria-describedby', rest.length > 0 ? rest.join(' ') : null);
            }
        });
    };
    /**
     * The id given to each field that had none, for a summary to link to. A field keeps its own
     * until the takedown, since an error is found by its field's id, so an id passed from one field
     * to another would take the other's error with it.
     */
    const ids = new Map<Element, string>();
    const idOf = (field: Element): string => {
        if (!field.id) {
            field.id = ids.get(field) ?? freeId('dk-invalid', field);
            ids.set(field, field.id);
        }
        return field.id;
    };
    /** The summary the page names, where it has the class design-kit fills and follows one by. */
    const classed = (given = chosen.summary?.()): HTMLElement | null =>
        given?.matches('.dk-error-summary') ? (given as HTMLElement) : null;
    /** Whether design-kit draws the errors, and so the summary's lines. */
    const draws = () => !chosen.onInvalid && !chosen.invalid;
    /** The summary design-kit filled, and its heading where design-kit wrote that. */
    let filled: HTMLElement | null = null;
    let counted: Element | null = null;
    /** Empties and hides the summary design-kit filled, and one given, which a server may show. */
    const empty = (shown: HTMLElement | null = null) => {
        for (const box of [filled, shown])
            if (box) {
                box.hidden = true;
                box.querySelector('ul')?.replaceChildren();
            }
        counted?.replaceChildren();
        filled = counted = null;
    };
    // The form hears the lines of a summary inside it from the attach on, one already on show
    // before any refusal among them. One outside it is heard from the first refusal, which finds
    // it, on the summary itself, since a listener on the page would keep a form the page drops.
    const hear = (event: MouseEvent) => {
        const box = (event.target as Element).closest('.dk-error-summary');
        if (box && box === classed()) follow(event);
    };
    form.addEventListener('click', hear, { signal: down.signal });
    /**
     * Fills a summary where design-kit draws the errors, from two fields up, and empties and hides
     * it under two. With no field in error on a refusal the page calls, what design-kit did not
     * write in one on show is the page's own message, such as a server's answer, and stays.
     */
    const refill = (box: HTMLElement | null, fields: readonly Element[], summed: boolean) => {
        const theirs = summed && fields.length === 0 && box !== filled && !box?.hidden;
        const ours = draws() && !theirs ? box : null;
        empty(ours);
        if (!ours || fields.length < 2) return;
        counted = fillSummary(ours, fields, idOf);
        filled = ours;
    };
    /**
     * The summary a refusal moves focus to, and the box to bring in with it: the one the page
     * names, on a refusal it calls, or the heading of one with the class, filled or emptied first.
     * One that cannot take focus, hidden, inert, out of sight or not focusable, is passed over, as
     * one the page does not name, and so is one with the class outside the modal dialog the form is
     * in, which is inert with the page behind it.
     */
    const summaryFor = (
        fields: readonly Element[],
        summed: boolean
    ): readonly [HTMLElement | null, Element | null] => {
        const given = chosen.summary?.();
        const box = classed(given);
        const modal = form.closest('dialog:modal');
        const behind = box && modal && !modal.contains(box);
        refill(box, behind ? [] : fields, summed && !behind);
        if (!box) return [summed && given && landsOn(given) ? given : null, null];
        if (!form.contains(box)) box.addEventListener('click', hear, { signal: down.signal });
        const title = box.querySelector('.dk-callout-title');
        return !behind && title && landsOn(title) ? [title, box] : [null, null];
    };
    const speak = (words: string) => {
        if (words !== '') speakOn(chosen, part, words);
    };
    /**
     * Refuses in a part of the page: the part attached where the page refuses, with its summary,
     * and the whole form where design-kit refuses its own failures, which only a summary with the
     * class `dk-error-summary` holds.
     */
    const refuseIn = (within: HTMLElement, summed: boolean, from?: Element | null) => {
        standing = true;
        pending?.();
        const failures = failed;
        failed = [];
        // Where focus was is read as the refusal is asked, a frame before it lands, so focus a
        // visitor moves in that frame is left where they put it.
        const asked = askedNow(from);
        // What a refusal says is read in the same frame as focus moves, before it moves, so it
        // follows where focus was.
        const frame = window.requestAnimationFrame(() => {
            const fields = wrongFields(within);
            const [summary, box] = summaryFor(fields, summed);
            const field = fields.map(focusIn).find((one) => one !== null) ?? null;
            const target = summary ?? field;
            // Nothing in error and no summary leaves focus where it is. So do fields in error that
            // none can take focus in, whose first is named and its error said, and failures a page
            // that draws its own errors marked none of, whose first is said the same way.
            if (!target) {
                const [first] = fields;
                const [unmarked] = failures;
                if (first) speak(unreachedWords(first, errorWords(first), fields.length));
                else if (unmarked)
                    speak(unreachedWords(unmarked.field, unmarked.words, failures.length));
                return;
            }
            const focused = isFocused(target);
            const wrong = fields.find((one) => focusIn(one) === field) ?? null;
            speak(refusalWords({ summary, wrong }, focused, fields.length));
            // A summary the page draws without the class is focused with the browser's own scroll.
            // A summary's heading, with its lines, and a field, with its words, are brought in and
            // then focused without the browser's scroll. Either is read only once the request is
            // live and focus still free, so a visitor who moved focus is not scrolled.
            land(
                () => {
                    if (box) scrollTo(box, summary);
                    else if (!summary && wrong) bringIn(wrong, target);
                    return target;
                },
                undefined,
                asked,
                summary && !box ? undefined : 0
            );
        });
        pending = () => {
            window.cancelAnimationFrame(frame);
        };
        return pending;
    };
    // A refusal asked for after the teardown does nothing.
    const refuse: Refuse = (asked) =>
        down.signal.aborted ? () => undefined : refuseIn(form, true, asked?.from);
    // A button marked formnovalidate submits unchecked, as with the browser's own check, and clears
    // what the kit drew, which stands no more.
    const check = (event: SubmitEvent, whole: HTMLFormElement) => {
        const { submitter } = event;
        const failures = submitter?.hasAttribute('formnovalidate')
            ? []
            : failuresOf(whole, chosen.errorWords);
        const failing = new Set(failures.map(({ field }) => field));
        for (const field of [...drawn.keys()]) if (!failing.has(field)) undraw(field);
        if (failures.length === 0) {
            standing = false;
            empty(draws() ? classed() : null);
            return;
        }
        event.preventDefault();
        event.stopImmediatePropagation();
        failed = failures;
        // A stepper that fails settles first, with any error the kit drew on it taken away, so only
        // the page's own error holds its own back, and takes back its waiting words, so the refusal
        // is the one message.
        for (const { field, control } of failures) {
            const settle = formSteppers.get(control);
            if (settle) {
                undraw(field);
                settle(false);
            }
        }
        // A stepper whose own error shows owns it, so the form draws nothing there and hands the
        // page no failure to draw from, while the refusal still counts and names the field. The
        // second list, for a summary, holds every failure with the words its field shows.
        const own = failures.filter((failure) => !shownRange(failure.control));
        const name = chosen.onInvalid ? 'onInvalid' : 'invalid';
        if (chosen[name]) {
            const shown = failures.map((failure) => {
                const range = shownRange(failure.control);
                return range ? { ...failure, words: ownWords(range) } : failure;
            });
            // Called on the options, which a callback written as a method reads through `this`.
            chosen[name](own, shown);
            return;
        }
        for (const failure of own) draw(failure);
        refuseIn(whole, false);
    };
    // Takes away the errors design-kit drew, and its summary, and says whether a refusal stood. A
    // refusal still due is called off with them, since it would say errors no longer shown in place
    // of what follows.
    const clear = () => {
        pending?.();
        const had = standing;
        standing = false;
        empty();
        for (const field of [...drawn.keys()]) undraw(field);
        return had;
    };
    down.add(clear);
    down.add(() => {
        for (const [field, id] of ids) if (field.id === id) field.removeAttribute('id');
    });
    down.add(joinForm(form, { check, clear, cleared: () => speak('Form cleared.') }));
    down.set = (next) => {
        chosen = next;
    };
    return keep(attachedForms, form, down, refuse);
};
