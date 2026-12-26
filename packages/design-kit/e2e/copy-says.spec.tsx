import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { CopyButton } from '../src/react.js';
import { bundle } from './bundle.js';
import { hearing, servePage, stillClock } from './page.js';

/*
 * A copy button that speaks through a page's own function in place of a status line: the same words
 * either way for a copy, a refused one and one whose source changed while the clipboard answered,
 * the function first where a page gives both, the newest of either once it is attached again or its
 * newest holder leaves, what it has kept where it is given neither, and what it was given where the
 * page changes its options object after. On a React provider's line a copy is heard beside a
 * message said with it, leaves the end of a progress waiting to be said, and speaks inside an open
 * dialog. The clipboard is a stand-in the spec answers, so every engine copies and refuses alike.
 */

/** Puts in a clipboard that keeps each press waiting until the spec answers it. */
const CLIPBOARD = `window.presses = [];
Object.defineProperty(navigator, 'clipboard', { value: {
    writeText: () => new Promise((copied, refused) => window.presses.push({ copied, refused })),
} });
`;

const BODY = renderToStaticMarkup(
    <main>
        <pre id="code">npm run verify</pre>
        <pre id="other">npm run build</pre>
        <CopyButton name="command" />
        <div id="line" role="log" aria-relevant="additions" />
        <div id="newer" role="log" aria-relevant="additions" />
    </main>
);

const SCRIPT = `${CLIPBOARD}import { attachCopyButton } from './controls.js';
const $ = (selector) => document.querySelector(selector);
window.said = [];
window.source = $('#code');
const source = () => window.source;
const speaksOn = {
    line: () => ({ status: $('#line') }),
    newer: () => ({ status: $('#newer') }),
    say: () => ({ say: (words) => window.said.push(words) }),
    both: () => ({ status: $('#line'), say: (words) => window.said.push(words) }),
    none: () => ({}),
};
const holders = {};
window.attach = (way) => {
    holders[way] = new AbortController();
    attachCopyButton($('.dk-copy'), { source, ...speaksOn[way](), signal: holders[way].signal });
};
window.leave = (way) => holders[way].abort();
window.attachThenChange = () => {
    const options = { source, ...speaksOn.line() };
    attachCopyButton($('.dk-copy'), options);
    options.status = $('#newer');
    attachCopyButton($('.dk-copy'), options);
    options.status = $('#line');
};
window.ready = true;`;

type Way = 'line' | 'newer' | 'say' | 'both' | 'none';
type Opened = {
    presses: { copied: () => void; refused: (why: Error) => void }[];
    said: string[];
    source: Element | null;
    attach: (way: Way) => void;
    leave: (way: Way) => void;
    attachThenChange: () => void;
};

const open = async (page: Page) => {
    await servePage(page, { title: 'Copy', body: BODY, script: SCRIPT });
    await page.waitForFunction(() => 'ready' in window);
};
const attach = (page: Page, way: Way) =>
    page.evaluate((to) => {
        (window as unknown as Opened).attach(to);
    }, way);

/** Presses the button and answers its copy, its source changed in between where asked. */
const copy = (page: Page, answer: 'copied' | 'refused' | 'changed' = 'copied') =>
    page.evaluate(async (how) => {
        const opened = window as unknown as Opened;
        document.querySelector<HTMLButtonElement>('.dk-copy')?.click();
        if (how === 'changed') opened.source = document.querySelector('#other');
        const press = opened.presses.pop();
        if (how === 'copied') press?.copied();
        else press?.refused(new Error('refused'));
        await new Promise((done) => setTimeout(done));
    }, answer);
const said = (page: Page) => page.evaluate(() => (window as unknown as Opened).said);

for (const answer of ['copied', 'refused', 'changed'] as const)
    test(`says the same words through a page's function as on a line, for a press ${answer}`, async ({
        page,
    }) => {
        await open(page);
        await attach(page, 'line');
        await copy(page, answer);
        await expect(page.locator('#line')).not.toBeEmpty();
        const words = await page.locator('#line').textContent();
        await open(page);
        await attach(page, 'say');
        await copy(page, answer);
        expect(await said(page)).toEqual([words]);
        await expect(page.locator('#line')).toBeEmpty();
    });

