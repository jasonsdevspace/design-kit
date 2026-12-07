import { init, type PlausibleRequestPayload } from '@plausible-analytics/tracker';

import { DOMAIN } from './analytics.js';

/**
 * The tracker as the site starts it, which `analytics.ts` imports only where a visit counts. Each
 * page view is sent with the page's path, without its fragment and without any query but the tags
 * a shared link carries. The page before it is sent by its path the same way, and an address that
 * cannot be read is not sent. Plausible also notes how long the page was read and how far it was
 * scrolled, sent with the same path. Links out, downloads and forms are not counted.
 */

/** An address as a URL, or nothing when it is no address at all. */
const parsed = (address: string): URL | undefined => {
    try {
        return new URL(address);
    } catch {
        return undefined;
    }
};

/**
 * An address without its query or fragment. A web address keeps its origin and path. Another
 * kind, such as the address an app on a phone gives as its referrer, is cut at its query the same
 * way, and text that is no address at all is not sent.
 */
const pathOnly = (address: string): string | null => {
    const url = parsed(address);
    if (!url) return null;
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        return address.replace(/[?#].*$/s, '');
    }
    return `${url.origin}${url.pathname}`;
};

/**
 * The query keys a shared link is tagged with, which say where the link was shared and nothing
 * about the visitor, so a page's address keeps them.
 */
const SOURCE_KEYS = [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_content',
    'utm_term',
    'ref',
    'source',
];

/** A page's address without its fragment or any query but the tags a shared link carries. */
const pageOnly = (address: string): string | null => {
    const url = parsed(address);
    const page = pathOnly(address);
    if (!url || page === null) return null;
    const kept = new URLSearchParams();
    for (const key of SOURCE_KEYS) {
        const value = url.searchParams.get(key);
        if (value !== null) kept.set(key, value);
    }
    const query = kept.toString();
    return query === '' ? page : `${page}?${query}`;
};

/**
 * What is sent for a page view, with the page and the page before it each cut back to its path,
 * or nothing when the page's own address cannot be read. It never throws, since the tracker calls
 * it from its own listeners.
 */
export const withoutQueries = (
    payload: PlausibleRequestPayload
): PlausibleRequestPayload | null => {
    const page = pageOnly(payload.u);
    if (page === null) return null;
    return { ...payload, u: page, r: payload.r ? pathOnly(payload.r) : null };
};

/** Starts the tracker, which counts the page it is on as one page view. */
export const startTracker = (): void => {
    init({
        domain: DOMAIN,
        transformRequest: withoutQueries,
        autoCapturePageviews: true,
        outboundLinks: false,
        fileDownloads: false,
        formSubmissions: false,
        // The tracker would otherwise set window.plausible and warn in the console.
        bindToWindow: false,
        logging: false,
    });
};
