import { useEffect, useId, useState } from 'react';

import { Button, Callout, useFocusAfterDraw, useStatus } from '../src/react.js';

/**
 * How long a failure waits after the callout empties, so a failure that comes back at once is
 * still a change a screen reader hears.
 */
const SETTLE = 100;

/** What the basket shows once it loads, and what the status line says after Try again. */
const EMPTY = 'Your basket is empty.';

type Loading = 'waiting' | 'failed' | 'loaded';

/**
 * The store's basket, which the server draws waiting and the client hydrates, under a
 * `StatusProvider`, so the statuses the first HTML drew are kept until the basket draws. `load` is
 * the same across renders, as a module's own function is, since the first load runs again when it
 * changes.
 */
export const Basket = ({ load }: { readonly load: () => Promise<void> }) => {
    const [state, setState] = useState<Loading>('waiting');
    const heading = useId();
    const focusNext = useFocusAfterDraw();
    const say = useStatus();
    // The first load, whose result is not said, as for a part that loads as the page opens. A load
    // the cleanup has dropped draws nothing, so under `StrictMode` only one load's end draws.
    useEffect(() => {
        let current = true;
        load().then(
            () => {
                if (current) setState('loaded');
            },
            () => {
                window.setTimeout(() => {
                    if (current) setState('failed');
                }, SETTLE);
            }
        );
        return () => {
            current = false;
        };
    }, [load]);
    const tryAgain = () => {
        // A new wait the visitor asked for, so the statuses are drawn again and each line waits
        // again from the start.
        setState('waiting');
        focusNext(heading);
        load().then(
            () => {
                setState('loaded');
                // The basket draws away from focus on the heading, so the result is said, once.
                say(EMPTY);
            },
            () => {
                window.setTimeout(() => {
                    setState('failed');
                }, SETTLE);
            }
        );
    };
    const failed = state === 'failed';
    return (
        <section aria-labelledby={heading}>
            <h2 id={heading} tabIndex={-1}>
                Basket
            </h2>
            <Callout
                tone="danger"
                live="alert"
                title={failed ? 'The basket could not be loaded' : undefined}
                actions={failed ? <Button onClick={tryAgain}>Try again</Button> : undefined}
            >
                {failed ? <p>Check your connection.</p> : null}
            </Callout>
            {state === 'waiting' ? (
                <>
                    <div className="dk-waiting" role="status">
                        <p className="dk-loading">Preparing the store.</p>
                    </div>
                    <div className="dk-waiting first-visit" role="status">
                        <p className="dk-loading">
                            A first visit takes longer, while the store is set up in this browser.
                        </p>
                    </div>
                    <div className="dk-waiting stalled" role="status">
                        <p className="dk-loading">
                            This is taking longer than it should. Reload the page to try again.
                        </p>
                    </div>
                </>
            ) : null}
            {state === 'loaded' ? <p>{EMPTY}</p> : null}
            <noscript>
                <p className="dk-muted">
                    The store needs JavaScript. Turn it on in this browser and reload the page.
                </p>
            </noscript>
        </section>
    );
};
