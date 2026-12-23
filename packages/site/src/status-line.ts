import { attachStatus } from 'design-kit-release/controls';

/*
 * The page's one status line, out of sight, and what decides whether the page has it. The script
 * every page loads and the one the pages with live examples add both speak on it, so it is a module
 * of its own: neither script imports the other, and both speak through one attached line.
 */

/** Each state's code on the page, its blocks one panel each. */
export const codes = document.querySelectorAll<HTMLElement>('.site-code');

/** The landing page's install command, design-kit's with its own copy button at its end. */
export const command = document.querySelector<HTMLElement>('.site-install > .dk-command');

/**
 * The status line's roles: `log` as design-kit draws it from 0.9.9, and `status` before, so the
 * page finds its line over either.
 */
export const LINE = ':is([role="log"], [role="status"])';

/** The copy button and status line of design-kit, as the page draws them in a template. */
const copyParts = document.querySelector<HTMLTemplateElement>('template#site-copy')?.content;
export const buttonToCopy = copyParts?.querySelector<HTMLButtonElement>('.dk-copy');
const statusToCopy = copyParts?.querySelector<HTMLElement>(LINE);

/**
 * The status line, design-kit's `CopyStatus`, in the main content from the start on a page with
 * code, since a screen reader may not hear a line added at the moment it speaks.
 */
export const status =
    (codes.length === 0 && !command) || !statusToCopy
        ? undefined
        : document.importNode(statusToCopy, true);
if (status) (document.querySelector('main') ?? document.body).append(status);

/**
 * Says words on the status line through design-kit's own function for it, the line the copy buttons
 * speak on too, so they take turns by its rules and neither empties the other's words early.
 */
export const say = status ? attachStatus(status) : () => undefined;
