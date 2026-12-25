import type { Locator } from '@playwright/test';

/** How many columns a grid draws, from where its first row's cells start. */
export const columnsOf = async (grid: Locator): Promise<number> => {
    const starts = await grid
        .getByRole('button')
        .evaluateAll((cells) => cells.map((cell) => Math.round(cell.getBoundingClientRect().y)));
    return starts.filter((y) => y === starts[0]).length;
};
