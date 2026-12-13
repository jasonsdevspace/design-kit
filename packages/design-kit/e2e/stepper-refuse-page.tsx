import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { attachStepper } from '../src/controls.js';
import { StatusProvider, StepperField, useStatus } from '../src/react.js';

/*
 * The page stepper-refuse.spec.tsx draws with React: a controlled stepper starting at `?value=`, 5
 * unless given, attached in an effect with the `say` from `useStatus`, as the reference's example
 * does. Its `onChange` sets no state while the page is saving, from the start with `?saving`, so
 * React puts the old value back, and takes a value after `?defer=` milliseconds by a timer where
 * that is given. `save` starts saving and says so through the same `say`. The spec hears the line
 * through `hearing`.
 */

const query = new URLSearchParams(location.search);
const defer = query.get('defer');

const Bid = () => {
    const say = useStatus();
    const box = useRef<HTMLDivElement>(null);
    const [value, setValue] = useState(Number(query.get('value') ?? '5'));
    // Read as the change comes, so a save started from the spec refuses the next press at once.
    const saving = useRef(query.has('saving'));
    useEffect(() => {
        const stepper = box.current?.querySelector<HTMLElement>('.dk-stepper');
        return stepper ? attachStepper(stepper, { say }) : undefined;
    }, [say]);
    useEffect(() => {
        Object.assign(window, {
            save: () => {
                saving.current = true;
                say('Saving');
            },
        });
    }, [say]);
    return (
        <div ref={box}>
            <StepperField
                id="bid"
                label="Bid"
                min={0}
                max={10}
                value={value}
                onChange={(event) => {
                    if (saving.current) return;
                    const next = event.currentTarget.valueAsNumber;
                    if (defer === null) setValue(next);
                    else
                        window.setTimeout(() => {
                            setValue(next);
                        }, Number(defer));
                }}
            />
        </div>
    );
};

const root = document.getElementById('root');
if (root)
    createRoot(root).render(
        <StatusProvider>
            <main>
                <h1>Bid</h1>
                <Bid />
            </main>
        </StatusProvider>
    );
