import { startTransition, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { attachStepper, type StepperStep } from '../src/controls.js';
import { StatusProvider, StepperField, useStatus } from '../src/react.js';

/*
 * The page stepper-refuse.spec.tsx draws with React: a controlled stepper starting at `?value=`, 5
 * unless given and blank where it is given empty, attached in an effect with the `say` from
 * `useStatus`, as the reference's example does. Its `onChange` sets no state while the page is
 * saving, from the start with `?saving`, so React puts the old value back, and takes a value after
 * `?defer=` milliseconds by a timer where that is given. `save` starts saving and says so through
 * the same `say`, and `refuse` starts it saying nothing. With `?why` a refused change says why
 * through that `say` as it is refused. With `?held` the stepper is given an inline `words` and held
 * by a signal the effect aborts, so each draw attaches it again with new options, as the rule for
 * taking a control down has it, and `attaches` counts the attaches. With `?left` its words say what
 * is left of 10, state its change sets in a transition, read through a ref an effect keeps current.
 * With `?back=` its change takes each value and the page puts it back to the start, in a layout
 * effect, in an effect, or in a transition that leaves the value React holds as it was.
 * With `?raise` its greatest value becomes each value taken, set in a transition. With `?veto` the
 * field's ref listens for `dk-step`, which `steps` records with its detail and which it cancels
 * once `veto` is called, and its `onBeforeInput` and its `onChange` count their calls in
 * `beforeInputs` and `changes`. The spec hears the line through `hearing`.
 */

const query = new URLSearchParams(location.search);
const defer = query.get('defer');
const held = query.has('held');
const why = query.has('why');
const left = query.has('left');
const raise = query.has('raise');
const back = query.get('back');
const vetoing = query.has('veto');
let attaches = 0;

const Bid = () => {
    const say = useStatus();
    const box = useRef<HTMLDivElement>(null);
    const field = useRef<HTMLInputElement>(null);
    // Blank where `?value=` is given empty, as a controlled field with no number holds it.
    const start = query.get('value') ?? '5';
    const [value, setValue] = useState<number | ''>(start === '' ? '' : Number(start));
    // Read as the change comes, so a save started from the spec refuses the next press at once.
    const saving = useRef(query.has('saving'));
    // New on each draw where the stepper is held, so the effect attaches it again with it.
    const words = held ? () => 'Taken.' : undefined;
    // What is left, state the change sets in a transition, so it is drawn after the press's
    // events, and read through a ref an effect keeps current.
    const [count, setCount] = useState(10 - Number(value));
    // The greatest value, raised to each value taken in a transition, so it is drawn after the
    // press's events.
    const [max, setMax] = useState(10);
    useLayoutEffect(() => {
        if (back === 'layout') setValue(Number(start));
    }, [value, start]);
    useEffect(() => {
        if (back === 'effect') setValue(Number(start));
    }, [value, start]);
    const latest = useRef(() => `${String(count)} left`);
    useEffect(() => {
        latest.current = () => `${String(count)} left`;
    });
    useEffect(() => {
        const stepper = box.current?.querySelector<HTMLElement>('.dk-stepper');
        if (!stepper) return undefined;
        attaches += 1;
        Object.assign(window, { attaches });
        if (left) return attachStepper(stepper, { say, words: () => latest.current() });
        if (!held) return attachStepper(stepper, { say });
        const holder = new AbortController();
        attachStepper(stepper, { say, words, signal: holder.signal });
        return () => {
            holder.abort();
        };
    }, [say, words]);
    useEffect(() => {
        Object.assign(window, {
            save: () => {
                saving.current = true;
                say('Saving');
            },
            refuse: () => {
                saving.current = true;
            },
        });
    }, [say]);
    useEffect(() => {
        const input = field.current;
        if (!vetoing || !input) return undefined;
        const steps: string[] = [];
        let refusing = false;
        Object.assign(window, {
            steps,
            beforeInputs: 0,
            changes: 0,
            veto: () => {
                refusing = true;
            },
        });
        const onStep = (event: CustomEvent<StepperStep>) => {
            steps.push(`${event.detail.value} ${String(event.detail.raise)}`);
            if (refusing) event.preventDefault();
        };
        input.addEventListener('dk-step', onStep);
        return () => {
            input.removeEventListener('dk-step', onStep);
        };
    }, []);
    return (
        <div ref={box}>
            {left ? <p id="left">{count} left</p> : null}
            <StepperField
                id="bid"
                label="Bid"
                min={0}
                max={max}
                value={value}
                ref={field}
                onBeforeInput={
                    vetoing
                        ? () => {
                              const counted = window as unknown as { beforeInputs: number };
                              counted.beforeInputs += 1;
                          }
                        : undefined
                }
                onChange={(event) => {
                    if (vetoing) (window as unknown as { changes: number }).changes += 1;
                    if (saving.current) {
                        if (why) say('Wait for the save to finish');
                        return;
                    }
                    const next = event.currentTarget.valueAsNumber;
                    if (left)
                        startTransition(() => {
                            setCount(10 - next);
                        });
                    if (raise)
                        startTransition(() => {
                            setMax(next);
                        });
                    if (back === 'transition')
                        startTransition(() => {
                            setValue(Number(start));
                        });
                    else if (defer === null) setValue(next);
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
