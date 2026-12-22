import { useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

import { type Answer, Reserve } from '../examples/answer.js';
import { Button, Callout, StatusProvider } from '../src/react.js';

/*
 * The page answer.spec.tsx draws with React: the reference's answer to a press under a
 * `StatusProvider`, and beside it the shape that goes silent, a live callout a press fills with
 * the same answer and no words said, each in a section of its own. The spec sets the answer the
 * store gives, draws the page again with no press, only a count beside both changed, and reads how
 * often the store was asked. A log keeps each change inside a callout from the moment the spec
 * starts it, so a press that changes nothing leaves it empty.
 */

export type Lab = {
    /** The answer the store gives the next press of either button. */
    answer: Answer;
    /** How many answers the store has given. */
    asked: number;
    /** Draws the page again with its count one higher, before the call returns. */
    again: () => void;
    /** Keeps each change at or inside the element found from here on, as its kind. */
    watch: (selector: string) => void;
    changes: string[];
};

const lab = window as unknown as Lab;
lab.answer = { taken: false, words: 'Only 2 are left.' };
lab.asked = 0;
lab.changes = [];

/**
 * The very same answer for each press, as a store that keeps its last answer gives, so a part that
 * said it from an effect on the answer would say the second nothing.
 */
const ask = (): Promise<Answer> => {
    lab.asked += 1;
    return Promise.resolve(lab.answer);
};

/** An answer of its own for each press, holding the same words, so the live callout draws again. */
const askAfresh = (): Promise<Answer> => {
    lab.asked += 1;
    return Promise.resolve({ ...lab.answer });
};

/** The shape that goes silent: a live callout a press gives the answer, with nothing said. */
const Silent = () => {
    const [answer, setAnswer] = useState<Answer | null>(null);
    const press = () => {
        void askAfresh().then(setAnswer);
    };
    return (
        <>
            <Button onClick={press}>Hold one</Button>
            <Callout live="status" tone={answer?.taken ? 'success' : 'danger'}>
                {answer?.words}
            </Callout>
        </>
    );
};

let drawAgain: () => void = () => undefined;

const Shop = () => {
    const [count, setCount] = useState(0);
    drawAgain = () => {
        setCount((drawn) => drawn + 1);
    };
    return (
        <StatusProvider>
            <h1>Shop</h1>
            <p id="count">{count}</p>
            <section id="answer">
                <Reserve ask={ask} />
            </section>
            <section id="silent">
                <Silent />
            </section>
        </StatusProvider>
    );
};

lab.again = () => {
    flushSync(drawAgain);
};

lab.watch = (selector) => {
    const watched = document.querySelector(selector);
    if (!watched) throw new Error(`nothing to watch at ${selector}`);
    new MutationObserver((records) => {
        lab.changes.push(...records.map(({ type }) => type));
    }).observe(watched, { childList: true, characterData: true, attributes: true, subtree: true });
};

const root = document.getElementById('root');
if (root) createRoot(root).render(<Shop />);
