import { useState } from 'react';
import { createRoot } from 'react-dom/client';

import { SliderField } from '../src/react.js';

/*
 * The page slider.spec.tsx draws with React: a slider field the page holds the value of, which
 * counts each `onChange` and each `onCommit` it is given.
 */

type Heard = { changes: number[]; commits: number[] };
const heard = window as unknown as Heard;
heard.changes = [];
heard.commits = [];

const WORDS = ['Low', 'Medium', 'High', 'Best'];

const Screen = () => {
    const [value, setValue] = useState(3);
    return (
        <main className="dk-page">
            <SliderField
                label="Picture quality"
                hint="A lower quality keeps the picture moving on a slow network."
                id="quality"
                min={1}
                max={4}
                value={value}
                words={WORDS[value - 1] ?? ''}
                onChange={(event) => {
                    heard.changes.push(event.currentTarget.valueAsNumber);
                    setValue(event.currentTarget.valueAsNumber);
                }}
                // A new function on every render, so the field keeps the latest without a second
                // listener.
                onCommit={(committed) => {
                    heard.commits.push(committed);
                }}
            />
        </main>
    );
};

const root = document.getElementById('root');
if (root) createRoot(root).render(<Screen />);
