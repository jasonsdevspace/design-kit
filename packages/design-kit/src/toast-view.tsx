import { type Ref } from 'react';

import { spaced } from './react-parts.js';

/*
 * The toast's markup, a message line with an action and a Close, apart from the other pieces so a
 * page that shows no toast sends none of it.
 */

/**
 * The props of `Toast`.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#toast
 */
export type ToastProps = {
    /** A page's class, after design-kit's. */
    readonly className?: string | undefined;
    /** The toast drawn, for a page that hands it to its attach function. */
    readonly ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * The markup of a toast, a short message over the page with one action or none. It draws nothing
 * until `attachToast` from `@jasonsdevspace/design-kit/controls` shows a message in it, which an
 * effect calls with its `ref`. Draw one for a page, from the start, since its status line may go
 * unheard if it is added as it speaks.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#toast
 */
export const Toast = ({ className, ref }: ToastProps = {}) => (
    <div ref={ref} className={spaced('dk-toast', className)}>
        <p className="dk-toast-message" aria-hidden="true" />
        <div className="dk-visually-hidden dk-toast-status" role="log" aria-relevant="additions" />
        <div className="dk-toast-buttons">
            {/* A tabindex of their own lets Safari focus them on a press, so focus can go back. */}
            <button
                type="button"
                tabIndex={0}
                className="dk-button dk-button-text dk-toast-action"
                hidden
            />
            <button
                type="button"
                tabIndex={0}
                className="dk-button dk-button-text dk-button-quiet dk-toast-close"
                hidden
            >
                <span aria-hidden="true">×</span>
                <span className="dk-visually-hidden">Close</span>
            </button>
        </div>
    </div>
);
