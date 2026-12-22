import { hostOf, isDrawn, outFrom, parentOf, rootOf, viewOf } from './find.js';
import {
    type FocusTarget,
    focusWalk,
    homeOf,
    isFocused,
    type MoveFocusOptions,
    seenNow,
} from './focus.js';
import { type Asked, askedNow, freeFor, live, placeOf, STALE } from './request.js';
import { handed, restoring } from './state.js';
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
 * What a landing checks as it lands, from the moment it was asked: the dialogs whose place it takes
 * where focus is free for it, else nothing.
 */
type Gate = (asked: Asked) => readonly [HTMLDialogElement, Element][] | null | false;

/**
 * A landing on its way: where it walks, the moment it was asked, the part whose loss asked it,
 * where one did, and what stops it.
 */
type Landing = {
    readonly context: Context;
    readonly asked: Asked;
    readonly by?: Element | undefined;
    readonly stop: () => void;
};

/**
 * What the kit keeps of each watched part: the part, what gives its newest options, its observer,
 * and the document whose record last connected that observer, which the observer and the teardown
 * read, since the page may have moved the part into another document since.
 */
type Entry = {
    readonly part: Element;
    readonly read: () => Watch;
    readonly observer: MutationObserver;
    doc?: Document;
};

/** Each running watch's entry, written as it starts and dropped by its teardown. */
const entries = new WeakMap<Element, Entry>();

/**
 * Each shadow root a watched part sits or has sat in, by its host, so focus inside a closed one is
 * read where the page and an outer part see only the host. Never emptied, as a root the kit read
 * through stays held.
 */
const roots = new WeakMap<Element, ShadowRoot>();

/** The `focusin` events a watch has read, so the outer parts on the same event read nothing. */
const heard = new WeakSet<Event>();

/**
 * The landing on its way, one for the page and every frame of it, since only one control has
 * focus. A landing put here stops the one before.
 */
let slot: Landing | undefined;

/**
 * The stand-in now, with the part whose loss asked the landing that put it down, where one did, so
 * that part's teardown ends it.
 */
let standing: { readonly end: AbortController; readonly by?: Element | undefined } | undefined;

/** A watched part on a line, with its root and the node it sees focused there. */
type Link = readonly [Entry, Document | ShadowRoot, Element];

/**
 * Where a landing walks: the document and the innermost part's root, the chain of watched parts
 * from the control out, the roots whose homes count, and what gives the homes, read again while the
 * innermost part is on the page, and else as they were read while it was, with the main content of
 * each root the landing names read as it lands.
 */
type Context = {
    readonly doc: Document;
    readonly root: Document | ShadowRoot;
    readonly roots: readonly (Document | ShadowRoot)[];
    readonly homes: (roots: readonly (Document | ShadowRoot)[]) => readonly Element[];
    readonly chain: readonly Link[];
};

/**
 * The one kept record of a document: the control focus is on inside a watched part, read through
 * the shadow roots the kit holds, where a landing from it walks, the nodes observed and the
 * observer that observes them, which is the innermost part's, and the listener that reads focus
 * again as the window comes back. The observer and the chain's first link name the part that keeps
 * the control, and nothing else does.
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

/**
 * The record of the document given, made where it has none. A part keeps no document of its own,
 * and every read takes the part's document as it is then, so a part watched while it sits in a
 * template's content or a parsed document and then put on the page moves to the page's record.
 */
const recordOf = (doc: Document) => {
    let one = held.get(doc);
    if (!one) held.set(doc, (one = { line: [] }));
    return one;
};

/** The next node out from one, through the host of a shadow root. */
const outOf = (at: Node): Node | null => parentOf(at) ?? hostOf(at);

/** Whether a control could still hold focus: on the page, drawn, not inert and not disabled. */
const holdsFocus = (control: Element): boolean =>
    control.isConnected &&
    isDrawn(control, true) &&
    !control.closest('[inert]') &&
    !control.matches(':disabled');

/**
 * The line from a node out to its document, through open and closed hosts, and the chain of
 * running watched parts on it, the innermost first, each with its root and the node it sees
 * focused there: the node given, or the host of each closed shadow root the part is outside.
 */
