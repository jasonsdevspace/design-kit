import { type MouseEvent, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { attachDialog, type OpenDialog } from '../src/controls.js';
import { StatusProvider, useStatus } from '../src/react.js';

/*
 * The page status.spec.tsx draws with React: a part that speaks in its first effect, a counter whose
 * words settle, a provider inside another, as a dialog's would be, a side panel of filters that
 * says its count on a line of its own while it is open and on the page's as it closes, and a button
 * that takes the outer provider away, for a call made after it has gone. The spec hears the outer
 * line through `hearing`.
 */

type Page = {
    functions: Set<unknown>;
    late?: () => void;
};
const page = window as unknown as Page;
page.functions = new Set();

const Early = () => {
    const say = useStatus();
    useEffect(() => {
        say('Loaded.');
    }, [say]);
    return null;
};

const Counter = () => {
    const say = useStatus();
    page.functions.add(say);
    page.late = () => {
        say('After.');
    };
    const [count, setCount] = useState(0);
    return (
        <button
            id="press"
            type="button"
            onClick={() => {
                setCount(count + 1);
                say(`${String(count + 1)} pressed.`, { settle: 400 });
            }}
        >
            Press
        </button>
    );
};

const Inner = () => {
    const say = useStatus();
    return (
        <button id="inner" type="button" onClick={() => say('Inside.')}>
            Inside
        </button>
    );
};

/** A choice in the panel, which says the count of results it leaves once the choices settle. */
const Choice = () => {
    const say = useStatus();
    return (
        <button id="in-stock" type="button" onClick={() => say('3 results.', { settle: 400 })}>
            In stock only
        </button>
    );
};

/** A list of filters from the side, attached by the kit, with its own line inside it. */
const Filters = () => {
    const sayOnPage = useStatus();
    const panel = useRef<HTMLDialogElement>(null);
    const open = useRef<OpenDialog>(undefined);
    useEffect(() => {
        if (panel.current) open.current = attachDialog(panel.current);
    }, []);
    return (
        <>
            <button
                id="filters-button"
                type="button"
                onClick={(event: MouseEvent) => open.current?.(event)}
            >
                Filters
            </button>
            <dialog
                ref={panel}
                id="filters"
                className="dk-dialog dk-dialog-side"
                aria-labelledby="filters-title"
            >
                <h2 className="dk-dialog-title" id="filters-title" tabIndex={-1}>
                    Filters
                </h2>
                <StatusProvider>
                    <Choice />
                </StatusProvider>
                <form method="dialog" className="dk-dialog-actions">
                    <button
                        id="show-results"
                        type="submit"
                        className="dk-button dk-button-accent"
                        onClick={() => sayOnPage('3 results.')}
                    >
                        Show results
                    </button>
                </form>
            </dialog>
        </>
    );
};

const App = () => {
    const [shown, setShown] = useState(true);
    return (
        <main>
            {shown ? (
                <div id="outer">
                    <StatusProvider>
                        <Early />
                        <Counter />
                        <Filters />
                        <div id="dialog">
                            <StatusProvider>
                                <Inner />
                            </StatusProvider>
                        </div>
                    </StatusProvider>
                </div>
            ) : null}
            <button id="leave" type="button" onClick={() => setShown(false)}>
                Leave
            </button>
        </main>
    );
};

const root = document.getElementById('root');
if (root) createRoot(root).render(<App />);
