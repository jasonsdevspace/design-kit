import { themeScriptHash } from 'design-kit-release/vite';
import { describe, expect, it } from 'vitest';

import { policyFor, SITE_ORIGIN } from './policy.js';

/*
 * The policy each page carries, as the deployed site gets it. Scripts are the theme script, by its
 * hash, and the files the build writes under the site's assets path, never the whole origin. The
 * only requests a page makes are its page view and the engagement events that follow it, sent to
 * Plausible's event address.
 */

const directive = (policy: string, name: string) =>
    policy
        .split('; ')
        .find((each) => each.startsWith(`${name} `))
        ?.split(' ')
        .slice(1);

describe("the site's policy", () => {
    it('is written for the origin GitHub Pages serves the site from', () => {
        expect(SITE_ORIGIN).toBe('https://design-kit.dev');
    });

    it('is these directives and no other', () => {
        expect(policyFor(SITE_ORIGIN).split('; ')).toEqual([
            "default-src 'none'",
            `script-src https://design-kit.dev/assets/ ${themeScriptHash}`,
            "style-src 'self'",
            "img-src 'self'",
            'connect-src https://plausible.io/api/event',
            "base-uri 'none'",
            "form-action 'none'",
        ]);
    });

    it("runs the theme script by its hash, and only the files under the site's assets path, never the whole origin", () => {
        expect(directive(policyFor(SITE_ORIGIN), 'script-src')).toEqual([
            'https://design-kit.dev/assets/',
            themeScriptHash,
        ]);
    });

    it('takes styles and images only from the origin, and nothing else by default', () => {
        const policy = policyFor(SITE_ORIGIN);
        expect(directive(policy, 'default-src')).toEqual(["'none'"]);
        expect(directive(policy, 'style-src')).toEqual(["'self'"]);
        expect(directive(policy, 'img-src')).toEqual(["'self'"]);
    });

    it("sends nothing anywhere but page views and their engagement events to Plausible's event address, wherever it is served from", () => {
        for (const origin of [SITE_ORIGIN, 'http://localhost:4180']) {
            expect(directive(policyFor(origin), 'connect-src')).toEqual([
                'https://plausible.io/api/event',
            ]);
        }
    });
});
