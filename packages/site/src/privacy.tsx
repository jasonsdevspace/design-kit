import * as kit from 'design-kit-release/react';

import { SOURCE } from './routes.js';

/** Plausible's own page on what it receives with each request and what it keeps of it. */
const PLAUSIBLE_POLICY = 'https://plausible.io/data-policy';

/** GitHub's page on Pages, whose data collection note says it logs the address of each visit. */
const GITHUB_PAGES_DATA =
    'https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection';

/** GitHub's privacy statement, under which GitHub handles that log. */
const GITHUB_PRIVACY =
    'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement';

/**
 * The month what the privacy page says took effect, written as a date and in words. It moves only
 * when what the page says changes, never for a fix to its wording.
 */
const PRIVACY_IN_EFFECT = { date: '2026-12', words: 'December 2026' };

/** The privacy page's history on main, which holds every change to what the page says. */
const HISTORY = `${SOURCE}/commits/main/packages/site/src/privacy.tsx`;

/** The privacy page's lead, under its title. */
export const PRIVACY_LEAD =
    'What the site counts when you visit, and how your browser can turn it off.';

/**
 * What the site counts of a visit, what it and the services it uses keep, and how a browser turns
 * the count off, in full. It opens with the short answer, then says what Plausible is sent with
 * each page, as `tracker.ts` cuts it, what Plausible works out and does not keep, the theme the
 * switch saves in the browser, and the log GitHub Pages keeps of each visit. A browser that sends
 * Global Privacy Control is never counted, in the footer's words.
 */
export const PrivacyPolicy = () => (
    <>
        <kit.Callout tone="info">
            The site counts visits without keeping anything that says who you are. It sets no
            cookie, and it never counts a browser that sends Global Privacy Control.
        </kit.Callout>
        <section>
            <h2 id="counted">What is counted</h2>
            <p>
                Each page you open is counted by{' '}
                <a href={PLAUSIBLE_POLICY}>Plausible, a privacy-focused analytics service</a>, and
                each count sends it these details.
            </p>
            <dl className="dk-terms">
                <div>
                    <dt>The page you read</dt>
                    <dd>
                        Its address on this site, without anything after a question mark, except the
                        tags a shared link can carry to say where it was shared: the utm tags, such
                        as utm_source, and ref and source.
                    </dd>
                </div>
                <div>
                    <dt>Where you came from</dt>
                    <dd>
                        The address of the page you came from, without anything after a question
                        mark in it.
                    </dd>
                </div>
                <div>
                    <dt>How you read</dt>
                    <dd>How long you stayed on the page and how far you scrolled.</dd>
                </div>
            </dl>
            <p>Links you follow out of the site, downloads and forms are not counted.</p>
        </section>
        <section>
            <h2 id="not-kept">What is not kept</h2>
            <p>
                Each request to Plausible carries your IP address and the line your browser sends to
                name itself and your system, as every request on the web does. Plausible works out
                your country, region and city, your browser, your system and your kind of device
                from them, and keeps neither the address nor the line. To tell one visit from
                another on the same day, it keeps a scrambled code made from them and a secret that
                it replaces and deletes every 24 hours, so one day&rsquo;s codes do not match the
                next day&rsquo;s.
            </p>
            <p>
                The choice you make under Theme at the top of the page, System, Light or Dark, is
                saved in your browser&rsquo;s local storage for design-kit.dev, so every page shows
                it. It is never sent anywhere, and clearing the site&rsquo;s data in your browser
                removes it.
            </p>
            <p>
                GitHub Pages serves the site, and GitHub logs the IP address of each visit for
                security, as <a href={GITHUB_PAGES_DATA}>GitHub&rsquo;s Pages documentation</a>{' '}
                says. GitHub handles that log under{' '}
                <a href={GITHUB_PRIVACY}>GitHub&rsquo;s privacy statement</a>.
            </p>
            <p>
                The site itself keeps nothing that says who you are, so there is nothing about you
                here to look up or delete.
            </p>
        </section>
        <section>
            <h2 id="turn-off">How to turn it off</h2>
            <p>
                Global Privacy Control is a setting in some browsers that asks sites not to track
                you. The site never counts a browser that sends Global Privacy Control, and a
                browser that sends it never downloads the code that counts. A blocker that stops the
                request to Plausible turns counting off too, and every page still works.
            </p>
        </section>
        <section>
            <h2 id="questions">Questions</h2>
            <p>
                <a href={`${SOURCE}/issues`}>Open an issue on GitHub</a> to ask about any of this.
            </p>
            <p>
                In effect since{' '}
                <time dateTime={PRIVACY_IN_EFFECT.date}>{PRIVACY_IN_EFFECT.words}</time>. Every
                change to this page is listed in{' '}
                <a href={HISTORY}>the repository&rsquo;s history</a>.
            </p>
        </section>
    </>
);
