import { useState } from 'react';

import { Button, Callout, useStatus } from '../src/react.js';

/** What the store answered a press with, and whether it took the change. */
export type Answer = { readonly taken: boolean; readonly words: string };

/**
 * A change a visitor asks a store for with a press, and the store's answer drawn after the button.
 * It is drawn under a `StatusProvider`. The answer is said from the press, so the same answer to a
 * second press is heard again. The callout that shows it takes no `live`, which would have it read
 * only when its words change. `ask` gives an answer for a failure too, so it never rejects.
 */
export const Reserve = ({ ask }: { readonly ask: () => Promise<Answer> }) => {
    const [answer, setAnswer] = useState<Answer | null>(null);
    const say = useStatus();
    const press = () => {
        void ask().then((next) => {
            setAnswer(next);
            // Said for each answer, starting with the tone's word, which the callout holds out of
            // sight.
            say(`${next.taken ? 'Success:' : 'Error:'} ${next.words}`);
        });
    };
    return (
        <>
            <Button onClick={press}>Reserve one</Button>
            {answer ? (
                <Callout tone={answer.taken ? 'success' : 'danger'}>{answer.words}</Callout>
            ) : null}
        </>
    );
};
