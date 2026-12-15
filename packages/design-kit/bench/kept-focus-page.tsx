import { type ChangeEvent, type ReactNode, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { useKeptFocus } from '../src/react.js';

/*
 * The page the kept focus benchmark types into: a search field and a thousand result rows React
 * draws afresh on each key, each row keyed by the query so every key replaces them all, or twenty
 * fields nested deep in the page that a Tab moves through. The scene the page sets before this
 * script runs says where the kept part is and where the rows are drawn:
 *
 * - `A`, the field inside a part `useKeptFocus` holds, the rows in a list outside it.
 * - `A2`, the same, the list in a wrapper keyed afresh as a child of the main content.
 * - `B`, the rows held by a kept part, the field outside it.
 * - `C`, no kept part at all.
 * - `D1`, the field inside a kept part, the rows in a list beside it inside the same part.
 * - `D2`, the field inside a kept part, the rows drawn as children of the part around it.
 * - `Tab`, twenty fields inside a kept part nested about twenty-five elements deep.
 */

export type Bench = {
    scene: 'A' | 'A2' | 'B' | 'C' | 'D1' | 'D2' | 'Tab';
    ready?: boolean;
};
const page = window as unknown as Bench;

/** How many result rows each key draws. */
const ROWS = 1000;

/** How many fields the Tab scene moves through, and how many elements deep they sit. */
const FIELDS = 20;
const DEPTH = 25;

const rows = (query: string): ReactNode[] =>
    Array.from({ length: ROWS }, (_, index) => (
        <div key={`${query} ${String(index)}`}>
            {query} result {index}
        </div>
    ));

/** The fields of the Tab scene, inside as many elements as the depth given. */
const Nested = ({ depth }: { depth: number }): ReactNode =>
    depth === 0 ? (
        Array.from({ length: FIELDS }, (_, index) => (
            <input
                key={index}
                id={`field-${String(index)}`}
                aria-label={`Field ${String(index)}`}
            />
        ))
    ) : (
        <div>
            <Nested depth={depth - 1} />
        </div>
    );

const Search = () => {
    const [query, setQuery] = useState('');
    const kept = useKeptFocus<HTMLDivElement>('results-heading');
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
    const { scene } = page;
    const list = <div>{rows(query)}</div>;
    return (
        <main>
            <h1 id="results-heading" tabIndex={-1}>
                Results
            </h1>
            {scene === 'Tab' ? (
                <div ref={kept}>
                    <Nested depth={DEPTH} />
                </div>
            ) : scene === 'D1' ? (
                <div ref={kept}>
                    {field}
                    {list}
                </div>
            ) : scene === 'D2' ? (
                <div ref={kept}>
                    {field}
                    {rows(query)}
                </div>
            ) : scene === 'B' ? (
                <>
                    {field}
                    <div ref={kept}>{rows(query)}</div>
                </>
            ) : (
                <>
                    {scene === 'C' ? field : <div ref={kept}>{field}</div>}
                    {scene === 'A2' ? <div key={query}>{list}</div> : list}
                </>
            )}
        </main>
    );
};

const root = document.getElementById('root');
if (root) createRoot(root).render(<Search />);
page.ready = true;
