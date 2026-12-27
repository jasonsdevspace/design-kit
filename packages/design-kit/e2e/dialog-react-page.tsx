import { StrictMode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';

import { attachDialog, type OpenDialog } from '../src/controls.js';

/*
 * The page dialog-react.spec.tsx draws with React: a centered dialog, a sheet and a side panel,
 * each with a corner Close and a select after it, once with a title given `tabIndex={-1}` and
 * `autoFocus` and once with a title given neither, and a question whose first answer takes
 * `autoFocus`, and a dialog whose title takes `tabIndex={-1}` before a field given `autoFocus`,
 * each opened by a button of its own and attached through an effect, and a side panel the page draws
 * only while it is open. The root's `data-render` says
 * how the page draws: in the browser, under `StrictMode` in React's development build, or by
 * hydrating markup the server drew, whose titles the page keeps first so the spec can tell they are
 * the same nodes after. A count keeps the dialogs attached, another the runs of one effect, and a
 * list the errors hydration recovered from.
 */

export type Drawn = {
    attached: number;
    effects: number;
    errors: string[];
    served: Element[];
};

/** The dialog forms, each by the name its ids start with and its classes. */
export const FORMS = [
    ['centered', 'dk-dialog'],
    ['sheet', 'dk-dialog dk-dialog-sheet'],
    ['side', 'dk-dialog dk-dialog-side'],
] as const;

const drawn = (): Drawn => window as unknown as Drawn;

/**
 * Attaches the dialog the ref holds as the page draws, and again as one the page draws later comes,
 * and gives the function that opens it.
 */
const useDialog = (shown = true) => {
    const dialog = useRef<HTMLDialogElement>(null);
    const open = useRef<OpenDialog>(undefined);
    useLayoutEffect(() => {
        if (!dialog.current) return undefined;
        const controller = new AbortController();
        open.current = attachDialog(dialog.current, { signal: controller.signal });
        drawn().attached += 1;
        return () => {
            controller.abort();
            drawn().attached -= 1;
        };
    }, [shown]);
    return { dialog, open };
};

const Close = () => (
    <form className="dk-close" method="dialog">
        <button type="submit" className="dk-button dk-button-text dk-button-quiet" value="close">
            <span aria-hidden="true">×</span>
            <span className="dk-visually-hidden">Close</span>
        </button>
    </form>
);

const Options = ({ id, form, held }: { id: string; form: string; held: boolean }) => {
    const { dialog, open } = useDialog();
    return (
        <>
            <button
                type="button"
                className="dk-button"
                id={`${id}-opener`}
                onClick={(event) => open.current?.(event)}
            >
                Open {id}
            </button>
            <dialog ref={dialog} className={form} id={id} aria-labelledby={`${id}-title`}>
                {held ? (
                    <h2 className="dk-dialog-title" id={`${id}-title`} tabIndex={-1} autoFocus>
                        Round options
                    </h2>
                ) : (
                    <h2 className="dk-dialog-title" id={`${id}-title`}>
                        Round options
                    </h2>
                )}
                <Close />
                <p>Pick how many cards each player is dealt.</p>
                <select className="dk-select" id={`${id}-field`} aria-label="Cards each">
                    <option>Ten each</option>
                    <option>Seven each</option>
                </select>
                <form className="dk-dialog-actions" method="dialog">
                    <button type="submit" className="dk-button" value="done">
                        Done
                    </button>
                </form>
            </dialog>
        </>
    );
};

const Question = () => {
    const { dialog, open } = useDialog();
    return (
        <>
            <button
                type="button"
                className="dk-button"
                id="question-opener"
                onClick={(event) => open.current?.(event)}
            >
                End the game
            </button>
            <dialog
                ref={dialog}
                className="dk-dialog"
                id="question"
                aria-labelledby="question-title"
                aria-describedby="question-text"
            >
                <h2 className="dk-dialog-title" id="question-title">
                    End the game now?
                </h2>
                <p id="question-text">The scores so far are kept in the history.</p>
                <form className="dk-dialog-actions" method="dialog">
                    <button type="submit" className="dk-button" id="question-keep" autoFocus>
                        Keep playing
                    </button>
                    <button type="submit" className="dk-button dk-button-accent" value="end">
                        End the game
                    </button>
                </form>
            </dialog>
        </>
    );
};

const Named = () => {
    const { dialog, open } = useDialog();
    return (
        <>
            <button
                type="button"
                className="dk-button"
                id="named-opener"
                onClick={(event) => open.current?.(event)}
            >
                Add a player
            </button>
            <dialog ref={dialog} className="dk-dialog" id="named" aria-labelledby="named-title">
                <h2 className="dk-dialog-title" id="named-title" tabIndex={-1}>
                    Add a player
                </h2>
                <Close />
                <input className="dk-input" id="named-field" aria-label="Name" autoFocus />
            </dialog>
        </>
    );
};

/** A side panel in the page only while it is open, taken away by its own close. */
const Passing = () => {
    const [shown, setShown] = useState(false);
    const { dialog, open } = useDialog(shown);
    useEffect(() => {
        if (shown) open.current?.();
    }, [shown, open]);
    return (
        <>
            <button
                type="button"
                className="dk-button"
                id="passing-opener"
                onClick={() => {
                    setShown(true);
                }}
            >
                Filters
            </button>
            {shown && (
                <dialog
                    ref={dialog}
                    className="dk-dialog dk-dialog-side"
                    id="passing"
                    aria-labelledby="passing-title"
                    onClose={() => {
                        setShown(false);
                    }}
                >
                    <h2 className="dk-dialog-title" id="passing-title" tabIndex={-1}>
                        Filters
                    </h2>
                    <Close />
                </dialog>
            )}
        </>
    );
};

export const App = () => {
    useEffect(() => {
        drawn().effects += 1;
    }, []);
    return (
        <main>
            {FORMS.map(([name, form]) => (
                <Options key={`${name}-held`} id={`${name}-held`} form={form} held />
            ))}
            {FORMS.map(([name, form]) => (
                <Options key={`${name}-plain`} id={`${name}-plain`} form={form} held={false} />
            ))}
            <Question />
            <Named />
            <Passing />
        </main>
    );
};

// Read in the browser alone, so the spec can draw the same markup on the server.
const root = typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('#root');
if (root) {
    Object.assign(drawn(), { attached: 0, effects: 0, errors: [], served: [] });
    const render = root.dataset['render'];
    if (render === 'server') {
        drawn().served = [...root.querySelectorAll('.dk-dialog-title')];
        hydrateRoot(root, <App />, {
            onRecoverableError: (error) => drawn().errors.push(String(error)),
        });
    } else {
        createRoot(root).render(
            render === 'strict' ? (
                <StrictMode>
                    <App />
                </StrictMode>
            ) : (
                <App />
            )
        );
    }
}
