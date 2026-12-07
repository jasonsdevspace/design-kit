import { themeScriptHash } from 'design-kit-release/vite';

import { BASE } from './routes.js';

/**
 * The address Plausible takes page views and the engagement events that follow them at, the only
 * one a page sends anything to.
 */
export const PLAUSIBLE_EVENTS = 'https://plausible.io/api/event';

/** The origin GitHub Pages serves the site from, a domain of its own. */
export const SITE_ORIGIN = 'https://design-kit.dev';

/**
 * The site's Content Security Policy for the origin it is served from, written into each page,
 * since GitHub Pages sends no header of its own. Styles come only from the origin, as the kit
 * promises a demo they can. Scripts are the theme script, inline in the head and named by its hash,
 * and the files the build writes under the site's assets path, never the whole origin, so a script
 * file put anywhere else on the origin cannot run here. Any other inline script, style attribute or
 * injected sheet is refused. The only requests a page's script may make are its page view and the
 * engagement events that follow it, sent to Plausible's event address, and the tracker that sends
 * them is one of the build's own files, so scripts come from nowhere new. A build the tests or the audit serve locally is written for that
 * origin instead.
 */
export const policyFor = (origin: string) =>
    [
        "default-src 'none'",
        `script-src ${origin}${BASE}assets/ ${themeScriptHash}`,
        "style-src 'self'",
        "img-src 'self'",
        `connect-src ${PLAUSIBLE_EVENTS}`,
        "base-uri 'none'",
        "form-action 'none'",
    ].join('; ');
