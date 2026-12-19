import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { Button, ChoiceField, usePopover } from '../src/react.js';

/*
 * The page popover.spec.tsx draws with React: a store's filter whose button says how many choices
 * are on and whose choices say how many products each would show, every one of them drawn again as
 * a box is pressed. The spec draws the page again and takes the filter away through the window.
 */

const COLORS = ['Rust', 'Blue', 'Sand'];

const Filter = ({ draws }: { draws: number }) => {
    const button = usePopover();
    const [on, setOn] = useState<readonly string[]>([]);
    return (
        <div data-draws={draws}>
            <Button ref={button} id="color-button" popoverTarget="color">
                {`Color, ${String(on.length)} on`}
            </Button>
            <div
                className="dk-panel dk-popover"
                id="color"
                popover=""
                role="group"
                aria-label="Filter by color"
                tabIndex={-1}
            >
                <ChoiceField
                    type="checkbox"
                    label="Color"
                    name="color"
                    choices={COLORS.map((color) => ({
                        value: color,
                        label: `${color}, ${String(on.length * 3 + 2)} products`,
                        id: `color-${color}`,
                        checked: on.includes(color),
                        onChange: () => {
                            setOn((was) =>
                                was.includes(color)
                                    ? was.filter((other) => other !== color)
                                    : [...was, color]
                            );
                        },
                    }))}
                />
                <div className="dk-dialog-actions">
                    <Button
                        text
                        id="color-clear"
                        onClick={() => {
                            setOn([]);
                        }}
                    >
                        Clear
                    </Button>
                    <Button id="color-done" popoverTarget="color" popoverTargetAction="hide">
                        Done
                    </Button>
                </div>
            </div>
        </div>
    );
};

const App = () => {
    const [draws, setDraws] = useState(0);
    const [shown, setShown] = useState(true);
    Object.assign(window, {
        redraw: () => {
            setDraws((count) => count + 1);
        },
        leave: () => {
            setShown(false);
        },
    });
    return (
        <main>
            {shown ? <Filter draws={draws} /> : null}
            <button type="button" id="after">
                After
            </button>
        </main>
    );
};

const root = document.getElementById('root');
if (root)
    createRoot(root).render(
        <StrictMode>
            <App />
        </StrictMode>
    );
