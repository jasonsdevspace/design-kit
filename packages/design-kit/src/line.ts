import { PUT_IN_AFTER } from './put-in.js';
import type { Say, SayOptions } from './status.js';

/*
 * The status line's state and its speech: what each line the kit speaks on is saying and waiting to
 * say, and the code that says, holds and hushes words on it, for `attachStatus` and every piece
 * that speaks on a line. The package's exports name only the controls, the hooks and the rest, so a
 * page never reaches this module.
 */

/**
 * How long words stay on a status line, and a copy button shows what it did before it shows Copy
 * again, in milliseconds.
 */
export const SAID_FOR = 2000;

/** A message a status line says: words, or a function that gives them as they are put in. */
export type Spoken = Parameters<Say>[0];

/**
 * What speaks on a status line, used only as a key: the function `attachStatus` returns, each
 * attach of a piece that speaks, and each component's function from `useStatus`. A part's words
 * replace only its own earlier words, and it holds nothing on the line once they have left.
 */
export type Part = object;

/**
 * A message said on a status line, by the part that said it: whether it is polite, whether it is
 * put in yet and whether it was said in this moment, the element that holds its words once put in,
 * and the one timer that puts it in or, once in, takes it out.
 */
type Said = {
    readonly part: Part;
    readonly message: Spoken;
    readonly polite: boolean;
    put: boolean;
    now: boolean;
    node: HTMLElement | null;
    timer: number;
};

/** How a message is said on a line: kept until the next, as a toast keeps its own, or polite. */
type SayHow = {
    readonly keep?: boolean;
    readonly polite?: boolean;
};

/**
 * What a status line is saying, as a log. Each message is put in a moment after it is said, as an
 * element of its own added to the end of the line, and leaves after a while unless it is kept, so a
 * message added never makes one already there read again. The line knows the messages it is saying
 * and about to say in the order said, the words of each part waiting to settle on a timer of their
 * own and whether they are firm, whether firm words were said in this moment, and the polite words
 * and polite notices, given as functions, of each part waiting for it to be free.
 */
export type Line = {
    said: Said[];
    settles: Map<Part, { readonly timer: number; readonly firm: boolean }>;
    firmNow: boolean;
    /** How many firm messages the line has had, so only the last clears the moment's mark. */
    firms: number;
    words: Map<Part, Spoken>;
    notices: Map<Part, Spoken>;
    /** Let go of by `releaseLine`, so nothing is said on it until it is attached again. */
    released: boolean;
    /** The timers that end the moments words were said in, each taken off as it comes. */
    moments: Set<number>;
};
const lines = new WeakMap<HTMLElement, Line>();
export const lineOf = (status: HTMLElement): Line => {
    let line = lines.get(status);
    if (!line) {
        // A status line kept from before 0.9.9 reads each message added alone, its role as written.
        if (status.getAttribute('role') === 'status' && !status.hasAttribute('aria-atomic'))
            status.setAttribute('aria-atomic', 'false');
        line = {
            said: [],
            settles: new Map(),
            firmNow: false,
            firms: 0,
            words: new Map(),
            notices: new Map(),
            released: false,
            moments: new Set(),
        };
        lines.set(status, line);
    }
    return line;
};

/** Whether firm words of any part wait to settle, which polite words give way to. */
const settling = (line: Line) => [...line.settles.values()].some(({ firm }) => firm);

/** Takes a message off a line, or out of the wait to be put in, its element and timer with it. */
const drop = (line: Line, said: Said) => {
    window.clearTimeout(said.timer);
    said.node?.remove();
    line.said = line.said.filter((one) => one !== said);
};

/** Drops a part's words still waiting to settle. */
const unsettle = (line: Line, part: Part) => {
    window.clearTimeout(line.settles.get(part)?.timer);
    line.settles.delete(part);
};

/** Empties a status line, and drops what it was about to say, waiting words among them. */
export const hush = (status: HTMLElement) => {
    const line = lineOf(status);
    for (const said of line.said) window.clearTimeout(said.timer);
    for (const { timer } of line.settles.values()) window.clearTimeout(timer);
    Object.assign(line, {
        said: [],
        settles: new Map(),
        firmNow: false,
        words: new Map(),
        notices: new Map(),
    });
    status.textContent = '';
};

/** Where polite words of a message's kind are held, words and a notice each in a place apart. */
const keptFor = (line: Line, message: Spoken) =>
    typeof message === 'string' ? line.words : line.notices;

/**
 * Keeps a part's polite words to say once the line is free, in the order held, each taking the
 * place of the part's own of its kind held before.
 */
