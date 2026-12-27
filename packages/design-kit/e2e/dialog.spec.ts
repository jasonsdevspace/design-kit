import { type Browser, expect, type Locator, type Page, test } from '@playwright/test';

import { expectNoFindings } from './audit.js';
import {
    box,
    filling,
    forceColors,
    frames,
    lengthOf,
    servePage,
    settle,
    style,
    tabKey,
    writePage,
} from './page.js';
import { footRoom } from './spacing.js';
import { doubled, textSize } from './text-size.js';

/*
 * A dialog as a page attaches it, in Chromium, WebKit and Firefox: opened over a scrim in the kit's
 * scrim color on the raised ground, named by its heading, focus moved in on open, to a title given
 * `tabindex="-1"` where nothing asks for it elsewhere, and back to what opened it on close however
 * it closes, scrolled into view where the page has scrolled away from it, a link inside an inline
 * svg among what opens it, closed by Escape and by a tap on the scrim but not by a drag out of it
 * nor by a tap that starts while it moves into place, kept open on both when asked to stay, the
 * page behind it still, the sheet at the bottom edge clear of the home indicator and scrolling
 * inside itself, rising into place unless less motion is asked for, rising again in WebKit and Firefox
 * when opened in the task that closed it, a sheet and a side panel leaving by the edge they came from
 * in Chromium and at once in the other two, a solid edge in forced colors outside WebKit, which draws none, its actions
 * stacked inside it on a 320px phone at twice the text size, no audit findings in either theme, and
 * a side panel full height at either side of the screen, by the page's direction, its foot kept
 * clear of the control in focus, with the same room above its rule as below, and a full button
 * filling the dialog, or taking a row of its own among its actions, with each line of its words
 * centered.
 */

const OPTIONS = Array.from(
    { length: 30 },
    (_, index) => `<p>Option ${String(index + 1)} for the round.</p>`
).join('');

const BODY = `<main><h1>Round 3</h1>
<p><button type="button" class="dk-button" id="end">End the game</button>
<button type="button" class="dk-button" id="options">Round options</button>
<button type="button" class="dk-button" id="must">Choose a dealer</button>
<button type="button" class="dk-button" id="leaving">Leave</button>
<button type="button" class="dk-button" id="noting">Notes</button>
<button type="button" class="dk-button" id="naming">Name</button>
<button type="button" class="dk-button" id="waiting">Wait</button>
<button type="button" class="dk-button" id="seating">Seat</button></p>
<div id="toolbar"><button type="button" class="dk-button" id="held"><span>Delegated</span></button></div>
<p><button type="button" class="dk-button" id="gone">Opens and goes</button>
<button type="button" class="dk-button" id="fallback">Where focus lands</button></p>
<svg width="160" height="40"><a href="#end-game-text" id="chart">
<text x="0" y="24">Round 3 chart</text></a></svg>
${'<p>The page behind the dialog.</p>'.repeat(40)}</main>
<dialog class="dk-dialog" id="end-game" aria-labelledby="end-game-title" aria-describedby="end-game-text">
<h2 class="dk-dialog-title" id="end-game-title">End the game now?</h2>
<p id="end-game-text">The scores so far are kept in the history.</p>
<form method="dialog" class="dk-dialog-actions">
<button type="submit" class="dk-button" value="keep">Keep playing</button>
<button type="submit" class="dk-button dk-button-accent" value="end">End the game</button>
</form></dialog>
<dialog class="dk-dialog dk-dialog-sheet" id="round-options" aria-labelledby="round-options-title">
<h2 class="dk-dialog-title" id="round-options-title" tabindex="-1" autofocus>Round options</h2>${OPTIONS}
<form method="dialog" class="dk-dialog-actions"><button type="submit" class="dk-button">Done</button></form>
</dialog>
<dialog class="dk-dialog" id="leave" aria-labelledby="leave-title">
<h2 class="dk-dialog-title" id="leave-title">Leave the game for now?</h2>
<form class="dk-close" method="dialog"><button type="submit" class="dk-button dk-button-text dk-button-quiet" value="close"><span aria-hidden="true">×</span><span class="dk-visually-hidden">Close</span></button></form>
<form method="dialog" class="dk-dialog-actions"><button type="submit" class="dk-button" value="stay">Keep playing</button></form>
</dialog>
<dialog class="dk-dialog" id="notes" aria-labelledby="notes-title">
<h2 class="dk-dialog-title" id="notes-title">Notes on the round</h2>
<form class="dk-close" method="dialog"><button type="submit" class="dk-button dk-button-text dk-button-quiet" value="close"><span aria-hidden="true">×</span><span class="dk-visually-hidden">Close</span></button></form>
<p>Ana dealt.</p>
<ul><li>Ben cut the deck.</li></ul>
</dialog>
<dialog class="dk-dialog" id="name" aria-labelledby="name-title">
<h2 class="dk-dialog-title" id="name-title">Name the new player</h2>
<form class="dk-close" method="dialog"><button type="submit" class="dk-button dk-button-text dk-button-quiet" value="close"><span aria-hidden="true">×</span><span class="dk-visually-hidden">Close</span></button></form>
<label class="dk-field"><span class="dk-field-label">Name</span><input class="dk-input" id="new-name"></label>
<form method="dialog" class="dk-dialog-actions"><button type="submit" class="dk-button" value="add">Add</button></form>
</dialog>
<dialog class="dk-dialog" id="wait" aria-labelledby="wait-title">
<h2 class="dk-dialog-title" id="wait-title">Waiting for the dealer</h2>
<form class="dk-close" method="dialog"><button type="submit" class="dk-button dk-button-text dk-button-quiet" value="close"><span aria-hidden="true">×</span><span class="dk-visually-hidden">Close</span></button></form>
<form method="dialog" class="dk-dialog-actions"><button type="submit" class="dk-button" value="deal" disabled>Deal</button></form>
</dialog>
<dialog class="dk-dialog" id="seat" aria-labelledby="seat-title">
<h2 class="dk-dialog-title" id="seat-title">Who deals?</h2>
<form class="dk-close" method="dialog"><button type="submit" class="dk-button dk-button-text dk-button-quiet" value="close"><span aria-hidden="true">×</span><span class="dk-visually-hidden">Close</span></button></form>
<fieldset><legend>Dealer</legend><label><input type="radio" name="deals" id="deals-ana"> Ana</label><label><input type="radio" name="deals" id="deals-ben" checked> Ben</label></fieldset>
<form method="dialog" class="dk-dialog-actions"><button type="submit" class="dk-button" value="done">Done</button></form>
</dialog>
<dialog class="dk-dialog" id="dealer" aria-labelledby="dealer-title">
<h2 class="dk-dialog-title" id="dealer-title">Who deals first?</h2>
<form method="dialog" class="dk-dialog-actions"><button type="submit" class="dk-button" value="ana">Ana</button></form>
</dialog>`;

const ATTACH = `import { attachDialog } from './controls.js';
const wire = (button, dialog, options) => {
    const open = attachDialog(document.querySelector(dialog), options);
    document.querySelector(button).addEventListener('click', open);
};
wire('#end', '#end-game');
wire('#options', '#round-options');
wire('#must', '#dealer', { stay: true });
wire('#leaving', '#leave');
wire('#noting', '#notes');
wire('#naming', '#name');
wire('#waiting', '#wait');
wire('#seating', '#seat');
// A link inside an inline svg, an SVG element rather than an HTML one, whose press keeps its
// focus where it was, as a chart that stops a press from selecting its words does.
wire('#chart', '#end-game');
document.querySelector('#chart').addEventListener('mousedown', (event) => event.preventDefault());
// Attached again with other options, which the same function then follows.
window.kit = { attachDialog };
// A listener on a part of the page that holds the button, as a page that delegates its clicks has.
const end = attachDialog(document.querySelector('#end-game'));
document.querySelector('#toolbar').addEventListener('click', end);
// An opener taken from the page before the dialog closes, with a place for focus to go instead.
const goes = attachDialog(document.querySelector('#round-options'), {
    returnTo: () => document.querySelector('#fallback'),
});
document.querySelector('#gone').addEventListener('click', (event) => {
    goes(event);
    event.currentTarget.remove();
});
// React hands over an event of its own, with the button as its current target.
window.openFromReact = () => {
    const button = document.querySelector('#options');
    end({ target: button.firstChild ?? button, currentTarget: button });
};
window.ready = true;`;

// The window of a page opened by `open`, which puts the kit's attachDialog on it.
type KitWindow = { kit: { attachDialog: (dialog: HTMLDialogElement) => () => void } };

const open = async (
    page: Page,
    {
        width = 390,
        height = 700,
        theme = 'light',
        css = '',
    }: {
        readonly width?: number;
        readonly height?: number;
        readonly theme?: 'light' | 'dark';
        readonly css?: string;
    } = {}
): Promise<void> => {
    await page.setViewportSize({ width, height });
    await servePage(page, { title: 'Round 3', body: BODY, script: ATTACH, theme, css });
    await page.waitForFunction(() => 'ready' in window);
};

const endGame = (page: Page): Locator => page.getByRole('dialog', { name: 'End the game now?' });
const sheet = (page: Page): Locator => page.getByRole('dialog', { name: 'Round options' });

/** A color as the page resolves it, from an element asked to take it. */
const resolved = (page: Page, color: string): Promise<string> =>
    page.evaluate((value) => {
        const probe = document.createElement('span');
        probe.style.backgroundColor = value;
        document.body.append(probe);
        const read = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return read;
    }, color);

test('opens over the scrim on the raised ground, named by its heading, with focus inside', async ({
    page,
}) => {
    for (const theme of ['light', 'dark'] as const) {
        await open(page, { theme });
        await page.locator('#end').click();
        await expect(endGame(page)).toBeVisible();
        const scrim = await endGame(page).evaluate(
            (dialog) => getComputedStyle(dialog, '::backdrop').backgroundColor
        );
        expect(scrim, theme).toBe(await resolved(page, 'var(--dk-scrim)'));
        expect((await style(endGame(page), 'background-color'))['background-color'], theme).toBe(
            await resolved(page, 'var(--dk-raised)')
        );
        expect((await style(endGame(page), 'box-shadow'))['box-shadow'], theme).not.toBe('none');
        // Focus is inside, on the answer that keeps things as they are.
        await expect(page.getByRole('button', { name: 'Keep playing' })).toBeFocused();
    }
});

test('returns focus to what opened it, however it closes', async ({ page }) => {
    await open(page);
    const opener = page.locator('#end');
    // By an answer.
    await opener.click();
    await page.getByRole('button', { name: 'Keep playing' }).click();
    await expect(endGame(page)).toBeHidden();
    await expect(opener).toBeFocused();
    expect(await page.locator('#end-game').evaluate((d: HTMLDialogElement) => d.returnValue)).toBe(
        'keep'
    );
    // By Escape.
    await opener.click();
    await page.keyboard.press('Escape');
    await expect(endGame(page)).toBeHidden();
    await expect(opener).toBeFocused();
    // By a tap on the scrim.
    await opener.click();
    await page.mouse.click(5, 5);
    await expect(endGame(page)).toBeHidden();
    await expect(opener).toBeFocused();
});

test('stays open on a tap inside it and on a drag that ends outside it', async ({ page }) => {
    await open(page);
    await page.locator('#end').click();
    const drawn = await box(endGame(page), 'the dialog');
    await page.mouse.click(drawn.x + 8, drawn.y + 8);
    await expect(endGame(page)).toBeVisible();
    await page.mouse.move(drawn.x + 8, drawn.y + 8);
    await page.mouse.down();
    await page.mouse.move(2, 2);
    await page.mouse.up();
    await expect(endGame(page)).toBeVisible();
});

test('stays open on Escape pressed twice and on the scrim when it asks to stay', async ({
    page,
}) => {
    await open(page);
    await page.locator('#must').click();
    const dealer = page.getByRole('dialog', { name: 'Who deals first?' });
    await expect(dealer).toBeVisible();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect(dealer).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(dealer).toBeVisible();
    await page.getByRole('button', { name: 'Ana' }).click();
    await expect(dealer).toBeHidden();
});

test(
    'says what an answer leads to before the answers',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await open(page);
        await page.locator('#end').click();
        await expect(endGame(page)).toHaveAccessibleDescription(
            'The scores so far are kept in the history.'
        );
    }
);

