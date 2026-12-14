import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { CopyButton } from '../src/react.js';
import { bundle } from './bundle.js';
import { hear, heardWhereWritten, hearing, servePage, stillClock } from './page.js';

/*
 * A status line said on at once or once its words stop changing, by `attachStatus` and through
 * React's `StatusProvider` and `useStatus`: words said at once, words that settle said once only
 * when they stop changing, waiting words dropped by any message said meanwhile, the same words
 * twice heard twice, words said at once heard though words that settle follow straight after, a
 * part's first effect heard, the function the same across renders, a provider inside another taking
 * the calls under it, a call after the provider has gone saying nothing, a line let go of saying
 * nothing more and keeping no timer, for every piece given it until the page attaches it again, a
 * provider letting its line go as it unmounts, a line built before it is on the page speaking, and
 * two parts on one line, each heard: words that settle said after another part's words rather than
 * dropped, two parts' words in one moment both said, a part's words replacing only its own, words
 * held before the line is attached kept for each part, and React's second run of an effect heard
 * once. `useSaid` says a line worked out from state each time it changes and nothing for empty
 * words, says the same words once, hears a run of changes inside its settle once, drops words still
 * waiting once the words empty or its part unmounts, leaves its polite words unsaid beside firm
 * words, takes a change to its options alone as nothing to say, and speaks on a dialog's own line
 * while the dialog is open.
 */

const LINE =
    '<div id="line" class="dk-visually-hidden" role="log" aria-relevant="additions"></div>';

const VANILLA = `import { attachStatus } from './controls.js';
const say = attachStatus(document.querySelector('#line'));
${hearing('#line')}window.say = say;
window.ready = true;`;

type Heard = { heard: string[]; say: (words: string, options?: { settle?: number }) => void };

test('says words at once, and words that settle only once they stop changing', async ({ page }) => {
    await servePage(page, { title: 'Status', body: LINE, script: VANILLA });
    await page.waitForFunction(() => 'ready' in window);
    await page.evaluate(() => {
        const { say } = window as unknown as Heard;
        say('1 still to enter.', { settle: 300 });
        say('2 still to enter.', { settle: 300 });
        say('3 still to enter.', { settle: 300 });
    });
    await expect(page.locator('#line')).toHaveText('3 still to enter.');
    expect(await page.evaluate(() => (window as unknown as Heard).heard)).toEqual([
        '3 still to enter.',
    ]);
    // Said at once, and the same words twice heard twice.
    await page.evaluate(() => {
        const { say } = window as unknown as Heard;
        say('Saved.');
    });
    await expect(page.locator('#line')).toHaveText('Saved.');
    await page.evaluate(() => {
        const { say } = window as unknown as Heard;
        say('Saved.');
    });
    await expect
        .poll(() => page.evaluate(() => (window as unknown as Heard).heard.slice(-2)))
        .toEqual(['Saved.', 'Saved.']);
});

/** A page that attaches its line, records what is put in it however the line is placed, and lets go. */
const RELEASING = `import { attachStatus } from './controls.js';
import { releaseLine } from './line.js';
const line = document.querySelector('#line');
${hearing('#line')}window.say = attachStatus(line);
window.letGo = () => releaseLine(line);
window.attachAgain = () => attachStatus(line);
window.ready = true;`;

type Releasing = {
    heard: string[];
    say: (words: string, options?: { settle?: number; polite?: boolean }) => void;
    letGo: () => void;
    attachAgain: () => (words: string) => void;
};

test('says nothing more on a line let go of, and leaves no timer of its own running', async ({
    page,
}) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await stillClock(page.clock);
    await servePage(page, { title: 'Status', body: LINE, script: RELEASING });
    await page.waitForFunction(() => 'ready' in window);
    await page.evaluate(() => {
        const { say, letGo } = window as unknown as Releasing;
        say('Saved.');
        say('3 still to enter.', { settle: 50 });
        letGo();
        // Said after the line is let go of, as a late answer to a press might be.
        say('Copied.');
    });
    await page.clock.runFor(5000);
    expect(await page.evaluate(() => (window as unknown as Heard).heard)).toEqual([]);
    await expect(page.locator('#line')).toHaveText('');
    expect(errors).toEqual([]);
});

