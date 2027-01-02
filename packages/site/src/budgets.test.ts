import { describe, expect, it } from 'vitest';

import {
    APP_PIECES_SCRIPT_BUDGET,
    BEHAVIOR_SCRIPT_BUDGET,
    budgetOf,
    downloadsLine,
    downloadsOf,
    gzipped,
    LIVE_SCRIPT_BUDGET,
    OWN_PALETTE_STYLE_BUDGET,
    ownStyles,
    pastBudget,
    SCRIPT_BUDGET,
    sheetSizes,
    STYLE_BUDGET,
    weighed,
} from './budgets.js';
import { livePages } from './live-pages.js';
import { SITE_ORIGIN } from './policy.js';
import { BASE, ROUTES } from './routes.js';

/*
 * The byte budgets the audit holds each page to: which files of a built page are counted, which
 * budget each page has, how the site's own styles are cut from design-kit's, and what a page past
 * one is told.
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
    it("is every page's, but for the script of the behavior page, the app pieces page and the pages with live examples, and the sheets of the own palette page", () => {
        const live = livePages();
        // Read from the pages, so a reader that found none would hold nothing here.
        expect(live.length).toBeGreaterThan(0);
        const scriptOf = (file: string) => {
            if (file === 'behavior/index.html') return BEHAVIOR_SCRIPT_BUDGET;
            if (file === 'app-pieces/index.html') return APP_PIECES_SCRIPT_BUDGET;
            return live.includes(file) ? LIVE_SCRIPT_BUDGET : SCRIPT_BUDGET;
        };
        for (const { file } of ROUTES) {
            expect(budgetOf(file), file).toEqual({
                script: scriptOf(file),
                style: file === 'own-palette/index.html' ? OWN_PALETTE_STYLE_BUDGET : STYLE_BUDGET,
            });
        }
        // The behavior page, the app pieces page and the pages with live examples load every
        // page's script and a second one, so none of their budgets is ever below every page's, and
        // rounding may put them in one step.
        expect(BEHAVIOR_SCRIPT_BUDGET).toBeGreaterThanOrEqual(SCRIPT_BUDGET);
        expect(APP_PIECES_SCRIPT_BUDGET).toBeGreaterThanOrEqual(SCRIPT_BUDGET);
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
            "the site's own sheets 5 bytes past 4.00 KB",
        ]);
        expect(pastBudget({ script: 3072, style: 5120 }, budget)).toEqual([
            'script 3.00 KB past 2.00 KB',
            "the site's own sheets 5.00 KB past 4.00 KB",
        ]);
    });

    it('takes a page whose downloads cannot be read for a miss that says why, not an error', () => {
        const budget = { script: 2048, style: 4096 };
        expect(
            weighed(() => {
                throw new Error('/kit.css is not among the built assets');
            }, budget)
        ).toEqual({ missed: ['downloads not measured, /kit.css is not among the built assets'] });
        const sizes = { script: 3072, style: 4096, sheets: 20480 };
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

    it('fails a page whose own styles go past their budget while its whole sheets stay inside the old one', () => {
        // The whole sheets under the 22.25 KiB that held them before, and the site's own over 3.25.
        const sizes = { script: 11 * 1024, style: 3400, sheets: 22 * 1024 };
        expect(weighed(() => sizes, budgetOf('index.html')).missed).toEqual([
            "the site's own sheets 3.32 KB past 3.25 KB",
        ]);
    });
});

/** Stand-ins for design-kit's three sheets as the site's build writes them, and the site's rules. */
const TOKENS = ':root{--dk-space:1rem}';
const BASE_SHEET = '@layer dk.base{body{margin:0}}';
const COMPONENTS = '@layer dk.components{.dk-button{padding:var(--dk-space)}}';
const KIT = TOKENS + BASE_SHEET + COMPONENTS;
const BEFORE = '@layer copy-defaults{.site-copy{color:red}}';
const AFTER = '.site-mark{inline-size:2rem}.site-state-pictured{outline:1px dashed}';