test('finds the button a press landed on from a listener on the page or an event from React', async ({
    page,
}) => {
    await open(page);
    // A press inside a button, handled by a listener on what holds it.
    await page.locator('#held span').click();
    await expect(endGame(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#held')).toBeFocused();
    // An event handed over from React, whose current target is the button.
    await page.evaluate(() => {
        (window as unknown as { openFromReact: () => void }).openFromReact();
    });
    await expect(endGame(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#options')).toBeFocused();
});

test('returns focus to a link inside an inline svg that opened it', async ({ page }) => {
    await open(page);
    const chart = page.locator('#chart');
    // Reached by the keyboard and opened by Enter.
    await chart.focus();
    await page.keyboard.press('Enter');
    await expect(endGame(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(endGame(page)).toBeHidden();
    await expect(chart).toBeFocused();
    // Pressed by pointer while another control keeps focus, which the browser hands focus back to
    // as the dialog closes, before the kit hands it on to the link.
    await page.locator('#end').focus();
    await chart.click();
    await expect(endGame(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(endGame(page)).toBeHidden();
    await expect(chart).toBeFocused();
});

test('lands a focus request asked as it closes, where its opener has gone and the browser handed focus elsewhere', async ({
    page,
}) => {
    await open(page);
    // Opened from Leave while Notes keeps focus, as a pointer's press that gives no focus leaves
    // it, so the browser hands focus back to Notes as the dialog closes.
    await page.evaluate(() => {
        const kit = (
            window as unknown as {
                kit: { attachDialog: (d: Element | null) => (from?: Element | null) => void };
            }
        ).kit;
        document.querySelector<HTMLElement>('#noting')?.focus();
        kit.attachDialog(document.querySelector('#end-game'))(document.querySelector('#leaving'));
    });
    await expect(endGame(page)).toBeVisible();
    // The opener goes while the dialog is open, then a request for the fallback is asked from
    // inside the dialog in the task that closes it.
    await page.evaluate(async () => {
        document.querySelector('#leaving')?.remove();
        const controls = '/controls.js';
        const { moveFocus } = (await import(controls)) as {
            moveFocus: (target: string) => () => void;
        };
        moveFocus('fallback');
        document.querySelector<HTMLDialogElement>('#end-game')?.close();
    });
    await expect(endGame(page)).toBeHidden();
    await expect(page.locator('#fallback')).toBeFocused();
});

test('sends focus where it is told when what opened the dialog has gone', async ({ page }) => {
    await open(page);
    await page.locator('#gone').click();
    await expect(sheet(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#fallback')).toBeFocused();
});

test('sends focus where it is told when the dialog opens with nothing focused', async ({
    page,
}) => {
    await open(page);
    // A dialog a page opens by itself, from a timer or a route, with no control holding focus.
    await page.evaluate(() => {
        (document.activeElement as HTMLElement | null)?.blur();
        const kit = (
            window as unknown as {
                kit: {
                    attachDialog: (
                        d: Element | null,
                        o: { returnTo: () => Element | null }
                    ) => () => void;
                };
            }
        ).kit;
        kit.attachDialog(document.querySelector('#round-options'), {
            returnTo: () => document.querySelector('#fallback'),
        })();
    });
    await expect(sheet(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#fallback')).toBeFocused();
});

test("sends focus where it is told when the event that opened it names the page's body", async ({
    page,
}) => {
    await open(page);
    // A key heard on the page's body, with nothing focused, opens the dialog.
    await page.evaluate(() => {
        (document.activeElement as HTMLElement | null)?.blur();
        const kit = (
            window as unknown as {
                kit: {
                    attachDialog: (
                        d: Element | null,
                        o: { returnTo: () => Element | null }
                    ) => (from: { target: EventTarget; currentTarget: EventTarget }) => void;
                };
            }
        ).kit;
        kit.attachDialog(document.querySelector('#round-options'), {
            returnTo: () => document.querySelector('#fallback'),
        })({ target: document.body, currentTarget: document.body });
    });
    await expect(sheet(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#fallback')).toBeFocused();
});

test(
    'takes the options it is attached with again, and keeps them when attached again with none',
    { tag: ['@no-webkit', '@no-firefox'] },
    async ({ page }) => {
        await open(page);
        const attachAgain = (options?: { stay: boolean }) =>
            page.evaluate((given) => {
                const kit = (
                    window as unknown as {
                        kit: {
                            attachDialog: (d: Element | null, o?: { stay: boolean }) => unknown;
                        };
                    }
                ).kit;
                kit.attachDialog(document.querySelector('#end-game'), given ?? undefined);
            }, options ?? null);
        // Options given replace the last, so a dialog attached again to stay stays.
        await attachAgain({ stay: true });
        // Attached again with none, from another part of the page, it still stays.
        await attachAgain();
        await page.locator('#end').click();
        await page.keyboard.press('Escape');
        await expect(endGame(page)).toBeVisible();
        await page.getByRole('button', { name: 'Keep playing' }).click();
        await expect(endGame(page)).toBeHidden();
        // Attached again not to stay, Escape closes it.
        await attachAgain({ stay: false });
        await page.locator('#end').click();
        await page.keyboard.press('Escape');
        await expect(endGame(page)).toBeHidden();
        // Options given replace the last whole, so options that leave out stay or set it false do not
        // stay, while an empty set gives no options and keeps the last.
        for (const given of [{}, { returnTo: true }, { stay: false }]) {
            await attachAgain({ stay: true });
            await page.evaluate((options) => {
                const kit = (
                    window as unknown as {
                        kit: {
                            attachDialog: (
                                d: Element | null,
                                o?: { returnTo?: () => Element | null; stay?: boolean }
                            ) => unknown;
                        };
                    }
                ).kit;
                kit.attachDialog(
                    document.querySelector('#end-game'),
                    'returnTo' in options
                        ? { returnTo: () => document.querySelector('main') }
                        : options
                );
            }, given);
            await page.locator('#end').click();
            await page.keyboard.press('Escape');
            if (Object.keys(given).length) {
                await expect(endGame(page), JSON.stringify(given)).toBeHidden();
            } else {
                await expect(endGame(page), JSON.stringify(given)).toBeVisible();
                await page.getByRole('button', { name: 'Keep playing' }).click();
                await expect(endGame(page)).toBeHidden();
            }
        }
    }
);

test('moves focus off a Close in the corner to the first thing after it that takes focus, or the title, with no autofocus written', async ({
    page,
}) => {
    await open(page);
    await page.locator('#leaving').click();
    await expect(page.getByRole('button', { name: 'Keep playing' })).toBeFocused();
    await page.keyboard.press('Escape');
    // A field before the answers is what the visitor came to fill in, so it takes focus first.
    await page.locator('#naming').click();
    await expect(page.locator('#new-name')).toBeFocused();
    await page.keyboard.press('Escape');
    // An answer that cannot take focus is passed over, and the title takes it, never the Close.
    await page.locator('#waiting').click();
    await expect(page.locator('#wait-title')).toBeFocused();
    await page.keyboard.press('Escape');
    // A radio group takes focus on its checked radio, where the order would reach it.
    await page.locator('#seating').click();
    await expect(page.locator('#deals-ben')).toBeFocused();
    await page.keyboard.press('Escape');
    await page.locator('#noting').click();
    await expect(page.locator('#notes-title')).toBeFocused();
    // The title had no place in the order, so it gives back the one it took once the dialog closes.
    await page.keyboard.press('Escape');
    await expect(page.locator('#notes')).toBeHidden();
    await expect(page.locator('#notes-title')).not.toHaveAttribute('tabindex');
});

for (const width of [390, 1280])
    test(`stands the same room at its foot as at its top, ending in a list or a paragraph, ${String(width)} wide`, async ({
        page,
    }) => {
        await open(page, { width });
        await page.locator('#noting').click();
        const notes = page.locator('#notes');
        const room = async () =>
            (await footRoom(notes)) -
            (await notes.evaluate((dialog) => {
                const style = getComputedStyle(dialog);
                const title = dialog.querySelector('.dk-dialog-title')?.getBoundingClientRect();
                if (!title) throw new Error('no title');
                return (
                    title.top -
                    dialog.getBoundingClientRect().top -
                    parseFloat(style.borderTopWidth) -
                    parseFloat(style.paddingTop)
                );
            }));
        // The room past each padding, at the foot and above the title, is the same.
        expect(Math.abs(await room()), 'a list').toBeLessThanOrEqual(1);
        await notes.locator('ul').evaluate((list) => {
            list.remove();
        });
        expect(Math.abs(await room()), 'a paragraph').toBeLessThanOrEqual(1);
    });

test('opens a long sheet at its top, with focus on its title', async ({ page }) => {
    await open(page);
    await page.locator('#options').click();
    await settle(sheet(page));
    await expect(page.locator('#round-options-title')).toBeFocused();
    expect(await sheet(page).evaluate((element) => element.scrollTop)).toBe(0);
});

test('keeps the page behind it still while it is open', async ({ page }) => {
    await open(page);
    await page.locator('#end').click();
    expect((await style(page.locator('html'), 'overflow-y'))['overflow-y']).toBe('hidden');
    await page.keyboard.press('Escape');
    expect((await style(page.locator('html'), 'overflow-y'))['overflow-y']).not.toBe('hidden');
});

test('draws the sheet at the bottom edge, clear of the home indicator, scrolling inside itself', async ({
    page,
}) => {
    await open(page, { css: ':root { --dk-safe-bottom: 34px; }' });
    await page.locator('#options').click();
    await settle(sheet(page));
    const drawn = await box(sheet(page), 'the sheet');
    expect(drawn.y + drawn.height).toBeCloseTo(700, 0);
    expect(drawn.width).toBe(390);
    expect(
        parseFloat((await style(sheet(page), 'padding-bottom'))['padding-bottom'] ?? '')
    ).toBeGreaterThanOrEqual(34);
    expect(
        await sheet(page).evaluate((element) => element.scrollHeight > element.clientHeight)
    ).toBe(true);
    // Its last answer is reached by scrolling inside it, and lands above the home indicator.
    await sheet(page).evaluate((element) => {
        element.scrollTop = element.scrollHeight;
    });
    const done = await box(page.getByRole('button', { name: 'Done' }), 'the last answer');
    expect(done.y + done.height).toBeLessThanOrEqual(700 - 34);
});

/**
 * The moves of the sheet, or of the dialog named, from here on, each by the property that changes and
 * the time it ran when it ended, as the browser fires them, so a rise whose rule is gone or never
 * starts is caught. Where each starts from, its first keyframe's translate, is kept as `from`.
 */
const listenForRise = (page: Page, dialog = '#round-options'): Promise<void> =>
    // By its id, since a closed dialog has no role to be found by.
    page.locator(dialog).evaluate((element) => {
        const fired: [string, string, number][] = [];
        const from: string[] = [];
        Object.assign(window, { fired, from });
        for (const type of ['transitionstart', 'transitionend'])
            element.addEventListener(type, (event) => {
                const { propertyName, elapsedTime } = event as TransitionEvent;
                // A close changes other properties too, each with an event of its own.
                if (event.target !== element || propertyName !== 'translate') return;
                fired.push([type, propertyName, elapsedTime]);
                if (type === 'transitionstart')
                    for (const animation of element.getAnimations())
                        from.push(
                            String(
                                (animation.effect as KeyframeEffect | null)?.getKeyframes()[0]?.[
                                    'translate'
                                ]
                            )
                        );
            });
    });

const fired = (page: Page): Promise<[string, string, number][]> =>
    page.evaluate(() => (window as unknown as { fired: [string, string, number][] }).fired);

test('rises the sheet into place, and opens it in place for less motion', async ({ page }) => {
    await open(page);
    await listenForRise(page);
    await page.locator('#options').click();
    // The time a transition ran is the browser's own count, so a slow run cannot change it.
    await expect
        .poll(() => fired(page))
        .toEqual([
            ['transitionstart', 'translate', 0],
            ['transitionend', 'translate', 0.25],
        ]);
    await page.keyboard.press('Escape');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await listenForRise(page);
    await page.locator('#options').click();
    await expect.poll(async () => (await fired(page)).length).toBe(2);
    const [started, ended] = await fired(page);
    expect(started?.slice(0, 2)).toEqual(['transitionstart', 'translate']);
    expect(ended?.slice(0, 2)).toEqual(['transitionend', 'translate']);
    expect(ended?.[2]).toBeLessThan(0.001);
});

/** Slows a sheet's rise and a side panel's slide so neither carries the dialog to a point at once. */
const SLOW = ':root { --dk-duration-medium: 60s; }';

/** Runs a check on a page that takes touch, as a phone's does, closing its context after. */
const touching = async (browser: Browser, check: (page: Page) => Promise<void>): Promise<void> => {
    const context = await browser.newContext({ hasTouch: true });
    try {
        await check(await context.newPage());
    } finally {
        await context.close();
    }
};

/**
 * Whether a point lands on the scrim around a dialog, outside its box as drawn at that moment,
 * read in one task so the motion cannot move the box between the two.
 */
const onScrim = (dialog: Locator, x: number, y: number): Promise<boolean> =>
    dialog.evaluate(
        (element, [left, top]) => {
            const drawn = element.getBoundingClientRect();
            return (
                document.elementFromPoint(left, top) === element &&
                (left < drawn.left || left > drawn.right || top < drawn.top || top > drawn.bottom)
            );
        },
        [x, y] as const
    );

/** Waits for a dialog to stand where it opens, past any animation of the page's own on it. */
const arrive = (dialog: Locator): Promise<unknown> =>
    dialog.evaluate((element) =>
        Promise.all(
            element
                .getAnimations()
                .filter((motion) => (motion as CSSTransition).transitionProperty === 'translate')
                .map((motion) => motion.finished)
        )
    );

/** Ends a dialog's own motion at once, so it stands where it comes to rest. */
const finish = (dialog: Locator): Promise<void> =>
    dialog.evaluate((element) => {
        for (const motion of element.getAnimations()) motion.finish();
    });

test('keeps a sheet open on a tap on the scrim during its rise, by touch and by mouse, where the sheet has not yet reached', async ({
    browser,
}) => {
    await touching(browser, async (page) => {
        await open(page, { css: SLOW });
        const opener = page.locator('#options');
        const rising = page.locator('#round-options');
        for (const how of ['touch', 'mouse'] as const) {
            const tap = (x: number, y: number) =>
                how === 'touch' ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
            if (how === 'touch') await opener.tap();
            else await opener.click();
            expect(await onScrim(rising, 195, 650), `${how}, during the rise`).toBe(true);
            await tap(195, 650);
            await expect(sheet(page), how).toBeVisible();
            // Once in place, it covers that point, and a tap on the scrim still closes it and
            // hands focus back.
            await finish(rising);
            expect(await onScrim(rising, 195, 650), `${how}, covered in place`).toBe(false);
            expect(await onScrim(rising, 195, 20), `${how}, in place`).toBe(true);
            await tap(195, 20);
            await expect(sheet(page), how).toBeHidden();
            await expect(opener, how).toBeFocused();
        }
    });
});

test('keeps a sheet open on a press that starts in its rise and lifts after it', async ({
    page,
}) => {
    await open(page, { css: SLOW });
    await page.locator('#options').click();
    const rising = page.locator('#round-options');
    expect(await onScrim(rising, 195, 20)).toBe(true);
    await page.mouse.move(195, 20);
    await page.mouse.down();
    await finish(rising);
    await page.mouse.up();
    await expect(sheet(page)).toBeVisible();
});

test('keeps a dialog open on a tap during an entrance the page writes with starting styles', async ({
    browser,
}) => {
    await touching(browser, async (page) => {
        await open(page, {
            css: '#end-game { transition: translate 60s; } @starting-style { #end-game:modal { translate: 0 100vh; } }',
        });
        await page.locator('#end').tap();
        expect(await onScrim(page.locator('#end-game'), 195, 300)).toBe(true);
        await page.touchscreen.tap(195, 300);
        await expect(endGame(page)).toBeVisible();
    });
});

/*
 * Chromium draws a sheet and a side panel leaving, so one opened again in the task that closed it has
 * not moved yet and stays in place. The other two engines take it away at once, and it opens anew.
 */
const REOPENS_ANEW = { tag: '@no-chromium' };

test(
    'guards the rise of a sheet opened again in the task that closed it',
    REOPENS_ANEW,
    async ({ browser }) => {
        await touching(browser, async (page) => {
            await open(page, { css: SLOW });
            const opener = page.locator('#options');
            const rising = page.locator('#round-options');
            await opener.tap();
            await finish(rising);
            // Opened again through the page's own button and its attachment.
            await rising.evaluate((element: HTMLDialogElement) => {
                element.close();
                document.querySelector<HTMLButtonElement>('#options')?.click();
            });
            expect(await onScrim(rising, 195, 650), 'during the rise').toBe(true);
            await page.touchscreen.tap(195, 650);
            await expect(sheet(page)).toBeVisible();
            await finish(rising);
            expect(await onScrim(rising, 195, 650), 'covered in place').toBe(false);
            await page.touchscreen.tap(195, 20);
            await expect(sheet(page)).toBeHidden();
        });
    }
);

/** Whether a point is on the scrim once a dialog at rest is closed and opened again in one task. */
const reopened = async (
    page: Page,
    id: string,
    { css, x, y }: { readonly css: string; readonly x: number; readonly y: number }
): Promise<boolean> => {
    await open(page, { css });
    const dialog = page.locator(id);
    // Opened by its function alone, so nothing had focus as it opened and closing it hands focus to
    // nothing, which would work out its style as closed.
    await dialog.evaluate((element: HTMLDialogElement) => {
        (window as unknown as KitWindow).kit.attachDialog(element)();
    });
    await finish(dialog);
    expect(await onScrim(dialog, x, y), 'in place').toBe(false);
    await dialog.evaluate((element: HTMLDialogElement) => {
        const open = (window as unknown as KitWindow).kit.attachDialog(element);
        element.close();
        open();
    });
    return onScrim(dialog, x, y);
};

test(
    'moves a sheet into place again where it is opened again in the task that closed it with nothing given focus back',
    REOPENS_ANEW,
    async ({ page }) => {
        expect(await reopened(page, '#round-options', { css: SLOW, x: 195, y: 650 })).toBe(true);
    }
);

test('moves a dialog by an entrance the page writes again, where it is opened again in the task that closed it with nothing given focus back', async ({
    page,
}) => {
    const css =
        '#end-game { transition: translate 60s; } @starting-style { #end-game:modal { translate: 0 100vh; } }';
    expect(await reopened(page, '#end-game', { css, x: 195, y: 300 })).toBe(true);
});

test('opens a dialog whose element has no getAnimations, as jsdom has none', async ({ page }) => {
    await open(page);
    await page.locator('#round-options').evaluate((element: HTMLDialogElement) => {
        Object.defineProperty(element, 'getAnimations', { value: undefined });
        (window as unknown as KitWindow).kit.attachDialog(element)();
    });
    await expect(sheet(page)).toBeVisible();
    await expect(page.locator('#round-options-title')).toBeFocused();
});

test('closes a sheet on one tap on the scrim with less motion, past a rule of the page for a dialog under the pointer', async ({
    browser,
}) => {
    await touching(browser, async (page) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await open(page, { css: 'dialog:hover { outline-color: red; }' });
        const opener = page.locator('#options');
        const resting = page.locator('#round-options');
        for (const how of ['touch', 'mouse'] as const) {
            if (how === 'touch') await opener.tap();
            else await opener.click();
            await settle(resting);
            expect(await onScrim(resting, 195, 20), how).toBe(true);
            if (how === 'touch') await page.touchscreen.tap(195, 20);
            else await page.mouse.click(195, 20);
            await expect(sheet(page), how).toBeHidden();
            await expect(opener, how).toBeFocused();
        }
    });
});

test('closes a sheet on a tap on the scrim at once where its rise is canceled', async ({
    browser,
}) => {
    await touching(browser, async (page) => {
        await open(page, { css: SLOW });
        await page.locator('#options').tap();
        const rising = page.locator('#round-options');
        await rising.evaluate((element) => {
            for (const motion of element.getAnimations()) motion.cancel();
        });
        expect(await onScrim(rising, 195, 20)).toBe(true);
        await page.touchscreen.tap(195, 20);
        await expect(sheet(page)).toBeHidden();
    });
});

test('closes a sheet on a tap on the scrim past an endless animation on what it holds or on itself', async ({
    browser,
}) => {
    await touching(browser, async (page) => {
        for (const on of ['#round-options p', '#round-options']) {
            await open(page, {
                css: `@keyframes pulse { to { opacity: 0.99; } } ${on} { animation: pulse 1s infinite; }`,
            });
            const resting = page.locator('#round-options');
            await page.locator('#options').tap();
            await arrive(resting);
            expect(await onScrim(resting, 195, 20), on).toBe(true);
            await page.touchscreen.tap(195, 20);
            await expect(sheet(page), on).toBeHidden();
        }
    });
});

test('closes a centered dialog on its first tap on the scrim', async ({ browser }) => {
    await touching(browser, async (page) => {
        await open(page);
        await page.locator('#end').tap();
        expect(await onScrim(page.locator('#end-game'), 195, 20)).toBe(true);
        await page.touchscreen.tap(195, 20);
        await expect(endGame(page)).toBeHidden();
    });
});

test('closes a sheet on Escape during a long rise', async ({ page }) => {
    await open(page, { css: ':root { --dk-duration-medium: 2s; }' });
    await page.locator('#options').click();
    const rising = page.locator('#round-options');
    expect(
        await rising.evaluate((element) =>
            element.getAnimations().some((motion) => motion.playState === 'running')
        )
    ).toBe(true);
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
});

test('keeps a sheet open on a click with no press before it during its rise, as a screen reader or a switch gives', async ({
    page,
}) => {
    await open(page, { css: SLOW });
    await page.locator('#options').click();
    await page.locator('#round-options').evaluate((element: HTMLDialogElement) => {
        element.click();
    });
    await expect(sheet(page)).toBeVisible();
});

for (const theme of ['light', 'dark'] as const) {
    test(
        `has no audit findings in the ${theme} theme, open`,
        { tag: ['@no-webkit', '@no-firefox'] },
        async ({ page }) => {
            await open(page, { theme });
            await page.locator('#end').click();
            await expectNoFindings(page);
            await page.keyboard.press('Escape');
            await page.locator('#options').click();
            await settle(sheet(page));
            await expectNoFindings(page);
        }
    );
}

test('pads a dialog and a sheet by the smaller space on a phone, the sheet still clear of the home indicator', async ({
    page,
}) => {
    for (const [width, room, app] of [
        [390, 16, false],
        [1280, 24, false],
        // On a page that holds an app, at the phone's padding at every width.
        [1280, 16, true],
    ] as const) {
        await open(page, { width, css: ':root { --dk-safe-bottom: 34px; }' });
        if (app)
            await page.evaluate(() => {
                const frame = document.createElement('div');
                frame.className = 'dk-app';
                document.body.prepend(frame);
            });
        for (const [opener, opened] of [
            ['#end', page.locator('#end-game')],
            ['#options', sheet(page)],
        ] as const) {
            await page.locator(opener).click();
            await settle(opened);
            const padded = await style(opened, 'padding-top', 'padding-left', 'padding-bottom');
            expect(padded['padding-top'], `${String(width)}, app: ${String(app)}, ${opener}`).toBe(
                `${String(room)}px`
            );
            expect(padded['padding-left'], `${String(width)}, ${opener}`).toBe(`${String(room)}px`);
            expect(padded['padding-bottom'], `${String(width)}, ${opener}`).toBe(
                `${String(opener === '#options' ? room + 34 : room)}px`
            );
            await page.keyboard.press('Escape');
            await expect(opened).not.toBeVisible();
        }
    }
});

test("takes an app's sizes on a wide screen by its class where a page writes it apart from the frame", async ({
    page,
}) => {
    // A dialog a page portals to the body, beside the wrapper that holds its frame.
    const apart = (classes: string) =>
        `<div id="root"><div class="dk-app"><header class="dk-app-bar"><h1 class="dk-app-title">Play</h1></header>` +
        `<main class="dk-app-body" tabindex="0"><p>Pick a game.</p></main></div></div>` +
        `<dialog class="${classes}" aria-labelledby="apart-title"><h2 class="dk-dialog-title" id="apart-title">Rename</h2>` +
        `<div class="dk-field"><label class="dk-field-label" for="apart-name">Name</label><input class="dk-input" id="apart-name"></div>` +
        `<div class="dk-dialog-actions"><button type="button" class="dk-button dk-button-accent" id="apart-save">Save</button></div></dialog>`;
    const read = async (classes: string) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await servePage(page, { title: 'Play', body: apart(classes) });
        await page.locator('dialog').evaluate((dialog: HTMLDialogElement) => {
            dialog.showModal();
        });
        return [
            (await style(page.locator('#apart-name'), 'min-height'))['min-height'],
            (await style(page.locator('dialog'), 'padding-left'))['padding-left'],
            ...Object.values(await style(page.locator('#apart-save'), 'min-height', 'flex-grow')),
        ];
    };
    expect(await read('dk-dialog')).toEqual(['36px', '24px', '36px', '0']);
    expect(await read('dk-dialog dk-dialog-app')).toEqual(['44px', '16px', '44px', '1']);
});

test('draws a solid edge round an open dialog in forced colors, where its shadow is gone', async ({
    page,
    browserName,
}) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colors to draw');
    await forceColors(page);
    await open(page);
    await page.locator('#end').click();
    await expect(endGame(page)).toBeVisible();
    const edge = await endGame(page).evaluate((element) => {
        const style = getComputedStyle(element);
        return [style.borderTopStyle, style.borderTopWidth];
    });
    expect(edge).toEqual(['solid', '1px']);
});

test('stacks its actions inside it on a 320px phone at twice the text size', async ({ page }) => {
    await open(page, { width: 320 });
    await textSize(page, 2);
    await page.locator('#end').click();
    const drawn = await box(endGame(page), 'the dialog');
    for (const name of ['Keep playing', 'End the game']) {
        const action = await box(endGame(page).getByRole('button', { name }), name);
        expect(action.x, name).toBeGreaterThanOrEqual(drawn.x - 0.5);
        expect(action.x + action.width, name).toBeLessThanOrEqual(drawn.x + drawn.width + 0.5);
    }
    // Stacked, one under the other.
    const keep = await box(endGame(page).getByRole('button', { name: 'Keep playing' }), 'keep');
    const end = await box(endGame(page).getByRole('button', { name: 'End the game' }), 'end');
    expect(end.y).toBeGreaterThanOrEqual(keep.y + keep.height);
});

/**
 * A page with a frame of its own origin that holds a dialog, with a Close in its corner, and the
 * button that opens it, drawn with the kit's sheet, which the page attaches from outside the frame
 * with a place of the page's own for focus to go where nothing else takes it. The page also makes a
 * button and moves it into the frame, so it keeps the page's prototype, and has buttons of its own,
 * one that opens the dialog and one a visitor moves to while it is open.
 */
const FRAMED = `<main><h1>Round 3</h1>
<p><button type="button" class="dk-button" id="from-page">End from the page</button>
<button type="button" class="dk-button" id="elsewhere">Scores</button>
<button type="button" class="dk-button" id="fallback">Where focus lands</button></p>
<iframe title="Round" srcdoc="${`<link rel=stylesheet href=/kit.css>
<button type=button class=dk-button id=inner>End the game</button>
<dialog class=dk-dialog id=end-game aria-labelledby=end-game-title>
<h2 class=dk-dialog-title id=end-game-title>End the game now?</h2>
<form class=dk-close method=dialog><button type=submit class="dk-button dk-button-text dk-button-quiet" value=close><span aria-hidden=true>×</span><span class=dk-visually-hidden>Close</span></button></form>
<p>The scores so far are kept.</p>
<form method=dialog class=dk-dialog-actions><button type=submit class=dk-button>Keep playing</button></form>
</dialog>`
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')}"></iframe></main>`;

/*
 * The page's script. The page's own opener opens the dialog as `how` says: from the event, from
 * the button itself, or with nothing, where the dialog reads what had focus.
 */
const ATTACH_FRAMED = `import { attachDialog } from './controls.js';
const frame = document.querySelector('iframe');
const dialogIn = () => frame.contentDocument?.querySelector('dialog');
if (!dialogIn() || frame.contentDocument.readyState !== 'complete')
    await new Promise((loaded) => frame.addEventListener('load', loaded, { once: true }));
const open = attachDialog(dialogIn(), { returnTo: () => document.querySelector('#fallback') });
window.framedDialog = dialogIn();
const inner = frame.contentDocument;
const moved = document.createElement('button');
moved.type = 'button';
moved.className = 'dk-button';
moved.id = 'moved';
moved.textContent = 'Moved';
inner.body.prepend(moved);
// Each press leaves focus where it was, as Safari's press of a button does in every engine, so the
// dialog finds its opener from the event and not from what the browser hands focus back to.
for (const opener of [inner.querySelector('#inner'), moved]) {
    opener.addEventListener('mousedown', (event) => event.preventDefault());
    opener.addEventListener('click', open);
}
window.how = 'event';
const fromPage = document.querySelector('#from-page');
fromPage.addEventListener('click', (event) =>
    window.how === 'none' ? open() : open(window.how === 'button' ? fromPage : event)
);
window.ready = true;`;

/** Opens the page whose frame holds the dialog, attached from the page. */
const openFramed = async (page: Page): Promise<void> => {
    await page.setViewportSize({ width: 390, height: 700 });
    await servePage(page, {
        title: 'Round 3',
        body: FRAMED,
        script: ATTACH_FRAMED,
        css: 'iframe { inline-size: 360px; block-size: 480px; }',
    });
    await page.waitForFunction(() => 'ready' in window);
};

const framedDialog = (page: Page): Locator =>
    page.frameLocator('iframe').getByRole('dialog', { name: 'End the game now?' });

for (const [what, id] of [
    ['a button in the frame', '#inner'],
    ['a button the page made and moved into the frame', '#moved'],
] as const) {
    test(`hands focus back to ${what} that opened it, attached inside a frame from the page`, async ({
        page,
    }) => {
        await openFramed(page);
        const frame = page.frameLocator('iframe');
        const opener = frame.locator(id);
        const dialog = framedDialog(page);
        // By an answer, focus having moved off the Close in its corner to the answer as it opened.
        await opener.click();
        await expect(dialog).toBeVisible();
        const answer = frame.getByRole('button', { name: 'Keep playing' });
        await expect(answer).toBeFocused();
        await answer.click();
        await expect(dialog).toBeHidden();
        await expect(page.locator('iframe')).toBeFocused();
        await expect(opener).toBeFocused();
        // By Escape, from the opener that has focus, which its press leaves there.
        await opener.click();
        await expect(dialog).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(page.locator('iframe')).toBeFocused();
        await expect(opener).toBeFocused();
        // By the Close in its corner.
        await opener.click();
        await expect(dialog).toBeVisible();
        await frame.getByRole('button', { name: 'Close' }).click();
        await expect(dialog).toBeHidden();
        await expect(opener).toBeFocused();
    });
}

for (const key of ['Enter', ' '] as const) {
    test(`hands focus back to the button in the frame that opened it by ${key === ' ' ? 'Space' : key}, attached inside a frame from the page`, async ({
        page,
    }) => {
        await openFramed(page);
        const opener = page.frameLocator('iframe').locator('#inner');
        await opener.focus();
        await page.keyboard.press(key);
        await expect(framedDialog(page)).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(framedDialog(page)).toBeHidden();
        await expect(page.locator('iframe')).toBeFocused();
        await expect(opener).toBeFocused();
    });
}

for (const how of ['event', 'button', 'none'] as const) {
    test(`hands focus back to the page's own button that opened a dialog inside a frame, handed ${how === 'none' ? 'nothing' : `the ${how}`}`, async ({
        page,
    }) => {
        await openFramed(page);
        await page.evaluate((given) => {
            (window as unknown as { how: string }).how = given;
        }, how);
        const opener = page.locator('#from-page');
        await opener.focus();
        await page.keyboard.press('Enter');
        await expect(framedDialog(page)).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(framedDialog(page)).toBeHidden();
        await expect(opener).toBeFocused();
    });
}

test('closes a dialog inside a frame on one tap on the scrim with less motion, past a rule of the frame for a dialog under the pointer', async ({
    browser,
}) => {
    await touching(browser, async (page) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await openFramed(page);
        // The rule sits in the frame, so the transition it starts is one of the frame's own.
        await page.evaluate(() => {
            const { framedDialog } = window as unknown as { framedDialog: HTMLDialogElement };
            const rule = framedDialog.ownerDocument.createElement('style');
            rule.textContent = 'dialog:hover { outline-color: red; }';
            framedDialog.ownerDocument.head.append(rule);
        });
        const frame = page.frameLocator('iframe');
        const opener = frame.locator('#inner');
        const resting = frame.locator('#end-game');
        const at = await box(page.locator('iframe'), 'the frame');
        for (const how of ['touch', 'mouse'] as const) {
            if (how === 'touch') await opener.tap();
            else await opener.click();
            await settle(resting);
            expect(await onScrim(resting, 5, 5), how).toBe(true);
            if (how === 'touch') await page.touchscreen.tap(at.x + 5, at.y + 5);
            else await page.mouse.click(at.x + 5, at.y + 5);
            await expect(framedDialog(page), how).toBeHidden();
        }
    });
});

test('leaves focus on the page where a visitor moved it, as the page closes a dialog inside a frame', async ({
    page,
}) => {
    await openFramed(page);
    await page.frameLocator('iframe').locator('#inner').click();
    await expect(framedDialog(page)).toBeVisible();
    // The frame's dialog makes only the frame inert, so the visitor reaches the page around it.
    const elsewhere = page.locator('#elsewhere');
    await elsewhere.focus();
    await page.evaluate(() => {
        (window as unknown as { framedDialog: HTMLDialogElement }).framedDialog.close();
    });
    await expect(framedDialog(page)).toBeHidden();
    await expect(elsewhere).toBeFocused();
});

test('leaves focus on the page where a visitor clicked its blank space, as the page closes a dialog inside a frame', async ({
    page,
}) => {
    await openFramed(page);
    await page.frameLocator('iframe').locator('#inner').click();
    await expect(framedDialog(page)).toBeVisible();
    // A click on the page's heading, which takes no focus, leaves focus on the page's body.
    await page.locator('h1').click();
    await page.evaluate(() => {
        (window as unknown as { framedDialog: HTMLDialogElement }).framedDialog.close();
    });
    await expect(framedDialog(page)).toBeHidden();
    await expect(page.locator('iframe')).not.toBeFocused();
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

/**
 * A page with a dialog of its own, holding a frame with a button, a place for focus to go where
 * nothing else takes it, a button that opens the dialog, and a frame of the page's own origin whose
 * body is an editor, editable or in design mode.
 */
const EDITOR = `<main><h1>Notes</h1>
<p><button type="button" class="dk-button" id="ask-button">Save</button>
<button type="button" class="dk-button" id="fallback">Where focus lands</button></p>
<iframe title="Editor" srcdoc="<p>Ana dealt.</p>"></iframe></main>
<dialog class="dk-dialog" id="ask" aria-labelledby="ask-title">
<h2 class="dk-dialog-title" id="ask-title">Save the notes?</h2>
<iframe title="Preview" srcdoc="<button type=button id=held>Preview</button>"></iframe>
<form method="dialog" class="dk-dialog-actions"><button type="submit" class="dk-button">Keep editing</button></form>
</dialog>`;

const ATTACH_EDITOR = (design: boolean) => `import { attachDialog } from './controls.js';
const frames = [...document.querySelectorAll('iframe')];
await Promise.all(
    frames.map((frame) =>
        frame.contentDocument?.readyState === 'complete' && frame.contentDocument.body.firstChild
            ? undefined
            : new Promise((loaded) => frame.addEventListener('load', loaded, { once: true }))
    )
);
const editor = frames[0].contentDocument;
if (${String(design)}) editor.designMode = 'on';
else editor.body.contentEditable = 'true';
window.controller = new AbortController();
window.ask = attachDialog(document.querySelector('#ask'), {
    returnTo: () => document.querySelector('#fallback'),
    signal: controller.signal,
});
document.querySelector('#ask-button').addEventListener('click', ask);
window.ready = true;`;

for (const design of [false, true]) {
    test(`hands focus back to a frame's editor, ${design ? 'in design mode' : 'editable'}, that had focus as the page opened a dialog`, async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 700 });
        await servePage(page, { title: 'Notes', body: EDITOR, script: ATTACH_EDITOR(design) });
        await page.waitForFunction(() => 'ready' in window);
        const editor = page.frameLocator('iframe[title="Editor"]').locator('body');
        await editor.click();
        await expect(editor).toBeFocused();
        // The page opens the dialog from a shortcut of its own, with nothing handed over.
        await page.evaluate(() => {
            (window as unknown as { ask: () => void }).ask();
        });
        await expect(page.getByRole('dialog', { name: 'Save the notes?' })).toBeVisible();
        await page.getByRole('button', { name: 'Keep editing' }).focus();
        await page.keyboard.press('Enter');
        await expect(page.getByRole('dialog', { name: 'Save the notes?' })).toBeHidden();
        await expect(page.locator('#fallback')).not.toBeFocused();
        await expect(page.locator('iframe[title="Editor"]')).toBeFocused();
        await expect(editor).toBeFocused();
    });
}

test('hands focus back to its opener as it is taken down with focus on a control in a frame it holds', async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await servePage(page, { title: 'Notes', body: EDITOR, script: ATTACH_EDITOR(false) });
    await page.waitForFunction(() => 'ready' in window);
    const opener = page.locator('#ask-button');
    await opener.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Save the notes?' })).toBeVisible();
    await page.frameLocator('iframe[title="Preview"]').locator('#held').focus();
    await page.evaluate(() => {
        (window as unknown as { controller: AbortController }).controller.abort();
    });
    await expect(page.getByRole('dialog', { name: 'Save the notes?' })).toBeHidden();
    await expect(opener).toBeFocused();
});

test('hands focus back to the button that opened a dialog in a frame inside a frame, attached from the page', async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await servePage(page, {
        title: 'Round 3',
        body: '<main><h1>Round 3</h1><iframe title="Round"></iframe></main>',
        css: 'iframe { inline-size: 360px; block-size: 480px; }',
        script: `import { attachDialog } from './controls.js';
const loaded = (frame) => new Promise((done) => frame.addEventListener('load', done, { once: true }));
const outer = document.querySelector('iframe');
const outerLoaded = loaded(outer);
outer.srcdoc = '<p>Round 3</p>';
await outerLoaded;
const inner = outer.contentDocument.createElement('iframe');
inner.title = 'Scores';
inner.style.cssText = 'inline-size: 340px; block-size: 400px';
inner.srcdoc =
    '<link rel=stylesheet href=/kit.css><button type=button id=deep>End the game</button>' +
    '<dialog class=dk-dialog aria-labelledby=t><h2 class=dk-dialog-title id=t>End the game now?</h2>' +
    '<form method=dialog class=dk-dialog-actions><button type=submit class=dk-button>Keep playing</button></form></dialog>';
const innerLoaded = loaded(inner);
outer.contentDocument.body.append(inner);
await innerLoaded;
const open = attachDialog(inner.contentDocument.querySelector('dialog'));
inner.contentDocument.querySelector('#deep').addEventListener('click', open);
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    const inner = page.frameLocator('iframe').frameLocator('iframe');
    const opener = inner.locator('#deep');
    await opener.focus();
    await page.keyboard.press('Enter');
    await expect(inner.getByRole('dialog', { name: 'End the game now?' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(inner.getByRole('dialog', { name: 'End the game now?' })).toBeHidden();
    await expect(page.locator('iframe')).toBeFocused();
    await expect(opener).toBeFocused();
});

test("hands focus back to the button in a frame that opened the page's own dialog, where focus is handed to that frame with nothing focused in it", async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await servePage(page, {
        title: 'Notes',
        body:
            '<main><h1>Notes</h1><button type="button" id="fallback">Where focus lands</button>' +
            '<iframe title="Notes" srcdoc="<button type=button id=far>Save</button>"></iframe></main>' +
            '<dialog class="dk-dialog" id="ask" aria-labelledby="ask-title"><h2 class="dk-dialog-title" id="ask-title">Save the notes?</h2>' +
            '<form method="dialog" class="dk-dialog-actions"><button type="submit" class="dk-button">Keep editing</button></form></dialog>',
        script: `import { attachDialog } from './controls.js';
const frame = document.querySelector('iframe');
if (frame.contentDocument?.readyState !== 'complete' || !frame.contentDocument.querySelector('#far'))
    await new Promise((loaded) => frame.addEventListener('load', loaded, { once: true }));
const open = attachDialog(document.querySelector('#ask'), {
    returnTo: () => document.querySelector('#fallback'),
});
frame.contentDocument.querySelector('#far').addEventListener('click', open);
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    const opener = page.frameLocator('iframe').locator('#far');
    await opener.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Save the notes?' })).toBeVisible();
    // The dialog closes and focus is handed to the frame with nothing focused in it, as an engine's
    // own handback may leave it, before the close event.
    await page.evaluate(() => {
        document.querySelector<HTMLDialogElement>('#ask')?.close();
        document
            .querySelector('iframe')
            ?.contentDocument?.querySelector<HTMLElement>('#far')
            ?.blur();
    });
    await expect(page.getByRole('dialog', { name: 'Save the notes?' })).toBeHidden();
    await expect(page.locator('iframe')).toBeFocused();
    await expect(opener).toBeFocused();
});

test('works for a dialog copied from a template and attached before the page takes it in', async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await servePage(page, {
        title: 'Round 3',
        body:
            '<main><h1>Round 3</h1><button type="button" class="dk-button" id="drawn-opener">End the game</button></main>' +
            '<template id="drawn"><dialog class="dk-dialog" id="drawn-dialog" aria-labelledby="drawn-title"><h2 class="dk-dialog-title" id="drawn-title">End the game now?</h2>' +
            '<form method="dialog" class="dk-dialog-actions"><button type="submit" class="dk-button">Keep playing</button></form></dialog></template>',
        script: `import { attachDialog } from './controls.js';
// The copy belongs to the template's document, which has no window, until the page takes it in.
const copy = document.querySelector('#drawn').content.cloneNode(true);
const open = attachDialog(copy.querySelector('dialog'));
document.body.append(copy);
document.querySelector('#drawn-opener').addEventListener('click', open);
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    const opener = page.locator('#drawn-opener');
    await opener.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'End the game now?' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'End the game now?' })).toBeHidden();
    await expect(opener).toBeFocused();
});

/** A dialog that asks before a round is deleted, with one answer that closes it. */
const CONFIRM =
    '<dialog class="dk-dialog" id="confirm" aria-labelledby="confirm-title"><h2 class="dk-dialog-title" id="confirm-title">Delete the round?</h2>' +
    '<form method="dialog" class="dk-dialog-actions"><button type="submit" class="dk-button">Keep it</button></form></dialog>';

test('hands focus to the main content without scrolling the page, where the page removed what opened it', async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await servePage(page, {
        title: 'Rounds',
        body: `<main tabindex="-1" id="home"><h1>Rounds</h1>${Array.from(
            { length: 40 },
            (_, index) => `<p>Round ${String(index + 1)} was played.</p>`
        ).join(
            ''
        )}<button type="button" class="dk-button" id="delete">Delete round 40</button>${Array.from(
            { length: 40 },
            (_, index) => `<p>Round ${String(index + 41)} is to come.</p>`
        ).join('')}</main>${CONFIRM}`,
        script: `import { attachDialog } from './controls.js';
const ask = attachDialog(document.querySelector('#confirm'));
document.querySelector('#delete').addEventListener('click', ask);
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    // The rows after the button keep the page as tall once it goes, so only focus could scroll it.
    await page.locator('#delete').click();
    await expect(page.getByRole('dialog', { name: 'Delete the round?' })).toBeVisible();
    const before = await page.evaluate(() => window.scrollY);
    expect(before).toBeGreaterThan(0);
    await page.evaluate(() => document.querySelector('#delete')?.remove());
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Delete the round?' })).toBeHidden();
    await expect(page.locator('#home')).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test("hands focus to the app frame's body as a dialog opened with nothing focused closes", async ({
    page,
}) => {
    await servePage(page, {
        title: 'Welcome',
        body: `<div class="dk-app"><main class="dk-app-body" id="app-body" tabindex="0"><h1>Welcome</h1></main></div>${CONFIRM}`,
        script: `import { attachDialog } from './controls.js';
window.ask = attachDialog(document.querySelector('#confirm'));
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await page.evaluate(() => {
        (window as unknown as { ask: () => void }).ask();
    });
    await expect(page.getByRole('dialog', { name: 'Delete the round?' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Delete the round?' })).toBeHidden();
    await expect(page.locator('#app-body')).toBeFocused();
});

test("hands focus to the page's main content, not the frame's, where a dialog inside a frame was opened from the page's control the page removed", async ({
    page,
}) => {
    await servePage(page, {
        title: 'Rounds',
        body: `<main tabindex="-1" id="home"><h1>Rounds</h1><button type="button" class="dk-button" id="delete">Delete the round</button><iframe title="Round" srcdoc="<!doctype html><title>Round</title><link rel=stylesheet href=/kit.css><main tabindex=-1 id=frame-home><p>Round 3</p></main>${CONFIRM.replaceAll('"', '')}"></iframe></main>`,
        script: `import { attachDialog } from './controls.js';
const frame = document.querySelector('iframe');
if (frame.contentDocument?.title !== 'Round')
    await new Promise((loaded) => frame.addEventListener('load', loaded, { once: true }));
const ask = attachDialog(frame.contentDocument.querySelector('#confirm'));
document.querySelector('#delete').addEventListener('click', ask);
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await page.locator('#delete').click();
    const dialog = page.frameLocator('iframe').getByRole('dialog', { name: 'Delete the round?' });
    await expect(dialog).toBeVisible();
    await page.evaluate(() => document.querySelector('#delete')?.remove());
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.locator('#home')).toBeFocused();
});

/*
 * A page that styles its scrollbar, which WebKit then draws beside the content, taking room, so the
 * page's `overflow: hidden` coming off as the dialog closes moves its layout in the engine that
 * loses a focus's scroll to a layout that moves the page.
 */
test.describe('with a scrollbar beside the content', () => {
    const ROUNDS = Array.from(
        { length: 60 },
        (_, index) => `<p>Round ${String(index + 1)} of the game so far.</p>`
    ).join('');

    test('scrolls the opener into view as it hands focus back with the page scrolled away from it', async ({
        page,
        browserName,
    }) => {
        await page.setViewportSize({ width: 390, height: 700 });
        await servePage(page, {
            title: 'Round 3',
            body: `<style>::-webkit-scrollbar { width: 16px; background: #ccc; }
::-webkit-scrollbar-thumb { background: #666; }</style>
<main><h1>Round 3</h1><button type="button" class="dk-button" id="end">End the game</button>
${ROUNDS}<button type="button" class="dk-button" id="far">Far</button></main>
<dialog class="dk-dialog" id="end-game" aria-labelledby="end-title">
<h2 class="dk-dialog-title" id="end-title">End the game now?</h2>
<form method="dialog" class="dk-dialog-actions"><button type="submit" class="dk-button" value="keep">Keep playing</button></form>
</dialog>`,
            script: `import { attachDialog } from './controls.js';
const open = attachDialog(document.querySelector('#end-game'));
// Opened from far down the page, naming an opener above the view.
window.openFromEnd = () => {
    const opener = document.querySelector('#end');
    open({ target: opener, currentTarget: opener });
};
window.ready = true;`,
        });
        await page.waitForFunction(() => 'ready' in window);
        const opener = page.locator('#end');
        const inView = (): Promise<boolean> =>
            opener.evaluate((element) => {
                const { top, bottom } = element.getBoundingClientRect();
                return top >= 0 && bottom <= window.innerHeight;
            });
        await page.locator('#far').focus();
        const scrollbar = (): Promise<number> =>
            page.evaluate(() => window.innerWidth - document.documentElement.clientWidth);
        // WebKit draws the styled scrollbar beside the content. Chromium, with Playwright's flag
        // that hides scrollbars, and Firefox, which draws them over the content, give it no room.
        const besideContent = browserName === 'webkit';
        if (besideContent) expect(await scrollbar()).toBeGreaterThan(0);
        expect(await inView()).toBe(false);
        await page.evaluate(() => {
            (window as unknown as { openFromEnd: () => void }).openFromEnd();
        });
        await expect(page.getByRole('button', { name: 'Keep playing' })).toBeFocused();
        // The page's scrollbar is gone while the modal holds its overflow, and comes back as it
        // closes, which moves the page's layout in the task that hands focus back.
        if (besideContent) expect(await scrollbar()).toBe(0);
        await page.keyboard.press('Escape');
        await expect(endGame(page)).toBeHidden();
        if (besideContent) expect(await scrollbar()).toBeGreaterThan(0);
        await expect(opener).toBeFocused();
        await expect.poll(inView).toBe(true);
        await frames(page);
        expect(await inView()).toBe(true);
    });
});

/** A Close in a dialog's corner, which closes it with no script. */
const SIDE_CLOSE =
    '<form class="dk-close" method="dialog"><button type="submit" class="dk-button dk-button-text dk-button-quiet" value="close"><span aria-hidden="true">×</span><span class="dk-visually-hidden">Close</span></button></form>';

/** More choices than a phone's screen holds, so the panel scrolls under its foot. */
const BRANDS = Array.from(
    { length: 24 },
    (_, index) =>
        `<label class="dk-choice"><input type="checkbox" id="brand-${String(index + 1)}" name="brand" value="${String(index + 1)}"><span class="dk-choice-words">Brand ${String(index + 1)}</span></label>`
).join('');

/**
 * A page of results with a list of filters that opens from the start of the line and a cart that
 * opens from its end, each its title first, with `tabindex="-1"` and `autofocus`, and a Close in
 * its corner, the filters' actions at its foot.
 */
const SIDE_BODY = `<main><h1>Results</h1>
<p><button type="button" class="dk-button" id="filters-button">Filters</button>
<button type="button" class="dk-button" id="cart-button">Cart</button>
<button type="button" class="dk-button" id="sheet-button">Sort</button></p>
${'<p>A result.</p>'.repeat(40)}</main>
<dialog class="dk-dialog dk-dialog-side" id="filters" aria-labelledby="filters-title">
<h2 class="dk-dialog-title" id="filters-title" tabindex="-1" autofocus>Filters</h2>
${SIDE_CLOSE}
<fieldset class="dk-field dk-choice-field"><legend class="dk-field-label">Brand</legend><div class="dk-choices">${BRANDS}</div></fieldset>
<form method="dialog" class="dk-dialog-actions"><button type="submit" class="dk-button" value="clear">Clear</button><button type="submit" class="dk-button dk-button-accent" value="show">Show results</button></form>
</dialog>
<dialog class="dk-dialog dk-dialog-side-end" id="cart" aria-labelledby="cart-title">
<h2 class="dk-dialog-title" id="cart-title" tabindex="-1" autofocus>Cart</h2>
${SIDE_CLOSE}
<p>Two items, ready to check out.</p>
<form method="dialog" class="dk-dialog-actions"><button type="submit" class="dk-button dk-button-accent" value="check-out">Check out</button></form>
</dialog>
<dialog class="dk-dialog dk-dialog-sheet" id="sheet" aria-labelledby="sheet-title">
<h2 class="dk-dialog-title" id="sheet-title" tabindex="-1" autofocus>Sort</h2>
<p>By price, low to high.</p>
<form method="dialog" class="dk-dialog-actions"><button type="submit" class="dk-button">Done</button></form>
</dialog>`;

const ATTACH_SIDE = `import { attachDialog } from './controls.js';
for (const [button, dialog] of [['#filters-button', '#filters'], ['#cart-button', '#cart'], ['#sheet-button', '#sheet']])
    document.querySelector(button).addEventListener('click', attachDialog(document.querySelector(dialog)));
window.ready = true;`;

const openSides = async (
    page: Page,
    {
        width = 390,
        height = 700,
        theme = 'light',
        dir,
        css = '',
    }: {
        readonly width?: number;
        readonly height?: number;
        readonly theme?: 'light' | 'dark';
        readonly dir?: 'ltr' | 'rtl';
        readonly css?: string;
    } = {}
): Promise<void> => {
    await page.setViewportSize({ width, height });
    await servePage(page, {
        title: 'Results',
        body: SIDE_BODY,
        script: ATTACH_SIDE,
        theme,
        css,
        ...(dir ? { dir } : {}),
    });
    await page.waitForFunction(() => 'ready' in window);
};

const filters = (page: Page): Locator => page.locator('#filters');
const cart = (page: Page): Locator => page.locator('#cart');

/**
 * Checks a side panel, once it comes to rest, stands flush on the screen's side given, from its top
 * to its foot, so a test of what it does never passes on a dialog drawn in the middle.
 */
const atItsSide = async (page: Page, panel: Locator, side: 'left' | 'right'): Promise<void> => {
    await expect(panel).toBeVisible();
    await settle(panel);
    const drawn = await box(panel, 'the side panel');
    const view = page.viewportSize();
    if (!view) throw new Error('expected a viewport');
    expect(drawn.y, 'its top').toBeCloseTo(0, 0);
    expect(drawn.height, 'its height').toBeCloseTo(view.height, 0);
    if (side === 'left') expect(drawn.x, 'its left').toBeCloseTo(0, 0);
    else expect(drawn.x + drawn.width, 'its right').toBeCloseTo(view.width, 0);
};

/** Each form that moves, the button that opens it, the direction read and the edge it leaves by. */
const LEAVING = [
    ['#filters', '#filters-button', 'ltr', 'left'],
    ['#filters', '#filters-button', 'rtl', 'right'],
    ['#cart', '#cart-button', 'ltr', 'right'],
    ['#cart', '#cart-button', 'rtl', 'left'],
    ['#sheet', '#sheet-button', 'ltr', 'bottom'],
] as const;

/** Where a dialog stands, how much of its scrim is drawn and whether anything of it is drawn. */
const standing = (dialog: Locator) =>
    dialog.evaluate((element) => {
        const { left, top } = element.getBoundingClientRect();
        return {
            left,
            top,
            scrim: Number(getComputedStyle(element, '::backdrop').opacity),
            drawn: getComputedStyle(element).display !== 'none',
        };
    });

/** Holds a dialog's motion and its scrim's still at a share of the way through. */
const holdAt = (dialog: Locator, share: number): Promise<void> =>
    dialog.evaluate((element, part) => {
        for (const motion of element.getAnimations({ subtree: true })) {
            motion.pause();
            motion.currentTime = Number(motion.effect?.getComputedTiming().endTime) * part;
        }
    }, share);

/** Closes a dialog as the page does, and reads where it stands before anything is drawn. */
const closed = async (dialog: Locator) => {
    await dialog.evaluate((element: HTMLDialogElement) => {
        element.close();
    });
    return standing(dialog);
};

/** Ends a dialog's motion and its scrim's, so what is left is what the page keeps. */
const finishAll = (dialog: Locator): Promise<void> =>
    dialog.evaluate((element) => {
        for (const motion of element.getAnimations({ subtree: true })) motion.finish();
    });

test.describe('a side panel and a sheet as they leave', () => {
    // Both motions slowed, so neither ends before it is read.
    const STILL = ':root { --dk-duration-medium: 60s; --dk-duration-short: 60s; }';
    // Only Chromium can hold a closed dialog over the page while it leaves.
    const DRAWS_IT = { tag: ['@no-webkit', '@no-firefox'] };

    test(
        'leaves by the edge it came from with its scrim, no slower than it came',
        DRAWS_IT,
        async ({ page }) => {
            for (const [id, button, dir, edge] of LEAVING) {
                const at = `${id}, ${dir}`;
                await openSides(page, { dir });
                const leaving = page.locator(id);
                await page.locator(button).click();
                const came = await leaving.evaluate((element) =>
                    Number(element.getAnimations()[0]?.effect?.getComputedTiming().endTime)
                );
                await settle(leaving);
                const rest = await standing(leaving);
                // Closed and read in one task, since the motion is too short to catch in two.
                const left = await leaving.evaluate((element: HTMLDialogElement) => {
                    element.close();
                    const motions = element.getAnimations({ subtree: true });
                    const times = motions.map(({ effect }) =>
                        Number(effect?.getComputedTiming().endTime)
                    );
                    for (const motion of motions) motion.pause();
                    return Math.max(...times);
                });
                expect(left, at).toBeGreaterThan(0);
                expect(left, at).toBeLessThanOrEqual(came);
                await holdAt(leaving, 0.5);
                const halfway = await standing(leaving);
                expect(halfway.drawn, at).toBe(true);
                if (edge === 'bottom') expect(halfway.top, at).toBeGreaterThan(rest.top + 1);
                else if (edge === 'left') expect(halfway.left, at).toBeLessThan(rest.left - 1);
                else expect(halfway.left, at).toBeGreaterThan(rest.left + 1);
                if (edge === 'bottom') expect(halfway.left, at).toBeCloseTo(rest.left, 0);
                else expect(halfway.top, at).toBeCloseTo(rest.top, 0);
                expect(halfway.scrim, at).toBeGreaterThan(0);
                expect(halfway.scrim, at).toBeLessThan(1);
                await finishAll(leaving);
                expect((await standing(leaving)).drawn, at).toBe(false);
            }
        }
    );

    test(
        'turns back from where it stands, closed partway through opening',
        DRAWS_IT,
        async ({ page }) => {
            for (const [id, button, dir] of LEAVING) {
                const at = `${id}, ${dir}`;
                await openSides(page, { dir, css: STILL });
                const moving = page.locator(id);
                await page.locator(button).click();
                await holdAt(moving, 0.3);
                const before = await standing(moving);
                const after = await closed(moving);
                expect(after.drawn, at).toBe(true);
                // A few hundredths of a second pass between the two readings.
                expect(Math.abs(after.left - before.left), at).toBeLessThan(2);
                expect(Math.abs(after.top - before.top), at).toBeLessThan(2);
                await finishAll(moving);
                expect((await standing(moving)).drawn, at).toBe(false);
                // The page has its scrolling and its clicks back, with no scrim over it.
                expect(await style(page.locator('html'), 'overflow-y'), at).toEqual({
                    'overflow-y': 'visible',
                });
                await page.locator('h1').click();
            }
        }
    );

    test(
        'turns back from where it stands, opened again partway through closing',
        DRAWS_IT,
        async ({ page }) => {
            for (const [id, button, dir] of LEAVING) {
                const at = `${id}, ${dir}`;
                await openSides(page, { dir, css: STILL });
                const moving = page.locator(id);
                await page.locator(button).click();
                await finish(moving);
                const rest = await standing(moving);
                await closed(moving);
                await holdAt(moving, 0.6);
                const before = await standing(moving);
                await page.locator(button).evaluate((element: HTMLButtonElement) => {
                    element.click();
                });
                const after = await standing(moving);
                expect(Math.abs(after.left - before.left), at).toBeLessThan(2);
                expect(Math.abs(after.top - before.top), at).toBeLessThan(2);
                expect(Math.abs(after.scrim - before.scrim), at).toBeLessThan(0.05);
                await finishAll(moving);
                expect(await standing(moving), at).toEqual(rest);
            }
        }
    );

    test(
        'keeps a side panel open on a tap on the scrim as it moves back into place, opened again partway through closing',
        DRAWS_IT,
        async ({ browser }) => {
            await touching(browser, async (page) => {
                await openSides(page, { css: STILL });
                const moving = filters(page);
                const opener = page.locator('#filters-button');
                await opener.tap();
                await finish(moving);
                await closed(moving);
                await holdAt(moving, 0.9);
                await opener.evaluate((element: HTMLButtonElement) => {
                    element.click();
                });
                expect(await onScrim(moving, 300, 350), 'moving back').toBe(true);
                await page.touchscreen.tap(300, 350);
                expect(await moving.evaluate((element: HTMLDialogElement) => element.open)).toBe(
                    true
                );
                await finish(moving);
                await page.touchscreen.tap(370, 350);
                expect(await moving.evaluate((element: HTMLDialogElement) => element.open)).toBe(
                    false
                );
            });
        }
    );

    test('stays in place, opened again in the task that closed it', DRAWS_IT, async ({ page }) => {
        for (const [id, button, dir] of LEAVING) {
            await openSides(page, { dir, css: STILL });
            const kept = page.locator(id);
            await page.locator(button).click();
            await finish(kept);
            const rest = await standing(kept);
            await kept.evaluate((element: HTMLDialogElement, opener) => {
                element.close();
                document.querySelector<HTMLButtonElement>(opener)?.click();
            }, button);
            expect(await standing(kept), `${id}, ${dir}`).toEqual(rest);
        }
    });

    test(
        'gives the page its focus, its clicks and its Tab from the start, with nothing of the panel to reach or hear',
        DRAWS_IT,
        async ({ page }) => {
            for (const [id, button, dir] of LEAVING) {
                const at = `${id}, ${dir}`;
                await openSides(page, { dir, css: STILL });
                const leaving = page.locator(id);
                const opener = page.locator(button);
                await opener.focus();
                await page.keyboard.press('Enter');
                await finish(leaving);
                await page.keyboard.press('Escape');
                // Over the page still, so the checks below are made on a panel that is drawn.
                expect((await standing(leaving)).drawn, at).toBe(true);
                await expect(opener, at).toBeFocused();
                const session = await page.context().newCDPSession(page);
                const { nodes } = await session.send('Accessibility.getFullAXTree');
                const roles = nodes
                    .filter(({ ignored }) => !ignored)
                    .map(({ role }) => String(role?.value));
                expect(roles, at).toContain('heading');
                expect(roles, at).not.toContain('dialog');
                await page.keyboard.press('Tab');
                expect(
                    await leaving.evaluate((element) => element.contains(document.activeElement)),
                    at
                ).toBe(false);
                // In the middle of the leaving dialog's box, where the page's own words are under it.
                const clicked = await leaving.evaluate((element) => {
                    const { left, top, width, height } = element.getBoundingClientRect();
                    const point = [left + width / 2, top + height / 2] as const;
                    document.addEventListener(
                        'click',
                        (event) => Object.assign(window, { clicked: event.target }),
                        { once: true }
                    );
                    return point;
                });
                await page.mouse.click(...clicked);
                expect(
                    await leaving.evaluate((element) => {
                        const { clicked: target } = window as unknown as { clicked?: Node };
                        return target !== undefined && !element.contains(target);
                    }),
                    at
                ).toBe(true);
                expect((await standing(leaving)).drawn, `${at}, after them`).toBe(true);
            }
        }
    );

    test(
        "keeps a long side panel's actions at its foot as it leaves",
        DRAWS_IT,
        async ({ page }) => {
            // Short enough that the panel scrolls, and tall enough that its actions stay at its foot.
            await openSides(page, { height: 500, css: STILL });
            const leaving = filters(page);
            await page.locator('#filters-button').click();
            await finish(leaving);
            const foot = leaving.locator('.dk-dialog-actions');
            expect(
                await leaving.evaluate((element) => element.scrollHeight > element.clientHeight)
            ).toBe(true);
            const before = await box(foot, 'the foot');
            await closed(leaving);
            const after = await box(foot, 'the foot as the panel leaves');
            expect(after.y).toBeCloseTo(before.y, 0);
            expect(after.height).toBeCloseTo(before.height, 0);
        }
    );

    test(
        'never dims the page by two scrims, closed as a dialog beside it opens',
        DRAWS_IT,
        async ({ page }) => {
            for (const [first, second] of [
                ['#filters', '#cart'],
                ['#cart', '#filters'],
            ] as const) {
                await openSides(page, { css: STILL });
                await page.locator(`${first}-button`).click();
                await finish(page.locator(first));
                await page.locator(first).evaluate((element: HTMLDialogElement, next) => {
                    element.close();
                    document.querySelector<HTMLButtonElement>(next)?.click();
                }, `${second}-button`);
                const leaving = await standing(page.locator(first));
                const opening = await standing(page.locator(second));
                expect(leaving.drawn, first).toBe(true);
                expect(opening.scrim, second).toBe(1);
                expect(leaving.scrim, first).toBe(0);
            }
        }
    );

    test('shows what it holds until it has left, where the page empties it as it closes by waiting as the reference shows', async ({
        page,
    }) => {
        await openSides(page, { css: STILL });
        const leaving = filters(page);
        const held = leaving.locator('.dk-choices');
        await leaving.evaluate((element: HTMLDialogElement) => {
            const empty = async () => {
                await Promise.allSettled(element.getAnimations().map((a) => a.finished));
                if (!element.open) element.querySelector('.dk-choices')?.replaceChildren();
                Object.assign(window, { emptied: true });
            };
            element.addEventListener('close', () => {
                void empty();
            });
        });
        const button = page.locator('#filters-button');
        await button.click();
        await finish(leaving);
        await closed(leaving);
        // Past the close event, which comes a task after the close.
        await page.evaluate(() => new Promise((done) => setTimeout(done, 50)));
        if ((await standing(leaving)).drawn) await expect(held.locator('*')).not.toHaveCount(0);
        await finishAll(leaving);
        await page.waitForFunction(() => 'emptied' in window);
        await expect(held.locator('*')).toHaveCount(0);
    });

    test('closes at once for less motion, and a centered dialog with motion on', async ({
        page,
    }) => {
        await open(page, { css: STILL });
        await page.locator('#end').click();
        expect((await closed(page.locator('#end-game'))).drawn, 'centered').toBe(false);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        for (const [id, button, dir] of LEAVING) {
            await openSides(page, { dir, css: STILL });
            await page.locator(button).click();
            await settle(page.locator(id));
            expect((await closed(page.locator(id))).drawn, `${id}, ${dir}`).toBe(false);
        }
    });

    // Neither can hold a closed dialog over the page yet. One that gains the motion fails here, and
    // then joins the tests above.
    test('closes at once in WebKit and Firefox', { tag: '@no-chromium' }, async ({ page }) => {
        for (const [id, button, dir] of LEAVING) {
            await openSides(page, { dir, css: STILL });
            await page.locator(button).click();
            await finish(page.locator(id));
            expect((await closed(page.locator(id))).drawn, `${id}, ${dir}`).toBe(false);
        }
    });
});

test.describe('a side panel', () => {
    test('opens a side panel full height at the inline start, and an end panel at the end', async ({
        page,
    }) => {
        for (const [width, height] of [
            [390, 700],
            [1280, 800],
        ] as const) {
            await openSides(page, { width, height });
            await page.locator('#filters-button').click();
            await atItsSide(page, filters(page), 'left');
            await page.keyboard.press('Escape');
            await expect(filters(page)).toBeHidden();
            await page.locator('#cart-button').click();
            await atItsSide(page, cart(page), 'right');
        }
    });

    test('draws a side panel 28rem wide on a wide screen and leaves a 44px strip of scrim at 320px, at once and twice the text size', async ({
        page,
    }) => {
        for (const scale of [1, 2]) {
            for (const [width, height, wide] of [
                [1280, 800, 448 * scale],
                [320, 640, 276],
            ] as const) {
                await openSides(page, { width, height });
                // Asked for in Chromium alone, which skips the rest elsewhere.
                await textSize(page, scale);
                await page.locator('#filters-button').click();
                await atItsSide(page, filters(page), 'left');
                expect(
                    (await box(filters(page))).width,
                    `${String(width)} at ${String(scale)}`
                ).toBe(wide);
            }
        }
    });

    test('opens a side panel by keyboard with focus on its title and Close next, never letting Tab or Shift+Tab reach the page, and hands focus back on Escape', async ({
        page,
        browserName,
    }) => {
        await openSides(page);
        const opener = page.locator('#filters-button');
        await opener.focus();
        await page.keyboard.press('Enter');
        const panel = page.getByRole('dialog', { name: 'Filters' });
        await atItsSide(page, panel, 'left');
        await expect(page.locator('#filters-title')).toBeFocused();
        const tab = tabKey(browserName);
        await page.keyboard.press(tab);
        await expect(panel.getByRole('button', { name: 'Close' })).toBeFocused();
        // Past every stop it holds, each way, focus stays inside or goes to the browser's own
        // controls, which the page reads as its body, never to an element of the page behind.
        const reached = new Set<string>();
        for (const key of [tab, `Shift+${tab}`])
            for (let stop = 0; stop < 30; stop += 1) {
                await page.keyboard.press(key);
                reached.add(
                    await page.evaluate(() => {
                        const focused = document.activeElement;
                        if (!focused || focused === document.body) return 'the body';
                        return focused.closest('#filters') ? 'the panel' : focused.outerHTML;
                    })
                );
            }
        expect([...reached].filter((where) => where !== 'the body')).toEqual(['the panel']);
        await page.keyboard.press('Escape');
        await expect(panel).toBeHidden();
        await expect(opener).toBeFocused();
    });

    test('opens a side panel inside itself and never on its Close, where its title has no autofocus written', async ({
        page,
    }) => {
        // As React draws the panel in the browser, which writes no autofocus.
        await openSides(page);
        await page.locator('#filters-title').evaluate((title) => {
            title.removeAttribute('autofocus');
        });
        const opener = page.locator('#filters-button');
        await opener.focus();
        await page.keyboard.press('Enter');
        await atItsSide(page, filters(page), 'left');
        await expect(page.locator('#filters-title')).toBeFocused();
        await expect(filters(page).getByRole('button', { name: 'Close' })).not.toBeFocused();
    });

    test('closes a side panel by Escape, a tap on the strip of scrim and its Close, handing focus back each time', async ({
        page,
    }) => {
        await openSides(page, { width: 320, height: 640 });
        const opener = page.locator('#filters-button');
        for (const how of ['Escape', 'the scrim', 'its Close'] as const) {
            await opener.click();
            await atItsSide(page, filters(page), 'left');
            if (how === 'Escape') await page.keyboard.press('Escape');
            else if (how === 'the scrim') await page.mouse.click(300, 320);
            else await filters(page).getByRole('button', { name: 'Close' }).click();
            await expect(filters(page), how).toBeHidden();
            await expect(opener, how).toBeFocused();
        }
    });

    test('closes a side panel by a touch on the strip of scrim, handing focus back', async ({
        browser,
    }) => {
        const context = await browser.newContext({
            hasTouch: true,
            viewport: { width: 320, height: 640 },
        });
        try {
            const page = await context.newPage();
            await servePage(page, { title: 'Results', body: SIDE_BODY, script: ATTACH_SIDE });
            await page.waitForFunction(() => 'ready' in window);
            const opener = page.locator('#filters-button');
            await opener.tap();
            await atItsSide(page, filters(page), 'left');
            await page.touchscreen.tap(300, 320);
            await expect(filters(page)).toBeHidden();
            await expect(opener).toBeFocused();
        } finally {
            await context.close();
        }
    });

    test('keeps a side panel open on a tap on the scrim during its slide, at either side', async ({
        browser,
    }) => {
        await touching(browser, async (page) => {
            for (const [dir, during, after] of [
                ['ltr', 120, 370],
                ['rtl', 270, 20],
            ] as const) {
                await openSides(page, { dir, css: SLOW });
                const opener = page.locator('#filters-button');
                await opener.tap();
                expect(await onScrim(filters(page), during, 350), `${dir}, during the slide`).toBe(
                    true
                );
                await page.touchscreen.tap(during, 350);
                await expect(filters(page), dir).toBeVisible();
                await finish(filters(page));
                expect(await onScrim(filters(page), after, 350), `${dir}, in place`).toBe(true);
                await page.touchscreen.tap(after, 350);
                await expect(filters(page), dir).toBeHidden();
                await expect(opener, dir).toBeFocused();
            }
        });
    });

    test(
        'slides a side panel in again where it is opened again in the task that closed it, at either side',
        REOPENS_ANEW,
        async ({ page }) => {
            for (const [dir, during] of [
                ['ltr', 120],
                ['rtl', 270],
            ] as const) {
                await openSides(page, { dir, css: SLOW });
                // Pressed by script, so no press gives the button focus to hand back on close.
                await page.evaluate(() => {
                    document.querySelector<HTMLButtonElement>('#filters-button')?.click();
                });
                await finish(filters(page));
                expect(await onScrim(filters(page), during, 350), `${dir}, in place`).toBe(false);
                await filters(page).evaluate((element: HTMLDialogElement) => {
                    element.close();
                    document.querySelector<HTMLButtonElement>('#filters-button')?.click();
                });
                expect(await onScrim(filters(page), during, 350), `${dir}, opened again`).toBe(
                    true
                );
            }
        }
    );

    test('keeps a side panel open on a tap on what it holds with less motion, and closes it on a tap on the scrim after, at either side', async ({
        browser,
    }) => {
        await touching(browser, async (page) => {
            await page.emulateMedia({ reducedMotion: 'reduce' });
            for (const [dir, scrim] of [
                ['ltr', 370],
                ['rtl', 20],
            ] as const) {
                await openSides(page, { dir, css: 'dialog:focus-within { outline-color: red; }' });
                const opener = page.locator('#filters-button');
                await opener.tap();
                await settle(filters(page));
                await filters(page).locator('legend').tap();
                await settle(filters(page));
                await expect(filters(page), dir).toBeVisible();
                expect(await onScrim(filters(page), scrim, 350), dir).toBe(true);
                await page.touchscreen.tap(scrim, 350);
                await expect(filters(page), dir).toBeHidden();
                await expect(opener, dir).toBeFocused();
            }
        });
    });

    test('keeps a side panel open on a drag that starts inside it and ends on the strip of scrim', async ({
        page,
    }) => {
        await openSides(page, { width: 320, height: 640 });
        await page.locator('#filters-button').click();
        await atItsSide(page, filters(page), 'left');
        await page.mouse.move(100, 320);
        await page.mouse.down();
        await page.mouse.move(310, 320);
        await page.mouse.up();
        await expect(filters(page)).toBeVisible();
    });

    test('sits flush right, slides in from the right and draws its edge on its inline end, read right to left', async ({
        page,
    }) => {
        await openSides(page, { dir: 'rtl' });
        await listenForRise(page, '#filters');
        await page.locator('#filters-button').click();
        await atItsSide(page, filters(page), 'right');
        expect(
            await style(
                filters(page),
                'border-left-width',
                'border-right-width',
                'border-top-width'
            )
        ).toEqual({
            'border-left-width': '1px',
            'border-right-width': '0px',
            'border-top-width': '0px',
        });
        await expect
            .poll(() => fired(page))
            .toEqual([
                ['transitionstart', 'translate', 0],
                ['transitionend', 'translate', 0.25],
            ]);
        expect(
            await page.evaluate(() => (window as unknown as { from: string[] }).from),
            'where it starts from'
        ).toEqual(['100%']);
        // Its end form sits at the left, its edge on the right.
        await page.keyboard.press('Escape');
        await page.locator('#cart-button').click();
        await atItsSide(page, cart(page), 'left');
        expect(await style(cart(page), 'border-left-width', 'border-right-width')).toEqual({
            'border-left-width': '0px',
            'border-right-width': '1px',
        });
    });

    test('scrolls a side panel as one around a table frame it holds, never shrinking the frame', async ({
        page,
    }) => {
        await openSides(page);
        await cart(page).evaluate((panel) => {
            const rows = Array.from(
                { length: 12 },
                (_, index) =>
                    `<tr><td>Item ${String(index + 1)}</td><td class="dk-table-number">${String(index + 2)}</td></tr>`
            ).join('');
            panel
                .querySelector('p')
                ?.insertAdjacentHTML(
                    'afterend',
                    '<p class="dk-table-title" id="items-title">Items in the cart</p>' +
                        '<div class="dk-table-scroll" role="region" aria-labelledby="items-title" tabindex="0">' +
                        '<table class="dk-table" aria-labelledby="items-title"><thead><tr><th scope="col">Item</th>' +
                        `<th scope="col" class="dk-table-number">Price</th></tr></thead><tbody>${rows}</tbody></table></div>`
                );
        });
        await page.locator('#cart-button').click();
        await atItsSide(page, cart(page), 'right');
        expect(
            await cart(page).evaluate((panel) => panel.scrollHeight > panel.clientHeight),
            'the panel scrolls'
        ).toBe(true);
        const frame = await cart(page)
            .locator('.dk-table-scroll')
            .evaluate((element) => ({
                frame: element.getBoundingClientRect().height,
                table: element.querySelector('table')?.getBoundingClientRect().height ?? 0,
                scrolls: element.scrollHeight > element.clientHeight,
            }));
        expect(frame.scrolls, 'the frame scrolls on its own').toBe(false);
        expect(frame.frame, 'the frame').toBeGreaterThanOrEqual(frame.table);
    });

    test('lays out links and a button written straight into a side panel as a centered dialog does', async ({
        page,
    }) => {
        /** Where each sits from the first link, and how wide it is, in the dialog given. */
        const laidOut = async (classes: string) => {
            await openSides(page);
            await cart(page).evaluate((panel, given) => {
                panel.setAttribute('class', given);
                panel
                    .querySelector('p')
                    ?.insertAdjacentHTML(
                        'afterend',
                        '<a href="#sizes" id="sizes">Sizes</a> <a href="#returns" id="returns">Returns</a> ' +
                            '<button type="button" class="dk-button" id="help">Help</button>'
                    );
            }, classes);
            await page.locator('#cart-button').click();
            await expect(cart(page)).toBeVisible();
            await settle(cart(page));
            return cart(page).evaluate((panel) => {
                const first = panel.querySelector('#sizes')?.getBoundingClientRect();
                if (!first) throw new Error('no first link');
                return ['#sizes', '#returns', '#help'].map((selector) => {
                    const drawn = panel.querySelector(selector)?.getBoundingClientRect();
                    if (!drawn) throw new Error(`no ${selector}`);
                    return {
                        x: Math.round(drawn.left - first.left),
                        y: Math.round(drawn.bottom - first.bottom),
                        width: Math.round(drawn.width),
                    };
                });
            });
        };
        const centered = await laidOut('dk-dialog');
        // On one line, each as wide as its words.
        expect(centered[1]?.x).toBeGreaterThan(centered[0]?.width ?? 0);
        expect(await laidOut('dk-dialog dk-dialog-side-end')).toEqual(centered);
    });

    test('keeps the control in focus clear of a side panel at its foot, and scrolls the panel as one on a short screen', async ({
        page,
        browserName,
    }) => {
        const tab = tabKey(browserName);
        /** Tabs through every choice, and gives each one the foot covers. */
        const covered = async (): Promise<string[]> => {
            // The ring drawn round a control in focus, which must clear the foot's edge too.
            const ring = await lengthOf(page, 'calc(var(--dk-ring-width) + var(--dk-ring-offset))');
            const under: string[] = [];
            for (let stop = 0; stop < 26; stop += 1) {
                await page.keyboard.press(tab);
                const found = await page.evaluate((around) => {
                    const focused = document.activeElement;
                    const foot = document.querySelector('#filters .dk-dialog-actions');
                    if (!(focused instanceof HTMLInputElement) || !foot) return '';
                    const drawn = focused.getBoundingClientRect();
                    const top = foot.getBoundingClientRect().top;
                    return drawn.bottom + around > top || drawn.top - around < 0
                        ? `${focused.id} ${String(drawn.bottom + around)} past ${String(top)}`
                        : '';
                }, ring);
                if (found) under.push(found);
            }
            return under;
        };
        const foot = filters(page).locator('.dk-dialog-actions');
        // Tall enough for the foot to stay, or too short, where it scrolls with the rest, at once
        // and then in Chromium at twice the text size, where its two actions wrap to two rows at
        // 320px. A foot whose two actions stand one above the other is two rows at once too.
        for (const [width, height, scale, stays, stacked] of [
            [390, 700, 1, true, false],
            [390, 700, 1, true, true],
            [390, 460, 1, false, false],
            [320, 1000, 2, true, false],
            [320, 640, 2, false, false],
        ] as const) {
            await openSides(page, {
                width,
                height,
                css:
                    ':root { --dk-safe-bottom: 34px; }' +
                    (stacked ? ' #filters .dk-dialog-actions > * { flex-basis: 100%; }' : ''),
            });
            await textSize(page, scale);
            await page.locator('#filters-button').click();
            await atItsSide(page, filters(page), 'left');
            const at = `${String(width)} by ${String(height)} at ${String(scale)}${stacked ? ', stacked' : ''}`;
            expect((await style(foot, 'position'))['position'], at).toBe(
                stays ? 'sticky' : 'static'
            );
            if (stays) {
                const panel = await box(filters(page));
                const stands = await box(foot);
                expect(stands.y + stands.height, at).toBeCloseTo(panel.y + panel.height, 0);
                expect(await covered(), at).toEqual([]);
            } else {
                expect(
                    await filters(page).evaluate(
                        (panel) => panel.scrollHeight > panel.clientHeight
                    ),
                    at
                ).toBe(true);
            }
        }
    });

    test("ends what a side panel holds as far above its foot's rule as its actions start below it, under a callout and scrolled to the end", async ({
        page,
    }) => {
        /**
         * The room from the last thing the panel holds to its foot's rule, the room from the rule
         * to the first action, and how wide the rule is, with the panel scrolled to its end.
         */
        const rooms = (panel: Locator) =>
            panel.evaluate((own) => {
                own.scrollTop = own.scrollHeight;
                const foot = own.querySelector('.dk-dialog-actions');
                const last = foot?.previousElementSibling?.getBoundingClientRect();
                const action = foot?.firstElementChild?.getBoundingClientRect();
                if (!foot || !last || !action) throw new Error('expected a foot under something');
                const rule = Number.parseFloat(getComputedStyle(foot).borderTopWidth);
                const { top, bottom } = foot.getBoundingClientRect();
                return {
                    above: top - last.bottom,
                    below: action.top - top - rule,
                    rule,
                    pastFoot: own.getBoundingClientRect().bottom - bottom,
                    scrolls: own.scrollHeight > own.clientHeight,
                };
            });
        for (const [height, ruled] of [
            [700, true],
            [460, false],
        ] as const) {
            await openSides(page, { height });
            await cart(page)
                .locator('.dk-dialog-actions')
                .evaluate((foot) => {
                    foot.insertAdjacentHTML(
                        'beforebegin',
                        '<div class="dk-callout"><div class="dk-callout-body">Delivery is free.</div></div>'
                    );
                });
            for (const [what, button, panel, side, scrolls] of [
                ['a callout last', '#cart-button', cart(page), 'right', false],
                ['scrolled to the end', '#filters-button', filters(page), 'left', true],
            ] as const) {
                await page.locator(button).click();
                await atItsSide(page, panel, side);
                const found = await rooms(panel);
                const at = `${what}, ${String(height)} tall: ${JSON.stringify(found)}`;
                expect(found.scrolls, at).toBe(scrolls);
                expect(found.rule > 0, at).toBe(ruled);
                if (ruled) {
                    expect(found.below, at).toBeGreaterThan(0);
                    expect.soft(Math.abs(found.above - found.below), at).toBeLessThanOrEqual(1);
                    if (scrolls) expect(Math.abs(found.pastFoot), at).toBeLessThanOrEqual(1);
                } else {
                    // With no rule, the padding alone parts the actions from what is above them.
                    expect(Math.abs(found.above), at).toBeLessThanOrEqual(1);
                }
                await page.keyboard.press('Escape');
                await expect(panel).toBeHidden();
            }
        }
    });

    test('opens a side panel in place for less motion', async ({ page }) => {
        await openSides(page);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await listenForRise(page, '#filters');
        await page.locator('#filters-button').click();
        await atItsSide(page, filters(page), 'left');
        await expect.poll(async () => (await fired(page)).length).toBe(2);
        const [started, ended] = await fired(page);
        expect(started?.slice(0, 2)).toEqual(['transitionstart', 'translate']);
        expect(ended?.slice(0, 2)).toEqual(['transitionend', 'translate']);
        expect(ended?.[2]).toBeLessThan(0.001);
    });

    test('draws a side panel square with its inner edge in forced colors', async ({
        page,
        browserName,
    }) => {
        test.skip(browserName === 'webkit', 'WebKit has no forced colors to draw');
        await forceColors(page);
        await openSides(page);
        await page.locator('#filters-button').click();
        await atItsSide(page, filters(page), 'left');
        expect(
            await style(
                filters(page),
                'border-top-left-radius',
                'border-top-right-radius',
                'border-bottom-right-radius',
                'border-bottom-left-radius',
                'border-right-style',
                'border-right-width',
                'border-left-width'
            )
        ).toEqual({
            'border-top-left-radius': '0px',
            'border-top-right-radius': '0px',
            'border-bottom-right-radius': '0px',
            'border-bottom-left-radius': '0px',
            'border-right-style': 'solid',
            'border-right-width': '1px',
            'border-left-width': '0px',
        });
    });

    test('opens a side panel from the side in a page written top to bottom', async ({ page }) => {
        for (const mode of ['vertical-rl', 'vertical-lr']) {
            await openSides(page, {
                width: 800,
                height: 600,
                css: `html { writing-mode: ${mode}; }`,
            });
            await page.locator('#filters-button').click();
            await atItsSide(page, filters(page), 'left');
            expect((await box(filters(page))).width, mode).toBe(448);
        }
    });

    for (const theme of ['light', 'dark'] as const) {
        test(
            `has no audit findings in the ${theme} theme, a side panel open`,
            { tag: ['@no-webkit', '@no-firefox'] },
            async ({ page }) => {
                await openSides(page, { theme });
                await page.locator('#filters-button').click();
                await atItsSide(page, filters(page), 'left');
                await expectNoFindings(page);
            }
        );
    }
});

/**
 * Dialogs whose titles decide where they open, none with `autofocus` on its title, as React draws
 * them in the browser: a sheet whose title has `tabindex="-1"` and no Close in its corner, a title
 * with `tabindex="-1"` that cannot take focus, one past `autofocus` on a disabled field, a title
 * with no `tabindex` before a section heading that carries its class and `tabindex="-1"`, one
 * after a nested dialog's title, a title with no `tabindex` before a field that cannot take focus
 * yet, and a title with no `tabindex` and nothing after its Close.
 */
const TITLED = `<main><h1>Round 3</h1><button type="button" class="dk-button" id="titled-opener">Open</button>
<div id="elsewhere"></div></main>
<dialog class="dk-dialog dk-dialog-sheet" id="bare" aria-labelledby="bare-title">
<h2 class="dk-dialog-title" id="bare-title" tabindex="-1">Round options</h2>${OPTIONS}
<select class="dk-select" id="bare-field" aria-label="Cards each"><option>Ten each</option></select>
<form method="dialog" class="dk-dialog-actions"><button type="submit" class="dk-button">Done</button></form>
</dialog>
<dialog class="dk-dialog" id="hidden" aria-labelledby="hidden-title">
<h2 class="dk-dialog-title" id="hidden-title" tabindex="-1" hidden>Name the new player</h2>${SIDE_CLOSE}
<input class="dk-input" id="hidden-field" aria-label="Name">
</dialog>
<dialog class="dk-dialog" id="disabled" aria-labelledby="disabled-title">
<h2 class="dk-dialog-title" id="disabled-title" tabindex="-1">Name the new player</h2>${SIDE_CLOSE}
<input class="dk-input" id="disabled-field" aria-label="Team" disabled autofocus>
<input class="dk-input" id="disabled-next" aria-label="Name">
</dialog>
<dialog class="dk-dialog" id="second" aria-labelledby="second-title">
<h2 class="dk-dialog-title" id="second-title">Name the new player</h2>${SIDE_CLOSE}
<input class="dk-input" id="second-field" aria-label="Name">
<h3 class="dk-dialog-title" id="second-section" tabindex="-1">Seat</h3>
</dialog>
<dialog class="dk-dialog" id="nested" aria-labelledby="nested-title">
<dialog class="dk-dialog"><h2 class="dk-dialog-title" id="nested-inner" tabindex="-1">Seat</h2></dialog>
<h2 class="dk-dialog-title" id="nested-title">Name the new player</h2>${SIDE_CLOSE}
<input class="dk-input" id="nested-field" aria-label="Name">
</dialog>
<dialog class="dk-dialog" id="late" aria-labelledby="late-title">
<h2 class="dk-dialog-title" id="late-title">Name the new player</h2>${SIDE_CLOSE}
<input class="dk-input" id="late-field" aria-label="Name" disabled>
</dialog>
<dialog class="dk-dialog" id="plain" aria-labelledby="plain-title">
<h2 class="dk-dialog-title" id="plain-title">Notes on the round</h2>${SIDE_CLOSE}
<p>Ana dealt.</p>
</dialog>`;

const ATTACH_TITLED = `import { attachDialog } from './controls.js';
window.opens = {};
for (const dialog of document.querySelectorAll('body > dialog'))
    window.opens[dialog.id] = attachDialog(dialog);
window.ready = true;`;

/** The page of titled dialogs, and the one with the id given opened from its button. */
const openTitled = async (page: Page, id: string): Promise<void> => {
    await page.setViewportSize({ width: 390, height: 700 });
    await servePage(page, { title: 'Round 3', body: TITLED, script: ATTACH_TITLED });
    await page.waitForFunction(() => 'ready' in window);
    await page.locator('#titled-opener').focus();
    await page.evaluate((given) => {
        (window as unknown as { opens: Record<string, () => void> }).opens[given]?.();
    }, id);
    await expect(page.locator(`#${id}`)).toBeVisible();
};

test('opens a sheet on its title where the title has tabindex and no autofocus is written, with no Close in its corner', async ({
    page,
}) => {
    await openTitled(page, 'bare');
    await expect(page.locator('#bare-title')).toBeFocused();
});

test('opens on the first field after its Close where its title given tabindex cannot take focus', async ({
    page,
}) => {
    await openTitled(page, 'hidden');
    await expect(page.locator('#hidden-field')).toBeFocused();
});

test('opens on its title past autofocus on a disabled field', async ({ page }) => {
    await openTitled(page, 'disabled');
    await expect(page.locator('#disabled-title')).toBeFocused();
});

test("opens by its own title alone, past a section heading with the title's class and a nested dialog's title", async ({
    page,
}) => {
    await openTitled(page, 'second');
    await expect(page.locator('#second-field')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#second')).toBeHidden();
    await page.evaluate(() => {
        (window as unknown as { opens: Record<string, () => void> }).opens['nested']?.();
    });
    await expect(page.locator('#nested-field')).toBeFocused();
});

test('gives back the place in the order its title borrowed as it closes, moved while open', async ({
    page,
}) => {
    await openTitled(page, 'plain');
    const title = page.locator('#plain-title');
    await expect(title).toBeFocused();
    await expect(title).toHaveAttribute('tabindex', '-1');
    // Moved to another parent, which takes focus from the title with no blur in WebKit and Firefox.
    await moveWhileOpen(page, 'plain');
    await page.evaluate(() => {
        document.querySelector<HTMLDialogElement>('#plain')?.close();
    });
    await expect(page.locator('#plain')).toBeHidden();
    await expect(title).not.toHaveAttribute('tabindex');
});

/** Moves the open dialog with the id given to another parent. */
const moveWhileOpen = (page: Page, id: string) =>
    page.evaluate((given) => {
        const dialog = document.querySelector(`#${given}`);
        if (dialog) document.querySelector('#elsewhere')?.append(dialog);
    }, id);

test('leaves a tabindex the page gives its title after a dialog moved while open closes, as focus leaves the title', async ({
    page,
    browserName,
}) => {
    await openTitled(page, 'plain');
    const title = page.locator('#plain-title');
    await expect(title).toBeFocused();
    await moveWhileOpen(page, 'plain');
    await page.evaluate(() => {
        document.querySelector<HTMLDialogElement>('#plain')?.close();
    });
    await expect(page.locator('#plain')).toBeHidden();
    await expect(title).not.toHaveAttribute('tabindex');
    // The page gives the title a place of its own, then opens the dialog again and tabs away.
    await page.evaluate(() => {
        document.querySelector('#plain-title')?.setAttribute('tabindex', '-1');
        (window as unknown as { opens: Record<string, () => void> }).opens['plain']?.();
    });
    await expect(title).toBeFocused();
    await page.keyboard.press(tabKey(browserName));
    await expect(title).not.toBeFocused();
    await expect(title).toHaveAttribute('tabindex', '-1');
});

test('opens on the first field after its Close, where a dialog moved while open is closed and opened again in one task', async ({
    page,
}) => {
    await openTitled(page, 'late');
    // Nothing after the Close takes focus yet, so the title borrows a place in the order.
    await expect(page.locator('#late-title')).toBeFocused();
    await moveWhileOpen(page, 'late');
    // Its close event comes once it is open again.
    await page.evaluate(() => {
        document.querySelector<HTMLDialogElement>('#late')?.close();
        document.querySelector<HTMLInputElement>('#late-field')?.removeAttribute('disabled');
        (window as unknown as { opens: Record<string, () => void> }).opens['late']?.();
    });
    await expect(page.locator('#late-field')).toBeFocused();
    await expect(page.locator('#late-title')).not.toHaveAttribute('tabindex');
});

/** A dialog with a full button in its body, and a full button in its actions beside a plain one. */
const fullDialog = (dir: 'ltr' | 'rtl') => `<main dir="${dir}"><h1>Round 3</h1></main>
<dialog class="dk-dialog" id="next" dir="${dir}" aria-labelledby="next-title">
<h2 class="dk-dialog-title" id="next-title">Round 3 is over</h2>
<button type="button" class="dk-button dk-button-full" id="in-body">See every score from the round so far</button>
<form method="dialog" class="dk-dialog-actions"><button type="submit" class="dk-button" id="beside" value="stay">Stay</button>
<button type="submit" class="dk-button dk-button-accent dk-button-full" id="in-actions" value="next">Deal the next round</button></form>
</dialog>`;

test('fills a dialog with a full button, gives one in its actions a row of its own, and centers its wrapped words', async ({
    page,
    browserName,
}) => {
    // Twice the text size last, since Chromium keeps the setting for the rest of the page's life.
    for (const [width, doubling] of [
        [1280, false],
        [320, true],
    ] as const) {
        for (const dir of ['ltr', 'rtl'] as const) {
            await writePage(page, { width, title: 'Round 3', body: fullDialog(dir) });
            await page.evaluate(() => {
                document.querySelector<HTMLDialogElement>('#next')?.showModal();
            });
            if (doubling) await doubled(page, browserName);
            expect(
                await page.evaluate(() => getComputedStyle(document.documentElement).fontSize),
                'the text size'
            ).toBe(doubling ? '32px' : '16px');
            const at = `${dir} at ${String(width)}px${doubling ? ', twice the text size' : ''}`;
            for (const id of ['in-body', 'in-actions']) {
                const drawn = await filling(page.locator(`#${id}`));
                expect(drawn.width, `${id}, ${at}`).toBeCloseTo(drawn.inner, 0);
                expect(drawn.off, `${id}, ${at}`).toBeLessThan(1);
                if (doubling) expect(drawn.lines, `${id}, ${at}`).toBeGreaterThan(1);
            }
            // The plain action stands on a row of its own, before the full one.
            const beside = await box(page.locator('#beside'), 'the plain action');
            const full = await box(page.locator('#in-actions'), 'the full action');
            expect(full.y, at).toBeGreaterThanOrEqual(beside.y + beside.height);
        }
    }
});