test('drops what waits on a line let go of while words are on it, and speaks once attached again', async ({
    page,
}) => {
    await stillClock(page.clock);
    await servePage(page, { title: 'Status', body: LINE, script: RELEASING });
    await page.waitForFunction(() => 'ready' in window);
    await page.evaluate(() => {
        const { say } = window as unknown as Releasing;
        say('Saving the round.');
        // Polite words wait for the firm words on the line to leave.
        say('Ann is next.', { polite: true });
    });
    await page.clock.runFor(200);
    await expect(page.locator('#line')).toHaveText('Saving the round.');
    await page.evaluate(() => {
        (window as unknown as Releasing).letGo();
    });
    await page.clock.runFor(5000);
    expect(await page.evaluate(() => (window as unknown as Heard).heard)).toEqual([
        'Saving the round.',
    ]);
    await expect(page.locator('#line')).toHaveText('');
    // Attached again, the line speaks.
    await page.evaluate(() => {
        (window as unknown as Releasing).attachAgain()('Saved.');
    });
    await page.clock.runFor(200);
    await expect(page.locator('#line')).toHaveText('Saved.');
});

test('keeps a line let go of silent for a piece given it, until the page attaches it again', async ({
    page,
}) => {
    await stillClock(page.clock);
    await servePage(page, {
        title: 'Status',
        body: `<main><button id="save" class="dk-button" type="button">Save</button>${LINE}</main>`,
        script: `import { attachBusy, attachStatus } from './controls.js';
import { releaseLine } from './line.js';
const line = document.querySelector('#line');
const button = document.querySelector('#save');
${hearing('#line')}attachStatus(line);
attachBusy(button, { status: line });
window.busy = () => button.setAttribute('data-busy', 'Saving the round.');
window.done = () => button.removeAttribute('data-busy');
window.letGo = () => releaseLine(line);
window.attachAgain = () => attachStatus(line);
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    type Piece = { heard: string[]; busy: () => void; done: () => void; letGo: () => void };
    await page.evaluate(() => {
        const piece = window as unknown as Piece;
        piece.letGo();
        piece.busy();
    });
    // The busy button's wait comes due, and says nothing on the line let go of.
    await page.clock.runFor(5000);
    expect(await page.evaluate(() => (window as unknown as Piece).heard)).toEqual([]);
    await page.evaluate(() => {
        const piece = window as unknown as Piece & { attachAgain: () => unknown };
        piece.done();
        piece.attachAgain();
        piece.busy();
    });
    await page.clock.runFor(5000);
    expect(await page.evaluate(() => (window as unknown as Piece).heard)).toEqual([
        'Saving the round.',
    ]);
});

test('speaks on a line built before it is put on the page', async ({ page }) => {
    await stillClock(page.clock);
    await servePage(page, {
        title: 'Status',
        body: '<main id="screen"></main>',
        script: `import { attachStatus } from './controls.js';
const line = document.createElement('div');
line.id = 'line';
line.setAttribute('role', 'log');
line.setAttribute('aria-relevant', 'additions');
attachStatus(line)('Saved.');
document.querySelector('#screen').append(line);
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await page.clock.runFor(200);
    await expect(page.locator('#line')).toHaveText('Saved.');
});

test('says words already said at once even when words that settle follow straight after', async ({
    page,
}) => {
    await servePage(page, { title: 'Status', body: LINE, script: VANILLA });
    await page.waitForFunction(() => 'ready' in window);
    await page.evaluate(() => {
        const { say } = window as unknown as Heard;
        say('Round saved.');
        say('4 still to enter.', { settle: 300 });
    });
    await expect(page.locator('#line')).toHaveText('4 still to enter.');
    expect(await page.evaluate(() => (window as unknown as Heard).heard)).toEqual([
        'Round saved.',
        '4 still to enter.',
    ]);
});

test('drops words still waiting to settle when another message is said', async ({ page }) => {
    await stillClock(page.clock);
    await servePage(page, { title: 'Status', body: LINE, script: VANILLA });
    await page.waitForFunction(() => 'ready' in window);
    await page.evaluate(() => {
        const { say } = window as unknown as Heard;
        say('4 still to enter.', { settle: 300 });
        say('Round saved.');
    });
    await page.clock.runFor(150);
    await expect(page.locator('#line')).toHaveText('Round saved.');
    // Past the settle the dropped words waited for.
    await page.clock.runFor(500);
    expect(await page.evaluate(() => (window as unknown as Heard).heard)).toEqual(['Round saved.']);
});

type Drawn = { functions: Set<unknown>; heard: string[]; late?: () => void };

let app = '';
test.beforeAll(async () => {
    test.setTimeout(120_000);
    app = hearing('#outer > [role="log"]') + (await bundle('status-page.tsx'));
});

const draw = async (page: import('@playwright/test').Page) => {
    await servePage(page, { title: 'Status', body: '<div id="root"></div>', script: app });
    await expect(page.locator('#outer > [role="log"]')).toHaveText('Loaded.');
};

/** The page drawn on a clock that stands still, stepped until its first words are put in. */
const drawStill = async (page: import('@playwright/test').Page) => {
    await stillClock(page.clock);
    await servePage(page, { title: 'Status', body: '<div id="root"></div>', script: app });
    await page.clock.runFor(150);
    await expect(page.locator('#outer > [role="log"]')).toHaveText('Loaded.');
};

test("says through a provider, a part's first effect included, with the same function each render", async ({
    page,
}) => {
    await draw(page);
    for (let press = 0; press < 3; press += 1) await page.locator('#press').click();
    await expect(page.locator('#outer > [role="log"]')).toHaveText('3 pressed.');
    // Settled, so the counts along the way were never said.
    expect(await page.evaluate(() => (window as unknown as Drawn).heard)).toEqual([
        'Loaded.',
        '3 pressed.',
    ]);
    expect(await page.evaluate(() => (window as unknown as Drawn).functions.size)).toBe(1);
});

test('takes the calls under a provider inside another on its own line', async ({ page }) => {
    await draw(page);
    await page.locator('#inner').click();
    await expect(page.locator('#dialog > [role="log"]')).toHaveText('Inside.');
    await expect(page.locator('#outer > [role="log"]')).not.toHaveText('Inside.');
});

test('lets its line go as the provider unmounts, so words said just before are never put in', async ({
    page,
}) => {
    await drawStill(page);
    await page.evaluate(() => {
        const line = document.querySelector('#dialog [role="log"]');
        (window as unknown as { kept: Element | null }).kept = line;
        // Words said, then the provider taken away before they are put in.
        document.querySelector<HTMLButtonElement>('#inner')?.click();
        document.querySelector<HTMLButtonElement>('#leave')?.click();
    });
    await expect(page.locator('#outer')).toHaveCount(0);
    // Past the moment the words would have been put in.
    await page.clock.runFor(500);
    expect(
        await page.evaluate(() => (window as unknown as { kept: Element | null }).kept?.textContent)
    ).toBe('');
});

test('says nothing and throws nothing for a call made after its provider has gone', async ({
    page,
}) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await drawStill(page);
    await page.locator('#leave').click();
    await expect(page.locator('#outer')).toHaveCount(0);
    await page.evaluate(() => {
        (window as unknown as Drawn).late?.();
    });
    await page.clock.runFor(300);
    expect(errors).toEqual([]);
});

/** What the spec sets of a part that says its words by `useSaid`. */
type Saying = {
    words: (words: string) => void;
    how: (options: { settle?: number; polite?: boolean }) => void;
    withFirm: (words: string, firm: string) => void;
};
type SaidPage = Drawn & {
    said: Record<'page' | 'panel', Saying>;
    hideSaid: () => void;
    polite: (words: string) => void;
};

/** Says polite words through `useStatus` from another part of the page. */
const sayPolite = (page: Page, words: string): Promise<void> =>
    page.evaluate((said) => {
        (window as unknown as SaidPage).polite(said);
    }, words);

/** Sets the words of the page's `useSaid` part, and runs the clock the time given after. */
const sayWords = async (page: Page, words: string, after = 300): Promise<void> => {
    await page.evaluate((next) => {
        (window as unknown as SaidPage).said.page.words(next);
    }, words);
    await page.clock.runFor(after);
};

/** Sets the options of the page's `useSaid` part. */
const sayHow = (page: Page, how: { settle?: number; polite?: boolean }): Promise<void> =>
    page.evaluate((options) => {
        (window as unknown as SaidPage).said.page.how(options);
    }, how);

test('says the words useSaid is given each time they change, nothing for empty words, and the same words once', async ({
    page,
}) => {
    await drawStill(page);
    await sayWords(page, '2 results.');
    await sayWords(page, '2 results.');
    await sayWords(page, '');
    await sayWords(page, '3 results.');
    expect(await heardOn(page)).toEqual(['Loaded.', '2 results.', '3 results.']);
});

test("hears a run of changes inside useSaid's settle once, as it ends", async ({ page }) => {
    await drawStill(page);
    await sayHow(page, { settle: 400 });
    await sayWords(page, '1 still to enter.', 100);
    await sayWords(page, '2 still to enter.', 100);
    await sayWords(page, '3 still to enter.', 1000);
    expect(await heardOn(page)).toEqual(['Loaded.', '3 still to enter.']);
});

test("drops words useSaid still waits to say once the words empty, holding up no one else's", async ({
    page,
}) => {
    await drawStill(page);
    // Polite words wait for the firm words on the line, so the page's own leave first.
    await page.clock.runFor(3000);
    await sayHow(page, { settle: 400 });
    await sayWords(page, '4 results.', 100);
    await sayWords(page, '', 0);
    // Polite words said inside the dropped words' settle are free to go.
    await sayPolite(page, 'Saving.');
    await page.clock.runFor(1000);
    expect(await heardOn(page)).toEqual(['Loaded.', 'Saving.']);
});

test("drops words useSaid still waits to say once its part unmounts, holding up no one else's", async ({
    page,
}) => {
    await drawStill(page);
    // Polite words wait for the firm words on the line, so the page's own leave first.
    await page.clock.runFor(3000);
    await sayHow(page, { settle: 400 });
    await sayWords(page, '5 results.', 100);
    await page.evaluate(() => {
        (window as unknown as SaidPage).hideSaid();
    });
    await sayPolite(page, 'Saving.');
    await page.clock.runFor(1000);
    expect(await heardOn(page)).toEqual(['Loaded.', 'Saving.']);
});

test("says useSaid's polite words as polite words, heard beside another part's", async ({
    page,
}) => {
    await drawStill(page);
    // Polite words wait for the firm words on the line, so the page's own leave first.
    await page.clock.runFor(3000);
    await sayHow(page, { polite: true });
    await sayPolite(page, 'Saving.');
    await sayWords(page, '6 results.');
    expect(await heardOn(page)).toEqual(['Loaded.', 'Saving.', '6 results.']);
});

test("leaves useSaid's polite words unsaid beside firm words said in the same moment", async ({
    page,
}) => {
    await drawStill(page);
    await sayHow(page, { polite: true });
    await page.evaluate(() => {
        (window as unknown as SaidPage).said.page.withFirm('6 results.', 'Saved.');
    });
    await page.clock.runFor(3000);
    expect(await heardOn(page)).toEqual(['Loaded.', 'Saved.']);
});

test("hears useSaid's polite settled count once, after its settle, while another part's firm words are on the line", async ({
    page,
}) => {
    await drawStill(page);
    await sayHow(page, { settle: 400, polite: true });
    // The page's firm words were said at the clock's start and leave at 2100, so the count's
    // changes run from inside their time on the line to past it.
    await page.clock.runFor(1750);
    await sayWords(page, '1 still to enter.', 100);
    await sayWords(page, '2 still to enter.', 200);
    await sayWords(page, '3 still to enter.', 100);
    // Each change runs the clock on by the time given after it. Words said as the last settle ends,
    // 400 after the last change, are put in 100 later, so a millisecond before then nothing but the
    // page's words has been heard, and words said any earlier would have been.
    await sayWords(page, '4 still to enter.', 499);
    expect(await heardOn(page)).toEqual(['Loaded.']);
    await page.clock.runFor(3000);
    expect(await heardOn(page)).toEqual(['Loaded.', '4 still to enter.']);
});

test("says nothing again as useSaid's options alone change, and takes the new ones with the next words", async ({
    page,
}) => {
    await drawStill(page);
    await sayWords(page, '7 results.');
    await sayHow(page, { settle: 400 });
    await page.clock.runFor(1000);
    expect(await heardOn(page)).toEqual(['Loaded.', '7 results.']);
    // The next words wait the new settle.
    await sayWords(page, '8 results.', 200);
    expect(await heardOn(page)).toEqual(['Loaded.', '7 results.']);
    await page.clock.runFor(500);
    expect(await heardOn(page)).toEqual(['Loaded.', '7 results.', '8 results.']);
});

/**
 * Whether Chromium's own accessibility tree, which leaves out what is inert as a screen reader
 * does, where Playwright's role queries count it, keeps the line the selector finds on the page,
 * and the words it holds there.
 */
const inTree = async (
    page: import('@playwright/test').Page,
    selector: string
): Promise<{ ignored: boolean; words: string }> => {
    const session = await page.context().newCDPSession(page);
    try {
        const { root } = (await session.send('DOM.getDocument', { depth: 0 })) as {
            root: { nodeId: number };
        };
        const { nodeId } = await session.send('DOM.querySelector', {
            nodeId: root.nodeId,
            selector,
        });
        if (!nodeId) throw new Error(`expected ${selector} on the page`);
        const { node } = await session.send('DOM.describeNode', { nodeId });
        const { nodes } = (await session.send('Accessibility.getFullAXTree')) as {
            nodes: {
                nodeId: string;
                ignored: boolean;
                backendDOMNodeId?: number;
                childIds?: string[];
                role?: { value?: string };
                name?: { value?: string };
            }[];
        };
        const byId = new Map(nodes.map((each) => [each.nodeId, each]));
        const line = nodes.find((each) => each.backendDOMNodeId === node.backendNodeId);
        // A line on the page that the tree leaves out, as it leaves out what is inert, is not heard.
        if (!line) return { ignored: true, words: '' };
        /** The words of the text the tree keeps under a node. */
        const wordsUnder = (id: string): string[] => {
            const each = byId.get(id);
            if (!each || each.ignored) return [];
            if (each.role?.value === 'StaticText') return [each.name?.value ?? ''];
            return (each.childIds ?? []).flatMap(wordsUnder);
        };
        return { ignored: line.ignored, words: wordsUnder(line.nodeId).join('') };
    } finally {
        await session.detach();
    }
};

test('says a line inside an open side panel, where the page behind is inert, and on the page as it closes', async ({
    page,
    browserName,
}) => {
    test.skip(browserName !== 'chromium', 'the tree is read through Chromium');
    await page.setViewportSize({ width: 390, height: 700 });
    await draw(page);
    await page.locator('#filters-button').click();
    const panel = page.getByRole('dialog', { name: 'Filters' });
    await expect(panel).toBeVisible();
    // Flush on the left, full height, so the line is checked in a panel at its side.
    await panel.evaluate((element) =>
        Promise.all(element.getAnimations().map((animation) => animation.finished))
    );
    expect(await panel.boundingBox()).toMatchObject({ x: 0, y: 0, height: 700 });
    await page.evaluate(hear, { line: '#filters > [role="log"]', into: 'inside' });
    await page.locator('#in-stock').click();
    await expect(page.locator('#filters > [role="log"]')).toHaveText('3 results.');
    expect(await page.evaluate(() => (window as unknown as { inside: string[] }).inside)).toEqual([
        '3 results.',
    ]);
    expect(await inTree(page, '#filters > [role="log"]')).toEqual({
        ignored: false,
        words: '3 results.',
    });
    // The page's own line is inert behind the panel.
    expect((await inTree(page, '#outer > [role="log"]')).ignored).toBe(true);
    // Show results says the count on the page's line as the panel closes, where it is heard.
    await page.locator('#show-results').click();
    await expect(panel).toBeHidden();
    await expect(page.locator('#outer > [role="log"]')).toHaveText('3 results.');
    expect(await inTree(page, '#outer > [role="log"]')).toEqual({
        ignored: false,
        words: '3 results.',
    });
    await expect(page.locator('#filters-button')).toBeFocused();
});

test("hears the panel's count where it is written and the page's as the panel closes, in every engine", async ({
    page,
}) => {
    await draw(page);
    await page.locator('#filters-button').click();
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
    await page.evaluate(hear, { line: '#filters > [role="log"]', into: 'inside' });
    await page.locator('#in-stock').click();
    await expect(page.locator('#filters > [role="log"]')).toHaveText('3 results.');
    await page.locator('#show-results').click();
    await expect(page.locator('#outer > [role="log"]')).toHaveText('3 results.');
    expect(await page.evaluate(() => (window as unknown as { inside: string[] }).inside)).toEqual([
        '3 results.',
    ]);
    expect(await page.evaluate(() => (window as unknown as Drawn).heard)).toEqual([
        'Loaded.',
        '3 results.',
    ]);
    await heardWhereWritten(page, 'inside');
    await heardWhereWritten(page);
});

test("says useSaid's words on an open side panel's own line, under the panel's provider", async ({
    page,
}) => {
    await draw(page);
    await page.locator('#filters-button').click();
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
    await page.evaluate(hear, { line: '#filters > [role="log"]', into: 'inside' });
    await page.evaluate(() => {
        (window as unknown as SaidPage).said.panel.words('9 results.');
    });
    await expect(page.locator('#filters > [role="log"]')).toHaveText('9 results.');
    await expect(page.locator('#outer > [role="log"]')).toHaveText('Loaded.');
    expect(await page.evaluate(() => (window as unknown as { inside: string[] }).inside)).toEqual([
        '9 results.',
    ]);
    await heardWhereWritten(page, 'inside');
    await heardWhereWritten(page);
});

/** The page of two parts, bundled with React's development build so `StrictMode` runs twice. */
let parts = '';
test.beforeAll(async () => {
    test.setTimeout(120_000);
    parts = await bundle('parts-page.tsx', { development: true });
});

/** The line `StatusProvider` draws on the page of two parts. */
const PARTS_LINE = '#root > .dk-visually-hidden';

/** The page of two parts on a clock that stands still, its scenario set before React draws. */
const drawParts = async (page: Page, scenario: string) => {
    await stillClock(page.clock);
    await servePage(page, {
        title: 'Status',
        body: '<div id="root"></div>',
        script: `window.scenario = ${JSON.stringify(scenario)};\n${hearing(PARTS_LINE)}${parts}`,
    });
};

const heardOn = (page: Page): Promise<string[]> =>
    page.evaluate(() => [...(window as unknown as { heard: string[] }).heard]);

test("says words that settle after another part's words said at once, rather than dropping them", async ({
    page,
}) => {
    await drawParts(page, 'settle');
    // Past the count's settle and the moment after it.
    await page.clock.runFor(1500);
    expect(await heardOn(page)).toEqual(['Now showing member prices.', '26 results.']);
});

test('says the firm words of two parts said in one moment, both, in the order said', async ({
    page,
}) => {
    await drawParts(page, 'firm');
    await page.clock.runFor(300);
    expect(await heardOn(page)).toEqual(['26 results.', 'Now showing member prices.']);
});

test("replaces a part's own words said again within the moment, and leaves another part's settling", async ({
    page,
}) => {
    await drawParts(page, 'again');
    await page.clock.runFor(1500);
    // The notice's first words were never put in, and the count still settled.
    expect(await heardOn(page)).toEqual(['Now showing member prices.', '26 results.']);
});

test('says the words of each part held before the line is attached, the last of each', async ({
    page,
}) => {
    await drawParts(page, 'held');
    await page.clock.runFor(300);
    expect(await heardOn(page)).toEqual(['26 results.', 'Now showing member prices.']);
});

test("hears once the firm words an effect says again on React's second run, for each part", async ({
    page,
}) => {
    await drawParts(page, 'strict');
    await page.clock.runFor(300);
    expect(await heardOn(page)).toEqual(['26 results.', 'Now showing member prices.']);
});

test("hears once the words useSaid says again on React's second run", async ({ page }) => {
    await drawParts(page, 'said-strict');
    await page.clock.runFor(300);
    expect(await heardOn(page)).toEqual(['26 results.', 'Now showing member prices.']);
});

test('holds two messages on the line at once as two spans, in the order put in', async ({
    page,
}) => {
    await drawParts(page, 'settle');
    // The notice is put in at once and the count once it settles, while the notice is still on.
    await page.clock.runFor(900);
    expect(await page.locator(PARTS_LINE).evaluate((line) => line.innerHTML)).toBe(
        '<span>Now showing member prices.</span><span>26 results.</span>'
    );
});

test("says the page's words and a copy button's said on one line in the same task, both", async ({
    page,
}) => {
    await stillClock(page.clock);
    await servePage(page, {
        title: 'Status',
        body: `<main><pre id="code">npm run verify</pre>${renderToStaticMarkup(
            <CopyButton name="command" />
        )}${LINE}</main>`,
        script: `import { attachCopyButton, attachStatus } from './controls.js';
Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: () => Promise.resolve() },
});
const line = document.querySelector('#line');
${hearing('#line')}window.say = attachStatus(line);
attachCopyButton(document.querySelector('.dk-copy'), {
    source: () => document.querySelector('#code'),
    status: line,
});
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await page.evaluate(() => {
        (window as unknown as Heard).say('26 results.');
        // The button's words are said once the clipboard answers, in the same task.
        document.querySelector<HTMLButtonElement>('.dk-copy')?.click();
    });
    await page.clock.runFor(300);
    expect(await heardOn(page)).toEqual(['26 results.', 'Copied.']);
});

/**
 * A page whose line is the markup given, attached, with a copy button speaking on it too, and a
 * function that says the page's words and presses the button in one task.
 */
const twoPartsOn = async (page: Page, line: string) => {
    await stillClock(page.clock);
    await servePage(page, {
        title: 'Status',
        body: `<main><pre id="code">npm run verify</pre>${renderToStaticMarkup(
            <CopyButton name="command" />
        )}${line}</main>`,
        script: `import { attachCopyButton, attachStatus } from './controls.js';
Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: () => Promise.resolve() },
});
const line = document.querySelector('#line');
const say = attachStatus(line);
attachCopyButton(document.querySelector('.dk-copy'), {
    source: () => document.querySelector('#code'),
    status: line,
});
window.speak = () => {
    say('Ann moves to seat 2.');
    document.querySelector('.dk-copy').click();
};
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await page.evaluate(() => {
        (window as unknown as { speak: () => void }).speak();
    });
    await page.clock.runFor(150);
    return page.locator('#line').evaluate((element) => ({
        role: element.getAttribute('role'),
        atomic: element.getAttribute('aria-atomic'),
        html: element.innerHTML,
    }));
};

/** What two parts said in one moment leave on the line. */
const BOTH = '<span>Ann moves to seat 2.</span><span>Copied.</span>';

test('reads each message alone on a status line kept from before, its role as written', async ({
    page,
}) => {
    expect(
        await twoPartsOn(page, '<p id="line" class="dk-visually-hidden" role="status"></p>')
    ).toEqual({ role: 'status', atomic: 'false', html: BOTH });
});

test('keeps the aria-atomic a page wrote on a status line kept from before', async ({ page }) => {
    expect(
        await twoPartsOn(
            page,
            '<p id="line" class="dk-visually-hidden" role="status" aria-atomic="true"></p>'
        )
    ).toEqual({ role: 'status', atomic: 'true', html: BOTH });
});

test('writes no aria-atomic on a log', async ({ page }) => {
    expect(await twoPartsOn(page, LINE)).toEqual({ role: 'log', atomic: null, html: BOTH });
});
