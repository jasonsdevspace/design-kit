import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { type Browser, chromium, type Page } from '@playwright/test';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { runnerImport } from 'vite';

import { recorded, requireCommitted, writeRecord } from '../../../scripts/record.mjs';
import { writeSheets } from '../scripts/sheets.mjs';
import { SHEETS, sourceSheet } from '../scripts/source-sheets.mjs';
import { median } from './kept-focus-record.ts';
import { pullRequestOf } from './pull-request.ts';
import {
    FORMS,
    ROUNDS,
    savedOf,
    sheetsMarkdown,
    type SheetsRecord,
    THROTTLE,
    type Times,
    WARM,
} from './sheets-record.ts';

/**
 * What the build saves a page by opening the sheets' selectors: the time a browser takes to work
 * out the style of every element, with the sheets as their source writes them and as they ship.
 *
 *   npm run bench:sheets
 *
 * draws every example the reference shows on one page, once for each form and once more with the
 * source as a control, in Chromium with the processor slowed four times, as Lighthouse slows a
 * phone. Each round takes the body out of each page and puts it back, so every element is styled
 * from new with no sheet read again, and takes the time from Chromium's own count of the time it
 * spends on styles. The page that goes first takes turns, so a slow moment falls on each. It writes
 * `docs/benchmarks/sheets.md` and its raw results beside it, naming the pull request the branch is
 * squashed into, so it stops on a branch with none, and refuses a working tree with changes outside
 * the records, since the commit the record names would not be the code it measured. It takes about a
 * minute, and nothing else should be running beside it.
 */

const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

/** The three sheets joined in the order a page loads them, from the folder given. */
const joined = (folder: string): string =>
    SHEETS.map((name) => readFileSync(join(folder, name), 'utf8')).join('\n');

/** The sheets as the build ships them, written from the source as it stands. */
const shipped = async (): Promise<string> => {
    const into = mkdtempSync(join(tmpdir(), 'design-kit-sheets-'));
    try {
        await writeSheets(into);
        return joined(into);
    } finally {
        rmSync(into, { recursive: true, force: true });
    }
};

/** Every example the reference shows, one after another. */
const examples = async (): Promise<string> => {
    const { module } = await runnerImport<{
        readonly EXAMPLES: Readonly<Record<string, ReactElement>>;
    }>(here('../examples/examples.tsx'), { configFile: false, logLevel: 'silent' });
    return Object.values(module.EXAMPLES)
        .map((example) => renderToStaticMarkup(example))
        .join('\n');
};

/** A page of its own holding the body given, and what times one full restyle of it. */
const opened = async (browser: Browser, css: string, body: string) => {
    const page = await browser.newPage({
        viewport: { width: 1280, height: 900 },
        reducedMotion: 'reduce',
    });
    await page.setContent(
        '<!doctype html><html lang="en" data-theme="light"><head><title>Sheets</title>' +
            `<style>${css}</style></head><body>${body}</body></html>`
    );
    const devtools = await page.context().newCDPSession(page);
    await devtools.send('Performance.enable');
    await devtools.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
    const spent = async (): Promise<number> => {
        const { metrics } = await devtools.send('Performance.getMetrics');
        const style = metrics.find(({ name }) => name === 'RecalcStyleDuration');
        if (!style) throw new Error('Chromium gave no time spent on styles');
        return style.value * 1000;
    };
    const restyle = async (): Promise<number> => {
        const before = await spent();
        await page.evaluate(() => {
            const { body: held } = document;
            held.remove();
            document.documentElement.append(held);
            // Reading a size makes the browser style and lay out the page before this returns.
            return held.offsetHeight;
        });
        return Number(((await spent()) - before).toFixed(3));
    };
    return { page, restyle };
};

const countOf = (page: Page): Promise<number> =>
    page.evaluate(() => document.querySelectorAll('*').length);

const main = async (): Promise<void> => {
    requireCommitted();
    const at = recorded();
    const pullRequest = pullRequestOf('npm run bench:sheets');
    const body = await examples();
    const source = SHEETS.map(sourceSheet).join('\n');
    const css = { source, control: source, shipped: await shipped() };
    const browser = await chromium.launch();
    try {
        const pages = {
            source: await opened(browser, css.source, body),
            control: await opened(browser, css.control, body),
            shipped: await opened(browser, css.shipped, body),
        };
        const rounds: Times[] = [];
        for (let round = -WARM; round < ROUNDS; round += 1) {
            const times = { source: 0, control: 0, shipped: 0 };
            // Each form goes first, in the middle and last as often as the others.
            const turn = (round + WARM) % FORMS.length;
            for (const form of [...FORMS.slice(turn), ...FORMS.slice(0, turn)])
                times[form] = await pages[form].restyle();
            if (round >= 0) rounds.push(times);
        }
        const record: SheetsRecord = {
            recorded: at,
            chromium: browser.version(),
            pullRequest,
            elements: await countOf(pages.source.page),
            rounds,
        };
        for (const form of FORMS)
            console.log(`${form}: ${median(rounds.map((times) => times[form])).toFixed(1)} ms`);
        console.log(`saved: ${savedOf(rounds, 'shipped').median.toFixed(1)} ms`);
        writeRecord('sheets', {
            markdown: sheetsMarkdown(record),
            json: `${JSON.stringify(record, null, 4)}\n`,
        });
    } finally {
        await browser.close();
    }
};

await main();
