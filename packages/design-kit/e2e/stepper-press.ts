import { expect, type Page } from '@playwright/test';

import { PUT_IN_AFTER } from '../src/put-in.js';
import { ORIGIN, servePage, stillClock } from './page.js';

/*
 * How a spec of a refused stepper press opens its page, presses a button and waits for the words,
 * whether the page puts the value back or refuses the press by `dk-step`.
 */

/** Opens the page given at the query given, on a clock that stands still, its stepper attached. */
export const openBid = async (
    page: Page,
    { body, script }: { readonly body: string; readonly script: string },
    query: string
): Promise<void> => {
    await stillClock(page.clock);
    await servePage(page.context(), { title: 'Bid', body, script });
    await page.goto(`${ORIGIN}/${query}`);
    await expect(page.locator('.dk-stepper-up')).toBeVisible();
};

/**
 * Presses a button with focus on it, and reads whether it is marked off as the press's events
 * end, in the same task.
 */
export const press = (
    page: Page,
    button: '.dk-stepper-up' | '.dk-stepper-down'
): Promise<boolean> =>
    page.locator(button).evaluate((pressed: HTMLButtonElement) => {
        pressed.focus();
        pressed.click();
        return pressed.getAttribute('aria-disabled') === 'true';
    });

/** Past the moment the line puts a press's words in, as the stepper's own timer ends the run. */
export const putIn = (page: Page): Promise<void> => page.clock.runFor(PUT_IN_AFTER + 50);
