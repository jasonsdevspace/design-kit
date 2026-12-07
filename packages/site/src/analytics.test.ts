import { describe, expect, it, vi } from 'vitest';

import { counts, countVisit, DOMAIN } from './analytics.js';
import { SITE_ORIGIN } from './policy.js';

/*
 * Where a page view counts, and what happens to the page where the tracker cannot load. The
 * tracker is handed in, so nothing here loads it or reaches Plausible.
 */

const LIVE = { hostname: 'design-kit.dev' };

/** A browser a person uses, which no test drives and which sends no Global Privacy Control. */
const PERSON = { webdriver: false };

/** A tracker that records whether it was started. */
const tracker = () => {
    const startTracker = vi.fn();
    return { startTracker, load: vi.fn(() => Promise.resolve({ startTracker })) };
};

describe('where a visit counts', () => {
    it('counts under the Plausible site of the host the site is served from', () => {
        expect(DOMAIN).toBe('design-kit.dev');
        expect(new URL(SITE_ORIGIN).hostname).toBe(DOMAIN);
    });

    it('counts only on the live address', () => {
        expect(counts(LIVE, PERSON)).toBe(true);
        for (const hostname of [
            'localhost',
            '127.0.0.1',
            'jasonsdevspace.github.io',
            'someone.github.io',
            'www.design-kit.dev',
            'preview.design-kit.dev',
            'design-kit.dev.example.com',
            '',
        ]) {
            expect(counts({ hostname }, PERSON), hostname).toBe(false);
        }
    });

    it('counts nothing in a browser a test drives', () => {
        expect(counts(LIVE, { webdriver: true })).toBe(false);
    });

    it('counts nothing for a visitor whose browser sends Global Privacy Control', () => {
        expect(counts(LIVE, { webdriver: false, globalPrivacyControl: true })).toBe(false);
        expect(counts(LIVE, { webdriver: false, globalPrivacyControl: false })).toBe(true);
    });
});

describe('starting the count', () => {
    it('starts the tracker on the live address', async () => {
        const { startTracker, load } = tracker();
        expect(await countVisit(LIVE, PERSON, load)).toBe(true);
        expect(startTracker).toHaveBeenCalledOnce();
    });

    it('loads no tracker where a visit does not count', async () => {
        for (const [where, browser] of [
            [{ hostname: 'localhost' }, PERSON],
            [LIVE, { webdriver: true }],
            [LIVE, { webdriver: false, globalPrivacyControl: true }],
        ] as const) {
            const { startTracker, load } = tracker();
            expect(await countVisit(where, browser, load)).toBe(false);
            expect(load).not.toHaveBeenCalled();
            expect(startTracker).not.toHaveBeenCalled();
        }
    });

    it('leaves the page as it was when the tracker cannot load or start', async () => {
        const blocked = () => Promise.reject(new TypeError('Failed to fetch'));
        expect(await countVisit(LIVE, PERSON, blocked)).toBe(false);
        const startTracker = vi.fn(() => {
            throw new Error('plausible.init() can only be called once');
        });
        expect(await countVisit(LIVE, PERSON, () => Promise.resolve({ startTracker }))).toBe(false);
    });
});
