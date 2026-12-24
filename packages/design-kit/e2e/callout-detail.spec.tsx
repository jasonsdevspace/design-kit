import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { Button, Callout } from '../src/react.js';
import { bundle } from './bundle.js';
import type { Drawing, Lab } from './callout-detail-page.js';
import { servePage } from './page.js';
import { doubled } from './text-size.js';

/*
 * A live callout's detail, a disclosure holding what a store returned, drawn under the message and
 * outside its live region. Opening the disclosure changes nothing inside the region, for a status
 * and an alert. At 320 pixels it opens downward inside the callout, at one and two times text and
 * right to left, its code scrolls inside itself and the page scrolls nothing sideways, and a
 * paragraph before it stands no further from it than the message's own step. A live callout with no
 * message draws its detail or its actions where one without `live` does, its empty region still
 * drawn above them, and one whose empty region is hidden draws them there too.
 */

let app = '';

test.beforeAll(async () => {
    test.setTimeout(120_000);
    app = await bundle('callout-detail-page.tsx');
});

/**
 * Opens the page, draws the callout and waits out its hold, until its live region holds its words
 * and its detail is in reach. The words and the detail are in sight before that, so neither being
 * visible ends the wait.
 */
const drawn = async (page: Page, drawing: Drawing, dir?: 'ltr' | 'rtl') => {
    await servePage(page, {
        title: 'Try to break it',
        body: '<main class="dk-page" id="root"></main>',
        script: app,
        ...(dir && { dir }),
    });
    await page.evaluate((drawing) => {
        (window as unknown as Lab).draw(drawing);
    }, drawing);
    await expect(page.locator(`[role="${drawing.live}"]`)).toHaveText(
        'Error: The store refused a quantity below one.'
    );
    await expect(page.locator('.dk-callout-detail')).not.toHaveAttribute('inert');
    await expect(page.locator('summary')).toBeVisible();
};

for (const live of ['status', 'alert'] as const)
    test(`changes nothing inside a live callout's region as a disclosure in its detail opens, ${live}`, async ({
        page,
    }) => {
        await drawn(page, { live });
        // One watch on the region and one on the whole callout, so a watch that records nothing
        // is shown to be listening. The same watch on the region, with the disclosure inside the
        // message, records the disclosure's open attribute.
        const records = await page.evaluate(async (live) => {
            const region = document.querySelector(`[role="${live}"]`);
            const callout = document.querySelector('.dk-callout');
            const summary = document.querySelector('summary');
            if (!region || !callout || !summary) return null;
            const inRegion: string[] = [];
            const inCallout: string[] = [];
            const watch = (target: Element, into: string[]) => {
                new MutationObserver((list) => {
                    into.push(...list.map((one) => `${one.type}:${one.attributeName ?? ''}`));
                }).observe(target, {
                    subtree: true,
                    attributes: true,
                    childList: true,
                    characterData: true,
                });
            };
            watch(region, inRegion);
            watch(callout, inCallout);
            summary.click();
            await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
            return { inRegion, inCallout };
        }, live);
        expect(records?.inCallout).toContain('attributes:open');
        expect(records?.inRegion).toEqual([]);
    });

const ROWS = [
    { name: 'one times text' },
    { name: 'two times text', twice: true },
    { name: 'right to left', dir: 'rtl' },
    { name: 'a paragraph then a disclosure', paragraph: true },
] as const satisfies readonly {
    readonly name: string;
    readonly twice?: boolean;
    readonly dir?: 'rtl';
    readonly paragraph?: boolean;
}[];

