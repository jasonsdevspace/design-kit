import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { Button, ChoiceField, InputField, usePopover } from '../src/react.js';

/*
 * The page dark-part.spec.tsx draws with React: the dark band the reference shows, with a field and
 * a panel that opens from it, over a page that is not dark.
 */

const COLORS = [
    { value: 'rust', label: 'Rust' },
    { value: 'blue', label: 'Blue' },
];

const Masthead = () => {
    const button = usePopover();
    return (
        <section className="dk-band dk-look dk-look-dark masthead">
            <InputField label="Search the products" type="search" name="q" />
            <Button ref={button} popoverTarget="color">
                Color
            </Button>
            <div
                className="dk-panel dk-popover"
                id="color"
                popover=""
                role="group"
                aria-label="Filter by color"
                tabIndex={-1}
            >
                <ChoiceField type="checkbox" label="Color" name="color" choices={COLORS} />
            </div>
        </section>
    );
};

const root = document.getElementById('root');
if (root)
    createRoot(root).render(
        <StrictMode>
            <Masthead />
        </StrictMode>
    );
