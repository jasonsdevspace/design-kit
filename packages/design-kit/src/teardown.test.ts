import { getEventListeners } from 'node:events';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { keepFocus } from './kept.js';
import { join, keep, type Kept, teardown } from './teardown.js';

/*
 * The teardown every attach keeps record 22's contract through, in plain Node, which has the
 * `AbortController` it rests on. The browser tests hold each attach that uses it to the contract.
 * The watch that keeps focus in a part is taken down here too, with the browser's frames, timers
 * and observer stood in for, so a frame or a timer still waiting can be seen cleared.
 */

describe('a teardown', () => {
    it('gives a teardown already stopped for a signal already aborted, whose add runs at once', () => {
        const down = teardown(AbortSignal.abort());
        expect(down.signal.aborted).toBe(true);
        let ran = 0;
        down.add(() => (ran += 1));
        expect(ran).toBe(1);
        down.stop();
        expect(ran).toBe(1);
    });

    it('runs what it keeps once, in the order kept, and aborts its own signal', () => {
        const down = teardown();
        const ran: string[] = [];
        down.add(() => ran.push('observer'));
        down.add(() => ran.push('timer'));
        let heard = 0;
        down.signal.addEventListener('abort', () => (heard += 1));
        down.stop();
        down.stop();
        expect(ran).toEqual(['observer', 'timer']);
        expect(heard).toBe(1);
        expect(down.signal.aborted).toBe(true);
    });

    it("runs a microtask after the page's signal aborts, and not again on the detach", async () => {
        const page = new AbortController();
        const down = teardown(page.signal);
        let ran = 0;
        down.add(() => (ran += 1));
        page.abort();
        expect(ran).toBe(0);
        expect(down.signal.aborted).toBe(false);
        await Promise.resolve();
        expect(ran).toBe(1);
        down.stop();
        expect(ran).toBe(1);
        expect(down.signal.aborted).toBe(true);
    });

    it("takes its listener off the page's signal once it has run", async () => {
        const page = new AbortController();
        const down = teardown(page.signal);
        expect(getEventListeners(page.signal, 'abort')).toHaveLength(1);
        down.stop();
        expect(getEventListeners(page.signal, 'abort')).toHaveLength(0);
        let ran = 0;
        down.add(() => (ran += 1));
        page.abort();
        await Promise.resolve();
        expect(ran).toBe(1);
        // A signal that aborts lets go of the listener as it runs.
        const other = new AbortController();
        teardown(other.signal);
        other.abort();
        expect(getEventListeners(other.signal, 'abort')).toHaveLength(0);
    });

    it('runs every undo where one throws, and reports the error', () => {
        const reported: unknown[] = [];
        vi.stubGlobal('reportError', (error: unknown) => reported.push(error));
        try {
            const down = teardown();
            const failure = new Error('an undo that throws');
            let ran = false;
            down.add(() => {
                throw failure;
            });
            down.add(() => (ran = true));
            down.stop();
            expect(ran).toBe(true);
            expect(reported).toEqual([failure]);
        } finally {
            vi.unstubAllGlobals();
        }
    });

    it('runs an undo kept after the teardown at once', () => {
        const down = teardown();
        down.stop();
        let ran = 0;
        down.add(() => (ran += 1));
        expect(ran).toBe(1);
        down.stop();
        expect(ran).toBe(1);
    });
});

