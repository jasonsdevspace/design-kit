import { macOSActivateId, voiceOverKeyCodeCommands } from '@guidepup/guidepup';
import { type VoiceOverPlaywright as Reader, voiceOverTest as test } from '@guidepup/playwright';
import { expect, type Page } from '@playwright/test';

import { followedIn, following, mark, pastLanding, servePage } from '../e2e/page.js';

/*
 * design-kit's focus and status pages, the pages its hand walks build, heard in VoiceOver in
 * WebKit. A late answer is held in a promise the test releases inside a reader command's capture
 * window, so it lands while VoiceOver is listening, as a real late answer does, where an answer on
 * a timer between commands would be heard only by chance. Guidepup keeps each phrase it polls from
 * VoiceOver in a command's window. The heading said as focus lands on it is walked by hand, since
 * on a runner focus at times left the heading with no call from the page, or VoiceOver said
 * something else in its place.
 */

test.skip(
    !process.env['GITHUB_ACTIONS'],
    'VoiceOver is taken over by Guidepup, so it is heard on a CI runner alone'
);

/** What the focus page gives the test: the presses still waiting for an answer, and the release. */
type FocusPage = { held: () => number; release: () => void };

/*
 * The page of the walks of a part that keeps focus: three filters in a part `keepFocus` watches and
 * a results heading named by the count. A press on a filter holds an answer until the test releases
 * it, and the answer takes that filter away, names the heading by the new count and says it on the
 * status line, all in one change, as a search answer does. The release is marked in the recorder's
 * record of where focus went.
 */
const FOCUS_BODY = `<main>
<h1 tabindex="-1">Mugs</h1>
<section class="filters" aria-labelledby="filters-heading">
<h2 id="filters-heading">Filters</h2>
<button type="button" class="dk-button" id="blue">Blue</button>
<button type="button" class="dk-button" id="ceramic">Ceramic</button>
<button type="button" class="dk-button" id="under-20">Under $20</button>
</section>
<h2 id="results-heading" tabindex="-1">Results, 15 found</h2>
<div class="dk-visually-hidden screen-status" role="log" aria-relevant="additions"></div>
</main>`;

const FOCUS_SCRIPT = `import { attachStatus, keepFocus } from './controls.js';
${following()}const mark = ${mark.toString()};
const say = attachStatus(document.querySelector('.screen-status'));
const heading = document.querySelector('#results-heading');
const filters = document.querySelector('.filters');
keepFocus(filters, 'results-heading');
let found = 15;
const held = [];
window.held = () => held.length;
window.release = () => {
    for (const answer of held.splice(0)) answer();
};
filters.addEventListener('click', (event) => {
    const filter = event.target.closest('button');
    if (!filter) return;
    held.push(() => {
        mark({ name: 'answer' });
        found -= 1;
        filter.remove();
        heading.textContent = \`Results, \${String(found)} found\`;
        say(\`\${String(found)} results.\`);
    });
});
window.ready = true;`;

/*
 * The page of the walks of two parts on one status line: a screen's status line, a copy button that
 * speaks on it, and Sort, which says its count with `settle` and presses the copy button in the
 * same handler, so two parts speak in one moment and one settles. A clipboard that takes the words
 * stands in for the browser's, which may refuse a write a reader's press starts.
 */
const STATUS_BODY = `<main>
<h1 tabindex="-1">Results</h1>
<pre id="code">npm install @jasonsdevspace/design-kit</pre>
<button type="button" class="dk-button dk-copy" hidden>
<span class="dk-copy-words"><span>Copy</span><span aria-hidden="true">Copied</span><span aria-hidden="true">Selected</span></span>
<span class="dk-visually-hidden">install command</span>
</button>
<button type="button" id="sort">Sort</button>
<div class="dk-visually-hidden screen-status" role="log" aria-relevant="additions"></div>
</main>`;

const STATUS_SCRIPT = `import { attachCopyButton, attachStatus } from './controls.js';
Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: () => Promise.resolve() },
    configurable: true,
});
const line = document.querySelector('.screen-status');
const copy = document.querySelector('.dk-copy');
const say = attachStatus(line);
attachCopyButton(copy, { source: () => document.querySelector('#code'), status: line });
document.querySelector('#sort').addEventListener('click', () => {
    say('26 results.', { settle: 750 });
    copy.click();
});
window.ready = true;`;

