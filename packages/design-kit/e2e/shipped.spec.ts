import { expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { type ExampleName, EXAMPLES } from '../examples/examples.js';
import { SHEETS, sourceSheet } from '../scripts/source-sheets.mjs';
import { forceColors, KIT } from './page.js';

/*
 * The build ships design-kit's sheets with their selectors opened, so a browser can pass over more
 * rules. Each example the reference shows is drawn here with the sheets as their source writes them
 * and then as they ship, in one page, and every computed property of every element, its `::before`
 * and its `::after` has to be the same. The other specs draw the shipped sheets alone. Reduced
 * motion is asked for throughout, so nothing read is part of the way through a change.
 */

const EXAMPLE_NAMES = Object.keys(EXAMPLES) as ExampleName[];

/** What a press of the pointer or the keyboard can reach, which the sheets draw a state for. */
const CONTROLS = 'a[href], button, input, select, textarea, summary, label, [tabindex]';

/** What the page holds for a test, put on its window. */
interface Drawing {
    /** Writes an example into the page, with each dialog and details in it open. */
    readonly write: (markup: string) => void;
    /** The properties the shipped sheets compute another way than the source, each as one line. */
    readonly differences: () => string[];
    /** Whether the source sheets change any property against no sheet. */
    readonly changes: () => boolean;
    /** Focuses each control in turn, and gives the differences and how many drew as by keyboard. */
    readonly focusEach: () => { readonly lines: string[]; readonly ringed: number };
    /** The middle of the control at an index, or nothing where it is not drawn or is covered. */
    readonly middleOf: (index: number) => { readonly x: number; readonly y: number } | undefined;
    /** Whether the control at an index is under the pointer. */
    readonly isHovered: (index: number) => boolean;
    /** How many controls the example holds. */
    readonly controls: () => number;
}

/** Opens the page every example of a test is drawn in, one after another. */
const open = async (page: Page): Promise<void> => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.setContent(
        '<!doctype html><html lang="en" data-theme="light"><head><title>Shipped</title></head>' +
            '<body></body></html>'
    );
    await page.evaluate(
        ([source, shipped, controls]) => {
            const styled = (css: string): HTMLStyleElement => {
                const element = document.createElement('style');
                element.textContent = css;
                document.head.append(element);
                return element;
            };
            const forms = { source: styled(source), shipped: styled(shipped) };

            /** The changes from one style to another still under way. */
            const changing = (): Animation[] =>
                document
                    .getAnimations()
                    .filter((one) => one instanceof CSSTransition && one.playState !== 'finished');

            /** Puts one form of the sheets in force, or neither, and ends any change it starts. */
            const use = (form?: keyof typeof forms): void => {
                // The next form goes on before the last comes off, so nothing is drawn between.
                if (form) forms[form].disabled = false;
                for (const [name, element] of Object.entries(forms))
                    if (name !== form) element.disabled = true;
                // A color that ends its change can start the same change in what inherits it, so this
                // goes on until nothing is left to end.
                for (let left = changing(); left.length > 0; left = changing())
                    for (const change of left) change.finish();
            };

            /** A custom property is read back as it was written, and the build writes it closer. */
            const valueOf = (style: CSSStyleDeclaration, property: string): string => {
                const value = style.getPropertyValue(property);
                return property.startsWith('--')
                    ? value.replace(/\s+/g, ' ').replace(/\( | (?=\))/g, (gap) => gap.trim())
                    : value;
            };

            const parts = ['', '::before', '::after'];
            const read = (): { readonly name: string; readonly values: Map<string, string> }[] =>
                [document.documentElement, document.body, ...document.body.querySelectorAll('*')]
                    .flatMap((element) => parts.map((part) => [element, part] as const))
                    .map(([element, part]) => {
                        const style = getComputedStyle(element, part);
                        const className = element.getAttribute('class') ?? '';
                        return {
                            name: `${element.localName}.${className}${part}`,
                            values: new Map(
                                Array.from(style, (property) => [
                                    property,
                                    valueOf(style, property),
                                ])
                            ),
                        };
                    });

            const compared = (): string[] => {
                use('source');
                const before = read();
                use('shipped');
                return read().flatMap(({ name, values }, at) => {
                    const old = before[at]?.values;
                    return [...new Set([...values.keys(), ...(old?.keys() ?? [])])]
                        .filter((property) => old?.get(property) !== values.get(property))
                        .map(
                            (property) =>
                                `${name} ${property}: ${String(old?.get(property))} in the ` +
                                `source, ${String(values.get(property))} as shipped`
                        );
                });
            };

            const all = () => [...document.body.querySelectorAll<HTMLElement>(controls)];
            const drawing: Drawing = {
                write: (markup) => {
                    document.body.innerHTML = markup;
                    for (const details of document.querySelectorAll('details')) details.open = true;
                    for (const dialog of document.querySelectorAll('dialog')) {
                        dialog.close();
                        dialog.showModal();
                    }
                    use('shipped');
                },
                differences: compared,
                changes: () => {
                    use('source');
                    const drawn = JSON.stringify(read().map(({ values }) => [...values]));
                    use();
                    return drawn !== JSON.stringify(read().map(({ values }) => [...values]));
                },
                focusEach: () => {
                    const lines: string[] = [];
                    let ringed = 0;
                    for (const control of all()) {
                        control.focus();
                        if (document.activeElement !== control) continue;
                        if (control.matches(':focus-visible')) ringed += 1;
                        lines.push(...compared());
                    }
                    return { lines, ringed };
                },
                middleOf: (index) => {
                    const control = all()[index];
                    if (!control) return undefined;
                    control.scrollIntoView({ block: 'center', inline: 'center' });
                    const { x, y, width, height } = control.getBoundingClientRect();
                    const middle = { x: x + width / 2, y: y + height / 2 };
                    const top = document.elementFromPoint(middle.x, middle.y);
                    return width > 0 && height > 0 && control.contains(top) ? middle : undefined;
                },
                isHovered: (index) => all()[index]?.matches(':hover') ?? false,
                controls: () => all().length,
            };
            Object.assign(window, { drawing });
        },
        [SHEETS.map(sourceSheet).join('\n'), KIT, CONTROLS] as const
    );
};

