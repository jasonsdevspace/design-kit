/** The copies of the states a reader can change, which the previews beside them are not. */
const LIVE = 'main .site-copy:not([inert])';

/**
 * What `live-script.ts` attaches, each by the selector it finds it with. The browser tests read
 * these too, to hold that a page loads the script exactly where it shows one of them.
 */
export const LIVE_PARTS = {
    // A theme switch's button is the switch's own to open.
    panel: `${LIVE} button[aria-expanded][aria-controls]:not(.dk-theme-switch-button)`,
    popover: `${LIVE} button[popovertarget]:not([popovertargetaction])`,
    stepper: `${LIVE} .dk-stepper`,
    dialog: `${LIVE} .dk-dialog, main .site-together .dk-dialog`,
    toast: 'main .site-toast-show',
} as const;
