import { StrictMode, useState } from 'react';
import { hydrateRoot } from 'react-dom/client';

import { Basket } from '../examples/basket.js';
import { StatusProvider } from '../src/react.js';

/*
 * The page waiting-try-again.spec.tsx hydrates with React's development build under `StrictMode`,
 * so a hydration mismatch is reported and the first load runs twice, as a page in development runs
 * it: the reference's basket over the first HTML the server drew for it, whose every load the test
 * ends, failing or working with a count, through the page, and which the test can take off the page
 * while the status line stays. It keeps each change of the alert's words with the time it came,
 * each change that takes statuses out, puts them in or changes the alert, and, for each status put
 * in after hydration, its line's wait as it was drawn, with every wait on the page held still in the
 * same task, so a test sets the time each line has waited.
 */

type Load = { readonly resolve: (items: number) => void; readonly reject: () => void };

/** One change to the page, as one batch of mutations saw it. */
export type Change = {
    readonly at: number;
    /** The alert's words after the change. */
    readonly alert: string;
    readonly removed: number;
    readonly added: number;
};

/**
 * A status put in after hydration: its line's wait as drawn, and whether it is one of the first
 * HTML's elements put back.
 */
export type Drawn = { readonly wait: number | null; readonly first: boolean };

export type Lab = {
    loads: number;
    pending?: Load;
    said: { words: string; at: number }[];
    changes: Change[];
    drawn: Drawn[];
    errors: string[];
    first: Element[];
    /** When the test last ended a load by failing it. */
    ended?: number;
    /** Takes the basket off the page, leaving the status line. */
    hide: () => void;
};

const lab = window as unknown as Lab;
lab.loads = 0;
lab.said = [];
lab.changes = [];
lab.drawn = [];
lab.errors = [];

const load = () =>
    new Promise<number>((resolve, reject) => {
        lab.loads += 1;
        lab.pending = { resolve, reject };
    });

const alertWords = () => document.querySelector('[role="alert"]')?.textContent ?? '';

/** The statuses among the nodes given, themselves or inside them. */
const statusesIn = (nodes: readonly Node[]) =>
    nodes.flatMap((node) =>
        node instanceof Element
            ? [
                  ...(node.matches('.dk-waiting') ? [node] : []),
                  ...node.querySelectorAll('.dk-waiting'),
              ]
            : []
    );

/** Holds every wait still in the task that drew the statuses given, and keeps each line's wait. */
const hold = (added: readonly Element[]) => {
    if (added.length === 0) return;
    // Before any frame can move a wait on.
    for (const animation of document.getAnimations()) animation.pause();
    for (const status of added) {
        const [wait] = status.querySelector('.dk-loading')?.getAnimations() ?? [];
        const time = wait?.currentTime ?? null;
        lab.drawn.push({
            wait: typeof time === 'number' ? time : null,
            first: lab.first.includes(status),
        });
    }
};

new MutationObserver((records) => {
    const added = statusesIn(records.flatMap((record) => [...record.addedNodes]));
    const removed = statusesIn(records.flatMap((record) => [...record.removedNodes]));
    hold(added);
    const alert = alertWords();
    if (alert !== (lab.said.at(-1)?.words ?? ''))
        lab.said.push({ words: alert, at: performance.now() });
    if (added.length > 0 || removed.length > 0 || alert !== (lab.changes.at(-1)?.alert ?? ''))
        lab.changes.push({
            at: performance.now(),
            alert,
            removed: removed.length,
            added: added.length,
        });
}).observe(document.body, { childList: true, characterData: true, subtree: true });

/** The basket while the test leaves it on the page, with no element of its own. */
const Shown = () => {
    const [shown, setShown] = useState(true);
    lab.hide = () => {
        setShown(false);
    };
    return shown ? <Basket load={load} /> : null;
};

const root = document.getElementById('root');
if (root)
    hydrateRoot(
        root,
        <StrictMode>
            <StatusProvider>
                <Shown />
            </StatusProvider>
        </StrictMode>,
        {
            onRecoverableError: (error) => {
                lab.errors.push(String(error));
            },
        }
    );
