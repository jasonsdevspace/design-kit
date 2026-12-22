import { hostOf, isDrawn, outFrom, parentOf, rootOf, viewOf } from './find.js';
import {
    type FocusTarget,
    focusWalk,
    homeOf,
    isFocused,
    type MoveFocusOptions,
    seenNow,
} from './focus.js';
import { placeOf, STALE } from './request.js';
import { handed, sightChanges } from './state.js';
import { type AttachOptions, join, keep, type Kept, teardown } from './teardown.js';

/*
 * `keepFocus`, which moves focus to a page's place once the control that had it inside a part of
 * the page is taken away by a change no handler asked for, such as an answer that lands late. No
 * entry of the package names this module, so a page imports it only through `./controls` or a hook.
 */

/** Where focus goes when a part loses the control that had it, and what takes the watch down. */
export type KeptFocusOptions = AttachOptions &
    Pick<MoveFocusOptions, 'fallbacks' | 'preventScroll'>;

/**
 * A holder's target and its options, kept as the page gave them and read as focus lands, rather
 * than once as the part is watched. A hook's options carry `read`, which gives its target and
 * options from its last committed render.
 */
type Watch = AttachOptions & {
    readonly target?: FocusTarget;
    readonly options?: HeldOptions;
};

/** The options a hook holds a part by, which no entry of the package names. */
export type HeldOptions = KeptFocusOptions & { readonly read?: () => Watch };

/** How long focus the watch put on its place stays free for a later request, in milliseconds. */
const STAND_IN = 1000;

/** The parts watched, each by its element, so a part watched again joins its watch. */
const watched = new WeakMap<Element, Kept<() => void, Watch>>();

/**
 * What design-kit keeps of each watched part: the part, what gives its newest options, its
 * observer, and the document whose record last connected that observer, which the observer and the
 * teardown read, since the page may have moved the part into another document since.
 */
type Entry = {
    readonly part: Element;
    readonly read: () => Watch;
    readonly observer: MutationObserver;
    doc?: Document;
};

/** Each running watch's entry, written as it starts and dropped by its teardown. */
const entries = new WeakMap<Element, Entry>();

/** The focus events a watch has read, so the outer parts on the same event read nothing. */
const heard = new WeakSet<Event>();

/**
 * Whether no watch has read the event yet, which marks it read by the first to ask, the
 * innermost.
 */
const first = (event: Event) => !heard.has(event) && !!heard.add(event);

/**
 * The watch a hook let go of, by its part, once the part has left the page or is no longer drawn,
 * which a read still counts, since it went with the change and the page did not stop it. A part
 * watched again drops it.
 */
const letting = new WeakMap<Element, Entry>();

/** A watched part on a line, with the root it sat in as the line was read. */
type Link = readonly [Entry, Document | ShadowRoot];

/**
 * Where a read walks, read from the line while the control was on the page: the document, the
 * watched parts from the control out, the innermost first, and the homes of the innermost part in
 * its own root.
 */
type Context = {
    readonly doc: Document;
    readonly chain: readonly Link[];
    readonly homes: readonly Element[];
};

/**
 * The read on its way, one for the page and every frame of it, since only one control has focus,
 * with how many times the page had gone out of sight or come back at the loss, NaN where it was out
 * of sight then, and the part whose loss asked it, where one did. A read put here stops the one
 * before.
 */
let slot:
    | {
          readonly context: Context;
          readonly sight: number;
          readonly by?: Element | undefined;
          readonly stop: () => void;
      }
    | undefined;

/**
 * The stand-in now, with the place it stands in on, as a request from the page's body sees it, and
 * the part whose loss asked the read that put it down, where one did, so that part's teardown ends
 * it.
 */
let standing:
    | {
          readonly end: AbortController;
          readonly place: Element | null;
          readonly by?: Element | undefined;
      }
    | undefined;

/**
 * The one kept record of a document: the control focus is on inside a watched part, where a read
 * from it walks, the nodes observed and the observer that observes them, which is the innermost
 * part's, and the listener that reads focus again as the window comes back.
 */
type Held = {
    control?: Element | undefined;
    context?: Context | undefined;
    observer?: MutationObserver | undefined;
    line: readonly Node[];
    back?: AbortController;
};

/** Each document's record, made as the first part in it is read. */
const held = new WeakMap<Document, Held>();

