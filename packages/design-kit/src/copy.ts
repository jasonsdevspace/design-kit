import { SAID_FOR, speakOn } from './line.js';
import type { Say } from './status.js';
import { type AttachOptions, join, keep, type Kept, teardown } from './teardown.js';

/*
 * The copy button, which copies a block or selects it where the browser refuses the clipboard, and
 * says which. No entry of the package names this module, so a page imports it only through
 * `./controls`.
 */

/**
 * The options of `attachCopyButton`: the element to copy, the status line that says it was copied,
 * and a `signal` that takes the button down.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#copy-button
 */
export type CopyOptions = AttachOptions & {
    /** Gives the element whose text is copied, read at each press. */
    readonly source: () => HTMLElement;
    /** The status line the button's words are said on. */
    readonly status: HTMLElement;
};

/**
 * The options of `attachCopyButton` for a page that has a function to speak through, given as `say`
 * in place of a status line.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#copy-button
 */
export type CopySayOptions = AttachOptions & {
    /** Gives the element whose text is copied, read at each press. */
    readonly source: () => HTMLElement;
    /**
     * What says the button's words, such as React's `useStatus`, in place of a status line. Give
     * each button a function of its own, since words said through one take the place of its last.
     */
    readonly say: Say;
    /** A status line, which goes unused while `say` is given. */
    readonly status?: HTMLElement | null | undefined;
};

/** Either way to attach a copy button, an undefined `say` beside a status line counting as none. */
type AnyCopyOptions = (CopyOptions & { readonly say?: Say | undefined }) | CopySayOptions;

const attachedButtons = new WeakMap<HTMLElement, Kept<() => void, AnyCopyOptions>>();

/** Selects all of an element's text, for a visitor to copy with their own keys. */
const select = (element: HTMLElement) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
};

/** How to copy what is selected, in a keyboard's keys where a pointer can hover, else in words. */
const howToCopy = () => {
    try {
        if (window.matchMedia('(any-hover: hover)').matches) {
            return 'Selected. Press Control and C, or Command and C on a Mac, to copy.';
        }
    } catch {
        return "Selected. Copy it with your keys or your device's copy command.";
    }
    return "Selected. Copy it with your device's copy command.";
};

const copied = async (text: string): Promise<boolean> => {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        return false;
    }
};

/**
 * Makes a copy button work. A press copies the text of the element `source` gives, or selects it
 * where the browser refuses the clipboard, and says which on the `status` line or through `say`.
 * Attach it once the button is drawn, which shows it. Returns what takes the button down and hides
 * it again.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#copy-button
 */
export const attachCopyButton = (
    button: HTMLButtonElement,
    options: AnyCopyOptions
): (() => void) => {
    // A signal already aborted does nothing, so a button not yet attached stays hidden, and even
    // new options for one already attached are not taken.
    if (options.signal?.aborted) return () => undefined;
    const already = join(attachedButtons, button, options);
    if (already) return already;
    const down = teardown(options.signal, options);
    let { source } = options;
    // Where the words go, the page's `say` and its line kept as a pair, so an older one of either
    // never speaks beside a newer one of the other. Read out of the options as they are given, as
    // the source is, since a page may change the same object for its next button.
    const pairOf = ({ say, status }: Partial<AnyCopyOptions>) => ({ say, status });
    let speaksOn = pairOf(options);
    // The button speaks on a line as a part of its own, so its words replace only its own.
    const part = {};
    const words = [...button.querySelectorAll<HTMLElement>('.dk-copy-words > *')];
    let timer = 0;
    // The element the word shown was copied from, while one is shown.
    let copiedFrom: HTMLElement | null = null;
    const showWord = (index: number) => {
        words.forEach((word, at) => {
            if (at === index) word.removeAttribute('aria-hidden');
            else word.setAttribute('aria-hidden', 'true');
        });
    };
    // Read at each press, so a button beside tabs copies the block its tab shows.
    const onClick = () => {
        const pressed = source();
        void copied(pressed.textContent).then((done) => {
            if (down.signal.aborted) return;
            // A source changed while the clipboard answered is not selected, and the button is left
            // as the change left it, but its words still say what happened.
            if (source() !== pressed) {
                speakOn(speaksOn, part, done ? 'Copied.' : 'Not copied. Press Copy again.');
                return;
            }
            if (!done) select(pressed);
            copiedFrom = pressed;
            showWord(done ? 1 : 2);
            window.clearTimeout(timer);
            timer = window.setTimeout(() => {
                copiedFrom = null;
                showWord(0);
            }, SAID_FOR);
            // Last, so a page's own function that throws leaves the button's word to go as ever.
            speakOn(speaksOn, part, done ? 'Copied.' : howToCopy());
        });
    };
    // A word shown for the element a press copied is put back to Copy where the new source gives
    // another, so it never claims that one copied, and kept where it gives the same. The source is
    // read only while a word is shown, and one that throws, as one reading a ref not yet drawn
    // does, counts as another.
    // Options with no source, or with nothing to speak through, as the `{}` a holder that gave none
    // goes back to, keep what the button has, since a copy button has neither of its own.
    const set = (next: Partial<AnyCopyOptions>) => {
        ({ source = source } = next);
        if (next.say ?? next.status) speaksOn = pairOf(next);
        if (!copiedFrom) return;
        try {
            if (source() === copiedFrom) return;
        } catch {
            // Taken as another element.
        }
        copiedFrom = null;
        window.clearTimeout(timer);
        showWord(0);
    };
    button.addEventListener('click', onClick, { signal: down.signal });
    // The room the mark keeps while the button waits is gone once it is taken down.
    button.removeAttribute('data-waits');
    button.hidden = false;
    down.add(() => {
        window.clearTimeout(timer);
        showWord(0);
        button.hidden = true;
    });
    down.set = set;
    return keep(attachedButtons, button, down, down.stop);
};
