import { describe, expect, it } from 'vitest';

import {
    BEHAVIOR_SCRIPT_BUDGET,
    budgetOf,
    downloadsOf,
    LIVE_SCRIPT_BUDGET,
    OWN_PALETTE_STYLE_BUDGET,
    pastBudget,
    SCRIPT_BUDGET,
    STYLE_BUDGET,
    weighed,
} from './budgets.js';
import { livePages } from './live-pages.js';
import { SITE_ORIGIN } from './policy.js';
import { BASE, ROUTES } from './routes.js';

/*
 * The byte budgets the audit holds each page to: which files of a built page are counted, which
 * budget each page has, and what a page past one is told.
 */

/** A built page's head, as Vite writes it for a page with a script of its own. */
const HEAD = `
    <script>document.documentElement.dataset.theme = 'dark';</script>
    <script type="module" crossorigin src="/assets/behavior/index.html-abc.js"></script>
    <link rel="modulepreload" crossorigin href="/assets/script-def.js">
    <link rel="stylesheet" crossorigin href="/assets/script-ghi.css">
    <link rel="stylesheet" crossorigin href="/assets/index-jkl.css">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />`;

describe("a page's downloads", () => {
    it('are the scripts it loads or preloads and the sheets it links, from the assets folder down', () => {
        expect(downloadsOf(HEAD, BASE, SITE_ORIGIN)).toEqual({
            scripts: ['assets/behavior/index.html-abc.js', 'assets/script-def.js'],
            styles: ['assets/script-ghi.css', 'assets/index-jkl.css'],
        });
    });

    it('count a file named twice once', () => {
        const twice = '<link rel="modulepreload" href="/assets/script-def.js">';
        expect(downloadsOf(HEAD + twice, BASE, SITE_ORIGIN).scripts).toHaveLength(2);
    });

    it('are found whatever the order of a tag’s attributes and however each is quoted', () => {
        const head = `
            <script src='/assets/one.js' type="module"></script>
            <link href="/assets/two.js" crossorigin rel="modulepreload">
            <LINK href=/assets/three.css rel=stylesheet>
            <link crossorigin href='/assets/four.css' rel='stylesheet'>`;
        expect(downloadsOf(head, BASE, SITE_ORIGIN)).toEqual({
            scripts: ['assets/one.js', 'assets/two.js'],
            styles: ['assets/three.css', 'assets/four.css'],
        });
    });

    it('refuse a script or a sheet from outside the build by name', () => {
        for (const [tag, address] of [
            ['<script type="module" src="/elsewhere/script.js"></script>', '/elsewhere/script.js'],
            ['<link rel="stylesheet" href="/kit.css">', '/kit.css'],
            // Another folder and another origin, each with an assets folder of its own.
            [
                '<script type="module" src="/shelflens/assets/app.js"></script>',
                '/shelflens/assets/app.js',
            ],
            [
                '<link rel="stylesheet" href="https://example.com/assets/kit.css">',
                'https://example.com/assets/kit.css',
            ],
        ] as const) {
            expect(() => downloadsOf(tag, BASE, SITE_ORIGIN), address).toThrow(
                `${address} is not among the built assets`
            );
        }
    });

    it('refuse a page that names a built script or sheet it does not count', () => {
        const imported = '<link rel="preload" as="script" href="/assets/late.js">';
        expect(() => downloadsOf(HEAD + imported, BASE, SITE_ORIGIN)).toThrow(
            '/assets/late.js is named in the page and not counted'
        );
        const sheet = '<style>@import "/assets/more.css";</style>';
        expect(() => downloadsOf(HEAD + sheet, BASE, SITE_ORIGIN)).toThrow(
            '/assets/more.css is named in the page and not counted'
        );
        const absolute = `<a href="${SITE_ORIGIN}/assets/late.js">The script</a>`;
        expect(() => downloadsOf(HEAD + absolute, BASE, SITE_ORIGIN)).toThrow(
            '/assets/late.js is named in the page and not counted'
        );
    });

    it('leave alone an address the page names on another origin or under another folder, whatever assets folder it holds', () => {
        const named = `
            <p>Not the site's own: https://example.com/assets/kit.css and /shelflens/assets/app.js</p>`;
        expect(downloadsOf(HEAD + named, BASE, SITE_ORIGIN)).toEqual(
            downloadsOf(HEAD, BASE, SITE_ORIGIN)
        );
    });
});

describe("a page's budget", () => {
    it("is every page's, but for the script of the behavior page and the pages with live examples, and the sheets of the own palette page", () => {
        const live = livePages();
        // Read from the pages, so a reader that found none would hold nothing here.
        expect(live.length).toBeGreaterThan(0);
        const scriptOf = (file: string) => {
            if (file === 'behavior/index.html') return BEHAVIOR_SCRIPT_BUDGET;
            return live.includes(file) ? LIVE_SCRIPT_BUDGET : SCRIPT_BUDGET;
        };
        for (const { file } of ROUTES) {
            expect(budgetOf(file), file).toEqual({
                script: scriptOf(file),
                style: file === 'own-palette/index.html' ? OWN_PALETTE_STYLE_BUDGET : STYLE_BUDGET,
            });
        }
        // The behavior page and the pages with live examples load every page's script and a second
        // one, so neither budget is ever below every page's, and rounding may put them in one step.
        expect(BEHAVIOR_SCRIPT_BUDGET).toBeGreaterThanOrEqual(SCRIPT_BUDGET);
        expect(LIVE_SCRIPT_BUDGET).toBeGreaterThanOrEqual(SCRIPT_BUDGET);
        expect(budgetOf('own-palette/index.html').style).toBe(OWN_PALETTE_STYLE_BUDGET);
        // The own palette page loads every page's sheets and one more, so its budget is never
        // below every page's, and the rule's rounding may put both in one step.
        expect(OWN_PALETTE_STYLE_BUDGET).toBeGreaterThanOrEqual(STYLE_BUDGET);
    });

    it('passes a page at it, and names each kind past it with both sizes', () => {
        const budget = { script: 2048, style: 4096 };
        expect(pastBudget(budget, budget)).toEqual([]);
        // A size that rounds to its budget is said in the bytes it is over.
        expect(pastBudget({ script: 2049, style: 4096 }, budget)).toEqual([
            'script 1 byte past 2.00 KB',
        ]);
        expect(pastBudget({ script: 2048, style: 4101 }, budget)).toEqual([
            'sheets 5 bytes past 4.00 KB',
        ]);
        expect(pastBudget({ script: 3072, style: 5120 }, budget)).toEqual([
            'script 3.00 KB past 2.00 KB',
            'sheets 5.00 KB past 4.00 KB',
        ]);
    });

    it('takes a page whose downloads cannot be read for a miss that says why, not an error', () => {
        const budget = { script: 2048, style: 4096 };
        expect(
            weighed(() => {
                throw new Error('/kit.css is not among the built assets');
            }, budget)
        ).toEqual({ missed: ['downloads not measured, /kit.css is not among the built assets'] });
        const sizes = { script: 3072, style: 4096 };
        expect(weighed(() => sizes, budget)).toEqual({
            sizes,
            missed: ['script 3.00 KB past 2.00 KB'],
        });
    });

    it('fails a page with no script or no sheet found, which would otherwise pass unmeasured', () => {
        expect(pastBudget({ script: 0, style: 0 }, { script: 2048, style: 4096 })).toEqual([
            'no script found to measure',
            'no sheets found to measure',
        ]);
    });
});