/** The record of the document given, made where it has none. */
const recordOf = (doc: Document) => {
    let one = held.get(doc);
    if (!one) held.set(doc, (one = { line: [] }));
    return one;
};

/** How many times the page has gone out of sight or come back, or NaN while it is out of sight. */
const sightNow = () => (document.hidden ? NaN : sightChanges);

/** The next node out from one, through the host of a shadow root. */
const outOf = (at: Node): Node | null => parentOf(at) ?? hostOf(at);

/** Whether a control could still hold focus: on the page, drawn, not inert and not disabled. */
const holdsFocus = (control: Element): boolean =>
    control.isConnected &&
    isDrawn(control, true) &&
    !control.closest('[inert]') &&
    !control.matches(':disabled');

/**
 * The line from a node out to its document, through the host of each shadow root, and the chain
 * of running watched parts on it, the innermost first, each with its root.
 */
const lineOf = (from: Element | null | undefined) => {
    const line: Node[] = [];
    const chain: Link[] = [];
    for (let at: Node | null | undefined = from; at; at = outOf(at)) {
        line.push(at);
        const entry = entries.get(at as Element);
        if (entry) chain.push([entry, rootOf(at)]);
    }
    return [line, chain] as const;
};

/**
 * Where a read from a chain walks, with the homes of its innermost part read while that part is on
 * the page, in its own root alone, so a widget never sends focus out to its host page.
 */
const contextOf = (doc: Document, chain: readonly Link[]): Context => {
    const [[{ part }, root]] = chain as [Link];
    return { doc, chain, homes: homeOf(part)().filter((home) => rootOf(home) === root) };
};

/**
 * Hands the look the changes the connected observer has queued and not yet delivered, while the
 * record still holds what they were seen against, so a check in the same task as a loss, such as an
 * attach after a removal, never throws that loss away by disconnecting or replacing the observer.
 */
const flush = (doc: Document, one: Held) => {
    const queued = one.observer?.takeRecords();
    if (queued?.length) look(doc, queued);
};

/**
 * The control as the part given hears it: where focus is in a closed root the part sits outside,
 * the host of the outermost such root, however focus was read.
 */
const seenBy = (control: Element, part: Element): Element => {
    const [line] = lineOf(control);
    const [around] = lineOf(part);
    const closed = line.findLast(
        (at) => !!hostOf(at) && (at as ShadowRoot).mode === 'closed' && !around.includes(at)
    );
    return closed ? hostOf(closed)! : control;
};

/**
 * The control a check keeps from where focus is given: nothing for focus in another document, and
 * else the control as the innermost running watched part around it hears it.
 */
const keptOf = (doc: Document, given: Element | null | undefined) => {
    const control = given?.ownerDocument === doc ? given : null;
    const [link] = lineOf(control)[1];
    return link ? seenBy(control!, link[0].part) : control;
};

/** Whether two lines hold the same nodes in the same order. */
const sameLine = (line: readonly Node[], other: readonly Node[]) =>
    line.length === other.length && line.every((at, index) => at === other[index]);

/**
 * The one read of who keeps what, run with where focus is: the record keeps that control where a
 * running watched part is around it, with the innermost part's observer on its line, and else keeps
 * nothing. Asked to be sure, it keeps no control that cannot hold focus or has lost it. Focus in
 * another document, around this one or beside it, keeps nothing here, since that document's own
 * record watches its parts. While the document lacks focus, the record reads focus again as the
 * window comes back.
 */
const check = (doc: Document, given: Element | null | undefined, sure?: boolean) => {
    const one = recordOf(doc);
    flush(doc, one);
    const control = keptOf(doc, given);
    let [line, chain] = lineOf(control);
    if (!chain.length || (sure && !(holdsFocus(control!) && isFocused(control!))))
        line = chain = [];
    const owner = chain[0]?.[0];
    readBack(doc, one, owner);
    one.control = owner && control!;
    one.context = owner && contextOf(doc, chain);
    const observer = owner?.observer;
    // Every line ends at its document, so one that matches the record's node for node is the same.
    if (one.observer === observer && sameLine(line, one.line)) return;
    one.observer?.disconnect();
    one.observer = observer;
    one.line = line;
    // The control and each node from it out to its document, with no subtree. A loss is a child
    // taken from one of the nodes out from the control, or one of these attributes on any of them,
    // and a page that draws rows off this line delivers nothing here. The control's own children
    // never stop it holding focus, so they are not observed.
    for (const at of line)
        one.observer!.observe(at, {
            childList: at !== control,
            attributeFilter: ['hidden', 'inert', 'disabled'],
        });
};

