import { type VoiceOverPlaywright as Reader, voiceOverTest as test } from '@guidepup/playwright';
import { expect, type Page } from '@playwright/test';

import { followedIn, following, mark, movedOnce, pastLanding, servePage } from '../e2e/page.js';

/*
 * The kit's focus and status pages, the pages its hand walks build, heard in VoiceOver in WebKit.
 * A late answer is held in a promise the test releases inside a reader command's capture window, so
 * it lands while VoiceOver is listening, as a real late answer does, where an answer on a timer
 * between commands would be heard only by chance. Guidepup keeps what VoiceOver says in each
 * command's window, and the focus recorder ties a heading heard to a move the page made.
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
 * record.
 */
const FOCUS_BODY = `<main>
<h1>Mugs</h1>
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
        heading.focus();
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
<h1>Results</h1>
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
    setTimeout(() => say('26 results.'), 1500);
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
 * Moves VoiceOver's cursor on from the start of the page's content until it reaches the item named,
 * failing with everything said where it never does.
 */
const reach = async (voiceOver: Reader, name: string): Promise<string> => {
    await voiceOver.navigateToWebContent();
    for (let moves = 0; moves < 12; moves += 1) {
        const item = await voiceOver.itemText();
        if (item.includes(name)) return item;
        await voiceOver.next();
    }
    throw new Error(`VoiceOver never reached ${name}. It said:\n${await spoken(voiceOver)}`);
};

/** Presses Blue with VO-Space and sees the press reach the page, its answer held. */
const pressBlue = async (page: Page, voiceOver: Reader) => {
    await reach(voiceOver, 'Blue');
    await voiceOver.act();
    await expect.poll(() => page.evaluate(() => (window as unknown as FocusPage).held())).toBe(1);
};

/** Releases the held answer inside a command whose window keeps every phrase until speech rests. */
const answer = (page: Page, voiceOver: Reader) =>
    voiceOver.capture(() => page.evaluate(() => (window as unknown as FocusPage).release()), {
        capture: true,
    });

test('says the results heading as a late answer lands focus on it', async ({ page, voiceOver }) => {
    await open(page, 'Filters', FOCUS_BODY, FOCUS_SCRIPT);
    await pressBlue(page, voiceOver);
    const { spokenPhrase, itemText } = await answer(page, voiceOver);
    const record = await followedIn(page);
    // Seen before the answer: Blue held focus, so the part had a control to keep.
    const marked = record.findIndex((entry) => 'mark' in entry);
    const before = record.slice(0, marked === -1 ? record.length : marked);
    expect(before.filter((entry) => 'focus' in entry).at(-1), JSON.stringify(record)).toEqual(
        expect.objectContaining({ focus: 'blue' })
    );
    expect
        .soft(
            spokenPhrase,
            `The answer's window held:\n${spokenPhrase}\nVoiceOver's cursor ended on:\n${itemText}`
        )
        .toContain('Results, 14 found');
    await movedOnce(page, { to: 'results-heading', after: 'answer' });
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
    expect(
        await voiceOver.itemText(),
        `VoiceOver said:\n${await spoken(voiceOver)}\nFocus moved:\n${JSON.stringify(await followedIn(page))}`
    ).toBe(reached);
});

test("says a count put on the status line once, beside the copy button's word", async ({
    page,
    voiceOver,
}) => {
    await open(page, 'Two parts', STATUS_BODY, STATUS_SCRIPT);
    await reach(voiceOver, 'Sort');
    // VO-Space, with a window that keeps every phrase until speech rests, past the settled count.
    await voiceOver.act({ capture: true });
    const said = await spoken(voiceOver);
    expect(said.match(/26 results/g) ?? [], `VoiceOver said:\n${said}`).toHaveLength(1);
});
