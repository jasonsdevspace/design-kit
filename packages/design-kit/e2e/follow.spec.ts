import { expect, type Page, test } from '@playwright/test';

import {
    follow,
    type Followed,
    followedIn,
    following,
    mark,
    movedOnce,
    servePage,
} from './page.js';

/*
 * The recorder the specs share to follow focus: each move kept in order with its time, a mark in
 * the same record, and the assertion that focus moved once after the mark, to the place named, and
 * stayed. Each wrong page fails the assertion with its own words, and a right page passes it.
 */

const BODY =
    '<!doctype html><html lang="en"><title>Focus</title>' +
    '<button id="place">Place</button><button id="other">Other</button><p>Words</p></html>';

test('keeps each move from when it runs, in order and in time, an element with no id by its tag', async ({
    page,
}) => {
    await page.setContent(BODY);
    await page.evaluate(() => {
        document.querySelector<HTMLElement>('#other')?.focus();
    });
    await page.evaluate(follow, {});
    await page.evaluate(() => {
        document.querySelector<HTMLElement>('#place')?.focus();
        const words = document.querySelector('p');
        words?.setAttribute('tabindex', '-1');
        words?.focus();
        document.querySelector<HTMLElement>('#other')?.focus();
    });
    const record = await followedIn(page);
    expect(record.map((entry) => ('focus' in entry ? entry.focus : ''))).toEqual([
        'place',
        'p',
        'other',
    ]);
    const times = record.map((entry) => entry.at);
    expect(times).toEqual(times.toSorted((first, second) => first - second));
});

test("keeps a mark from the test and one from the page's own script in the same record", async ({
    page,
}) => {
    await servePage(page, {
        title: 'Focus',
        body: '<button id="place">Place</button>',
        script: `${following()}window.mark = ${mark.toString()};
document.querySelector('#place').focus();
window.mark({ name: 'page' });`,
    });
    await expect.poll(async () => (await followedIn(page)).length).toBe(2);
    await page.evaluate(mark, { name: 'test' });
    const record = await followedIn(page);
    expect(
        record.map((entry) =>
            'mark' in entry ? `mark ${entry.mark}` : 'focus' in entry ? entry.focus : ''
        )
    ).toEqual(['place', 'mark page', 'mark test']);
});

test('keeps where focus left only where asked, and whether it left for nothing', async ({
    page,
}) => {
    await page.setContent(BODY);
    await page.evaluate(follow, {});
    await page.evaluate(follow, { into: 'left', leaves: true });
    await page.evaluate(() => {
        document.querySelector<HTMLElement>('#place')?.focus();
        document.querySelector<HTMLElement>('#other')?.focus();
        document.querySelector<HTMLElement>('#other')?.blur();
    });
    const named = (entry: Followed) =>
        'focus' in entry
            ? `focus ${entry.focus}`
            : 'focusout' in entry
              ? `focusout ${entry.focusout}${entry.toNothing ? ' to nothing' : ''}`
              : `mark ${entry.mark}`;
    expect((await followedIn(page)).map(named)).toEqual(['focus place', 'focus other']);
    const left = await followedIn(page, 'left');
    expect(left.map(named)).toEqual([
        'focus place',
        'focusout place',
        'focus other',
        'focusout other to nothing',
    ]);
    const times = left.map((entry) => entry.at);
    expect(times).toEqual(times.toSorted((first, second) => first - second));
});

test('refuses a second record under one name, and a mark with no record', async ({ page }) => {
    await page.setContent(BODY);
    await expect(page.evaluate(mark, { name: 'answer' })).rejects.toThrow(
        'No record is kept under followed.'
    );
    await page.evaluate(follow, {});
    await expect(page.evaluate(follow, {})).rejects.toThrow('A record is kept under followed');
});

type Helpers = { follow: typeof follow; mark: typeof mark };

/** Gives the page `follow` and `mark` on its window, for a script run in it to call. */
const helpers = (page: Page) =>
    page.evaluate(`window.follow = ${follow.toString()}; window.mark = ${mark.toString()};`);

const INNER = '<button id="first">First</button><button id="second">Second</button>';

const ROOTS: readonly (readonly [string, (inner: string) => Promise<Document | ShadowRoot>])[] = [
    [
        'an open shadow root',
        (inner: string) => {
            const host = document.createElement('div');
            document.body.append(host);
            const root = host.attachShadow({ mode: 'open' });
            root.innerHTML = inner;
            return Promise.resolve(root);
        },
    ],
    [
        'a frame of the page’s own origin',
        async (inner: string) => {
            const frame = document.createElement('iframe');
            frame.srcdoc = inner;
            const loaded = new Promise((resolve) => {
                frame.addEventListener('load', resolve, { once: true });
            });
            document.body.append(frame);
            await loaded;
            return frame.contentDocument as Document;
        },
    ],
];

