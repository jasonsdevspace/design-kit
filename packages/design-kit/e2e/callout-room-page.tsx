import { type CSSProperties, type ReactNode, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

import { Button, Callout, InputField, useFocusAfterDraw } from '../src/react.js';

/*
 * The page callout-room.spec.tsx draws: a race a press ends, with the result in a callout that
 * arrives above Start over, in a layout of the test's choosing. The press sends focus to Start
 * over, as a page does when a step ends. The test may set the callout itself, which moves no focus.
 * The callout's detail is a disclosure, and its detail and its action each hold a component that
 * writes down when it mounts and unmounts.
 */

export type Layout = 'stack' | 'form' | 'flex row' | 'grid';

/** What the callout is given. */
export type Given = {
    readonly live?: 'status' | 'alert';
    readonly title?: string;
    readonly words?: string;
    /** Whether the callout has a detail and an action, which it has unless told otherwise. */
    readonly bare?: boolean;
};

export type Lab = {
    draw: (layout: Layout) => void;
    set: (given: Given | null) => void;
    mounts: string[];
};

const lab = window as unknown as Lab;
lab.mounts = [];

/** Its words, with each mount and unmount of it written down under the name given. */
const Counted = ({ name, children }: { readonly name: string; readonly children: string }) => {
    useEffect(() => {
        lab.mounts.push(`${name} mounted`);
        return () => {
            lab.mounts.push(`${name} unmounted`);
        };
    }, [name]);
    return children;
};

const RESULT: Given = {
    live: 'status',
    title: 'The race is over',
    words: 'One buyer got the last unit, and the other was told it was gone.',
};

/** The layouts a page writes itself, which design-kit has no class for. */
const STYLES: Partial<Record<Layout, CSSProperties>> = {
    'flex row': { display: 'flex', flexWrap: 'wrap', gap: '1rem' },
    grid: { display: 'grid', gap: '1rem' },
};

const Place = ({
    layout,
    callout,
    over,
}: {
    readonly layout: Layout;
    readonly callout: ReactNode;
    readonly over: ReactNode;
}) =>
    layout === 'form' ? (
        <form>
            <InputField label="Buyer" id="buyer" />
            {callout}
            <div className="dk-actions">{over}</div>
        </form>
    ) : (
        <div className={layout === 'stack' ? 'dk-stack' : undefined} style={STYLES[layout]}>
            {callout}
            {over}
        </div>
    );

const Race = ({ layout }: { readonly layout: Layout }) => {
    const [given, setGiven] = useState<Given | null>(null);
    const focusNext = useFocusAfterDraw();
    lab.set = (next) => {
        flushSync(() => {
            setGiven(next);
        });
    };
    const end = () => {
        setGiven(RESULT);
        focusNext('over');
    };
    return (
        <>
            <h1>The race</h1>
            <Button id="end" onClick={end}>
                End the race
            </Button>
            <Place
                layout={layout}
                callout={
                    given ? (
                        <Callout
                            tone="success"
                            live={given.live}
                            title={given.title}
                            detail={
                                given.bare ? undefined : (
                                    <details>
                                        <summary>What the store returned</summary>
                                        <p>
                                            <Counted name="detail">Both requests arrived.</Counted>
                                        </p>
                                    </details>
                                )
                            }
                            actions={
                                given.bare ? undefined : (
                                    <Button>
                                        <Counted name="action">Show the log</Counted>
                                    </Button>
                                )
                            }
                        >
                            {given.words}
                        </Callout>
                    ) : null
                }
                over={<Button id="over">Start over</Button>}
            />
        </>
    );
};

const root = document.getElementById('root');

lab.draw = (layout) => {
    if (!root) return;
    flushSync(() => {
        createRoot(root).render(<Race layout={layout} />);
    });
};
