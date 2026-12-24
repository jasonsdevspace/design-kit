import type { Page } from '@playwright/test';

/*
 * What a row with a figure keeps in a list written in a table's cell, on a screen 18 to 40 times the
 * text size wide, shared by the specs that draw one at the usual text size and at twice it.
 */

/** A row of a list in a cell as drawn, and what is wrong with it, which is nothing when it holds. */
export interface CellRow {
    readonly title: string;
    readonly under: boolean;
    readonly faults: readonly string[];
}

/**
 * Each row with a figure, of the lists written straight in a table's cell, in order. A figure
 * stands beside its title's first line or wholly under the words, and every line of both and all
 * else in the row stays inside it on both sides. Every word of the title stays whole where the
 * column is wide enough for it, and every word of the figure stays whole. The figures with a sign
 * end on one edge down the list, each sign on its figure's first line.
 */
export const cellRows = (page: Page): Promise<CellRow[]> =>
    page.locator(':is(td, th) > .dk-rows').evaluateAll((lists) => {
        /** An element's lines of text in sight, less the room spacing leaves after a last letter. */
        const linesOf = (element: Element, rtl: boolean): DOMRect[] => {
            const lines: DOMRect[] = [];
            const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                const parent = node.parentElement;
                if (!parent || parent.closest('.dk-visually-hidden')) continue;
                const blank = Number.parseFloat(getComputedStyle(parent).letterSpacing) || 0;
                const range = document.createRange();
                range.selectNodeContents(node);
                for (const { x, y, width, height } of range.getClientRects())
                    if (width > 0.5)
                        lines.push(new DOMRect(rtl ? x + blank : x, y, width - blank, height));
            }
            return lines;
        };
        const broken = (element: Element): string[] => {
            const text = element.firstChild;
            if (!(text instanceof Text)) throw new Error('expected words to start with text');
            return [...text.data.matchAll(/\S+/g)].flatMap((word) => {
                const range = document.createRange();
                range.setStart(text, word.index);
                range.setEnd(text, word.index + word[0].length);
                const tops = [...range.getClientRects()].map(({ top }) => Math.round(top));
                return new Set(tops).size > 1 ? [word[0]] : [];
            });
        };
        /** The words of a title that break though the row's own width would hold each on one line. */
        const brokenWithRoom = (row: Element, title: Element): string[] => {
            const style = getComputedStyle(row);
            const edges = [
                style.paddingLeft,
                style.paddingRight,
                style.borderLeftWidth,
                style.borderRightWidth,
            ].map(Number.parseFloat);
            const room = edges.reduce(
                (left, edge) => left - edge,
                row.getBoundingClientRect().width
            );
            return broken(title).filter((word) => {
                const whole = document.createElement('span');
                whole.style.cssText = 'position: absolute; white-space: nowrap;';
                whole.textContent = word;
                title.append(whole);
                const { width } = whole.getBoundingClientRect();
                whole.remove();
                return width <= room;
            });
        };
        const level = (line: DOMRect, part: DOMRect): boolean => {
            const middle = (part.top + part.bottom) / 2;
            return middle > line.top && middle < line.bottom;
        };
        /** Whether a part reaches past its row on either side, as a fault to name. */
        const pastRow = (row: Element, rtl: boolean): string[] => {
            const box = row.getBoundingClientRect();
            const parts = [...row.children]
                .filter((part) => !part.matches('.dk-visually-hidden, .dk-row-figure'))
                .map((part) => part.getBoundingClientRect());
            const past = Math.max(
                ...[...linesOf(row, rtl), ...parts].map((part) =>
                    Math.max(part.right - box.right, box.left - part.left)
                )
            );
            return past > 0.5 ? [`${past.toFixed(1)}px past its row`] : [];
        };
        /** Where a row's figure stands by its words, and where it ends if a sign follows it. */
        const place = (row: Element, title: Element, figure: Element, rtl: boolean) => {
            const words = row.querySelector('.dk-row-text')?.getBoundingClientRect();
            const [first] = linesOf(title, rtl);
            const [line] = linesOf(figure, rtl);
            if (!words || !first || !line) throw new Error('expected words and a figure drawn');
            const box = figure.getBoundingClientRect();
            const room = rtl ? words.left - box.right : box.left - words.right;
            const sign = row.querySelector('.dk-row-sign')?.getBoundingClientRect();
            return {
                under: box.top >= words.bottom - 0.5,
                beside: level(first, line) && room >= -0.5,
                signOff: sign !== undefined && !level(line, sign),
                edge: sign && (rtl ? box.left : box.right),
            };
        };
        return lists.flatMap((list) => {
            const rows = [...list.querySelectorAll('.dk-row')].flatMap((row) => {
                const title = row.querySelector('.dk-row-title');
                const figure = row.querySelector('.dk-row-figure');
                if (!title) throw new Error('expected a row to hold a title');
                if (!figure) return [];
                const rtl = getComputedStyle(row).direction === 'rtl';
                const { under, beside, signOff, edge } = place(row, title, figure, rtl);
                const faults = [
                    ...pastRow(row, rtl),
                    ...[...brokenWithRoom(row, title), ...broken(figure)].map(
                        (word) => `${word} broken`
                    ),
                ];
                if (!under && !beside)
                    faults.push('its figure neither beside its title nor under its words');
                if (signOff) faults.push("its sign off its figure's line");
                return [{ title: title.textContent, under, faults, edge }];
            });
            const edges = rows.flatMap(({ edge }) => edge ?? []);
            return rows.map(({ title, under, faults, edge }) => {
                const off = edge === undefined ? 0 : Math.abs(edge - Math.min(...edges));
                return off > 0.5
                    ? { title, under, faults: [...faults, `${off.toFixed(1)}px off the edge`] }
                    : { title, under, faults };
            });
        });
    });