for (const [where, within] of ROOTS)
    test(`keeps a move within ${where} under a name of its own, which the page's record misses`, async ({
        page,
    }) => {
        await page.setContent(BODY);
        await helpers(page);
        await page.evaluate(follow, {});
        const root = await page.evaluateHandle(within, INNER);
        await root.evaluate((watched: Document | ShadowRoot) => {
            watched.querySelector<HTMLElement>('#first')?.focus();
            (window as unknown as Helpers).follow({ into: 'inner', root: watched });
            watched.querySelector<HTMLElement>('#second')?.focus();
        });
        expect(await followedIn(page, 'inner')).toEqual([
            expect.objectContaining({ focus: 'second' }),
        ]);
        expect(
            (await followedIn(page)).flatMap((entry) => ('focus' in entry ? [entry.focus] : []))
        ).not.toContain('second');
    });

/**
 * Moves focus to the element with the id given after the frames given and then a task, as the kit
 * schedules a landing, or at once where no frames are given.
 */
const MOVE = `window.moveAfter = (id, count) => new Promise((done) => {
    const move = () => { document.getElementById(id).focus(); done(); };
    const next = (left) => left > 0 ? requestAnimationFrame(() => next(left - 1)) : setTimeout(move);
    if (count === undefined) move(); else next(count);
});`;

type Moving = { moveAfter: (id: string, count?: number) => Promise<void> };

/** A page that moves focus once to the place after the mark, in the frame after it. */
const right = () => {
    const { moveAfter } = window as unknown as Moving;
    (window as unknown as Helpers).mark({ name: 'answer' });
    void moveAfter('place', 1);
};

const WRONG = [
    [
        'moves twice, the second as late as the kit lands',
        () => {
            const { moveAfter } = window as unknown as Moving;
            (window as unknown as Helpers).mark({ name: 'answer' });
            void moveAfter('other').then(() => moveAfter('place', 2));
        },
        /Focus moved to other, place after the mark answer, not once to place\./,
    ],
    [
        'moves twice, the second a frame later than the kit lands',
        () => {
            const { moveAfter } = window as unknown as Moving;
            (window as unknown as Helpers).mark({ name: 'answer' });
            void moveAfter('other').then(() => moveAfter('place', 3));
        },
        /Focus moved to other, place after the mark answer, not once to place\./,
    ],
    [
        'moves before the mark',
        () => {
            void (window as unknown as Moving).moveAfter('place');
            (window as unknown as Helpers).mark({ name: 'answer' });
        },
        /Focus did not move after the mark answer\.[\s\S]*focus place\n.* mark answer$/,
    ],
    [
        'moves elsewhere',
        () => {
            (window as unknown as Helpers).mark({ name: 'answer' });
            void (window as unknown as Moving).moveAfter('other', 1);
        },
        /Focus moved to other after the mark answer, not once to place\./,
    ],
    [
        'never moves while focus already sits on the place',
        () => {
            (window as unknown as Helpers).mark({ name: 'answer' });
        },
        /Focus did not move after the mark answer\.\nThe record under followed:\n.* mark answer$/,
    ],
    [
        'moves to the place once and then takes it away',
        () => {
            const { moveAfter } = window as unknown as Moving;
            (window as unknown as Helpers).mark({ name: 'answer' });
            void moveAfter('place', 1).then(() => {
                requestAnimationFrame(() => document.getElementById('place')?.remove());
            });
        },
        /Focus moved to place after the mark answer, then to body\./,
    ],
] as const;

/** Writes the page, focuses the place first where the row says focus sits there, and follows. */
const openMoving = async (page: Page, { sitting = false } = {}) => {
    await page.setContent(BODY);
    await page.evaluate(MOVE);
    await helpers(page);
    if (sitting) await page.locator('#place').focus();
    await page.evaluate(follow, {});
};

for (const [what, wrong, words] of WRONG)
    test(`fails a page that ${what}, saying so and printing the record`, async ({ page }) => {
        await openMoving(page, { sitting: what.startsWith('never') });
        // Where focus sat on the place already, a read of where it is at the end passes.
        if (what.startsWith('never')) await expect(page.locator('#place')).toBeFocused();
        await page.evaluate(wrong);
        await expect(movedOnce(page, { to: 'place', after: 'answer' })).rejects.toThrow(words);
    });

test('passes a page that moves focus once after the mark, to the place, and leaves it there', async ({
    page,
}) => {
    await openMoving(page);
    await page.evaluate(right);
    await movedOnce(page, { to: 'place', after: 'answer' });
});

test('reads where focus ends inside an open shadow root', async ({ page }) => {
    await openMoving(page);
    await page.evaluate(() => {
        const host = document.createElement('div');
        document.body.append(host);
        const root = host.attachShadow({ mode: 'open' });
        root.innerHTML = '<button id="inside">Inside</button>';
        (window as unknown as Helpers).mark({ name: 'answer' });
        root.querySelector<HTMLElement>('#inside')?.focus();
    });
    await movedOnce(page, { to: 'inside', after: 'answer' });
});
