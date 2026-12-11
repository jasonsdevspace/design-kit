import { startTransition, StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { useArrivalFocus, useKeptFocus } from '../src/react.js';

/*
 * The page kept-focus.spec.tsx draws with React: results a kept part watches, holding a filter
 * whose press takes it away in a transition and draws a loaded view in another a moment later, as
 * an answer that lands late does, with a heading that asks for focus on arrival. The page can
 * change the kept part's target and fallback and take the filter away, open a drawer whose button
 * React focuses as it draws and take that button away, and every focus the page sees is listed by
 * id. A sheet of its own component holds a kept part whose target sits inside it, and goes as the
 * page closes it, or as its button is pressed, which draws the loaded view once the part has landed
 * on the results heading. The page can also change the sheet's target and move the sheet into a
 * shadow root that holds a results heading of its own, and open and close an outer kept part
 * holding an inner one, which unmount together. A page that sets `strict` before this script runs
 * draws under `StrictMode`.
 */

type KeptPage = {
    target: (id: string) => void;
    fallback: (id: string) => void;
    clear: () => void;
    openDrawer: () => void;
    apply: () => void;
    closeSheet: () => void;
    moveSheet: () => void;
    sheetTarget: (id: string) => void;
    openNested: () => void;
    closeNested: () => void;
    focused: string[];
    strict?: boolean;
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

/** A part that goes as a whole, as a drawer drawn only on a narrow screen goes as it widens. */
const Sheet = ({ onDone, target }: { readonly onDone: () => void; readonly target: string }) => {
    const part = useKeptFocus<HTMLDivElement>(target, { fallbacks: ['results-heading'] });
    return (
        <div id="sheet" ref={part}>
            <h2 id="sheet-title" tabIndex={-1}>
                Filters
            </h2>
            <button type="button" id="sheet-button" onClick={onDone}>
                Show results
            </button>
        </div>
    );
};

/** An inner kept part whose places go with it, inside an outer one that names a fallback. */
const Inner = () => {
    const part = useKeptFocus<HTMLDivElement>('missing');
    return (
        <div id="nested-inner" ref={part}>
            <button type="button" id="nested-button">
                Apply
            </button>
        </div>
    );
};

const Outer = () => {
    const part = useKeptFocus<HTMLDivElement>('missing', { fallbacks: ['other-heading'] });
    return (
        <div id="nested-outer" ref={part}>
            <Inner />
        </div>
    );
};

const App = () => {
    const [target, setTarget] = useState('results-heading');
    const [filter, setFilter] = useState(true);
    const [loaded, setLoaded] = useState(false);
    const [fallback, setFallback] = useState('results-heading');
    const [drawer, setDrawer] = useState(false);
    const [apply, setApply] = useState(true);
    const [sheet, setSheet] = useState(true);
    const [sheetTarget, setSheetTarget] = useState('sheet-title');
    const [nested, setNested] = useState(false);
    page.openNested = () => {
        setNested(true);
    };
    page.closeNested = () => {
        setNested(false);
    };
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
    page.closeSheet = () => {
        setSheet(false);
    };
    page.moveSheet = () => {
        const host = document.getElementById('sheet-host');
        const sheet = document.getElementById('sheet');
        if (!host || !sheet) return;
        const root = host.attachShadow({ mode: 'open' });
        root.innerHTML = '<h2 id="results-heading" tabindex="-1">Results</h2>';
        root.append(sheet);
    };
    page.sheetTarget = setSheetTarget;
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
            {sheet ? (
                <Sheet
                    target={sheetTarget}
                    onDone={() => {
                        startTransition(() => {
                            setSheet(false);
                        });
                        // Drawn once the part that went has landed, as an answer that lands late.
                        document.getElementById('results-heading')?.addEventListener(
                            'focus',
                            () => {
                                startTransition(() => {
                                    setLoaded(true);
                                });
                            },
                            { once: true }
                        );
                    }}
                />
            ) : null}
            <div id="sheet-host" />
            {nested ? <Outer /> : null}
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
