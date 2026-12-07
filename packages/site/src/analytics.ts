/**
 * Counts page views with Plausible, as the portfolio does, on the live address only, so the dev
 * server, the browser tests, the Lighthouse audit, a fork's or a preview's address and any other
 * build are never counted. No cookie is set and nothing is stored in the browser. A visitor whose
 * browser sends Global Privacy Control is not counted at all, and neither is a browser a test
 * drives.
 *
 * Each page counts one page view as it loads, as `tracker.ts` sends it, by the page's path. Links
 * out are not counted. The tracker and the code that cuts each address are part of the build,
 * served from the site's own origin, and are downloaded only once a visit is to be counted, so
 * this is all an uncounted visit runs. A tracker that cannot load or start, or a request a blocker
 * stops, leaves the page as it was.
 */

/** The site in Plausible, and the only host whose visits are counted. */
export const DOMAIN = 'design-kit.dev';

/**
 * Whether a visit is counted: on the live address, from a browser no test drives and that does not
 * send Global Privacy Control.
 */
export const counts = (where: Pick<Location, 'hostname'>, browser: object): boolean =>
    where.hostname === DOMAIN &&
    !('webdriver' in browser && browser.webdriver === true) &&
    !('globalPrivacyControl' in browser && browser.globalPrivacyControl === true);

/**
 * Starts counting where a visit counts, which counts the page it is on, and says whether it did.
 * The tracker is imported only then, so an uncounted visit downloads none of it.
 */
export const countVisit = async (
    where: Pick<Location, 'hostname'> = location,
    browser: object = navigator,
    load: () => Promise<{ readonly startTracker: () => void }> = () => import('./tracker.js')
): Promise<boolean> => {
    if (!counts(where, browser)) return false;
    try {
        (await load()).startTracker();
        return true;
    } catch {
        // A tracker that failed to load, or a browser without what it needs, counts nothing.
        return false;
    }
};
