import { useEffect, useId, useRef, useState } from 'react';

import { Button, Callout, useFocusAfterDraw, useStatus } from '../src/react.js';

/**
 * How long a failure waits after the callout empties, so a failure that comes back at once is
 * still a change a screen reader hears.
 */
const SETTLE = 100;

/** What the status line says after Try again, and what the part shows where none loaded. */
const saidOf = (products: number) =>
    products === 0
        ? 'No products to show.'
        : products === 1
          ? 'Showing 1 product.'
          : `Showing ${String(products)} products.`;

type Loading = 'loading' | 'failed' | 'loaded';

/**
 * A part of the page that loads its products, says so when the load fails and offers Try again,
 * drawn under a `StatusProvider`, since it says what a retry loaded on that provider's line. `load`
 * gives the names of the products, and is the same across renders, as a module's own function is,
 * since the first load runs again when it changes.
 */
export const Products = ({ load }: { readonly load: () => Promise<readonly string[]> }) => {
    const [state, setState] = useState<Loading>('loading');
    const [products, setProducts] = useState<readonly string[]>([]);
    const heading = useId();
    const focusNext = useFocusAfterDraw();
    const say = useStatus();
    // Whether the part is still on the page, so a load that ends after it has gone draws and says
    // nothing.
    const mounted = useRef(false);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    const start = (retry: boolean) => {
        setState('loading');
        load().then(
            (loaded) => {
                if (!mounted.current) return;
                setProducts(loaded);
                setState('loaded');
                // A retry's products draw away from focus on the heading, so its result is said,
                // once.
                if (retry) say(saidOf(loaded.length));
            },
            () => {
                window.setTimeout(() => {
                    if (mounted.current) setState('failed');
                }, SETTLE);
            }
        );
    };
    // The first load, whose failure is read where it is and moves no focus, and whose result is
    // not said, as for a part that loads as the page opens.
    useEffect(() => {
        start(false);
    }, [load]);
    const tryAgain = () => {
        start(true);
        // Try again goes with the failure, so focus goes to what is loading again.
        focusNext(heading);
    };
    const failed = state === 'failed';
    return (
        <section aria-labelledby={heading}>
            <h2 id={heading} tabIndex={-1}>
                Products
            </h2>
            <Callout
                tone="danger"
                live="alert"
                title={failed ? 'The products could not be loaded' : undefined}
                actions={failed ? <Button onClick={tryAgain}>Try again</Button> : undefined}
            >
                {failed ? <p>Check your connection.</p> : null}
            </Callout>
            <div aria-busy={state === 'loading'}>
                {state === 'loading' ? <p className="dk-loading">Loading the products.</p> : null}
                {state === 'loaded' && products.length === 0 ? <p>{saidOf(0)}</p> : null}
                {state === 'loaded' && products.length > 0 ? (
                    <ul>
                        {products.map((name) => (
                            <li key={name}>{name}</li>
                        ))}
                    </ul>
                ) : null}
            </div>
        </section>
    );
};
