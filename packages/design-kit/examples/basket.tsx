import { useEffect, useId, useRef, useState } from 'react';

import { Button, Callout, useFocusAfterDraw, useStatus } from '../src/react.js';

/**
 * How long a failure waits after the callout empties, so a failure that comes back at once is
 * still a change a screen reader hears.
 */
const SETTLE = 100;

/** What the basket shows once it loads, and what the status line says after Try again. */
const saidOf = (items: number) =>
    items === 0
        ? 'Your basket is empty.'
        : items === 1
          ? 'Your basket has 1 item.'
          : `Your basket has ${String(items)} items.`;

type Loading = 'waiting' | 'failed' | 'loaded';

/**
 * The store's basket, which the server draws waiting and the client hydrates, each under a
 * `StatusProvider`, so the client's tree matches the first HTML and the statuses it drew are kept
 * until the basket draws. `load` gives the count of items in the basket, and is the same across
 * renders, as a module's own function is, since the first load runs again when it changes.
 */
export const Basket = ({ load }: { readonly load: () => Promise<number> }) => {
    const [state, setState] = useState<Loading>('waiting');
    const [items, setItems] = useState(0);
    const heading = useId();
    const focusNext = useFocusAfterDraw();
    const say = useStatus();
    // Whether the basket is still on the page, so a retry that ends after it has gone draws and
    // says nothing.
    const mounted = useRef(false);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    // The first load, whose result is not said, as for a part that loads as the page opens. A load
    // the cleanup has dropped draws nothing, so under `StrictMode` only one load's end draws.
    useEffect(() => {
        let current = true;
        load().then(
            (count) => {
                if (!current) return;
                setItems(count);
                setState('loaded');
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
            (count) => {
                if (!mounted.current) return;
                setItems(count);
                setState('loaded');
                // The basket draws away from focus on the heading, so the result is said, once.
                say(saidOf(count));
            },
            () => {
                window.setTimeout(() => {
                    if (mounted.current) setState('failed');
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
            {state === 'loaded' ? <p>{saidOf(items)}</p> : null}
            <noscript>
                <p className="dk-muted">
                    The store needs JavaScript. Turn it on in this browser and reload the page.
                </p>
            </noscript>
        </section>
    );
};
