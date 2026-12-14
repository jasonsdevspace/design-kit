import { type ChangeEvent, type ReactNode, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { useKeptFocus } from '../src/react.js';

/*
 * The page the kept focus benchmark types into: a search field and a thousand result rows React
 * draws afresh on each key, each row keyed by the query so every key replaces them all. The scene
 * the page sets before this script runs says where the kept part is: `inside`, the field inside a
 * part `useKeptFocus` holds, `around`, the results held and the field outside them, or `none`, no
 * kept part at all.
 */

export type Bench = { scene: 'inside' | 'around' | 'none'; ready?: boolean };
const page = window as unknown as Bench;

/** How many result rows each key draws. */
const ROWS = 1000;

const Results = ({ query }: { query: string }): ReactNode =>
    Array.from({ length: ROWS }, (_, index) => (
        <li key={`${query} ${String(index)}`}>
            {query} result {index}
        </li>
    ));

const Search = () => {
    const [query, setQuery] = useState('');
    const kept = useKeptFocus<HTMLDivElement>('results-heading');
    const keptList = useKeptFocus<HTMLUListElement>('results-heading');
    const field = (
        <input
            id="field"
            aria-label="Search"
            value={query}
            onChange={(event: ChangeEvent<HTMLInputElement>) => {
                setQuery(event.target.value);
            }}
        />
    );
    return (
        <main>
            <h1 id="results-heading" tabIndex={-1}>
                Results
            </h1>
            {page.scene === 'inside' ? <div ref={kept}>{field}</div> : field}
            <ul ref={page.scene === 'around' ? keptList : undefined}>
                <Results query={query} />
            </ul>
        </main>
    );
};

const root = document.getElementById('root');
if (root) createRoot(root).render(<Search />);
page.ready = true;
