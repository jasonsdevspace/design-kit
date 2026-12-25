import { expect, type Locator, type Page } from '@playwright/test';

/*
 * What the site's specs measure on a page as it is drawn: the widths to try, a Close beside its
 * title, text cut off by its box, and a block kept out of sight.
 */

/** The widths of a small phone, a phone, a tablet and a laptop. */
export const WIDTHS = [320, 390, 768, 1280] as const;

/**
 * Fails where the Close in the corner of what the locator finds runs under its title or into it,
 * or stands off the title's first line, which the kit's own test measures by the line's middle, so
 * the Close reads beside the question it closes.
 */
export const closeBesideTitle = async (holder: Locator, at: string) => {
    const drawn = await holder.evaluate((element) => {
        const title = element.querySelector(':scope > :has(+ .dk-close)');
        const close = element.querySelector(':scope > .dk-close button');
        if (!title || !close) throw new Error('no title or no Close');
        const words = title.getBoundingClientRect();
        const button = close.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(title);
        const first = range.getClientRects()[0] ?? words;
        return {
            besideTitle: button.left - words.right,
            belowTitle: button.top - words.bottom,
            offLine: button.top + button.height / 2 - (first.top + first.height / 2),
        };
    });
    expect(drawn.besideTitle, at).toBeGreaterThanOrEqual(-0.5);
    expect(drawn.belowTitle, at).toBeLessThan(0);
    expect(Math.abs(drawn.offLine), at).toBeLessThanOrEqual(1);
};

/**
 * The elements whose text runs past a box that hides what overflows, skipping a frame that scrolls
 * on purpose, which the keyboard reaches, and anything clipped to nothing until it takes focus.
 */
export const clipped = (page: Page) =>
    page.evaluate(() =>
        [...document.body.querySelectorAll<HTMLElement>('*')]
            .filter((element) => {
                const style = getComputedStyle(element);
                const hides = [style.overflowX, style.overflowY].some(
                    (value) => value === 'hidden' || value === 'clip'
                );
                const frame = element.matches('[role="region"][tabindex="0"]');
                const hiddenOnPurpose = element.offsetWidth <= 1 || element.offsetHeight <= 1;
                return (
                    hides &&
                    !frame &&
                    !hiddenOnPurpose &&
                    (element.scrollWidth > element.clientWidth + 1 ||
                        element.scrollHeight > element.clientHeight + 1)
                );
            })
            .map((element) => element.outerHTML.slice(0, 80))
    );

/**
 * Whether the kit keeps each block out of sight, drawn a pixel or less in each direction, as it
 * keeps a link back to the contents while the list stays in sight beside the column.
 */
export const outOfSight = (blocks: readonly Element[]) =>
    blocks.map((block) => {
        const { width, height } = block.getBoundingClientRect();
        return Math.max(width, height) <= 1;
    });