/**
 * Puts the record's one window listener on where it keeps a control while the document lacks
 * focus, so focus is read again as the window comes back, and takes it off otherwise. It notes this
 * document on the entry of the part that keeps the control, whose observer the record connects.
 */
const readBack = (doc: Document, one: Held, owner?: Entry) => {
    one.back?.abort();
    if (owner) owner.doc = doc;
    if (!owner || (doc as Partial<Document>).hasFocus?.()) return;
    const back = (one.back = new AbortController());
    viewOf(doc)?.addEventListener(
        'focus',
        () => {
            reread(doc);
        },
        { once: true, signal: back.signal }
    );
};

/**
 * Reads where focus is now, from the kept control while it is on the page, so focus a person or a
 * script moved off it lets it go. A control no longer on the page is left to the observer.
 */
const reread = (doc: Document) => {
    const control = recordOf(doc).control;
    if (control?.isConnected) check(doc, seenNow(doc, control));
};

/**
 * The places of each part in the chain, its target and fallbacks, the innermost first, each id
 * looked up from that part's root outward, by each watch still running as focus lands or let go by
 * its hook with the change, so a part whose watch stopped since, even one watched again, sends
 * nothing to its places.
 * With them, the index from which places are focused without scrolling, as the innermost part's
 * own `preventScroll` asks.
 */
const placesOf = (chain: readonly Link[]) => {
    const places: (Element | null)[] = [];
    let still = Infinity;
    for (const [was, root] of chain) {
        if (entries.get(was.part) !== was && letting.get(was.part) !== was) continue;
        const { target, options: { fallbacks = [], preventScroll } = {} } = was.read();
        if (!places.length)
            still = preventScroll === 'fallbacks' ? 1 : preventScroll ? 0 : Infinity;
        for (const place of [target, ...fallbacks]) places.push(placeOf(place, root));
    }
    return [places, still] as const;
};

/**
 * Stands in on the place focus landed on until the visitor's next key or pointer press, or for a
 * second, so a request asked by then still takes it, and however the stand-in ends, a later request
 * no longer takes the place for it.
 */
const standIn = (doc: Document, place: Element | null, by?: Element) => {
    standing?.end.abort();
    const until = performance.now() + STAND_IN;
    handed.to = place;
    handed.at = until;
    const end = new AbortController();
    standing = { end, place, by };
    const off = () => {
        end.abort();
    };
    for (const type of ['keydown', 'pointerdown'])
        doc.addEventListener(type, off, { capture: true, signal: end.signal });
    const after = window.setTimeout(off, STAND_IN);
    end.signal.addEventListener(
        'abort',
        () => {
            // Only while design-kit's own hand-over is still the last, so a piece that handed focus
            // back there since keeps its own.
            if (handed.to === place && handed.at === until) handed.at = 0;
            window.clearTimeout(after);
        },
        { once: true }
    );
};

/**
 * Reads once, a task after the second frame, whether focus is still free for the loss, and lands
 * where it is: on the body or the place design-kit's last landing stands in on, with no focus event
 * and no pointer press in the document since the loss, and the page in sight and never out of it
 * since. Where the document lacks focus, it reads a task after the window's `focus` instead. The
 * place is the first that takes focus: each part's target and fallbacks in the chain, the innermost
 * first, each id looked up from that part's root outward, passing over a watch stopped since unless
 * its hook let it go with the change, then the homes in the innermost part's root, read again where
 * that part is still on the page, down to its main content. The read takes the page's slot, and
 * ends within ten seconds where its frames do not come, as in a hidden page. Focus it lands stands
 * in until the visitor's next key or pointer press, or for a second, and however the stand-in ends,
 * a later request no longer takes the place for it.
 */
