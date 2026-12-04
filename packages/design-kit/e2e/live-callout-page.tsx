import { Profiler, StrictMode, useState } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';

import { Button, Callout } from '../src/react.js';

/*
 * The page live-callout.spec.tsx draws with React's development build, so `StrictMode` runs each
 * effect twice: a danger callout the page shows or takes away, live or not, with words and a Try
 * again or without, mounted afresh or hydrated over markup the server drew, under a profiler that
 * counts the commits. A log keeps each change to the callout as it lands in the page, with the
 * moment it landed: whether it is there and marked empty, its message's words, how many controls in
 * it take focus, how tall it is drawn, and whether the page's ref holds it.
 */

export type Shown = {
    readonly shown: boolean;
    readonly live?: 'status' | 'alert' | undefined;
    readonly words?: string;
    readonly actions?: boolean;
};

export type Seen = {
    readonly at: number;
    readonly present: boolean;
    readonly empty: boolean;
    readonly text: string | null;
    readonly focusable: number;
    readonly height: number;
    readonly reffed: boolean;
};

export type Lab = {
    seen: Seen[];
    errors: string[];
    commits: number;
    ref: Element | null;
    mount: (state: Shown, strict: boolean) => void;
    hydrate: (state: Shown) => void;
    set: (state: Shown) => void;
};

const lab = window as unknown as Lab;
lab.seen = [];
lab.errors = [];
lab.commits = 0;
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
    createRoot(root).render(strict ? <StrictMode>{counted(state)}</StrictMode> : counted(state));
};

lab.hydrate = (state) => {
    if (!root) return;
    hydrateRoot(root, counted(state), {
        onRecoverableError: (error) => lab.errors.push(String(error)),
    });
};

lab.set = (state) => {
    setState(state);
};

/** What the log compares between one change and the next. */
const kept = ({ present, empty, text, focusable }: Seen) =>
    JSON.stringify([present, empty, text, focusable]);

new MutationObserver(() => {
    const callout = document.querySelector('#root .dk-callout');
    const now: Seen = {
        at: performance.now(),
        present: callout !== null,
        empty: callout?.hasAttribute('data-empty') ?? false,
        text: callout?.querySelector('.dk-callout-body')?.textContent ?? null,
        focusable: callout?.querySelectorAll('button, a[href], input').length ?? 0,
        height: callout?.getBoundingClientRect().height ?? 0,
        reffed: callout !== null && lab.ref === callout,
    };
    const last = lab.seen.at(-1);
    if (last === undefined || kept(last) !== kept(now)) lab.seen.push(now);
}).observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
});
