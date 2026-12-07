import { type MouseEvent, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { attachDialog, type OpenDialog, type SayOptions } from '../src/controls.js';
import { StatusProvider, useSaid, useStatus } from '../src/react.js';

/*
 * The page status.spec.tsx draws with React: a part that speaks in its first effect, a counter whose
 * words settle, a provider inside another, as a dialog's would be, a side panel of filters that
 * says its count on a line of its own while it is open and on the page's as it closes, a line worked
 * out from state said by `useSaid` on the page and in the panel, and a button that takes the outer
 * provider away, for a call made after it has gone. The spec hears the outer line through
 * `hearing`, and sets the words and options of each `useSaid` through `said`.
 */

/** What the spec sets of a part that says its words by `useSaid`. */
type Saying = {
    words: (words: string) => void;
    how: (options: SayOptions) => void;
    /** The words given, and firm words said through `useStatus` in the same task. */
    withFirm: (words: string, firm: string) => void;
};

type Page = {
    functions: Set<unknown>;
    late?: () => void;
    said: Partial<Record<'page' | 'panel', Saying>>;
    hideSaid?: () => void;
    /** Polite words said through `useStatus` by a part of the page that stays. */
    polite?: (words: string) => void;
};
const page = window as unknown as Page;
page.functions = new Set();
page.said = {};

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

/** A part of the page that says polite words through `useStatus`, for the spec to call. */
const Polite = () => {
    const say = useStatus();
    page.polite = (words) => {
        say(words, { polite: true });
    };
    return null;
};

/** A part whose words come from its state, said by `useSaid`, set by the spec under the name. */
const Said = ({ name }: { readonly name: 'page' | 'panel' }) => {
    const [words, setWords] = useState('');
    const [how, setHow] = useState<SayOptions>({});
    const say = useStatus();
    page.said[name] = {
        words: setWords,
        how: setHow,
        withFirm: (next, firm) => {
            setWords(next);
            say(firm);
        },
    };
    useSaid(words, how);
    return null;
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
                    <Said name="panel" />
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
    const [saying, setSaying] = useState(true);
    page.hideSaid = () => {
        setSaying(false);
    };
    return (
        <main>
            {shown ? (
                <div id="outer">
                    <StatusProvider>
                        <Early />
                        <Counter />
                        <Filters />
                        {saying ? <Said name="page" /> : null}
                        <Polite />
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