const read = (context: Context, sight: number, by?: Element) => {
    const { doc, chain, homes } = context;
    slot?.stop();
    const end = new AbortController();
    let frame = 0;
    let timer = 0;
    const stop = () => {
        end.abort();
        window.cancelAnimationFrame(frame);
        window.clearTimeout(timer);
        if (slot?.stop === stop) slot = undefined;
    };
    slot = { context, sight, by, stop };
    for (const type of ['focusin', 'pointerdown', 'visibilitychange'])
        doc.addEventListener(type, stop, { capture: true, signal: end.signal });
    const land = () => {
        stop();
        const [[{ part }, root]] = chain as [Link];
        const now = seenNow(doc, root);
        if (
            document.hidden ||
            sightChanges !== sight ||
            (now && !(now === standing?.place && !standing.end.signal.aborted))
        )
            return;
        const [places, still] = placesOf(chain);
        // A main content drawn afresh off the line is read from the root as focus lands.
        const left = () =>
            (part.isConnected ? homeOf(part)() : [...homes, root.querySelector('main')]).filter(
                (home): home is Element => !!home && rootOf(home) === root
            );
        if (!focusWalk([...places, left], still)) return;
        standIn(doc, seenNow(doc, root), by);
    };
    // Where the document lacks focus, a task after the window's focus, read again in case the
    // window went away again in that time.
    const whenHere = () => {
        if ((doc as Partial<Document>).hasFocus?.() !== false) {
            land();
            return;
        }
        viewOf(doc)?.addEventListener(
            'focus',
            () => {
                timer = window.setTimeout(whenHere);
            },
            { once: true, signal: end.signal }
        );
    };
    // One timer, which ends the read at `STALE` while its frames wait and then reads.
    timer = window.setTimeout(stop, STALE);
    frame = window.requestAnimationFrame(() => {
        frame = window.requestAnimationFrame(() => {
            window.clearTimeout(timer);
            // A task after the frame, so an effect React runs after it asks first.
            timer = window.setTimeout(whenHere);
        });
    });
};

/**
 * The observer's callback, with the changes it delivers. Where the record's control can still
 * hold focus, the record follows focus, which a node moved with focus kept or a move no event told
 * of may have changed. Else the record lets go and a read starts from the line it held.
 */
const look = (doc: Document, records: readonly MutationRecord[]) => {
    const { control, context } = recordOf(doc);
    if (!control || !context) return;
    // Children added or taken away with the control still on the page leave it held without a
    // read of its style, since that read would work out the page's new style a frame early. A
    // child change that stops it being drawn without taking it away goes unseen until focus moves.
    if (
        (control.isConnected && records.every(({ type }) => type === 'childList')) ||
        holdsFocus(control)
    ) {
        check(doc, seenNow(doc, control));
        return;
    }
    check(doc, null);
    read(context, sightNow(), context.chain[0]![0].part);
};

/**
 * Watches a part of the page and, once the control that had focus inside it is removed, hidden,
 * made inert or disabled, or the part itself or an element around it is taken away, hidden or made
 * inert, moves focus to the target, or else its fallbacks, then the target and fallbacks of each
 * watched part around it, then the app frame's body or the main content around the part in its
 * own root, by the walk `moveFocus` takes, from places read while the control was on the page. It
 * reads once, a task after the second frame, and lands only where focus is still on the page's
 * body or on the place its last landing stands in on, with no focus event and no pointer press
 * since the loss, so a request a page or a view's arrival made for the same change lands first,
 * and a Tab or a click of the visitor's keeps their place. A loss while the window lacks focus is
 * read as the window comes back. Focus it lands stands in until the visitor's next key or pointer
 * press, or for a second: a request asked by then still takes it. One record per document keeps
 * the control, read as focus leaves a control inside a watched part, as it comes into one the
 * record does not keep already, as the window comes back and at each attach and teardown, and the
 * innermost running watched part around the control keeps it. Returns what takes the watch down,
 * as its `signal` does, and a part watched again joins its watch, as record 23 has it.
 */
