/*
 * The pieces out of sight, which a step between neighbors or a first or last piece passes over. The
 * source sheets name this list as `:--out-of-sight`, and `scripts/source-sheets.mjs` puts it in
 * place of the name as the build reads them. The list stays on one line, so a filled sheet keeps
 * its line numbers. It holds text hidden but read, a link hidden until focused while it has no
 * focus, a hidden element other than one hidden until found, which the browser still draws as a
 * box, an empty live callout, a picture for the theme the root does not name, a dialog, which the
 * browser draws out of the flow whether open or closed, unless an inert picture draws it in place,
 * and a popover, which it draws in the top layer when open and not at all when closed. The link's
 * entry asks for `:focus` on the link itself. Every element around what has focus answers to
 * `:focus-within`, so with that here WebKit tried each rule that reads the list again, over the
 * whole page, at every move of focus. A picture's entry names the theme on the root, since a list
 * cannot read the system's scheme, and still reads it on paper, where the dark theme prints the
 * light picture. A pair beside another piece out of sight is two in a row. The reference writes
 * each as a support limit that a pair inside an element of its own avoids. No entry of the package
 * exports this module, so a page never reaches it.
 */
export const OUT_OF_SIGHT =
    ".dk-visually-hidden, .dk-hidden-until-focus:not(:focus), [hidden]:not([hidden='until-found' i]), .dk-callout[data-empty], :root[data-theme='dark'] .dk-only-light, :root[data-theme='light'] .dk-only-dark, dialog:not(.dk-picture[inert] *), [popover]";