const hold = (line: Line, part: Part, message: Spoken) => {
    const kept = keptFor(line, message);
    kept.delete(part);
    kept.set(part, message);
};

/**
 * Whether polite words give way, to firm words said in this moment or still settling. Words that
 * give way drop the part's own of their kind held for the line, so the part never says words older
 * than its last.
 */
const givesWay = (line: Line, part: Part, message: Spoken) => {
    const way = settling(line) || line.firmNow;
    if (way) keptFor(line, message).delete(part);
    return way;
};

/**
 * Whether polite words go now. They give way to firm words said in the same moment or still
 * settling, from any part, so a result said with them is heard in their place. They wait for firm
 * words the line is saying, and polite words given as a function, read as they are put in, such as
 * a busy button's notice, wait for any words, so they never put out the end of a progress and say
 * nothing once no longer true.
 */
const admit = (line: Line, part: Part, message: Spoken): boolean => {
    if (givesWay(line, part, message)) return false;
    if (line.said.some((said) => !said.polite || typeof message === 'function')) {
        hold(line, part, message);
        return false;
    }
    return true;
};

/**
 * Says what waits for a line once a message has left it: the polite words of each part in the order
 * held, and the notices once no words wait. While firm words settle, or firm words were said in
 * this moment, which polite words give way to, they stay held for the next message to leave, rather
 * than being said only to be dropped.
 */
const leave = (status: HTMLElement) => {
    const line = lineOf(status);
    if (settling(line) || line.firmNow) return;
    const kept = line.words.size > 0 ? line.words : line.notices;
    const next = [...kept];
    kept.clear();
    for (const [part, message] of next) {
        const said = say(status, part, message, { polite: true });
        // Said earlier and only held, so not taken for words said in this moment.
        if (said) said.now = false;
    }
};

/**
 * Makes room on a line for a part's new words: the part's own words go, and polite words of another
 * part not yet put in step aside for firm words, waiting for them to leave unless both were said in
 * the same moment, while a notice not yet put in steps aside, and waits, for any words.
 */
const makeRoom = (line: Line, part: Part, polite: boolean) => {
    for (const before of line.said) {
        const notice = typeof before.message === 'function';
        if (before.part === part) drop(line, before);
        else if (before.polite && !before.put && (notice || !polite)) {
            if (notice || !before.now) hold(line, before.part, before.message);
            drop(line, before);
        }
    }
};

/**
 * Says a message on a status line for a part of the page. A message given as a function is read as
 * it is put in, after the moment's wait, so words a page draws from its own state follow the change
 * that prompted them, and one that gives nothing by then is not said. One that throws is not said
 * either: the line is left free, so words waiting for it are said, and the error is reported as an
 * uncaught one is, as a teardown reports an undo's. Polite words go, wait or give way as `admit` has
 * it. Words that go take the place of the part's own words, said or settling, and leave every other
 * part's words as they are, apart from what steps aside for them as `makeRoom` has it. A part's
 * words that go take the place of its polite words waiting, and its firm words of its notice
 * waiting. Returns the message, where it is said.
 */
export const say = (
    status: HTMLElement,
    part: Part,
    message: Spoken,
    { keep = false, polite = false }: SayHow = {}
): Said | undefined => {
    const line = lineOf(status);
    // A line let go of says nothing and sets no timer, until it is attached again.
    if (line.released) return;
    if (polite && !admit(line, part, message)) return;
    // Words that go take the place of the part's own polite words held, and firm words of its
    // notice held too, so nothing the part said before them is said after.
    line.words.delete(part);
    if (!polite) line.notices.delete(part);
    unsettle(line, part);
    makeRoom(line, part, polite);
    const current: Said = { part, message, polite, put: false, now: true, node: null, timer: 0 };
    line.said.push(current);
    if (!polite) {
        line.firmNow = true;
        line.firms += 1;
    }
    const firms = line.firms;
    // The moment ends with the task, whether the words are still on the line or have left it. Where
    // no firm words are left on the line by then, the polite words held through the moment are said.
    const moment = window.setTimeout(() => {
        line.moments.delete(moment);
        current.now = false;
        if (polite || line.firms !== firms) return;
        line.firmNow = false;
        if (!line.said.some((said) => !said.polite)) leave(status);
    });
    line.moments.add(moment);
    const off = () => {
        drop(line, current);
        leave(status);
    };
    current.timer = window.setTimeout(() => {
        let words: string | null;
        try {
            words = typeof message === 'string' ? message : message();
        } catch (error) {
            // A page's function that throws leaves the line free for the words that wait, and the
            // error is still reported as an uncaught one would be.
            off();
            reportError(error);
            return;
        }
        // A message that is no longer wanted by the time it would be said is left unsaid.
        if (words === null) {
            off();
            return;
        }
        // A span, which any line holds, a `<p>` kept from before 0.9.9 included.
        const node = status.ownerDocument.createElement('span');
        node.textContent = words;
        status.append(node);
        current.node = node;
        current.put = true;
        if (!keep) current.timer = window.setTimeout(off, SAID_FOR);
    }, PUT_IN_AFTER);
    return current;
};

