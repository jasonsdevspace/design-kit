import { startTransition, StrictMode, useCallback, useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';

import { useArrivalFocus, useKeptFocus } from '../src/react.js';

/*
 * The page kept-focus.spec.tsx draws with React: results a kept part watches, holding a filter
 * whose press takes it away in a transition and draws a loaded view in another a moment later, as
 * an answer that lands late does, with a heading that asks for focus on arrival. The page can
 * change the kept part's target and fallback and take the filter away, open a drawer whose button
 * React focuses as it draws and take that button away, and every focus the page sees is listed by
 * id. A sheet of its own component holds a kept part whose target sits inside it, and goes as the
 * page closes it, as its first button is pressed, which draws the loaded view once the part has
 * landed on the results heading, or as its second is, which draws the loaded view in the same
 * transition. A widget draws a kept part into its open shadow root, beside a results heading of its
 * own, and the page can close that part. A kept part drawn under a key goes as its own button
 * changes the key, a part's own button changes its target and takes it away in one render, and the
 * page can open two parts on one ref, the first holding a button React focuses as it draws. A page
 * that sets `strict` before this script runs draws under `StrictMode`.
 */

type KeptPage = {
    target: (id: string) => void;
    fallback: (id: string) => void;
    clear: () => void;
    openDrawer: () => void;
    apply: () => void;
    closeSheet: () => void;
    closeWidget: () => void;
    openPair: () => void;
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
const Sheet = ({
    onDone,
    onShow,
}: {
    readonly onDone: () => void;
    readonly onShow: () => void;
}) => {
    const part = useKeptFocus<HTMLDivElement>('sheet-title', { fallbacks: ['results-heading'] });
    return (
        <div id="sheet" ref={part}>
            <h2 id="sheet-title" tabIndex={-1}>
                Filters
            </h2>
            <button type="button" id="sheet-button" onClick={onDone}>
                Show results
            </button>
            <button type="button" id="sheet-show" onClick={onShow}>
                Show the loaded view
            </button>
        </div>
    );
};

/** A kept part drawn under a key, which its own button changes, so React draws it afresh. */
const Views = () => {
    const part = useKeptFocus<HTMLDivElement>('views-heading');
    const [view, setView] = useState(0);
    return (
        <>
            <h2 id="views-heading" tabIndex={-1}>
                Views
            </h2>
            <div key={view} id={`view-${String(view)}`} ref={part}>
                <button
                    type="button"
                    id={`next-${String(view)}`}
                    onClick={() => {
                        setView((now) => now + 1);
                    }}
                >
                    Next view
                </button>
            </div>
        </>
    );
};

/** A part whose own button changes its target and takes it away in one render. */
const Retarget = () => {
    const [target, setTarget] = useState('views-heading');
    const [shown, setShown] = useState(true);
    const part = useKeptFocus<HTMLDivElement>(target);
    return shown ? (
        <div id="retarget" ref={part}>
            <button
                type="button"
                id="retarget-button"
                onClick={() => {
                    setTarget('other-heading');
                    setShown(false);
                }}
            >
                Done
            </button>
        </div>
    ) : null;
};

/** Two parts on one ref, the first holding a button React focuses as it draws. */
const Pair = () => {
    const part = useKeptFocus<HTMLDivElement>('other-heading');
    return (
        <>
            <div id="pair-first" ref={part}>
                <button type="button" id="pair-apply" autoFocus>
                    Apply
                </button>
            </div>
            <div id="pair-second" ref={part}>
                <button type="button" id="pair-reset">
                    Reset
                </button>
            </div>
        </>
    );
};

/** A kept part React draws into a widget's open shadow root, which holds a results heading too. */
const Widget = ({ open }: { readonly open: boolean }) => {
    const [root, setRoot] = useState<ShadowRoot | null>(null);
    const host = useCallback((element: HTMLDivElement | null) => {
        if (element) setRoot(element.shadowRoot ?? element.attachShadow({ mode: 'open' }));
    }, []);
    const part = useKeptFocus<HTMLDivElement>('results-heading');
    return (
        <div id="widget-host" ref={host}>
            {root
                ? createPortal(
                      <>
                          <h2 id="results-heading" tabIndex={-1}>
                              The widget's results
                          </h2>
                          {open ? (
                              <div id="widget-part" ref={part}>
                                  <button type="button" id="widget-button">
                                      Apply
                                  </button>
                              </div>
                          ) : null}
                      </>,
                      root
                  )
                : null}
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
    const [widget, setWidget] = useState(true);
    const [pair, setPair] = useState(false);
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
    page.closeWidget = () => {
        setWidget(false);
    };
    page.openPair = () => {
        setPair(true);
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
            <Widget open={widget} />
            <Views />
            <Retarget />
            {pair ? <Pair /> : null}
            {sheet ? (
                <Sheet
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
                    onShow={() => {
                        startTransition(() => {
                            setSheet(false);
                            setLoaded(true);
                        });
                    }}
                />
            ) : null}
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