/** Runs what is given on the page's drawing, after writing the example named, if one is. */
const write = (page: Page, name: ExampleName): Promise<void> =>
    page.evaluate((markup) => {
        (window as unknown as { drawing: Drawing }).drawing.write(markup);
    }, renderToStaticMarkup(EXAMPLES[name]));

const differences = (page: Page): Promise<string[]> =>
    page.evaluate(() => (window as unknown as { drawing: Drawing }).drawing.differences());

test.describe('the shipped sheets beside their source', () => {
    test.beforeEach(async ({ page }) => {
        test.setTimeout(120_000);
        await open(page);
    });

    test('draw every example the same at rest, where the sheets draw it at all', async ({
        page,
    }) => {
        for (const name of EXAMPLE_NAMES) {
            await write(page, name);
            expect(await differences(page), name).toEqual([]);
            // A form that reached no element would match the other wherever that one failed too.
            const changes = await page.evaluate(() =>
                (window as unknown as { drawing: Drawing }).drawing.changes()
            );
            expect(changes, `whether the source sheets draw ${name}`).toBe(true);
        }
    });

    test('draw every example the same in forced colors', async ({ page }) => {
        await forceColors(page);
        for (const name of EXAMPLE_NAMES) {
            await write(page, name);
            expect(await differences(page), name).toEqual([]);
        }
    });

    test('draw every example the same with each control focused', async ({ page }) => {
        let ringed = 0;
        for (const name of EXAMPLE_NAMES) {
            await write(page, name);
            const focused = await page.evaluate(() =>
                (window as unknown as { drawing: Drawing }).drawing.focusEach()
            );
            expect(focused.lines, name).toEqual([]);
            ringed += focused.ringed;
        }
        expect(ringed).toBeGreaterThan(EXAMPLE_NAMES.length);
    });

    test('draw every example the same with each control hovered', async ({ page }) => {
        expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(true);
        let hovered = 0;
        for (const name of EXAMPLE_NAMES) {
            await write(page, name);
            const count = await page.evaluate(() =>
                (window as unknown as { drawing: Drawing }).drawing.controls()
            );
            for (let index = 0; index < count; index += 1) {
                const middle = await page.evaluate(
                    (at) => (window as unknown as { drawing: Drawing }).drawing.middleOf(at),
                    index
                );
                if (!middle) continue;
                await page.mouse.move(middle.x, middle.y);
                const over = await page.evaluate(
                    (at) => (window as unknown as { drawing: Drawing }).drawing.isHovered(at),
                    index
                );
                if (over) hovered += 1;
                expect(await differences(page), `${name}, control ${String(index)}`).toEqual([]);
            }
        }
        expect(hovered).toBeGreaterThan(EXAMPLE_NAMES.length);
    });
});
