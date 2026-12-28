import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { waiting, waitingRoom } from '../examples/examples.js';
import { hearing, KIT, ORIGIN, servePage, writePage } from './page.js';

/*
 * The waiting lines a page writes in its first HTML, as the reference draws them, each a status of
 * its own: every status in the tree with no words until its wait has passed, then each line joining
 * its own status at its own wait, the first, then the second, then the reload line, read from the
 * aria snapshot and, in Chromium, from the browser's own tree. The wait stands under reduced
 * motion. With script off no status is in sight or in the tree. A page that keeps the element
 * through its script's start says the waiting words only from its first HTML, where one that draws
 * the statuses again says them a second time, and the statuses leave sight and the tree as their
 * element takes a shadow root, open or closed. Drawn inside a shadow root, open or closed, that
 * holds the kit's sheets, on a host page that loads none, each status keeps its line out of sight
 * until its own wait, as on a page. The waits, reduced motion and script off are read for the
 * statuses written alone and for them in a kept room after a copy, where with script off neither
 * the copy nor a status is in sight or in the tree, and the `<noscript>` line after them is drawn
 * and reached. Written alone, the statuses keep the control after them where it is across their
 * waits.
 */

const STATUSES = renderToStaticMarkup(waiting);

/**
 * The statuses as the reference writes them on their own, and in a kept room after a copy of what
 * the script draws, under a heading of the part's own, with the `<noscript>` line after the room.
 */
const MARKUPS = {
    'as written alone': { body: STATUSES, heading: '' },
    'in a kept room': {
        body: renderToStaticMarkup(waitingRoom),
        heading: '\n  - region "Basket":\n    - heading "Basket" [level=2]',
    },
} as const;
type Markup = keyof typeof MARKUPS;

/** The waits the reference sets on its later statuses, by classes of the page's. */
const WAITS = '.first-visit { --dk-wait: 5s; } .stalled { --dk-wait: 20s; }';

/** The words of each line, in order. */
const LINES = [
    'Preparing the store.',
    'A first visit takes longer, while the store is set up in this browser.',
    'This is taking longer than it should. Reload the page to try again.',
] as const;

/**
 * A script of the page's own after the statuses that holds every line's wait still where it starts,
 * before the page's first frame, so no wait can end before a test reads it.
 */
const STILL = '<script>for (const wait of document.getAnimations()) wait.pause();</script>';

/**
 * Draws the store's first screen, its statuses under its heading, with the rules given, and each
 * line's wait held still where it starts where asked.
 */
const draw = (page: Page, css = WAITS, still = false, markup: Markup = 'as written alone') =>
    writePage(page, {
        title: 'Store',
        body: `<main><h1>Store</h1>${MARKUPS[markup].body}${still ? STILL : ''}<button type="button" id="after">Checkout</button></main>`,
        css,
    });

/**
 * Holds every line's wait still at the time given, in milliseconds from when the page drew it. Each
 * line's wait is an animation that started as the page drew the statuses, so one time for all of
 * them is the page at that moment.
 */
const at = (page: Page, time: number) =>
    page.evaluate((now) => {
        for (const animation of document.getAnimations()) {
            animation.pause();
            animation.currentTime = now;
        }
    }, time);

/** The aria snapshot of each status, in order, which reads the words a reader would. */
const snapshots = (page: Page): Promise<string[]> =>
    page
        .locator('.dk-waiting')
        .all()
        .then((statuses) => Promise.all(statuses.map((status) => status.ariaSnapshot())));

/** What each status holds as the aria snapshot reads it, words or none. */
const heldBy = (count: number): string[] =>
    LINES.map((line, index) => (index < count ? `- status:\n  - paragraph: ${line}` : '- status'));

/**
 * The words each status holds in Chromium's own accessibility tree, read over the DevTools
 * protocol, in the order the tree has them: the text of every node under a status that the tree
 * does not ignore.
 */
const treeWords = async (page: Page): Promise<string[]> => {
    const session = await page.context().newCDPSession(page);
    try {
        const { nodes } = await session.send('Accessibility.getFullAXTree');
        const byId = new Map(nodes.map((node) => [node.nodeId, node]));
        const textUnder = (id: string): string[] => {
            const node = byId.get(id);
            if (node === undefined) return [];
            const own =
                !node.ignored && node.role?.value === 'StaticText'
                    ? [String(node.name?.value ?? '')]
                    : [];
            return [...own, ...(node.childIds ?? []).flatMap(textUnder)];
        };
        return nodes
            .filter((node) => !node.ignored && node.role?.value === 'status')
            .map((node) => textUnder(node.nodeId).join(''));
    } finally {
        await session.detach();
    }
};

/** What each status holds in Chromium's tree, its line's words or nothing. */
const wordsBy = (count: number): string[] =>
    LINES.map((line, index) => (index < count ? line : ''));

