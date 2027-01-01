import { useState } from 'react';
import { createRoot } from 'react-dom/client';

import { Products } from '../examples/products.js';
import { StatusProvider } from '../src/react.js';

/*
 * The page try-again.spec.tsx draws with React: the reference's products under a `StatusProvider`.
 * The test ends each load through the page, failing or working with the names it gives, and can
 * take the products off the page while the status line stays. Each change of the alert's words is
 * kept with the time it came.
 */

type Load = {
    readonly resolve: (products: readonly string[]) => void;
    readonly reject: () => void;
};

export type Lab = {
    loads: number;
    pending?: Load;
    said: { words: string; at: number }[];
    /** Takes the products off the page, leaving the status line. */
    hide: () => void;
};

const lab = window as unknown as Lab;
lab.loads = 0;
lab.said = [];

const load = () =>
    new Promise<readonly string[]>((resolve, reject) => {
        lab.loads += 1;
        lab.pending = { resolve, reject };
    });

/**
 * Draws the products until the test calls `hide`, and adds no element, so the tree the test reads
 * is the reference's.
 */
const Shown = () => {
    const [shown, setShown] = useState(true);
    lab.hide = () => {
        setShown(false);
    };
    return shown ? <Products load={load} /> : null;
};

const root = document.getElementById('root');
if (root)
    createRoot(root).render(
        <StatusProvider>
            <Shown />
        </StatusProvider>
    );

new MutationObserver(() => {
    const words = document.querySelector('[role="alert"]')?.textContent ?? '';
    if (words !== (lab.said.at(-1)?.words ?? '')) lab.said.push({ words, at: performance.now() });
}).observe(document.body, { childList: true, characterData: true, subtree: true });
