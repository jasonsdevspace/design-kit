/**
 * The `localStorage` key a site saves its visitor's theme under, as the theme switch does. A page
 * reads only a theme saved at its own origin.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#the-theme-contract
 */
export const THEME_KEY = 'theme';

/*
 * The two themes as plain strings, which the theme script writes in quotes as they are, so its text
 * calls nothing as the module loads and a bundler drops it from a page that imports only the names.
 */
const LIGHT = 'light';
const DARK = 'dark';

/**
 * The two themes the theme script sets on the root as `data-theme`. A theme switch also saves
 * `system`, which the script treats as nothing saved.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#the-theme-contract
 */
export const THEMES = [LIGHT, DARK] as const;

/**
 * A theme a page is drawn in, `light` or `dark`.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#the-theme-contract
 */
export type Theme = (typeof THEMES)[number];

/**
 * What a visitor can choose on a theme switch: `system`, which follows the system's scheme, and the
 * two themes.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#the-theme-contract
 */
export const THEME_CHOICES = ['system', ...THEMES] as const;

/**
 * A choice on a theme switch: `system`, `light` or `dark`.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#the-theme-contract
 */
export type ThemeChoice = (typeof THEME_CHOICES)[number];

/*
 * The browser is read with care, since the script runs first in whatever browser opens the page.
 * Where it cannot report the system's scheme, with no matchMedia, one that throws, or a result
 * whose matches throws, the script reads it as light. It listens for another tab's choice before
 * anything else, and for a change of scheme only where the browser offers addEventListener for it,
 * so an older browser still hears the other tab. It is written with var and a named catch, so an
 * older engine still parses it. A page restored from the back and forward cache hears no storage
 * event, so the theme is set again then.
 *
 * The theme colors are pointed at the ground of the theme by a mutation observer set before the
 * first theme is, whose callback runs before the paint, so nothing is painted twice. A root theme
 * that is neither light nor dark leaves them alone.
 */

/**
 * The script, as a string, that draws the visitor's saved theme, or the system's where none is
 * saved, before the page paints. Write it in an inline `<script>` in the head, after any
 * `<meta name="theme-color">`, since it reads those as it runs. It sets `data-theme` on the root,
 * and sets it again when the system's scheme changes or another tab saves a choice. With Vite,
 * `themeScriptPlugin` writes it for you.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#the-theme-contract
 */
export const themeScript = `(function () {
    var root = document.documentElement;
    var metas = [];
    var lightGround = null;
    var darkGround = null;
    try {
        var found = document.querySelectorAll('meta[name="theme-color"][media]');
        for (var i = 0; i < found.length; i += 1) {
            var query = (found[i].getAttribute('media') || '').replace(/\\s/g, '');
            var content = found[i].getAttribute('content');
            if (!content) continue;
            if (query === '(prefers-color-scheme:light)') lightGround = content;
            else if (query === '(prefers-color-scheme:dark)') darkGround = content;
            else continue;
            metas.push(found[i]);
        }
    } catch (error) {
        metas = [];
    }
    var paint = function () {
        if (!lightGround || !darkGround) return;
        var theme = root.getAttribute('data-theme');
        var ground = theme === "${LIGHT}" ? lightGround : theme === "${DARK}" ? darkGround : null;
        if (!ground) return;
        for (var j = 0; j < metas.length; j += 1) metas[j].setAttribute('content', ground);
    };
    var media = null;
    try {
        media = window.matchMedia('(prefers-color-scheme: dark)');
    } catch (error) {
        media = null;
    }
    var saved = function () {
        try {
            var value = localStorage.getItem("${THEME_KEY}");
            return value === "${LIGHT}" || value === "${DARK}" ? value : null;
        } catch (error) {
            return null;
        }
    };
    var dark = function () {
        try {
            return Boolean(media && media.matches);
        } catch (error) {
            return false;
        }
    };
    if (typeof MutationObserver === 'function') {
        new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    }
    var apply = function () {
        root.setAttribute('data-theme', saved() || (dark() ? "${DARK}" : "${LIGHT}"));
    };
    apply();
    window.addEventListener('storage', function (event) {
        if (event.key === null || event.key === "${THEME_KEY}") apply();
    });
    window.addEventListener('pageshow', function (event) {
        if (event.persisted) apply();
    });
    if (media && typeof media.addEventListener === 'function') {
        media.addEventListener('change', apply);
    }
})();
`;