describe('a teardown with several holders', () => {
    it('keeps the control for a signal held before the microtask after the abort', async () => {
        const first = new AbortController();
        const later = new AbortController();
        const down = teardown(first.signal);
        let ran = 0;
        down.add(() => (ran += 1));
        first.abort();
        down.hold(later.signal);
        await Promise.resolve();
        expect(ran).toBe(0);
        expect(down.signal.aborted).toBe(false);
        later.abort();
        expect(ran).toBe(0);
        await Promise.resolve();
        expect(ran).toBe(1);
    });

    it('takes the control down only once every signal holding it has aborted', async () => {
        const first = new AbortController();
        const later = new AbortController();
        const down = teardown(first.signal);
        let ran = 0;
        down.add(() => (ran += 1));
        down.hold(later.signal);
        first.abort();
        await Promise.resolve();
        expect(ran).toBe(0);
        later.abort();
        await Promise.resolve();
        expect(ran).toBe(1);
    });

    it('is held by a call without a signal only where nothing else holds it', async () => {
        // Held where nothing has held it yet, so the control stays until its detach.
        const kept = teardown();
        let keptRan = 0;
        kept.add(() => (keptRan += 1));
        kept.hold(undefined);
        await Promise.resolve();
        expect(keptRan).toBe(0);
        kept.stop();
        expect(keptRan).toBe(1);
        // Joined without holding where a signal holds, so that signal still takes it down.
        const page = new AbortController();
        const joined = teardown(page.signal);
        let joinedRan = 0;
        joined.add(() => (joinedRan += 1));
        joined.hold(undefined);
        page.abort();
        await Promise.resolve();
        expect(joinedRan).toBe(1);
    });

    it("joins a call without a signal in the abort's task as the page's own hold", async () => {
        const gone = new AbortController();
        const registry = new WeakMap<object, Kept<() => void>>();
        const element = {};
        const down = teardown(gone.signal);
        let ran = 0;
        down.add(() => (ran += 1));
        const handle = keep(registry, element, down, down.stop);
        gone.abort();
        // As any attach in the task, it joins and keeps the state, and holds for the page's life.
        expect(join(registry, element)).toBe(handle);
        await Promise.resolve();
        expect(ran).toBe(0);
        expect(registry.get(element)?.handle).toBe(handle);
        down.stop();
        expect(ran).toBe(1);
    });

    it('keeps a control a new signal joined for a call without a signal in the same task', async () => {
        const gone = new AbortController();
        const later = new AbortController();
        const down = teardown(gone.signal);
        let ran = 0;
        down.add(() => (ran += 1));
        gone.abort();
        // As an inline ref's new signal, then a call without a signal, in one task.
        down.hold(later.signal);
        down.hold(undefined);
        expect(ran).toBe(0);
        await Promise.resolve();
        expect(ran).toBe(0);
        later.abort();
        await Promise.resolve();
        expect(ran).toBe(1);
    });

    it('applies a call from the holder whose options apply, though it is not the newest', () => {
        type Options = { readonly name: string };
        const older = new AbortController();
        const bare = new AbortController();
        const down = teardown<Options>(older.signal, { name: 'first' });
        const applied: (string | undefined)[] = [];
        down.set = (options) => applied.push(options.name);
        // A newer holder that gives no options, as a hook of another kind through a merged ref.
        down.hold(bare.signal);
        // The older holder changes its options, as a hook does when one of its props changes.
        down.hold(older.signal, { name: 'second' });
        expect(applied).toEqual(['second']);
    });

    it("keeps a page's own options given without a signal as a hook sharing the element goes", async () => {
        type Options = { readonly name: string };
        const down = teardown<Options>(undefined, { name: 'page' });
        const applied: (string | undefined)[] = [];
        down.set = (options) => applied.push(options.name);
        const hook = new AbortController();
        down.hold(hook.signal, { name: 'hook' });
        // The page's own update, with no signal, applies and stays the page's.
        down.hold(undefined, { name: 'page again' });
        expect(applied).toEqual(['hook', 'page again']);
        hook.abort();
        await Promise.resolve();
        expect(applied).toEqual(['hook', 'page again']);
    });

    it('takes options that give only a signal for no options', () => {
        type Options = { readonly name?: string; readonly signal?: AbortSignal };
        const registry = new WeakMap<object, Kept<() => void, Options>>();
        const element = {};
        const down = teardown<Options>(undefined, { name: 'first' });
        const applied: (string | undefined)[] = [];
        down.set = (options) => applied.push(options.name);
        keep(registry, element, down, down.stop);
        join(registry, element, { signal: new AbortController().signal });
        expect(applied).toEqual([]);
    });

    it('takes options for given only where a key other than signal has a value', () => {
        type Options = {
            readonly name?: string | null | undefined;
            readonly stay?: boolean | undefined;
            readonly signal?: AbortSignal | undefined;
        };
        const registry = new WeakMap<object, Kept<() => void, Options>>();
        const element = {};
        const down = teardown<Options>(undefined, { name: 'first' });
        const applied: Options[] = [];
        down.set = (options) => applied.push(options);
        keep(registry, element, down, down.stop);
        // An empty object and keys left undefined, as a page spreading its own optional props
        // passes, give nothing, so the options given first stay.
        join(registry, element, {});
        join(registry, element, { name: undefined });
        join(registry, element, { name: undefined, signal: undefined });
        // A key the options only inherit is not theirs.
        join(registry, element, Object.create({ name: 'inherited' }) as Options);
        expect(applied).toEqual([]);
        // Null and false are values, so each is given.
        join(registry, element, { name: null });
        join(registry, element, { stay: false });
        expect(applied).toEqual([{ name: null }, { stay: false }]);
    });

    it('gives an attach made from inside a takedown a control of its own', () => {
        const registry = new WeakMap<object, Kept<() => void>>();
        const element = {};
        const down = teardown();
        let during: (() => void) | undefined;
        let fresh: (() => void) | undefined;
        // As a dialog's close handler, run by its takedown, attaches it again.
        down.add(() => {
            during = join(registry, element);
            const again = teardown();
            fresh = keep(registry, element, again, again.stop);
        });
        keep(registry, element, down, down.stop);
        down.stop();
        expect(during).toBeUndefined();
        expect(registry.get(element)?.handle).toBe(fresh);
    });

    it('keeps the options of a newer holder joined in the task its predecessor let go in', async () => {
        type Options = { readonly name: string };
        const older = new AbortController();
        const down = teardown<Options>(older.signal, { name: 'older' });
        const applied: (string | undefined)[] = [];
        down.set = (options) => applied.push(options.name);
        let newer = new AbortController();
        down.hold(newer.signal, { name: 'newer' });
        // A ref made afresh: the newer hook lets go and holds again with its own options.
        for (let render = 0; render < 3; render += 1) {
            const next = new AbortController();
            newer.abort();
            down.hold(next.signal, { name: 'newer' });
            newer = next;
            await Promise.resolve();
        }
        expect(applied).toEqual(['newer', 'newer', 'newer', 'newer']);
    });

    it('takes the control down at once on the detach, and leaves no listener on any signal', () => {
        const first = new AbortController();
        const later = new AbortController();
        const down = teardown(first.signal);
        let ran = 0;
        down.add(() => (ran += 1));
        down.hold(later.signal);
        expect(getEventListeners(first.signal, 'abort')).toHaveLength(1);
        expect(getEventListeners(later.signal, 'abort')).toHaveLength(1);
        down.stop();
        expect(ran).toBe(1);
        expect(getEventListeners(first.signal, 'abort')).toHaveLength(0);
        expect(getEventListeners(later.signal, 'abort')).toHaveLength(0);
    });

    it('keeps the listeners on its signals from growing as holders come and go', () => {
        const down = teardown();
        const own = getEventListeners(down.signal, 'abort').length;
        let held = new AbortController();
        down.hold(held.signal);
        for (let round = 0; round < 20; round += 1) {
            const next = new AbortController();
            held.abort();
            down.hold(next.signal);
            // Held twice by the same signal, as a hook that attaches again with its own does.
            down.hold(next.signal);
            expect(getEventListeners(held.signal, 'abort')).toHaveLength(0);
            expect(getEventListeners(next.signal, 'abort')).toHaveLength(1);
            held = next;
        }
        expect(getEventListeners(down.signal, 'abort')).toHaveLength(own);
        down.stop();
        expect(getEventListeners(held.signal, 'abort')).toHaveLength(0);
    });

    it("runs on its newest holder's options as holders join and let go", async () => {
        type Options = { readonly name: string };
        const oldest = new AbortController();
        const middle = new AbortController();
        const newest = new AbortController();
        const down = teardown<Options>(oldest.signal, { name: 'oldest' });
        const applied: (string | undefined)[] = [];
        down.set = (options) => applied.push(options.name);
        down.hold(middle.signal, { name: 'middle' });
        down.hold(newest.signal, { name: 'newest' });
        expect(applied).toEqual(['middle', 'newest']);
        // A call from an older holder is kept for it and not applied.
        down.hold(oldest.signal, { name: 'oldest again' });
        expect(applied).toEqual(['middle', 'newest']);
        // The newest letting go hands the control to the one before it, with its options.
        newest.abort();
        await Promise.resolve();
        expect(applied).toEqual(['middle', 'newest', 'middle']);
        // A call without a signal replaces the newest holder's options.
        down.hold(undefined, { name: 'unsigned' });
        expect(applied).toEqual(['middle', 'newest', 'middle', 'unsigned']);
        middle.abort();
        await Promise.resolve();
        expect(applied).toEqual(['middle', 'newest', 'middle', 'unsigned', 'oldest again']);
        // A holder that gave no options keeps what is current, and its leaving changes nothing.
        const bare = new AbortController();
        down.hold(bare.signal);
        bare.abort();
        await Promise.resolve();
        expect(applied).toHaveLength(5);
    });

    it('hands the options to the newest holder left that gave any as the one applied lets go', async () => {
        type Options = { readonly name: string };
        const oldest = new AbortController();
        const middle = new AbortController();
        const bare = new AbortController();
        const down = teardown<Options>(oldest.signal, { name: 'oldest' });
        const applied: (string | undefined)[] = [];
        down.set = (options) => applied.push(options.name);
        down.hold(middle.signal, { name: 'middle' });
        down.hold(bare.signal);
        // The middle holder's options apply, though it is not the newest, and go as it lets go.
        middle.abort();
        await Promise.resolve();
        expect(applied).toEqual(['middle', 'oldest']);
        // A call without a signal speaks for the newest holder, so its options leave with it.
        down.hold(undefined, { name: 'unsigned' });
        expect(applied).toEqual(['middle', 'oldest', 'unsigned']);
        bare.abort();
        await Promise.resolve();
        expect(applied).toEqual(['middle', 'oldest', 'unsigned', 'oldest']);
    });

    it('keeps a control by its element until it is taken down, and joins a later call to it', async () => {
        const registry = new WeakMap<object, Kept<() => void>>();
        const element = {};
        const first = new AbortController();
        expect(join(registry, element, { signal: first.signal })).toBeUndefined();
        const down = teardown(first.signal);
        const handle = keep(registry, element, down, down.stop);
        const later = new AbortController();
        first.abort();
        expect(join(registry, element, { signal: later.signal })).toBe(handle);
        await Promise.resolve();
        expect(registry.get(element)?.handle).toBe(handle);
        later.abort();
        await Promise.resolve();
        expect(registry.has(element)).toBe(false);
    });

    it('gives a join under a signal already aborted what the attach names, and holds nothing', async () => {
        const registry = new WeakMap<object, Kept<() => void>>();
        const element = {};
        const idle = () => undefined;
        // Nothing attached, so the attach goes on to look for its parts, whatever the signal.
        expect(join(registry, element, { signal: AbortSignal.abort() }, idle)).toBeUndefined();
        const page = new AbortController();
        const down = teardown(page.signal);
        const handle = keep(registry, element, down, down.stop);
        expect(join(registry, element, { signal: AbortSignal.abort() }, idle)).toBe(idle);
        expect(join(registry, element, {}, idle)).toBe(handle);
        // The aborted signal held nothing, so the control goes with the one signal that held it.
        page.abort();
        await Promise.resolve();
        expect(registry.has(element)).toBe(false);
        expect(join(registry, element, { signal: AbortSignal.abort() }, idle)).toBeUndefined();
    });

    it("keeps an older holder's options through a later call from it that gives none", async () => {
        type Options = { readonly name: string };
        const older = new AbortController();
        const newer = new AbortController();
        const down = teardown<Options>(older.signal, { name: 'older' });
        const applied: (string | undefined)[] = [];
        down.set = (options) => applied.push(options.name);
        down.hold(newer.signal, { name: 'newer' });
        // The older holder calls again with only its signal, which gives no options.
        down.hold(older.signal);
        newer.abort();
        await Promise.resolve();
        expect(applied).toEqual(['newer', 'older']);
    });

    it('applies no options after the detach for a holder that let go just before it', async () => {
        type Options = { readonly name: string };
        const older = new AbortController();
        const newer = new AbortController();
        const down = teardown<Options>(older.signal, { name: 'older' });
        const applied: (string | undefined)[] = [];
        down.set = (options) => applied.push(options.name);
        down.hold(newer.signal, { name: 'newer' });
        newer.abort();
        down.stop();
        await Promise.resolve();
        expect(applied).toEqual(['newer']);
    });

    it('goes back to no options once the only holder that gave any lets go', async () => {
        type Options = { readonly name?: string };
        // The page holds the control without a signal and without options, and a hook joins.
        const down = teardown<Options>();
        const applied: Options[] = [];
        down.set = (options) => applied.push(options);
        const hook = new AbortController();
        down.hold(hook.signal, { name: 'hook' });
        hook.abort();
        await Promise.resolve();
        expect(applied).toEqual([{ name: 'hook' }, {}]);
    });

    it("takes a first attach's options that give only a signal for none", async () => {
        type Options = { readonly signal?: AbortSignal; readonly stay?: boolean };
        const first = new AbortController();
        const stayer = new AbortController();
        const down = teardown<Options>(first.signal, { signal: first.signal });
        const applied: Options[] = [];
        down.set = (options) => applied.push(options);
        down.hold(stayer.signal, { signal: stayer.signal, stay: true });
        stayer.abort();
        await Promise.resolve();
        expect(applied).toEqual([{ signal: stayer.signal, stay: true }, {}]);
    });
});

