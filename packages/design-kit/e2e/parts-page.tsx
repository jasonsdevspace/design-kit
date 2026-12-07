import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';

import { StatusProvider, useSaid, useStatus } from '../src/react.js';

/*
 * The page status.spec.tsx draws with React for two parts on one line: a results count and a
 * notice that the visitor now sees a member's prices, each a component of its own under one
 * provider, as a results page has them. The scenario the spec sets before the script runs says
 * what each part says and when: in the same commit with the count settling, both at once, the
 * notice twice within the moment, both before the line is attached, or both at once in
 * `StrictMode`, whose second run of each effect says the same words again, by `useStatus` or, for
 * the count, by `useSaid`.
 */

type Scenario = 'settle' | 'firm' | 'again' | 'held' | 'strict' | 'said-strict';
type Page = { scenario: Scenario };
const { scenario } = window as unknown as Page;

/** The parts that have spoken in their render already, so a later render says nothing more. */
const rendered = new Set<string>();

const Count = () => {
    const say = useStatus();
    if (scenario === 'held' && !rendered.has('count')) {
        rendered.add('count');
        // Said in the first render, before the provider's line is attached, and the second takes
        // the place of the first, as it would on the line.
        say('25 results.');
        say('26 results.');
    }
    useEffect(() => {
        if (scenario === 'held') return;
        say('26 results.', scenario === 'settle' || scenario === 'again' ? { settle: 750 } : {});
    }, [say]);
    return null;
};

/** The count said by `useSaid`, as a line worked out from a page's state. */
const SaidCount = () => {
    useSaid('26 results.');
    return null;
};

const Notice = () => {
    const say = useStatus();
    if (scenario === 'held' && !rendered.has('notice')) {
        rendered.add('notice');
        say('Now showing member prices.');
    }
    useEffect(() => {
        if (scenario === 'held') return;
        // Said twice within the moment, so only the second is put in.
        if (scenario === 'again') say('Now showing prices.');
        say('Now showing member prices.');
    }, [say]);
    return null;
};

const parts = (
    <StatusProvider>
        {scenario === 'said-strict' ? <SaidCount /> : <Count />}
        <Notice />
    </StatusProvider>
);

const root = document.querySelector('#root');
if (root)
    createRoot(root).render(
        scenario === 'strict' || scenario === 'said-strict' ? (
            <StrictMode>{parts}</StrictMode>
        ) : (
            parts
        )
    );