for (const row of ROWS)
    test(`opens a disclosure in the detail downward inside the callout, with no sideways scroll at 320 pixels, ${row.name}`, async ({
        page,
        browserName,
    }) => {
        await page.setViewportSize({ width: 320, height: 800 });
        const dir = 'dir' in row ? row.dir : undefined;
        await drawn(page, { live: 'status', paragraph: 'paragraph' in row }, dir);
        if ('twice' in row) await doubled(page, browserName);
        await page.locator('summary').click();
        await expect(page.locator('details')).toHaveAttribute('open', '');
        const box = await page.evaluate(() => {
            const element = (selector: string) => {
                const found = document.querySelector(selector);
                if (!found) throw new Error(`no ${selector}`);
                return found;
            };
            const rect = (selector: string) =>
                element(selector).getBoundingClientRect().toJSON() as DOMRect;
            const pre = element('pre');
            const root = document.documentElement;
            return {
                callout: rect('.dk-callout'),
                region: rect('[role="status"]'),
                details: rect('details'),
                summary: rect('summary'),
                actions: rect('.dk-callout-actions'),
                paragraph: document.querySelector('#kept') ? rect('#kept') : null,
                step: parseFloat(getComputedStyle(element('.dk-callout-body')).rowGap),
                pageScroll: root.scrollWidth - root.clientWidth,
                codeScroll: pre.scrollWidth - pre.clientWidth,
            };
        });
        expect(box.details.left, 'details start inside').toBeGreaterThanOrEqual(box.callout.left);
        expect(box.details.right, 'details end inside').toBeLessThanOrEqual(box.callout.right);
        expect(box.details.bottom, 'details above the bottom').toBeLessThanOrEqual(
            box.callout.bottom
        );
        expect(box.summary.top, 'summary under the message').toBeGreaterThanOrEqual(
            box.region.bottom
        );
        expect(box.actions.top, 'actions under the details').toBeGreaterThanOrEqual(
            box.details.bottom
        );
        expect(box.pageScroll, 'page scrolls sideways').toBeLessThanOrEqual(0);
        expect(box.codeScroll, 'code scrolls inside itself').toBeGreaterThan(0);
        if (box.paragraph) {
            const gap = box.details.top - box.paragraph.bottom;
            expect(gap, 'disclosure under the paragraph').toBeGreaterThanOrEqual(0);
            expect(gap, "at most the message's own step").toBeLessThanOrEqual(box.step);
        }
    });

const PARTS = {
    detail: { detail: <p>The store kept three.</p> },
    actions: { actions: <Button>Undo</Button> },
} as const;

for (const part of ['detail', 'actions'] as const)
    test(`starts a live callout's ${part} where its padding puts them, with no message over them`, async ({
        page,
    }) => {
        await servePage(page, {
            title: 'Try to break it',
            body: renderToStaticMarkup(
                <main className="dk-page">
                    <Callout id="live" live="status" {...PARTS[part]} />
                    <Callout id="plain" {...PARTS[part]} />
                </main>
            ),
        });
        const { live, plain, region } = await page.evaluate((part) => {
            const drawn = (id: string) => {
                const callout = document.getElementById(id);
                const first = callout?.querySelector(`.dk-callout-${part}`);
                if (!callout || !first) throw new Error(`no ${part} in ${id}`);
                const box = callout.getBoundingClientRect();
                return { over: first.getBoundingClientRect().top - box.top, height: box.height };
            };
            const found = document.querySelector('#live > [role="status"]:first-child:empty');
            if (!found) throw new Error('no empty region before the rest of the callout');
            const { position, display, visibility } = getComputedStyle(found);
            const { width } = found.getBoundingClientRect();
            return {
                live: drawn('live'),
                plain: drawn('plain'),
                region: { position, display, visibility, wide: width > 0 },
            };
        }, part);
        expect(live.over, 'room over the first part').toBeCloseTo(plain.over, 1);
        expect(live.height, 'height of the callout').toBeCloseTo(plain.height, 1);
        expect(region, 'the empty region keeps its box').toEqual({
            position: 'static',
            display: 'grid',
            visibility: 'visible',
            wide: true,
        });
    });

for (const part of ['detail', 'actions'] as const)
    test(`starts a callout's ${part} where its padding puts them, with a hidden empty region over them`, async ({
        page,
    }) => {
        // A hidden region takes no row of the callout's grid, so there is no gap to take back.
        const inside = (
            <div className={`dk-callout-${part}`}>
                {part === 'detail' ? PARTS.detail.detail : PARTS.actions.actions}
            </div>
        );
        await servePage(page, {
            title: 'Try to break it',
            body: renderToStaticMarkup(
                <main className="dk-page">
                    <div className="dk-callout" id="hidden">
                        <div className="dk-callout-body" role="status" hidden />
                        {inside}
                    </div>
                    <div className="dk-callout" id="plain">
                        {inside}
                    </div>
                </main>
            ),
        });
        const [hidden, plain] = await page.evaluate(
            (part) =>
                ['hidden', 'plain'].map((id) => {
                    const callout = document.getElementById(id);
                    const first = callout?.querySelector(`.dk-callout-${part}`);
                    if (!callout || !first) throw new Error(`no ${part} in ${id}`);
                    return first.getBoundingClientRect().top - callout.getBoundingClientRect().top;
                }),
            part
        );
        expect(hidden, 'room over the first part').toBeCloseTo(plain ?? Number.NaN, 1);
    });