export const keepFocus = (
    part: Element,
    target: FocusTarget,
    options: KeptFocusOptions = {}
): (() => void) => {
    if (options.signal?.aborted) return () => undefined;
    const given: Watch = { target, options, signal: options.signal };
    const already = join(watched, part, given);
    if (already) return already;
    const down = teardown<Watch>(options.signal, given);
    let now = given;
    down.set = (next) => {
        if (next.target !== undefined) now = next;
    };
    const { signal } = down;
    const observer = new MutationObserver((records) => {
        look(entry.doc!, records);
    });
    const entry: Entry = { part, read: () => now.options?.read?.() ?? now, observer };
    entries.set(part, entry);
    letting.delete(part);
    part.addEventListener(
        'focusin',
        (event) => {
            const to = event.composedPath()[0] as Element;
            // A control the record keeps already was read as focus left the one before it, and
            // the observer on its line tells of every change since, so it is not read again.
            if (!first(event) || held.get(part.ownerDocument)?.control === to) return;
            check(part.ownerDocument, to);
        },
        { signal }
    );
    // Focus that moves to another element is read where it goes at once, so a control taken
    // away later in the same task had already lost focus. Where it goes nowhere, a microtask later
    // focus is read where it is, so a control a script blurred lets go. The observer's delivery for
    // an attribute comes first, as the engine probe shows, and a control removed is left to it.
    part.addEventListener(
        'focusout',
        (event) => {
            if (!first(event)) return;
            const to = (event as FocusEvent).relatedTarget as Element | null;
            if (to) check(part.ownerDocument, to);
            else
                queueMicrotask(() => {
                    reread(part.ownerDocument);
                });
        },
        { signal }
    );
    down.add(() => {
        entries.delete(part);
        observer.disconnect();
        // Only what this part's own loss asked, so a read a hook started as its part went
        // outlives the watch.
        if (slot?.by === part) slot.stop();
        if (standing?.by === part) standing.end.abort();
        // The record that connected this observer, wherever the page has put the part since.
        const one = entry.doc && held.get(entry.doc);
        if (one?.observer !== observer) return;
        one.back?.abort();
        // A microtask after every stop, however it came, the control goes to the watched part
        // around it where it is still on the page and has focus, so a stop and a removal or an
        // attribute in one task move nothing.
        queueMicrotask(() => {
            if (one.observer === observer) check(entry.doc!, one.control, true);
        });
    });
    const handle = keep(watched, part, down, down.stop);
    // A control that has focus inside the part as it is watched, as autofocus or a script gives
    // it, is kept as one focused later is, and a control kept that still has focus reads the new
    // chain, even one in a closed root inside the part, which reading from the part sees as its
    // host.
    const doc = part.ownerDocument;
    const inside = seenNow(doc, part);
    const kept = held.get(doc)?.control;
    const still =
        !!kept &&
        isFocused(kept) &&
        (lineOf(kept)[0].includes(part) || !lineOf(inside)[0].includes(part));
    // Asked to be sure, so a control whose loss the queued changes just read is not kept again
    // where the engine has yet to move focus off it.
    check(doc, still ? kept : inside, true);
    return handle;
};

/**
 * What a hook runs as it lets its part go, with `again`, which says whether the hook has attached
 * the element again. It reads while the part and every part around it are still on the page and
 * writes nothing: where focus is on a control inside the part, the whole chain of the innermost
 * watched part around that control, with its homes, or where focus is on the blank body and the
 * read on its way came from inside the part, that read's chain and moment. A microtask later the
 * part is going only where the hook has not attached it again and it is no longer drawn, and then
 * the record lets its control go where its chain holds this part, and a read starts.
 */
export const letGo = (part: Element, again: () => boolean): void => {
    const doc = part.ownerDocument;
    const own = entries.get(part);
    const control = seenNow(doc, part);
    // Where focus is on a control, the chain read from it, and else that of the read on its way,
    // which becomes the hook's, so a later stop of an inner part's watch leaves it, even where the
    // page took that part away already.
    const chain = control ? lineOf(control)[1] : slot?.context.chain;
    if (!chain?.some(([entry]) => entry === own)) return;
    const context = control ? contextOf(doc, chain) : slot!.context;
    const sight = control ? sightNow() : slot!.sight;
    queueMicrotask(() => {
        // A part whose own display is `contents` draws no box, so it is read through what draws it.
        const drawn =
            viewOf(doc)?.getComputedStyle(part).display === 'contents' ? outFrom(part) : part;
        if (again() || (drawn && isDrawn(drawn))) return;
        if (own) letting.set(part, own);
        if (held.get(doc)?.context?.chain.some(([entry]) => entry === own)) check(doc, null);
        read(context, sight);
    });
};
