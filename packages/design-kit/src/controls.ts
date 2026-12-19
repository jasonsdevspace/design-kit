/*
 * What design-kit's theme switch, copy button, stepper, toast, dialog, panel, a panel that opens
 * under its button, a pinned site header and its pages, a page's contents, table and status line
 * do, with moving focus after a change, on a view's arrival and once a part loses its focused
 * control, the arrow keys in a group of cells, a form's check and refusal, a busy button and
 * progress, for a page to attach to the markup the components draw or a page writes by hand. Each
 * attach function finds its control's parts by their classes, `attachPanel` its panel by the id its
 * button names, and `attachPopover` and `attachSitePages` theirs by the popover its button names.
 * The switch, the copy button and the stepper show their control, which the markup keeps hidden so
 * a visitor without script meets no control that does nothing, and return a function that takes it
 * down again, as the site header's, the site pages', the contents', the table's, the group's, the
 * busy button's, progress's and the panel under its button's do. `attachToast` returns instead the
 * function that shows a message in it, `attachDialog` the function that opens it, `attachPanel` the
 * functions that open or close its panel and take its button down, `attachStatus` the function that
 * says a message, `attachForm` the function that refuses its form, `moveFocus` and `focusOnArrival`
 * what call their request off, and `keepFocus` what takes its watch down. This module only gathers
 * the others and runs nothing, and nothing here writes a style attribute, so a page's policy can
 * refuse every style it did not serve. `attachSiteHeader` sets one property on the root through the
 * CSSOM, which such a policy allows. `pageWindow` attaches nothing and reads no page: it gives the
 * numbers a row of page numbers shows, for a page to write where it writes its HTML.
 *
 * Each piece's code is a module of its own, which this one gathers, so a page's bundler can send a
 * piece only to the pages that import it. The state two pieces share, the focus the kit hands back,
 * the page going out of sight and the checked forms, is held in one module, which adds its one
 * listener, for the page going out of sight, once a piece that reads it loads. The presses
 * `focusOnArrival` answers are held in a module of their own, whose listeners for keys, clicks and
 * submits start only once `focusOnArrival` or `useArrivalFocus` loads, so a press made before then
 * is not heard. Every part on a page reads one copy of each.
 */

export { type ArrivalOptions, focusOnArrival } from './arrival.js';
export { attachBusy, type BusyOptions } from './busy.js';
export { attachContents } from './contents.js';
export { attachCopyButton, type CopyOptions } from './copy.js';
export { attachDialog, type DialogOpener, type DialogOptions, type OpenDialog } from './dialog.js';
export { activeOf, type FocusTarget, type MoveFocusOptions } from './focus.js';
export {
    attachForm,
    type FailureWords,
    type FieldFailure,
    type FormOptions,
    type Refuse,
} from './form.js';
export { keepFocus, type KeptFocusOptions } from './kept.js';
export { type PageGap, pageWindow } from './page-window.js';
export { attachPanel, type PanelControl, type SetPanel } from './panel.js';
export { attachPopover } from './popover.js';
export { attachProgress, type ProgressOptions } from './progress.js';
export { moveFocus } from './request.js';
export { attachRoving, type RovingOptions, type RovingOrientation } from './roving.js';
export { attachSiteHeader } from './site-header.js';
export { attachSitePages } from './site-pages.js';
export { attachStatus, type Say, type SayOptions } from './status.js';
export { attachStepper, type StepperOptions, type StepperStep } from './stepper.js';
export { attachTable } from './table.js';
export type { AttachOptions } from './teardown.js';
export { attachThemeSwitch, chooseTheme } from './theme-switch.js';
export { attachToast, type ShowToast, type ToastAction } from './toast.js';
export type { Failure } from './words.js';