/**
 * Takes a piece's own words off a page's line before they would leave, freeing it for the next,
 * and out of the wait polite words keep there and the wait to settle, leaving every other part's
 * words as they are.
 */
export const unsay = (status: HTMLElement, part: Part) => {
    const line = lineOf(status);
    line.words.delete(part);
    line.notices.delete(part);
    unsettle(line, part);
    const own = line.said.filter((said) => said.part === part);
    for (const said of own) drop(line, said);
    // Runs whether or not the part had words on the line, since taking back a settle of firm words
    // frees the line for polite words held behind it.
    leave(status);
};

/**
 * Says a message on a status line for a part of the page, at once or once its words stop changing,
 * without attaching the line. The pieces in design-kit speak through it themselves, so none holds a
 * page's line, and a line a page attaches with a signal is taken down a microtask after that
 * signal, and every other that holds it, aborts.
 */
export const sayOn = (
    line: HTMLElement,
    part: Part,
    message: Spoken,
    { settle = 0, polite = false }: SayOptions = {}
) => {
    if (settle <= 0) {
        say(line, part, message, { polite });
        return;
    }
    const state = lineOf(line);
    if (state.released) return;
    // Polite words give way to firm words said in this moment, and to the part's own firm words
    // settling. Behind another part's firm words, on the line or settling, they still wait out
    // their settle, and are held once it ends.
    const firm = state.settles.get(part)?.firm;
    if (polite && (state.firmNow || firm)) {
        keptFor(state, message).delete(part);
        // The part's polite words settling before these are dropped, so the last said is the one
        // heard.
        if (!firm) unsettle(state, part);
        return;
    }
    // Settles on a timer of its own, so words already said are still put in and leave as ever.
    // These take the place of the part's words settling and its words held for the line, so the
    // newest are the ones said, while another part's are left waiting.
    keptFor(state, message).delete(part);
    unsettle(state, part);
    const timer = window.setTimeout(() => {
        state.settles.delete(part);
        // Words that have held still are never dropped for firm words that came during their
        // settle. Where firm words are on the line or settling as the settle ends, they are held,
        // and said once the line is free.
        if (polite && givesWay(state, part, message)) hold(state, part, message);
        else say(line, part, message, { polite });
    }, settle);
    state.settles.set(part, { timer, firm: !polite });
};

/** Where a piece's words are said: the page's own function, or a status line the page names. */
type SpeaksOn = {
    readonly say?: Say | undefined;
    readonly status?: HTMLElement | null | undefined;
};

/**
 * Says a piece's words through the page's function where it gives one, as that function's part,
 * else on its line as the piece's own, which a line let go of keeps silent until the page attaches
 * it again.
 */
export const speakOn = (chosen: SpeaksOn, part: Part, message: Spoken, options?: SayOptions) => {
    if (chosen.say) chosen.say(message, options);
    else if (chosen.status) sayOn(chosen.status, part, message, options);
};

/** Takes a status line back for an attach, so words are said on it again once it was let go. */
export const claimLine = (line: HTMLElement): void => {
    lineOf(line).released = false;
};

/**
 * Lets a status line go, as an abort of the `signal` `attachStatus` took does, `StatusProvider`'s
 * as it unmounts among them, and as a toast's teardown does for its own line: the line is hushed,
 * the timers that end its moments are cleared too, and nothing more is said on it, by the function
 * `attachStatus` returned or by any piece given it, such as a busy button, a copy button or a form,
 * until the page attaches it again with `attachStatus`. A piece's own timers, such as a busy
 * button's wait, are the piece's, and come due saying nothing. A line nothing has spoken on is left
 * as it is.
 */
export const releaseLine = (line: HTMLElement): void => {
    const state = lines.get(line);
    if (!state) return;
    hush(line);
    for (const moment of state.moments) window.clearTimeout(moment);
    state.moments.clear();
    state.released = true;
};
