import {
    attachDialog,
    attachPanel,
    attachPopover,
    attachStatus,
    attachStepper,
    attachToast,
} from 'design-kit-release/controls';

import { LIVE_PARTS } from './live-parts.js';
import { say } from './status-line.js';

/*
 * The live copies of design-kit's panels, the panel that opens under its button, the steppers, the
 * dialogs and the toast. Only the pages that show one load this script, after the one every page
 * loads, so no other page downloads the code of a control it never shows. A page's HTML names it, so
 * the browser asks for both at once and no example waits for one script to ask for the other.
 */

// Each panel a live button opens is design-kit's to open and close, its corner Close among them. A
// button naming no panel is passed over, since attachPanel refuses it and would stop the rest of
// this script.
for (const opener of document.querySelectorAll<HTMLButtonElement>(LIVE_PARTS.panel)) {
    if (opener.getAttribute('aria-controls')?.trim()) attachPanel(opener);
}

/*
 * The live copy of each panel that opens under its button, which design-kit closes as focus leaves
 * both. Clear turns the panel's choices off, as a page's own listener does, and the status line
 * says so, since the boxes it changes are not where focus is.
 */
for (const opener of document.querySelectorAll<HTMLButtonElement>(LIVE_PARTS.popover)) {
    attachPopover(opener);
    const panel = opener.popoverTargetElement;
    panel?.querySelector('.dk-dialog-actions > .dk-button-text')?.addEventListener('click', () => {
        for (const box of panel.querySelectorAll<HTMLInputElement>('input:checked'))
            box.checked = false;
        say('No colors chosen.');
    });
}

/*
 * The live copy of each stepper. As it attaches a stepper given a number past its limit, design-kit
 * shows the error with nothing said, describes the field by it and marks it invalid, so the live
 * copy shows the state it names, and it takes the error away once the number is right. A picture's
 * buttons are drawn by design-kit, and the picture of that state writes its error as the attach
 * leaves it.
 */
for (const stepper of document.querySelectorAll<HTMLElement>(LIVE_PARTS.stepper)) {
    attachStepper(stepper);
}

/*
 * The live copy of each dialog, and the pieces together's, opened by the button that names it,
 * which focus returns to when it closes. The previews draw the dialog in place, and are never
 * attached. The side panel's Clear puts its choices back, as the code beside it does, and says so
 * on the panel's own line, since the page's is behind the open panel and goes unheard.
 */
for (const dialog of document.querySelectorAll<HTMLDialogElement>(LIVE_PARTS.dialog)) {
    const open = attachDialog(dialog);
    const line = dialog.querySelector<HTMLElement>('[role="log"]');
    if (line) {
        const sayInside = attachStatus(line);
        dialog
            .querySelector('.dk-dialog-actions > [type="button"]')
            ?.addEventListener('click', () => {
                for (const choice of dialog.querySelectorAll('select')) choice.selectedIndex = 0;
                for (const box of dialog.querySelectorAll<HTMLInputElement>('input:checked'))
                    box.checked = false;
                sayInside('Filters cleared.');
            });
    }
    const opener = document.querySelector<HTMLButtonElement>(
        `main button[aria-controls="${CSS.escape(dialog.id)}"]`
    );
    if (!opener) continue;
    opener.addEventListener('click', open);
    // An opener that waits hidden until its dialog works is shown now that it does.
    opener.hidden = false;
}

/*
 * The toast's live copy: a button that shows a toast with Undo, and Undo shows one with no action,
 * so the one toast shows both kinds, the one that waits and the one that leaves on its own.
 */
const toastShow = document.querySelector<HTMLButtonElement>(LIVE_PARTS.toast);
const toast = toastShow?.closest('.site-copy')?.querySelector<HTMLElement>('.dk-toast');
if (toast && toastShow) {
    const show = attachToast(toast);
    // The copy and its button wait hidden until the toast can be shown.
    const copies = toastShow.closest<HTMLElement>('.site-state-copies');
    if (copies) copies.hidden = false;
    toastShow.hidden = false;
    toastShow.addEventListener('click', () => {
        show('Round 3 saved.', {
            label: 'Undo',
            onAction: () => show('Round 3 is back as it was.'),
        });
    });
}
