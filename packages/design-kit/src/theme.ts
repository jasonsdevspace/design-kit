/**
 * The storage key the portfolio saves a visitor's theme under. A page on the same origin that
 * reads it draws the theme the visitor chose on the portfolio.
 */
export const THEME_KEY = 'theme';

/*
 * The two themes as plain strings, which the theme script writes in quotes as they are, so its text
 * calls nothing as the module loads and a bundler drops it from a page that imports only the names.
 */
const LIGHT = 'light';
const DARK = 'dark';

/**
 * The two themes the script sets on the root as data-theme, each with a rule in the tokens. The
 * portfolio also saves `system`, which the script treats as nothing saved.
 */
export const THEMES = [LIGHT, DARK] as const;

export type Theme = (typeof THEMES)[number];

/**
 * What a visitor chooses on a theme switch: System, which follows the system's scheme and saves as
 * `system`, and the two themes. The theme script treats `system` as nothing saved.
 */
export const THEME_CHOICES = ['system', ...THEMES] as const;

export type ThemeChoice = (typeof THEME_CHOICES)[number];

/**
 * The script a page runs inline in its head, before anything paints, so it never flashes the other
 * theme. It sets the theme the portfolio saved, or the system's when nothing usable is saved or the
 * browser refuses the page its storage, and sets it again whenever the system's changes, when the
 * portfolio saves a choice in another tab, and when the browser restores the page from its back and
 * forward cache, where a page hears no storage event. Where the browser cannot report the system's
 * scheme, with no matchMedia, one that throws, or a result whose matches throws, the script reads
 * it as light, as the portfolio's own script does. It listens for another tab's choice before
 * anything else, and for a change of scheme only where the browser offers addEventListener for it,
 * so an older browser still hears the other tab. Where the page names a theme color for each
 * scheme, two `meta[name="theme-color"]` whose media queries are exactly `(prefers-color-scheme:
 * light)` and `dark`, before the script, it points both at the ground of the theme it draws, on the
 * first paint and on every change of the root's theme, the switch's included. It watches the root's
 * attribute with a mutation observer set before the first theme is set, whose callback runs before
 * the paint, so the browser's bar follows the theme rather than the system alone, and nothing is
 * painted twice. A theme color with any other query is left alone, as are both when either is
 * missing or without content, and so is a root theme that is neither light nor dark. It is written
 * with var and a named catch, so an older engine still parses it.
 *
 * It does one thing that is not about the theme, as record 57 has it, since it is the one script
 * the reference has every page load. Chrome starts Tab from what has focus rather than from the
 * last press, and a press on plain text gives focus to a main content with a tabindex of -1, so Tab
 * would go back to its first control. The script takes that tabindex off as a press of the main
 * button that the page has not canceled begins, and puts it back at the release or in the next
 * task, whichever comes first, unless the page has set one by then. Where an element around the
 * main content has a tabindex, that element would take the focus and Tab would go further back, so
 * nothing is taken off. A press inside a shadow root is read by its host, so a widget's own main
 * content keeps its tabindex. Safari gives a pressed button no focus and that main content takes
 * it, which is how `moveFocus` and `focusOnArrival` know to look in the widget for an id.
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
    window.addEventListener('mousedown', function (event) {
        var at = event.target;
        var main = at.closest && at.closest('main[tabindex="-1"]');
        if (!main || event.button || event.defaultPrevented) return;
        if (main.parentElement.closest('[tabindex]')) return;
        var back = function () {
            clearTimeout(timer);
            window.removeEventListener('mouseup', back, true);
            if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
        };
        var timer = setTimeout(back);
        window.addEventListener('mouseup', back, true);
        main.removeAttribute('tabindex');
    });
})();
`;
