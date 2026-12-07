import { createRoot } from 'react-dom/client';

import { useArrivalFocus } from '../src/arrival-hook.js';

/*
 * The lazy view arrival-presses.spec.tsx loads after a press, drawn by React, whose heading asks
 * for focus on arrival through `useArrivalFocus`. The spec serves the kit's own modules beside it,
 * so it shares the presses the page's first chunk started.
 */

const Round = () => {
    const heading = useArrivalFocus<HTMLHeadingElement>(2);
    return <h2 ref={heading}>Round 2</h2>;
};

export const show = (): void => {
    const view = document.querySelector('#view');
    if (view) createRoot(view).render(<Round />);
};