const lineOf = (from: Element | null | undefined, seen = from as Element) => {
    const line: Node[] = [];
    const chain: Link[] = [];
    let lifted = seen;
    for (let at: Node | null | undefined = from; at; at = outOf(at)) {
        line.push(at);
        const entry = entries.get(at as Element);
        if (entry) chain.push([entry, rootOf(at), lifted]);
        // Only a shadow root has a host, so an element with a `mode` of its own lifts nothing.
        const host = hostOf(at);
        if (host && (at as ShadowRoot).mode === 'closed') lifted = host;
    }
    return [line, chain] as const;
};

/**
 * Where a landing from a chain walks, read from its innermost part while that part is on the page.
 * The homes are read across every root out from the part, and a landing counts those in the roots
 * it names, the part's own unless a loss names more, so a widget never sends focus out to its host
 * page for a loss the page did not see.
 */
const contextOf = (chain: readonly Link[]): Context => {
    const { part } = chain[0]![0];
    const root = rootOf(part);
    const read = homeOf(part);
    const kept = read();
    // Every home but a root's main content is on the line the observer watches or a child of a
    // node on it, so a change to one brings a look that reads the list again. A main content drawn
    // afresh off that line is read from each root the landing names as it runs.
    const left = (roots: readonly (Document | ShadowRoot)[]): readonly Element[] => {
        const homes = [...kept];
        for (const each of roots) {
            const main = each.querySelector('main');
            if (main && !homes.includes(main)) homes.push(main);
        }
        return homes;
    };
    return {
        doc: part.ownerDocument,
        root,
        roots: [root],
        chain,
        homes: (roots) => (part.isConnected ? read() : left(roots)),
    };
};

/** Whether a control can still hold focus and has it. */
const holdsNow = (control: Element) => holdsFocus(control) && isFocused(control);

/** How `check` reads: sure of the control's hold on focus, or with the homes read again. */
const SURE = 1;
const FRESH = 2;

/**
 * Hands the look the changes the connected observer has queued and not yet delivered, while the
 * record still holds what they were seen against, so a check in the same task as a loss, such as an
 * attach after a removal, never throws that loss away by disconnecting or replacing the observer.
 * The look checks again, and that check finds nothing queued, since `takeRecords` empties the
 * queue first.
 */
const flush = (doc: Document, one: Held) => {
    const queued = one.observer?.takeRecords();
    if (queued?.length) look(doc, queued);
};

/**
 * The node given, read on into each closed shadow root the kit holds where it is the host, and none
 * where it is not in this document. Focus in a document around this one, or in a frame beside it,
 * reads as an element of that outer document, whose parts its own record watches. This record keeps
 * nothing there, so it never takes over their observer and then disconnects it.
 */
const through = (doc: Document, node: Element | null | undefined) => {
    let at = node;
    for (let root, inner; (root = at && roots.get(at)); at = inner)
        if ((inner = seenNow(doc, root)) === at || !inner) break;
    return at?.ownerDocument === doc ? at : null;
};

/**
 * The one read of who keeps what, run at every check with where focus is as that check reads it,
 * read on into each closed shadow root the kit holds: the record keeps that control where a
 * running watched part is around it, with the innermost part's observer on its line, and else keeps
 * nothing. It first hands the look what the connected observer has queued. Asked to be sure, it
 * keeps no control that cannot hold focus or has lost it. Where the line and its observer are as
 * they were, nothing is observed again and the context is read again only where asked. While the
 * document lacks focus, the record reads focus again as the window comes back.
 */