for (const markup of Object.keys(MARKUPS) as Markup[])
    test(`keeps every status empty until its wait, then shows each line at its own wait, ${markup}`, async ({
        page,
        browserName,
    }) => {
        await draw(page, WAITS, true, markup);
        // Every wait was held still before the first frame, so none has ended. Each moment is read before a line's wait ends and after it, the reference's 400ms, five
        // seconds and twenty.
        for (const [time, count] of [
            [0, 0],
            [399, 0],
            [401, 1],
            [4999, 1],
            [5001, 2],
            [19_999, 2],
            [20_001, 3],
        ] as const) {
            await at(page, time);
            expect(await snapshots(page), `at ${String(time)}ms`).toEqual(heldBy(count));
            if (browserName === 'chromium') {
                expect(await treeWords(page), `at ${String(time)}ms`).toEqual(wordsBy(count));
            }
        }
    });

for (const markup of Object.keys(MARKUPS) as Markup[])
    for (const motion of ['no-preference', 'reduce'] as const) {
        test(`keeps a status empty for its wait, then shows its line, with motion ${motion}, ${markup}`, async ({
            page,
        }) => {
            await page.emulateMedia({ reducedMotion: motion });
            // Ten seconds of wait, so the status is read before it ends with time to spare.
            await draw(page, ':root { --dk-wait: 10s; }', false, markup);
            expect(await snapshots(page)).toEqual(heldBy(0));
            await draw(page, ':root { --dk-wait: 50ms; }', false, markup);
            await expect.poll(() => snapshots(page)).toEqual(heldBy(3));
        });
    }

for (const markup of Object.keys(MARKUPS) as Markup[])
    test(`takes every status out of sight and out of the tree with script off, ${markup}`, async ({
        browser,
        browserName,
    }) => {
        const plain = await browser.newContext({ javaScriptEnabled: false });
        try {
            const page = await plain.newPage();
            // Served and loaded, so the browser's own parser, with scripts off, draws the
            // `<noscript>` line, which a page the test writes in never holds. No wait, so a status
            // still in the tree would hold its words.
            await page.route(`${ORIGIN}/`, (route) =>
                route.fulfill({
                    contentType: 'text/html',
                    body:
                        '<!doctype html><html lang="en" data-theme="light"><head><title>Store</title>' +
                        `<style>${KIT}:root { --dk-wait: 0s; }</style></head><body><main><h1>Store</h1>` +
                        `${MARKUPS[markup].body}<button type="button" id="after">Checkout</button></main></body></html>`,
                })
            );
            await page.goto(`${ORIGIN}/`);
            for (const status of await page.locator('.dk-waiting, .dk-room-copy').all()) {
                await expect(status).toBeHidden();
            }
            await expect(page.locator('main')).toMatchAriaSnapshot(
                `- main:\n  - heading "Store" [level=1]${MARKUPS[markup].heading}\n  - button "Checkout"`
            );
            // Playwright's snapshot leaves out what a `<noscript>` holds, so its line is found by a
            // press at its center instead.
            const noscriptHit = await page.locator('p.dk-muted').evaluate((line) => {
                const drawn = line.getBoundingClientRect();
                const hit = document.elementFromPoint(
                    drawn.left + drawn.width / 2,
                    drawn.top + drawn.height / 2
                );
                return hit !== null && line.contains(hit);
            });
            expect(noscriptHit, 'the noscript line reached at its center').toBe(true);
            if (browserName === 'chromium') expect(await treeWords(page)).toEqual([]);
        } finally {
            await plain.close();
        }
    });

for (const markup of Object.keys(MARKUPS) as Markup[])
    test(`keeps the control after the statuses where it is across their waits, ${markup}`, async ({
        page,
    }) => {
        await draw(page, WAITS, true, markup);
        const top = () =>
            page
                .locator('#after')
                .evaluate((button) => Math.round(button.getBoundingClientRect().top));
        await at(page, 0);
        const before = await top();
        for (const time of [401, 5001, 20_001]) {
            await at(page, time);
            expect(await top(), `at ${String(time)}ms`).toBe(before);
        }
        if (markup === 'as written alone') return;
        // The basket drawn in the room in place of its copy and the statuses, in one change.
        await page.locator('.dk-room').evaluate((room) => {
            room.innerHTML = room.querySelector('.dk-room-copy')?.innerHTML ?? '';
        });
        expect(await top(), 'once the basket comes').toBe(before);
    });

/**
 * A page that keeps the element its first HTML drew, and one whose script draws the statuses again
 * as it starts, as a hydration mismatch does, so the test is seen to catch waiting words said twice.
 */
const STARTS = [
    { page: 'keeps the element', start: '', kept: true },
    {
        page: 'draws the statuses again',
        start: `main.querySelectorAll('.dk-waiting').forEach((status) => status.replaceWith(status.cloneNode(true)));`,
        kept: false,
    },
] as const;