describe('a part that keeps focus', () => {
    /**
     * The observers made, each with its callback, the nodes it observes with their options, in
     * order, and whether it was let go.
     */
    let observers: {
        readonly changed: (records?: readonly { readonly type: string }[]) => void;
        observed: (readonly [unknown, MutationObserverInit])[];
        disconnected: boolean;
    }[];
    /** The frames and timers asked for, by the number each was given. */
    let frames: Map<number, () => void>;
    let timers: Map<number, () => void>;
    let next: number;

    beforeEach(() => {
        observers = [];
        frames = new Map();
        timers = new Map();
        next = 0;
        vi.stubGlobal(
            'MutationObserver',
            class {
                readonly made: (typeof observers)[number];
                constructor(changed: () => void) {
                    this.made = { changed, observed: [], disconnected: false };
                    observers.push(this.made);
                }
                observe(node: unknown, options: MutationObserverInit) {
                    this.made.observed.push([node, options]);
                }
                disconnect() {
                    this.made.observed = [];
                    this.made.disconnected = true;
                }
            }
        );
        vi.stubGlobal('document', { hidden: false, activeElement: null });
        vi.stubGlobal('window', {
            requestAnimationFrame: (frame: () => void) => (frames.set((next += 1), frame), next),
            cancelAnimationFrame: (id: number) => frames.delete(id),
            setTimeout: (timer: () => void) => (timers.set((next += 1), timer), next),
            clearTimeout: (id: number) => timers.delete(id),
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    /**
     * A part on the page, a child of its document, the document holding no window, no main content
     * and nothing focused, or a part inside the one given, as a stand-in for an element.
     */
    const partOf = (around?: Element) => {
        const doc =
            around?.ownerDocument ??
            Object.assign(new EventTarget(), {
                nodeType: 9,
                body: null,
                querySelector: () => null,
            });
        return Object.assign(new EventTarget(), {
            isConnected: true,
            ownerDocument: doc,
            parentNode: around ?? doc,
            getRootNode: () => doc,
            matches: () => false,
        }) as unknown as Element;
    };

    /** A control inside the element given, on the page. */
    const controlIn = (parent: Element) => ({
        isConnected: true,
        parentNode: parent,
        ownerDocument: parent.ownerDocument,
        getRootNode: () => parent.ownerDocument,
    });

    /**
     * Sends the event named to the part from the control given, whose path reaches the parts
     * given, and is empty once the event is done, as a browser's is.
     */
    const send = (
        part: Element,
        type: string,
        control: ReturnType<typeof controlIn>,
        path: readonly unknown[] = [part]
    ) => {
        let sending = true;
        class Sent extends Event {
            override get target() {
                return control as unknown as EventTarget;
            }
            override composedPath() {
                return (sending ? [control, ...path] : []) as EventTarget[];
            }
        }
        part.dispatchEvent(new Sent(type));
        sending = false;
    };

    /** The nodes the observer given observes, in order. */
    const nodesOf = (observer: (typeof observers)[number] | undefined) =>
        observer?.observed.map(([node]) => node);

    /** A control focused inside the part and then taken from the page. */
    const focusThenRemove = (part: Element) => {
        const control = controlIn(part);
        send(part, 'focusin', control);
        control.isConnected = false;
        for (const observer of observers) observer.changed();
    };

    /** Runs every frame waiting, and the frames those ask for in turn. */
    const runFrames = () => {
        while (frames.size) {
            const waiting = [...frames];
            frames.clear();
            for (const [, frame] of waiting) frame();
        }
    };

    it('attaches nothing for a signal already aborted', () => {
        const part = partOf();
        const listen = vi.spyOn(part, 'addEventListener');
        keepFocus(part, 'results', { signal: AbortSignal.abort() });
        expect(observers).toEqual([]);
        expect(listen).not.toHaveBeenCalled();
    });

    it('keeps one watch for two signals until both have aborted', async () => {
        const part = partOf();
        const first = new AbortController();
        const later = new AbortController();
        const stop = keepFocus(part, 'results', { signal: first.signal });
        expect(keepFocus(part, 'results', { signal: later.signal })).toBe(stop);
        expect(observers).toHaveLength(1);
        first.abort();
        await Promise.resolve();
        expect(observers[0]?.disconnected).toBe(false);
        later.abort();
        await Promise.resolve();
        expect(observers[0]?.disconnected).toBe(true);
    });

    it('cancels a frame still waiting as it is taken down', () => {
        const part = partOf();
        const stop = keepFocus(part, 'results');
        focusThenRemove(part);
        expect(frames.size).toBe(1);
        stop();
        expect(frames.size).toBe(0);
    });

    it("observes the kept control's line to the page only while a control inside has focus", async () => {
        const part = partOf();
        const doc = part.ownerDocument;
        const stop = keepFocus(part, 'results');
        expect(observers).toHaveLength(1);
        const [observer] = observers;
        expect(nodesOf(observer)).toEqual([]);
        const control = controlIn(part);
        send(part, 'focusin', control);
        const watched = ['hidden', 'inert', 'disabled'];
        expect(observer?.observed).toEqual([
            [control, { childList: false, attributeFilter: watched }],
            [part, { childList: true, attributeFilter: watched }],
            [doc, { childList: true, attributeFilter: watched }],
        ]);
        for (const [, options] of observer?.observed ?? [])
            expect(options).not.toHaveProperty('subtree');
        const inner = Object.assign(new EventTarget(), { parentNode: part }) as unknown as Element;
        const other = controlIn(inner);
        send(part, 'focusin', other, [inner, part]);
        expect(nodesOf(observer)).toEqual([other, inner, part, doc]);
        // Focus moved to a control outside, from a control the event names by its host, still on
        // the page.
        const host = controlIn(part);
        class Left extends Event {
            sending = true;
            override get target() {
                return host as unknown as EventTarget;
            }
            override composedPath() {
                return (this.sending ? [other, inner, part] : []) as unknown as EventTarget[];
            }
        }
        const left = new Left('focusout');
        part.dispatchEvent(left);
        left.sending = false;
        await Promise.resolve();
        expect(nodesOf(observer)).toEqual([]);
        send(part, 'focusin', control);
        expect(nodesOf(observer)).toEqual([control, part, doc]);
        stop();
        expect(nodesOf(observer)).toEqual([]);
        expect(observers).toHaveLength(1);
    });

    it('keeps the control through a focusout that leaves focus on it, as a window blur does', async () => {
        const part = partOf();
        keepFocus(part, 'results');
        const [observer] = observers;
        const control = controlIn(part);
        send(part, 'focusin', control);
        // The window lost focus, which leaves the document's focused element on the control.
        vi.stubGlobal('document', { hidden: false, activeElement: control });
        send(part, 'focusout', control);
        await Promise.resolve();
        expect(nodesOf(observer)).toEqual([control, part, part.ownerDocument]);
    });

    it('lets the control go where a focusout leaves focus on the body, as a blur by script does', async () => {
        const part = partOf();
        keepFocus(part, 'results');
        const [observer] = observers;
        const control = controlIn(part);
        send(part, 'focusin', control);
        const body = { nodeType: 1, localName: 'body' };
        vi.stubGlobal('document', { hidden: false, activeElement: body, body });
        send(part, 'focusout', control);
        await Promise.resolve();
        expect(nodesOf(observer)).toEqual([]);
    });

    /** A part watched in a document with a window, and a control inside it focused. */
    const inWindow = () => {
        const part = partOf();
        const view = new EventTarget();
        const doc = Object.assign(part.ownerDocument, { defaultView: view });
        const stop = keepFocus(part, 'results');
        const control = controlIn(part);
        send(part, 'focusin', control);
        return { part, view, doc, stop, control, observer: observers[0] };
    };

    /** Puts focus on the element given, as the page reads it. */
    const focusOn = (element: unknown) => {
        vi.stubGlobal('document', { hidden: false, activeElement: element });
    };

    it('reads focus again as the window comes back, and lets the control go where it has left', async () => {
        const { part, view, doc, control, observer } = inWindow();
        focusOn(control);
        send(part, 'focusout', control);
        await Promise.resolve();
        expect(nodesOf(observer)).toEqual([control, part, doc]);
        // A script moved focus off the control while the window was away, with no focusout.
        focusOn({ nodeType: 1, localName: 'body' });
        view.dispatchEvent(new Event('focus'));
        expect(nodesOf(observer)).toEqual([]);
    });

    it("takes the window's focus listener down with the watch", async () => {
        const { part, view, stop, control } = inWindow();
        const listen = vi.spyOn(view, 'addEventListener');
        focusOn(control);
        send(part, 'focusout', control);
        await Promise.resolve();
        expect(listen).toHaveBeenCalledTimes(1);
        const [type, , options] = listen.mock.calls[0] ?? [];
        expect(type).toBe('focus');
        const { signal } = options as AddEventListenerOptions;
        expect(signal?.aborted).toBe(false);
        stop();
        expect(signal?.aborted).toBe(true);
    });

    it('adds no window listener on a focusout that lets the control go', async () => {
        const { part, view, control, observer } = inWindow();
        const listen = vi.spyOn(view, 'addEventListener');
        focusOn({ nodeType: 1, localName: 'body' });
        send(part, 'focusout', control);
        await Promise.resolve();
        expect(nodesOf(observer)).toEqual([]);
        expect(listen).not.toHaveBeenCalled();
    });

    for (const away of [true, false])
        it(`reads focus again as the window comes back for a control handed to the outer watch ${away ? 'while the window is away' : 'and adds no window listener where the window has focus'}`, () => {
            const outer = partOf();
            const view = new EventTarget();
            const doc = Object.assign(outer.ownerDocument, {
                defaultView: view,
                hasFocus: () => !away,
            });
            const inner = partOf(outer);
            keepFocus(outer, 'results');
            const stopInner = keepFocus(inner, 'filters');
            const [around] = observers;
            const control = controlIn(inner);
            send(inner, 'focusin', control, [inner, outer]);
            send(outer, 'focusin', control, [inner, outer]);
            focusOn(control);
            const listen = vi.spyOn(view, 'addEventListener');
            stopInner();
            expect(nodesOf(around)).toEqual([control, inner, outer, doc]);
            expect(listen).toHaveBeenCalledTimes(away ? 1 : 0);
            // A script moved focus off the control while the window was away, with no focusout.
            focusOn({ nodeType: 1, localName: 'body' });
            view.dispatchEvent(new Event('focus'));
            expect(nodesOf(around)).toEqual(away ? [] : [control, inner, outer, doc]);
        });

    it('observes nothing again where a delivery of child changes alone leaves the line as it was', () => {
        const part = partOf();
        keepFocus(part, 'results');
        const [observer] = observers;
        const control = controlIn(part);
        // The control has focus, as the page reads it.
        vi.stubGlobal('document', { hidden: false, activeElement: control });
        send(part, 'focusin', control);
        const observe = vi.spyOn(MutationObserver.prototype, 'observe');
        const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
        observer?.changed([{ type: 'childList' }]);
        expect(observe).not.toHaveBeenCalled();
        expect(disconnect).not.toHaveBeenCalled();
        expect(nodesOf(observer)).toEqual([control, part, part.ownerDocument]);
        // A control moved to another line is observed afresh.
        const inner = Object.assign(new EventTarget(), { parentNode: part }) as unknown as Element;
        control.parentNode = inner;
        observer?.changed([{ type: 'childList' }]);
        expect(nodesOf(observer)).toEqual([control, inner, part, part.ownerDocument]);
    });

    it('observes nothing for the outer of two nested parts while the inner keeps the control', () => {
        const outer = partOf();
        const inner = partOf(outer);
        keepFocus(outer, 'results');
        keepFocus(inner, 'filters');
        const [around, within] = observers;
        const control = controlIn(inner);
        send(inner, 'focusin', control, [inner, outer]);
        send(outer, 'focusin', control, [inner, outer]);
        expect(nodesOf(within)).toEqual([control, inner, outer, outer.ownerDocument]);
        expect(nodesOf(around)).toEqual([]);
    });

    /**
     * A control focused inside the innermost of the nested parts given, the innermost first, as
     * each part hears it, then taken from the page and seen by every observer.
     */
    const focusThenRemoveIn = (parts: readonly Element[]) => {
        const [innermost] = parts;
        if (!innermost) throw new Error('no part given');
        const control = controlIn(innermost);
        for (const part of parts) send(part, 'focusin', control, parts);
        control.isConnected = false;
        for (const observer of observers) observer.changed();
    };

    it('starts a landing the inner watch stops again from the watch around it', () => {
        const outer = partOf();
        const inner = partOf(outer);
        const stopOuter = keepFocus(outer, 'results');
        const stopInner = keepFocus(inner, 'filters');
        focusThenRemoveIn([inner, outer]);
        expect(frames.size).toBe(1);
        stopInner();
        expect(frames.size).toBe(1);
        expect(timers.size).toBe(1);
        stopOuter();
        expect(frames.size).toBe(0);
        expect(timers.size).toBe(0);
    });

    it('starts nothing again where the watch around the inner one was stopped first, a guard', () => {
        const outer = partOf();
        const inner = partOf(outer);
        const stopOuter = keepFocus(outer, 'results');
        const stopInner = keepFocus(inner, 'filters');
        focusThenRemoveIn([inner, outer]);
        stopOuter();
        expect(frames.size).toBe(1);
        stopInner();
        expect(frames.size).toBe(0);
        expect(timers.size).toBe(0);
    });

    it('hands a landing on again from each watch stopped in turn, out to the last that runs', () => {
        const outer = partOf();
        const middle = partOf(outer);
        const inner = partOf(middle);
        const stopOuter = keepFocus(outer, 'results');
        const stopMiddle = keepFocus(middle, 'filters');
        const stopInner = keepFocus(inner, 'colors');
        focusThenRemoveIn([inner, middle, outer]);
        stopInner();
        expect(frames.size).toBe(1);
        stopMiddle();
        expect(frames.size).toBe(1);
        stopOuter();
        expect(frames.size).toBe(0);
        expect(timers.size).toBe(0);
    });

    it('leaves the outer watch its own landing for a control it kept after the handed-on one was asked, a guard', () => {
        const outer = partOf();
        const inner = partOf(outer);
        keepFocus(outer, 'results');
        const stopInner = keepFocus(inner, 'filters');
        focusThenRemoveIn([inner, outer]);
        // A control in the outer part, outside the inner one, which the outer part keeps.
        const own = controlIn(outer);
        send(outer, 'focusin', own);
        stopInner();
        const removed = next;
        own.isConnected = false;
        for (const observer of observers) observer.changed();
        expect(frames.size).toBe(1);
        // The frame waiting is one asked after the removal, by the outer part's own look.
        expect([...frames.keys()].every((frame) => frame > removed)).toBe(true);
    });

    it('replaces the landing it hands on with one for a newer loss in the stopped watch', () => {
        const outer = partOf();
        const inner = partOf(outer);
        keepFocus(outer, 'results');
        const stopInner = keepFocus(inner, 'filters');
        focusThenRemoveIn([inner, outer]);
        // A second control kept in the inner part, then taken from the page before any delivery.
        const second = controlIn(inner);
        send(inner, 'focusin', second, [inner, outer]);
        send(outer, 'focusin', second, [inner, outer]);
        second.isConnected = false;
        const ask = vi.spyOn(window, 'requestAnimationFrame');
        stopInner();
        expect(ask).toHaveBeenCalledTimes(2);
        expect([...frames.keys()]).toEqual([ask.mock.results[1]?.value]);
    });

    it('clears a timer still waiting as it is taken down', () => {
        const part = partOf();
        const stop = keepFocus(part, 'results');
        focusThenRemove(part);
        runFrames();
        expect(timers.size).toBe(1);
        stop();
        expect(timers.size).toBe(0);
    });
});