const open = async (page: Page, title: string, body: string, script: string) => {
    await servePage(page, { title, body, script });
    await page.waitForFunction(() => 'ready' in window);
};

/** Everything VoiceOver said in the test so far, one command's words to a line. */
const spoken = async (voiceOver: Reader): Promise<string> =>
    (await voiceOver.spokenPhraseLog()).join('\n');

/**
 * Puts VoiceOver's cursor on the page's title by way of keyboard focus. Guidepup's own way in opens
 * VoiceOver's item chooser and waits for its name to be the last phrase said, which never comes
 * where VoiceOver reads the chooser's first item right after it.
 */
const enterPage = async (page: Page, voiceOver: Reader) => {
    await macOSActivateId('org.webkit.Playwright');
    await page.bringToFront();
    await page.locator('h1').focus();
    await voiceOver.perform(voiceOverKeyCodeCommands.moveCursorToKeyboardFocus, {
        capture: 'initial',
    });
};

/**
 * Moves VoiceOver's cursor on from the page's title until it reaches the item named, failing with
 * everything said where it never does.
 */
const reach = async (page: Page, voiceOver: Reader, name: string): Promise<string> => {
    await enterPage(page, voiceOver);
    for (let moves = 0; moves < 12; moves += 1) {
        const item = await voiceOver.itemText();
        if (item.includes(name)) return item;
        await voiceOver.next();
    }
    throw new Error(`VoiceOver never reached ${name}. It said:\n${await spoken(voiceOver)}`);
};

/** Presses Blue with VO-Space and sees the press reach the page, its answer held. */
const pressBlue = async (page: Page, voiceOver: Reader) => {
    await reach(page, voiceOver, 'Blue');
    await voiceOver.act();
    await expect.poll(() => page.evaluate(() => (window as unknown as FocusPage).held())).toBe(1);
};

/**
 * Releases the held answer inside a command whose window polls VoiceOver's last phrase until speech
 * rests.
 */
const answer = (page: Page, voiceOver: Reader) =>
    voiceOver.capture(() => page.evaluate(() => (window as unknown as FocusPage).release()), {
        capture: true,
    });

test('leaves the reader on the item two moves reached as the late answer lands', async ({
    page,
    voiceOver,
}) => {
    await open(page, 'Filters', FOCUS_BODY, FOCUS_SCRIPT);
    await pressBlue(page, voiceOver);
    await voiceOver.next();
    await voiceOver.next();
    const reached = await voiceOver.itemText();
    expect(reached, await spoken(voiceOver)).toContain('Under $20');
    await answer(page, voiceOver);
    await pastLanding(page);
    // Focus follows VoiceOver's cursor off the filter pressed, so nothing is lost as that filter
    // goes and design-kit moves focus nowhere.
    const record = await followedIn(page);
    expect(
        record.map((entry) => ('mark' in entry ? entry.mark : entry.focus)).slice(-4),
        JSON.stringify(record)
    ).toEqual(['blue', 'ceramic', 'under-20', 'answer']);
    expect(
        await voiceOver.itemText(),
        `VoiceOver said:\n${await spoken(voiceOver)}\nFocus moved:\n${JSON.stringify(record)}`
    ).toBe(reached);
});

test("says a count put on the status line once, beside the copy button's word", async ({
    page,
    voiceOver,
}) => {
    await open(page, 'Two parts', STATUS_BODY, STATUS_SCRIPT);
    await reach(page, voiceOver, 'Sort');
    // VO-Space, in a window that polls the last phrase until speech rests, past the settled count.
    // A repeat said back to back is logged once, since Guidepup keeps a phrase only when it differs
    // from the last, so the browser tests that record what the page says are what catch it.
    await voiceOver.act({ capture: true });
    const said = await spoken(voiceOver);
    expect(said.match(/26 results/g) ?? [], `VoiceOver said:\n${said}`).toHaveLength(1);
});
