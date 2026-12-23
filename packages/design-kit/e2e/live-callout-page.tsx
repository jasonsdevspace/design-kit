import { Profiler, StrictMode, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, hydrateRoot } from 'react-dom/client';

import { Button, Callout } from '../src/react.js';

/*
 * The page live-callout.spec.tsx draws with React's development build, so `StrictMode` runs each
 * effect twice: a danger callout the page shows or takes away, live or not, with words, a detail
 * and a Try again or without, mounted afresh or hydrated over markup the server drew, under a
 * profiler that counts the commits. The page mounts and sets what it shows at once, each drawn
 * before the call returns, and a set gives back what the callout shows then and the moment it was
 * asked for, as hydrating does. A log keeps each change to the callout as it lands in the page,
 * with the moment it landed: whether it is there and marked empty, its message's words and role, the
 * words painted while its region waits for them, its detail's words, whether every part but the
 * message is inert, how many controls in it are outside an inert part, how tall it is drawn, and
 * whether the page's ref holds it. A count keeps the elements taken out of the page.
 */

export type Shown = {
    readonly shown: boolean;
    readonly live?: 'status' | 'alert' | undefined;
    readonly words?: string;
    readonly actions?: boolean;
    readonly detail?: string;
};

export type Seen = {
    readonly at: number;
    readonly present: boolean;
    readonly empty: boolean;
    readonly text: string | null;
    readonly role: string | null;
    /** The message painted out of a screen reader's reach while the region waits, or null. */
    readonly painted: string | null;
    readonly detail: string | null;
    /** Whether every part of the callout but its message is inert. */
    readonly inert: boolean;
    readonly focusable: number;
    readonly height: number;
    readonly reffed: boolean;
};

/** What the callout shows once a set is drawn, and the moment the set was asked for. */
export type Drawn = Seen & { readonly started: number };

export type Lab = {
    seen: Seen[];
    errors: string[];
    commits: number;
    removed: number;
    ref: Element | null;
    mount: (state: Shown, strict: boolean) => void;
    hydrate: (state: Shown) => number;
    set: (state: Shown) => Drawn;
};

const lab = window as unknown as Lab;
lab.seen = [];
lab.errors = [];
lab.commits = 0;
lab.removed = 0;
lab.ref = null;

let setState: (state: Shown) => void = () => undefined;

const Host = ({ first }: { readonly first: Shown }) => {
    const [state, set] = useState(first);
    setState = set;
    return state.shown ? (
        <Callout
            ref={(element) => {
                lab.ref = element;
                return () => {
                    lab.ref = null;
                };
            }}
            live={state.live}
            tone="danger"
            actions={state.actions ? <Button>Try again</Button> : undefined}
            detail={state.detail}
        >
            {state.words}
        </Callout>
    ) : null;
};

const counted = (state: Shown) => (
    <Profiler
        id="callout"
        onRender={() => {
            lab.commits += 1;
        }}
    >
        <Host first={state} />
    </Profiler>
);

const root = document.getElementById('root');

lab.mount = (state, strict) => {
    if (!root) return;
    flushSync(() => {
        createRoot(root).render(
            strict ? <StrictMode>{counted(state)}</StrictMode> : counted(state)
        );
    });
};

lab.hydrate = (state) => {
    const started = performance.now();
    if (root)
        hydrateRoot(root, counted(state), {
            onRecoverableError: (error) => lab.errors.push(String(error)),
        });
    return started;
};

/** The words of a callout's detail, or null where it draws none. */
const detailOf = (callout: Element | null | undefined) =>
    callout?.querySelector('.dk-callout-detail')?.textContent ?? null;

/** The callout's message, its live region where it has one, whatever class it wears as it waits. */
const messageOf = (callout: Element | null) =>
    callout?.querySelector('[role="status"], [role="alert"]') ??
    callout?.querySelector('.dk-callout-body');

/** What the callout holds back while its region waits: the words it paints and what is inert. */
const heldIn = (callout: Element | null) => {
    const message = messageOf(callout);
    const parts = [...(callout?.children ?? [])].filter((part) => part !== message);
    const controls = [...(callout?.querySelectorAll('button, a[href], input') ?? [])];
    const painted = callout?.querySelector('.dk-callout-body[aria-hidden="true"][inert]');
    return {
        painted: painted?.textContent ?? null,
        inert: parts.every((part) => part.hasAttribute('inert')),
        focusable: controls.filter((control) => !control.closest('[inert]')).length,
    };
};

/** What the callout shows now. */
const look = (): Seen => {
    const callout = document.querySelector('#root .dk-callout');
    const body = messageOf(callout);
    return {
        at: performance.now(),
        present: callout !== null,
        empty: callout?.hasAttribute('data-empty') ?? false,
        text: body?.textContent ?? null,
        role: body?.getAttribute('role') ?? null,
        detail: detailOf(callout),
        ...heldIn(callout),
        height: callout?.getBoundingClientRect().height ?? 0,
        reffed: callout !== null && lab.ref === callout,
    };
};

lab.set = (state) => {
    const started = performance.now();
    flushSync(() => {
        setState(state);
    });
    return { ...look(), started };
};

/** What the log compares between one change and the next. */
const kept = ({ present, empty, text, role, painted, detail, inert, focusable }: Seen) =>
    JSON.stringify([present, empty, text, role, painted, detail, inert, focusable]);

new MutationObserver((records) => {
    for (const record of records)
        lab.removed += [...record.removedNodes].filter((node) => node instanceof Element).length;
    const now = look();
    const last = lab.seen.at(-1);
    if (last === undefined || kept(last) !== kept(now)) lab.seen.push(now);
}).observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
});
