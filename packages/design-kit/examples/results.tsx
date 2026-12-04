import { useEffect, useId } from 'react';

import { useFocusAfterDraw } from '../src/react.js';

/** A product in the results, by its own id and its name. */
export type Product = { readonly id: string; readonly name: string };

/**
 * Search results, each a row that opens its product. As a product closes, the page passes it as
 * `closed`, a new object each time one closes, and focus goes back to its row, or to the results
 * heading where the results changed while it was open and its row is gone. The page draws an empty
 * state in place of results that hold none.
 */
export const Results = ({
    products,
    closed,
}: {
    readonly products: readonly Product[];
    readonly closed: Product | null;
}) => {
    const heading = useId();
    const focusNext = useFocusAfterDraw();
    useEffect(() => {
        if (!closed) return;
        // The row comes into view, and the heading, which may sit far above where the visitor
        // was reading, takes focus where the page is, so the next Tab starts from the results.
        // Focus on the heading is then out of view until that Tab, which scrolls to the next stop.
        focusNext(`${heading}-${closed.id}`, { fallbacks: [heading], preventScroll: 'fallbacks' });
    }, [closed, focusNext, heading]);
    return (
        <section aria-labelledby={heading}>
            <h2 id={heading} tabIndex={-1}>
                Results
            </h2>
            <ul className="dk-rows" role="list">
                {products.map((product) => (
                    <li key={product.id}>
                        <a
                            id={`${heading}-${product.id}`}
                            className="dk-row"
                            href={`/products/${product.id}/`}
                        >
                            <span className="dk-row-text">
                                <span className="dk-row-title">{product.name}</span>
                            </span>
                            <span className="dk-row-sign" aria-hidden="true">
                                ›
                            </span>
                        </a>
                    </li>
                ))}
            </ul>
        </section>
    );
};
