import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

import { Button, Callout } from '../src/react.js';

/*
 * The page callout-detail.spec.tsx draws: a live danger callout with a Try again, whose detail is
 * what a store returned behind a disclosure, a block of code with a line far wider than a phone,
 * with a paragraph before the disclosure where the test asks for one.
 */

export type Drawing = {
    readonly live: 'status' | 'alert';
    readonly paragraph?: boolean;
};

export type Lab = { draw: (drawing: Drawing) => void };

/** A store's answer with a line far wider than 320 pixels. */
const RETURNED = JSON.stringify(
    {
        code: '23514',
        message:
            'new row for relation "reservations" violates check constraint "reservations_quantity_positive_and_within_stock_on_hand"',
    },
    null,
    2
);

const lab = window as unknown as Lab;
const root = document.getElementById('root');

lab.draw = ({ live, paragraph = false }) => {
    if (!root) return;
    flushSync(() => {
        createRoot(root).render(
            <Callout
                live={live}
                tone="danger"
                actions={<Button>Try again</Button>}
                detail={
                    <>
                        {paragraph ? <p id="kept">The store kept three.</p> : null}
                        <details>
                            <summary id="returned">What the store returned</summary>
                            <pre
                                className="dk-code"
                                role="region"
                                aria-labelledby="returned"
                                tabIndex={0}
                                translate="no"
                            >
                                <code>{RETURNED}</code>
                            </pre>
                        </details>
                    </>
                }
            >
                The store refused a quantity below one.
            </Callout>
        );
    });
};
