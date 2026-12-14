import { startTransition, StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { useArrivalFocus, useKeptFocus } from '../src/react.js';
import { mark } from './follow.js';

/*
 * The page kept-focus.spec.tsx draws with React: results a kept part watches, holding a filter whose
 * press takes it away in a transition and draws a loaded view in another a moment later, as an
 * answer that lands late does, with a heading that asks for focus on arrival. The page can change
 * the kept part's target and fallback and take the filter away, open a drawer whose button React
 * focuses as it draws and take that button away. It marks the moment the late answer is released
 * in the record the spec's recorder keeps, which runs before this script. A page that sets `strict`
 * before this script runs draws under `StrictMode`.
 */

type KeptPage = {
    target: (id: string) => void;
    fallback: (id: string) => void;
    clear: () => void;
    openDrawer: () => void;
    apply: () => void;
    strict?: boolean;
};
const page = window as unknown as KeptPage;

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
    const [fallback, setFallback] = useState('results-heading');
    const [drawer, setDrawer] = useState(false);
    const [apply, setApply] = useState(true);
    const results = useKeptFocus<HTMLDivElement>(target, { fallbacks: [fallback] });
    const drawn = useKeptFocus<HTMLDivElement>('other-heading');
    page.target = setTarget;
    page.fallback = setFallback;
    page.clear = () => {
        setFilter(false);
    };
    page.openDrawer = () => {
        setDrawer(true);
    };
    page.apply = () => {
        setApply(false);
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
                                mark({ name: 'answer' });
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
            {drawer ? (
                <div id="drawer" ref={drawn}>
                    {apply ? (
                        // Focused by React as it is drawn, before the part's ref is attached.
                        <button type="button" id="apply" autoFocus>
                            Apply
                        </button>
                    ) : null}
                </div>
            ) : null}
        </main>
    );
};

const root = document.getElementById('root');
if (root)
    createRoot(root).render(
        page.strict ? (
            <StrictMode>
                <App />
            </StrictMode>
        ) : (
            <App />
        )
    );
