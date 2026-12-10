import { startTransition, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { useArrivalFocus, useKeptFocus } from '../src/react.js';

/*
 * The page kept-focus.spec.tsx draws with React: results a kept part watches, holding a filter whose
 * press takes it away in a transition and draws a loaded view in another a moment later, as an
 * answer that lands late does, with a heading that asks for focus on arrival. The page can change
 * the kept part's target and take the filter away, and every focus the page sees is listed by id.
 */

type KeptPage = {
    target: (id: string) => void;
    clear: () => void;
    focused: string[];
};
const page = window as unknown as KeptPage;
page.focused = [];
document.addEventListener('focusin', (event) => {
    page.focused.push((event.target as Element).id);
});

const Loaded = () => {
    const heading = useArrivalFocus<HTMLHeadingElement>('loaded');
    return (
        <h2 id="loaded" ref={heading}>
            Loaded
        </h2>
    );
};

const App = () => {
    const [target, setTarget] = useState('results-heading');
    const [filter, setFilter] = useState(true);
    const [loaded, setLoaded] = useState(false);
    const results = useKeptFocus<HTMLDivElement>(target);
    page.target = setTarget;
    page.clear = () => {
        setFilter(false);
    };
    return (
        <main>
            <h2 id="results-heading" tabIndex={-1}>
                Results
            </h2>
            <h2 id="other-heading" tabIndex={-1}>
                Other
            </h2>
            <div id="results" ref={results}>
                {filter ? (
                    <button
                        type="button"
                        id="filter"
                        onClick={() => {
                            startTransition(() => {
                                setFilter(false);
                            });
                            setTimeout(() => {
                                startTransition(() => {
                                    setLoaded(true);
                                });
                            }, 100);
                        }}
                    >
                        Blue
                    </button>
                ) : null}
            </div>
            {loaded ? <Loaded /> : null}
        </main>
    );
};

const root = document.getElementById('root');
if (root) createRoot(root).render(<App />);
