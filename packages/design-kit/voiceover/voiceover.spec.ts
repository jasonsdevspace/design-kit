import { type VoiceOverPlaywright as Reader, voiceOverTest as test } from '@guidepup/playwright';
import { expect, type Page } from '@playwright/test';

import {
    type Followed,
    followedIn,
    following,
    mark,
    movedOnce,
    pastLanding,
    servePage,
} from '../e2e/page.js';

/*
 * The kit's focus and status pages, the pages its hand walks build, heard in VoiceOver in WebKit.
 * A late answer is held in a promise the test releases inside a reader command's capture window, so
 * it lands while VoiceOver is listening, as a real late answer does, where an answer on a timer
 * between commands would be heard only by chance. Guidepup keeps each phrase it polls from
 * VoiceOver in a command's window, and the focus recorder ties a heading heard to a move the page
 * made.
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
 * record, which keeps where focus left as well. The page without its status words is the same
 * change with nothing said. Each call a script makes to `focus()` or `blur()` goes in a record of
 * its own, so focus that moves with no call is seen to move from outside the page.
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

const focusScript = ({
    says,
}: {
    says: boolean;
}) => `import { attachStatus, keepFocus } from './controls.js';
${following({ leaves: true })}const mark = ${mark.toString()};
window.calls = [];
for (const name of ['focus', 'blur']) {
    const own = HTMLElement.prototype[name];
    HTMLElement.prototype[name] = function (...given) {
        mark({ name: \`\${name}() on \${this.id || this.localName}\`, into: 'calls' });
        return own.apply(this, given);
    };
}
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
        ${says ? 'say(`${String(found)} results.`);' : ''}
    });
});
window.ready = true;`;

const FOCUS_SCRIPT = focusScript({ says: true });
const FOCUS_ONLY_SCRIPT = focusScript({ says: false });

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

/**
 * Releases the held answer inside a command whose window polls VoiceOver's last phrase until speech
 * rests.
 */
const answer = (page: Page, voiceOver: Reader) =>
    voiceOver.capture(() => page.evaluate(() => (window as unknown as FocusPage).release()), {
        capture: true,
    });

/**
 * Logs where focus went and which calls moved it, on a passing run as on a failing one, so the two
 * can be compared. Each time counts from the page's start, whose own time puts it beside the
 * driver's log.
 */
const logMoves = async (page: Page) => {
    const start = await page.evaluate(() => performance.timeOrigin);
    console.log(
        `Page started ${new Date(start).toISOString()}\nFocus: ${JSON.stringify(await followedIn(page))}\nCalls: ${JSON.stringify(await followedIn(page, 'calls'))}`
    );
};

/** Sees, before the answer, that Blue held focus, so the part had a control to keep. */
const keptBlue = (record: readonly Followed[]) => {
    const marked = record.findIndex((entry) => 'mark' in entry);
    const before = record.slice(0, marked === -1 ? record.length : marked);
    expect(before.filter((entry) => 'focus' in entry).at(-1), JSON.stringify(record)).toEqual(
        expect.objectContaining({ focus: 'blue' })
    );
};

test('says the results heading as a late answer with no status words lands focus on it', async ({
    page,
    voiceOver,
}) => {
    await open(page, 'Filters', FOCUS_BODY, FOCUS_ONLY_SCRIPT);
    await pressBlue(page, voiceOver);
    const { spokenPhrase } = await answer(page, voiceOver);
    await logMoves(page);
    keptBlue(await followedIn(page));
    expect
        .soft(spokenPhrase, `The answer's window held:\n${spokenPhrase}`)
        .toContain('Results, 14 found');
    await movedOnce(page, { to: 'results-heading', after: 'answer' });
});

/*
 * With the status words in the same change, the kit lands focus on the heading about 67 ms before
 * the words are put on the line, and Guidepup reads only VoiceOver's single last phrase, so the two
 * phrases cannot both be logged and either may be the one read. This page therefore asserts no
 * speech, only that focus moved once to the heading and VoiceOver's cursor ends on it. The heading
 * heard is asserted on the page with no status words and the count heard once on the status page,
 * and hearing both together stays a hand walk.
 */
test('moves focus once to the heading under the cursor as a late answer with status words lands', async ({
    page,
    voiceOver,
}) => {
    await open(page, 'Filters', FOCUS_BODY, FOCUS_SCRIPT);
    await pressBlue(page, voiceOver);
    await answer(page, voiceOver);
    await logMoves(page);
    const record = await followedIn(page);
    keptBlue(record);
    // `movedOnce` also requires focus to rest on the heading after the landing, so a run where
    // VoiceOver's cursor pushes focus off it fails here. Where focus left for nothing after the
    // answer, the cursor's place is logged beside the failure so the cause shows.
    const marked = record.findIndex((entry) => 'mark' in entry);
    for (const left of record.slice(marked + 1))
        if ('focusout' in left && left.toNothing) {
            const description = `${left.focusout} at ${left.at.toFixed(1)}, VoiceOver's cursor on ${await voiceOver.itemText()}`;
            test.info().annotations.push({ type: 'focus left for nothing', description });
            console.log(`Focus left for nothing: ${description}`);
        }
    await pastLanding(page);
    const item = await voiceOver.itemText();
    expect.soft(item, `VoiceOver's cursor ended on:\n${item}`).toContain('Results, 14 found');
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
    // VO-Space, in a window that polls the last phrase until speech rests, past the settled count.
    // A repeat said back to back is logged once, since Guidepup keeps a phrase only when it differs
    // from the last, so the browser tests that record what the page says are what catch it.
    await voiceOver.act({ capture: true });
    const said = await spoken(voiceOver);
    expect(said.match(/26 results/g) ?? [], `VoiceOver said:\n${said}`).toHaveLength(1);
});