test('speaks through the function first where a page gives both, and keeps it where given neither', async ({
    page,
}) => {
    await open(page);
    await attach(page, 'both');
    await copy(page);
    await attach(page, 'none');
    await copy(page);
    expect(await said(page)).toEqual(['Copied.', 'Copied.']);
    await expect(page.locator('#line')).toBeEmpty();
});

test('speaks on the newest line or function, and on the older once the newest holder leaves', async ({
    page,
}) => {
    await open(page);
    await attach(page, 'say');
    await attach(page, 'newer');
    await copy(page);
    // The function given first stays quiet beside the line given after it.
    await expect(page.locator('#newer')).toHaveText('Copied.');
    expect(await said(page)).toEqual([]);
    await page.evaluate(() => {
        (window as unknown as Opened).leave('newer');
    });
    await copy(page);
    expect(await said(page)).toEqual(['Copied.']);
    await attach(page, 'line');
    await attach(page, 'say');
    await copy(page);
    expect(await said(page)).toEqual(['Copied.', 'Copied.']);
    await expect(page.locator('#line')).toBeEmpty();
});

test('keeps the line it was given though the page changes the same options for another button', async ({
    page,
}) => {
    await open(page);
    await page.evaluate(() => {
        (window as unknown as Opened).attachThenChange();
    });
    await copy(page);
    await expect(page.locator('#newer')).toHaveText('Copied.');
    await expect(page.locator('#line')).toBeEmpty();
});

test.describe("on a React provider's line", () => {
    const LINE = '#root > [role="log"]';
    let app = '';
    test.beforeAll(async () => {
        test.setTimeout(120_000);
        app = CLIPBOARD + hearing(LINE) + (await bundle('copy-says-page.tsx'));
    });
    type Drawn = Pick<Opened, 'presses'> & {
        heard: string[];
        say: (words: string) => void;
        openShare: () => void;
    };
    const draw = async (page: Page) => {
        await stillClock(page.clock);
        await servePage(page, { title: 'Copy', body: '<div id="root"></div>', script: app });
        await page.waitForFunction(() => 'say' in window);
        await expect(page.getByRole('button', { name: 'Copy install command' })).toBeVisible();
    };
    const heard = (page: Page) => page.evaluate(() => (window as unknown as Drawn).heard);
    /** Presses the copy button named and lets its copy through, with a message said beside it. */
    const press = async (page: Page, name: string, message?: string) => {
        await page.getByRole('button', { name: `Copy ${name}` }).click();
        await page.evaluate(async (words) => {
            const drawn = window as unknown as Drawn;
            drawn.presses.pop()?.copied();
            await Promise.resolve();
            if (words !== undefined) drawn.say(words);
        }, message);
    };

    test('says a copy and a message said with it, both', async ({ page }) => {
        await draw(page);
        await press(page, 'install command', 'Two players joined.');
        await page.clock.runFor(3100);
        expect((await heard(page)).toSorted()).toEqual(['Copied.', 'Two players joined.']);
    });

    test('still says the end of a progress that waited behind two copies', async ({ page }) => {
        await draw(page);
        await press(page, 'install command');
        await page.clock.runFor(300);
        await page.evaluate(() => {
            const bar = document.querySelector('progress');
            if (bar) bar.value = 40;
        });
        await page.clock.runFor(300);
        await press(page, 'build command');
        await page.clock.runFor(6100);
        expect(await heard(page)).toEqual(['Copied.', 'Copied.', 'Imported 40 products.']);
    });

    test('says a copy inside an open dialog on the line in it', async ({ page }) => {
        await draw(page);
        await page.evaluate(() => {
            (window as unknown as Drawn).openShare();
        });
        await press(page, 'share link');
        await page.clock.runFor(300);
        await expect(page.locator('#share [role="log"]')).toHaveText('Copied.');
        expect(await heard(page)).toEqual([]);
    });
});