describe("a page's own styles", () => {
    it("are its shared sheet with design-kit's text cut out, the parts on either side joined", () => {
        expect(ownStyles([BEFORE + KIT + AFTER], KIT)).toEqual([BEFORE + AFTER]);
    });

    it('count a second sheet of the page whole, beside the shared sheet’s own part', () => {
        const palette = '.site-own{--dk-accent:teal}';
        expect(ownStyles([BEFORE + KIT + AFTER, palette], KIT)).toEqual([BEFORE + AFTER, palette]);
        expect(sheetSizes([BEFORE + KIT + AFTER, palette], KIT)).toEqual({
            sheets: gzipped(BEFORE + KIT + AFTER) + gzipped(palette),
            style: gzipped(BEFORE + AFTER) + gzipped(palette),
        });
    });

    it("weigh the same whatever design-kit's part weighs, so the page passes with no budget changed", () => {
        const piece = '@layer dk.components{.dk-meter{block-size:.5rem;border-radius:1rem}}';
        const before = sheetSizes([BEFORE + KIT + AFTER], KIT);
        const after = sheetSizes([BEFORE + KIT + piece + AFTER], KIT + piece);
        expect(after.sheets).toBeGreaterThan(before.sheets);
        expect(after.style).toBe(before.style);
        const budget = budgetOf('index.html');
        expect(weighed(() => ({ script: 1024, ...after }), budget).missed).toEqual([]);
    });

    it("are refused with what was observed and its causes where design-kit's text is not found whole exactly once", () => {
        const refusal = (found: number) =>
            `design-kit's three sheets, built alone, were found ${String(found)} times in the ` +
            'sheets the page links, not whole exactly once. The causes that lead here: site.css ' +
            "importing only some of them, a rule of the site's in one of design-kit's dk layers, " +
            "which Lightning CSS merges into design-kit's block, design-kit's sheets imported by " +
            "two of the page's sheets, a target or CSS options that differ between the two " +
            'builds, or a minifier that joins the sheets differently in the two builds';
        for (const [why, sheets, found] of [
            ['missing', [BEFORE + AFTER], 0],
            ['with one of its sheets left out', [BEFORE + TOKENS + COMPONENTS + AFTER], 0],
            [
                "with design-kit's sheets in another order than the build writes them",
                [BEFORE + BASE_SHEET + TOKENS + COMPONENTS + AFTER],
                0,
            ],
            [
                'with a rule of the site’s merged into it',
                [BEFORE + KIT.replace('margin:0', 'margin:0;padding:0') + AFTER],
                0,
            ],
            ['in two sheets', [BEFORE + KIT + AFTER, KIT], 2],
            ['twice in one sheet', [BEFORE + KIT + AFTER + KIT], 2],
        ] as const) {
            expect(() => ownStyles(sheets, KIT), why).toThrow(refusal(found));
        }
        expect(() => ownStyles([BEFORE + AFTER], ''), 'nothing to look for').toThrow(refusal(0));
    });

    it('of a page that links no sheet are a miss that names it, not a refusal', () => {
        expect(
            weighed(() => ({ script: 1024, ...sheetSizes([], KIT) }), budgetOf('index.html')).missed
        ).toEqual(['no sheets found to measure']);
    });

    it('that cannot be cut make a miss that says why, with the audit carrying on', () => {
        const { missed, sizes } = weighed(
            () => ({ script: 1024, ...sheetSizes([BEFORE + AFTER], KIT) }),
            budgetOf('index.html')
        );
        expect(sizes).toBeUndefined();
        expect(missed).toHaveLength(1);
        expect(missed[0]).toMatch(
            /^downloads not measured, design-kit's three sheets, built alone, were found 0 times/
        );
    });
});

describe("a page's own styles, wherever its sheets link", () => {
    it("cut design-kit's text from the sheet that holds it alone, whichever place that sheet links in", () => {
        // Longer than the text before design-kit's, so a cut made at the wrong sheet shows.
        const palette = '@layer dk;@layer page{:root{--dk-accent:teal;--dk-column:64rem}}';
        for (const sheets of [
            [BEFORE + KIT + AFTER, palette],
            [palette, BEFORE + KIT + AFTER],
        ]) {
            expect(ownStyles(sheets, KIT)).toEqual(
                sheets.map((text) => (text === palette ? palette : BEFORE + AFTER))
            );
        }
    });
});

describe("a page's line in the audit's log", () => {
    it("says the script with its budget, the whole sheets, and the site's own with its budget", () => {
        const budget = budgetOf('tokens/index.html');
        const sizes = { script: 12175, style: 3195, sheets: 22619 };
        expect(
            downloadsLine(
                '/tokens/',
                budget,
                weighed(() => sizes, budget)
            )
        ).toBe(
            "/tokens/ downloads: script 11.89 KB of 12.25 KB, sheets 22.09 KB, the site's own 3.12 KB of 3.25 KB"
        );
    });

    it('says what stopped a page being measured in place of its sizes', () => {
        expect(
            downloadsLine('/tokens/', budgetOf('tokens/index.html'), {
                missed: ['downloads not measured, /kit.css is not among the built assets'],
            })
        ).toBe(
            '/tokens/ downloads: downloads not measured, /kit.css is not among the built assets'
        );
    });
});