const check = (doc: Document, given: Element | null | undefined, how?: number) => {
    const one = recordOf(doc);
    flush(doc, one);
    const control = through(doc, given);
    let [line, chain] = lineOf(control);
    if (!chain.length || (how === SURE && !holdsNow(control!))) line = chain = [];
    const owner = chain[0]?.[0];
    readBack(doc, one, owner);
    // Every line ends at its document, so one that matches the record's node for node is the same.
    const same =
        one.observer === owner?.observer && line.every((at, index) => at === one.line[index]);
    if (!same || how === FRESH) {
        one.control = owner ? control! : undefined;
        one.context = owner && contextOf(chain);
    }
    if (same) return;
    one.observer?.disconnect();
    one.observer = owner?.observer;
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

/** Reads where focus is now, from the kept control while it is on the page. */
const reread = (doc: Document) => {
    const control = recordOf(doc).control;
    if (control?.isConnected) check(doc, seenNow(doc, control));
};

/**
 * The one check every landing makes as it lands, a hook's and a part's own alike: focus on a blank
 * body, or, while the part is still on the page, on the place the kit's last landing still stands
 * in on, on a place the kit handed focus back to since the loss, or where a closing dialog put
 * focus back, so a landing never takes focus the page or an open dialog put down since.
 */
const gateOf =
    (part: Element, doc: Document): Gate =>
    (asked) =>
        part.isConnected ? live(asked) && freeFor(asked) : live(asked) && !seenNow(doc) && [];

/**
 * The watch a hook let go of, by its part, once the part has left the page or is no longer drawn,
 * which a landing still counts, since it went with the change and the page did not stop it. A part
 * watched again drops it.
 */
const letting = new WeakMap<Element, Entry>();

/**
 * The watch a landing walks for a part a chain names: the one on the part as focus lands, or the
 * hook's that let it go with the change, else none.
 */
const watchOf = (was: Entry) =>
    entries.get(was.part) ?? (letting.get(was.part) === was ? was : null);

/** Whether a watch in a chain still runs, since a chain read before a stop still names it. */
const running = (entry: Entry) => entries.get(entry.part) === entry;

/**
 * Lands focus a task after the second frame, where the gate finds focus free, on the first place
 * that takes it: each part's target and fallbacks in the chain, the innermost first, each id looked
 * up from that part's root outward, then the homes in the roots the context names. The values of
 * the places are read as it lands. It takes the page's slot, and ends within ten seconds, the time
 * after which `live` refuses it, so a page out of sight, where frames do not come, holds nothing of
 * it past then. Focus it lands stands in until the visitor's next key or pointer press, or for a
 * second, and however the stand-in ends, a later request no longer takes the place for it.
 */
const landFrom = (context: Context, asked: Asked, gate: Gate, by?: Element) => {
    const { doc, root, homes, roots, chain } = context;
    slot?.stop();
    let frame = 0;
    const stop = () => {
        window.cancelAnimationFrame(frame);
        window.clearTimeout(timer);
        if (slot === landing) slot = undefined;
    };
    const landing: Landing = { context, asked, by, stop };
    slot = landing;
    // One timer, which stops the landing at `STALE` while its frames wait and then runs it.
    let timer = window.setTimeout(stop, STALE);
    frame = window.requestAnimationFrame(() => {
        frame = window.requestAnimationFrame(() => {
            window.clearTimeout(timer);
            // A task after the frame, so an effect React runs after it asks first.
            timer = window.setTimeout(() => {
                stop();
                const restored = gate(asked);
                if (!restored) return;
                const places: (Element | null)[] = [];
                let still = Infinity;
                // Every landing walks each part by the watch on it as focus lands, or by the hook
                // that let it go with the change, so a part whose watch stopped before focus lands
                // sends nothing to its places, and one watched again sends its new watch's.
                for (const [was, at] of chain) {
                    const entry = watchOf(was);
                    if (!entry) continue;
                    const { target, options: { fallbacks = [], preventScroll } = {} } =
                        entry.read();
                    // The innermost part's own choice, so every place after its target counts as
                    // a fallback.
                    if (!places.length)
                        still = preventScroll === 'fallbacks' ? 1 : preventScroll ? 0 : Infinity;
                    for (const place of [target, ...fallbacks]) places.push(placeOf(place, at));
                }
                // The homes of a root whose part's watch still runs as focus lands, as with the
                // places, so a part whose watch stopped after the loss names none.
                const named = () =>
                    homes(roots).filter((home) =>
                        chain.some(
                            ([was, at]) => at === rootOf(home) && roots.includes(at) && watchOf(was)
                        )
                    );
                if (!focusWalk([...places, named], still)) return;
                for (const [dialog] of restored) restoring.delete(dialog);
                const place = seenNow(doc, root);
                standing?.end.abort();
                const until = performance.now() + STAND_IN;
                handed.to = place;
                handed.at = until;
                const end = new AbortController();
                standing = { end, by };
                const off = () => end.abort();
                for (const type of ['keydown', 'pointerdown'])
                    doc.addEventListener(type, off, { capture: true, signal: end.signal });
                const ends = window.setTimeout(off, STAND_IN);
                end.signal.addEventListener(
                    'abort',
                    () => {
                        // Only while the kit's own hand-over is still the last, so a piece that
                        // handed focus back there since keeps its own.
                        if (handed.to === place && handed.at === until) handed.at = 0;
                        window.clearTimeout(ends);
                    },
                    { once: true }
                );
            });
        });
    });
};

/**
 * Lands from the part at the index given in the context's chain outward, with the homes of each
 * root whose part sees its own node lost. Its one caller, the look, hands it a chain of running
 * watches alone. Nothing lands for an index that names no part.
 */
const landOut = (doc: Document, from: Context, start: number) => {
    if (start < 0) return;
    const chain = from.chain.slice(start);
    const by = chain[0]![0].part;
    landFrom(
        {
            ...from,
            chain,
            // The root of the innermost part that sees each lost node, so an outer part that sees
            // only the same node as the part inside it adds no homes of its own.
            roots: chain
                .filter(([, , lost], index) => lost !== chain[index - 1]?.[2] && !holdsFocus(lost))
                .map(([, root]) => root),
        },
        askedNow(doc.body),
        gateOf(by, doc),
        by
    );
};

/**
 * The observer's callback. It reads where focus is before any style, as Firefox and WebKit keep
 * focus on a control made hidden, inert or disabled until the next frame, then finds the innermost
 * running part whose node it sees focused can no longer hold focus. Where none is, or that node had
 * lost focus before the change, nothing moves for it and the record follows focus, then reads the
 * same changes once more from the control it follows. Else the record lets go
 * and a landing starts from that part outward, with the homes of each root whose part sees its own
 * node lost.
 */
const look = (doc: Document, records: readonly MutationRecord[], again?: boolean) => {
    const one = recordOf(doc);
    const { control, context } = one;
    if (!control || !context) return;
    const on = control.isConnected;
    const now = seenNow(doc, on ? control : null);
    // The chain less the watches stopped since the record was read, filtered once here, so no loss
    // is read in a stopped watch's part and none names homes, and `landOut` takes a running chain.
    const chain = context.chain.filter(([entry]) => running(entry));
    // Children added or taken away with the control still on the page leave it held without a
    // read of its style, since that read would work out the page's new style a frame early. A
    // child change that stops it being drawn without taking it away goes unseen until focus moves.
    const at =
        on && records.every(({ type }) => type === 'childList')
            ? -1
            : chain.findIndex(([, , node]) => !holdsFocus(node));
    const node = chain[at]?.[2];
    // A node had lost focus before the change only where focus is now on another element off its
    // line, read from the page alone. A removal leaves focus on the body in every engine, so focus
    // elsewhere after one was moved there first, by a script, heard or not. With focus on the body
    // the record is trusted, since a removal inside a closed root the kit never held fires nothing
    // a watch hears, and the host still on the page stands for the control. The record follows
    // focus there and reads the same changes once more, since a move it has not yet heard, as one
    // inside a closed root a watched part sits beside, may land on a control they took away too.
    if (!node || (now && !lineOf(now)[0].includes(node))) {
        check(doc, now, FRESH);
        if (node && !again) look(doc, records, true);
        return;
    }
    // Read afresh where the innermost running part is still on the page, else as last read, less
    // the stopped watches.
    const [[{ part }, , seen]] = chain as [Link];
    const from = part.isConnected ? contextOf(lineOf(part, seen)[1]) : { ...context, chain };
    check(doc, null);
    // From the part that lost it, found by its watch in the chain read again, so nothing lands
    // where that watch is no longer on it.
    landOut(
        doc,
        from,
        from.chain.findIndex(([entry]) => entry === chain[at]![0])
    );
};

/**
 * Watches a part of the page and, once the control that had focus inside it is removed, hidden,
 * made inert or disabled, or the part itself or an element around it is taken away, hidden or made
 * inert, moves focus to the target, or else its fallbacks, then the target and fallbacks of each
 * watched part around it, then the app frame's body or the main content around the part, by the
 * walk `moveFocus` takes, from places read as the loss is seen where the part is still on the page,
 * and else from those read the last time focus was inside it there. It lands a task after the
 * second frame, and only where focus is still free for it, as record 52's one check has it, so a
 * request a page or a view's arrival made for the same change lands first. Focus it lands stands in
 * until the visitor's next key or pointer press, or for a second: a request asked by then still
 * takes it. A control focus left while it stayed on the page counts for nothing. One record per
 * document keeps the control, read again from where focus is at every focus event, as the window
 * comes back, at each attach and teardown and at each change the observer sees, and the innermost
 * running watched part around the control keeps it. Returns what takes the watch down, as its
 * `signal` does, and a part watched again joins its watch, as record 23 has it.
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
    for (let root = part.getRootNode(), host; (host = hostOf(root)); root = host.getRootNode())
        roots.set(host, root as ShadowRoot);
    part.addEventListener(
        'focusin',
        (event) => {
            // The first watch to hear the event, the innermost, reads it. A watch whose part
            // holds a shadow root another part sits in hears its host, so focus is read in it.
            if (heard.has(event)) return;
            heard.add(event);
            // Focus moved onto a control that a landing on its way may not take ends that
            // landing, so the loss of the control that had focus last decides, as record 52's
            // rule has it.
            if (slot && !freeFor(slot.asked)) slot.stop();
            check(part.ownerDocument, event.composedPath()[0] as Element);
        },
        { signal }
    );
    // Chromium fires focusout as a focused control is removed, and every engine as one is hidden,
    // made inert or disabled, or as the window loses focus. A microtask later focus is read where
    // it is, so a move inside a shadow root that reaches no listener outside it is followed where
    // a watched part in that root hears it, and a control removed is left to the observer.
    part.addEventListener(
        'focusout',
        () => {
            queueMicrotask(() => {
                reread(part.ownerDocument);
            });
        },
        { signal }
    );
    down.add(() => {
        entries.delete(part);
        observer.disconnect();
        // Only what this part's own loss asked, so a landing a hook started as its part went
        // outlives the watch.
        if (slot?.by === part) slot.stop();
        if (standing?.by === part) standing.end.abort();
        // The record that connected this observer, wherever the page has put the part since.
        const one = held.get(entry.doc!);
        if (one?.observer !== observer) return;
        one.back?.abort();
        // A microtask after every stop, however it came, the control goes to the watched part
        // around it where it is still on the page and has focus, so a stop and a removal or an
        // attribute in one task move nothing.
        queueMicrotask(() => {
            if (one.observer === observer) check(entry.doc!, one.control, SURE);
        });
    });
    const handle = keep(watched, part, down, down.stop);
    // A control that has focus inside the part as it is watched, as autofocus or a script gives
    // it, is kept as one focused later is, and a control kept inside it already reads the new
    // chain, whose line is the same.
    check(part.ownerDocument, seenNow(part.ownerDocument, part), FRESH);
    return handle;
};

/**
 * What a hook runs as it lets its part go, with `again`, which says whether the hook has attached
 * the element again. It reads while the part and every part around it are still on the page and
 * writes nothing: where focus is on a control inside the part, the whole chain of the innermost
 * watched part around that control, with its homes, or where focus is on the blank body and the
 * landing on its way came from inside the part, that landing's chain and moment. A microtask later
 * the part is going only where the hook has not attached it again and it is no longer drawn, and
 * then the record lets its control go where its chain holds this part, and a landing starts, which
 * makes the one check every landing makes.
 */
export const letGo = (part: Element, again: () => boolean): void => {
    const doc = part.ownerDocument;
    const own = entries.get(part);
    const control = seenNow(doc, part);
    // Where focus is on a control, the chain read from it, and else that of the landing on its way,
    // which becomes the hook's, so a later stop of an inner part's watch leaves it, even where the
    // page took that part away already. This adoption is the one hand-over between watches.
    const chain = control ? lineOf(control)[1] : slot?.context.chain;
    if (!chain?.some(([entry]) => entry === own)) return;
    const context = control ? contextOf(chain) : slot!.context;
    const asked = control ? askedNow(doc.body) : slot!.asked;
    queueMicrotask(() => {
        // A part whose own display is `contents` draws no box, so it is read through what draws it.
        const drawn =
            viewOf(doc)?.getComputedStyle(part).display === 'contents' ? outFrom(part) : part;
        if (again() || (drawn && isDrawn(drawn))) return;
        if (own) letting.set(part, own);
        // The record reads focus through the closed roots the kit holds, where this hook's read
        // stops at a closed root's host, so the record is matched by this part and not by its
        // innermost one. Else a part in a closed root inside this one keeps its control, and its
        // loss starts a second landing after this one.
        if (held.get(doc)?.context?.chain.some(([entry]) => entry === own)) check(doc, null);
        landFrom(context, asked, gateOf(part, doc));
    });
};