for (const { page: how, start, kept } of STARTS) {
    test(`hears the waiting words ${kept ? 'only from the first HTML' : 'a second time'} where the page ${how} as its script starts`, async ({
        page,
    }) => {
        const line =
            '<div id="line" class="dk-visually-hidden" role="log" aria-relevant="additions"></div>';
        // A script of the page's own in the first HTML marks the element it drew, before the module.
        const first = '<script>window.first = document.querySelector(".dk-waiting");</script>';
        await servePage(page, {
            title: 'Store',
            body: `${line}<main><h1>Store</h1>${STATUSES}${first}</main>`,
            css: ':root { --dk-wait: 0s; }',
            // Every status is heard as well as the screen's line, so a status put in again with its
            // words is heard again.
            script: `import { attachStatus } from './controls.js';
${hearing('#line, .dk-waiting')}const say = attachStatus(document.querySelector('#line'));
const main = document.querySelector('main');
${start}
window.draw = () => {
    const products = document.createElement('p');
    products.textContent = 'Ceramic mug';
    main.querySelectorAll('.dk-waiting').forEach((status) => status.remove());
    main.append(products);
    say('12 products.');
};
window.ready = true;`,
        });
        await page.waitForFunction(() => 'ready' in window);
        await expect.poll(() => snapshots(page)).toEqual(heldBy(3));
        expect(
            await page.evaluate(() => {
                const { first } = window as unknown as { first: Element };
                return first.isConnected && first === document.querySelector('.dk-waiting');
            }),
            'the element the first HTML drew'
        ).toBe(kept);
        await page.evaluate(() => {
            (window as unknown as { draw: () => void }).draw();
        });
        await expect(page.locator('#line')).toHaveText('12 products.');
        await expect(page.locator('.dk-waiting')).toHaveCount(0);
        expect(await page.evaluate(() => (window as unknown as { heard: string[] }).heard)).toEqual(
            kept ? ['12 products.'] : [...LINES, '12 products.']
        );
    });
}

for (const mode of ['open', 'closed'] as const) {
    test(`takes the statuses out of sight and out of the tree as their element takes a shadow root, ${mode}`, async ({
        page,
        browserName,
    }) => {
        await writePage(page, {
            title: 'Store',
            body: `<main><h1>Store</h1><div id="mount">${STATUSES}</div></main>`,
            css: ':root { --dk-wait: 0s; }',
        });
        await expect.poll(() => snapshots(page)).toEqual(heldBy(3));
        await page.locator('#mount').evaluate((mount, shadow) => {
            mount.attachShadow({ mode: shadow });
        }, mode);
        for (const status of await page.locator('.dk-waiting').all()) {
            await expect(status).toBeHidden();
        }
        await expect(page.locator('main')).toMatchAriaSnapshot(
            '- main:\n  - heading "Store" [level=1]'
        );
        if (browserName === 'chromium') expect(await treeWords(page)).toEqual([]);
    });
}

for (const mode of ['open', 'closed'] as const) {
    test(`keeps every status empty until its wait inside a ${mode} shadow root that holds the kit's sheets`, async ({
        page,
        browserName,
    }) => {
        await page.setContent(
            '<!doctype html><html lang="en"><head><title>Store</title></head><body><main>' +
                '<h1>Store</h1><div id="mount"></div></main></body></html>'
        );
        // The statuses go in with the sheets, and every wait is held still in the same task, so
        // none can end before a test reads it.
        await page.evaluate(
            ([kit, shadow, statuses]) => {
                const root = document.querySelector('#mount')?.attachShadow({ mode: shadow });
                if (!root) throw new Error('expected the mount');
                const sheet = new CSSStyleSheet();
                sheet.replaceSync(kit);
                root.adoptedStyleSheets = [sheet];
                root.innerHTML = statuses;
                for (const animation of root.getAnimations()) animation.pause();
                (window as unknown as { widget: ShadowRoot }).widget = root;
            },
            [KIT + WAITS, mode, STATUSES] as const
        );
        for (const [time, count] of [
            [0, 0],
            [399, 0],
            [401, 1],
            [4999, 1],
            [5001, 2],
            [19_999, 2],
            [20_001, 3],
        ] as const) {
            const shown = await page.evaluate((now) => {
                const { widget } = window as unknown as { widget: ShadowRoot };
                for (const animation of widget.getAnimations()) animation.currentTime = now;
                return [...widget.querySelectorAll('.dk-waiting .dk-loading')].map(
                    (line) => getComputedStyle(line).visibility === 'visible'
                );
            }, time);
            expect(shown, `at ${String(time)}ms`).toEqual(LINES.map((_, index) => index < count));
            if (browserName === 'chromium') {
                expect(await treeWords(page), `at ${String(time)}ms`).toEqual(wordsBy(count));
            }
        }
    });
}
