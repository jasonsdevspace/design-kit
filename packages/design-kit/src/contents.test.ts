// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { attachContents } from './contents.js';

/*
 * A page's contents in jsdom, which runs no layout and has no observers, so stand-ins record what
 * each observer watches and hand the marking its entries. The browser tests hold the marking as a
 * page scrolls.
 */

type Seen = (entries: Partial<IntersectionObserverEntry>[]) => void;

/** Each observer built, with what it watches and whether it was disconnected. */
let spies: { seen: Seen; watched: Element[]; off: boolean }[] = [];
let sized: { off: boolean }[] = [];

beforeEach(() => {
    spies = [];
    sized = [];
    vi.stubGlobal(
        'IntersectionObserver',
        class {
            readonly held: (typeof spies)[number];
            constructor(seen: Seen) {
                this.held = { seen, watched: [], off: false };
                spies.push(this.held);
            }
            observe(target: Element) {
                this.held.watched.push(target);
            }
            disconnect() {
                this.held.off = true;
            }
        }
    );
    vi.stubGlobal(
        'ResizeObserver',
        class {
            readonly held = { off: false };
            constructor() {
                sized.push(this.held);
            }
            observe() {
                return undefined;
            }
            disconnect() {
                this.held.off = true;
            }
        }
    );
    document.body.innerHTML = `<main class="dk-page">
<h1>Controls</h1>
<nav class="dk-contents" id="contents" aria-labelledby="contents-name">
<div class="dk-contents-list" style="position: sticky">
<p class="dk-eyebrow" id="contents-name">On this page</p>
<ul role="list">
<li><a href="#choices">Choices</a></li>
<li><a href="#fields">Fields</a><ul role="list"><li><a href="#names" id="nested">Names</a></li></ul></li>
<li><a href="#fields" id="again">Fields again</a></li>
<li><a href="#scores" id="own">Scores</a></li>
<li><a href="#%E0%A4%A">Broken</a></li>
<li><a href="#aside">Aside</a></li>
</ul>
</div>
</nav>
<section><h2 id="fields">Fields</h2><h3 id="names">Names</h3></section>
<section><h2 id="choices">Choices</h2></section>
<section><h2 id="scores">Scores</h2></section>
</main>
<footer>Made by hand</footer>
<section><h2 id="aside">Aside</h2></section>`;
});

afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
});

const $ = (selector: string) => document.querySelector<HTMLElement>(selector);

/** The first observer, the one over the sections. */
const sections = () => spies[0];

/**
 * Scrolls the section with the heading given onto the line: it and each section before it start
 * above the line, and each after it below, and the observer says it crossed.
 */
const cross = (id: string) => {
    let passed = true;
    for (const section of document.querySelectorAll('section')) {
        const top = passed ? 0 : 2 * innerHeight;
        section.getBoundingClientRect = () => ({ top }) as DOMRect;
        if (section.contains($(`#${id}`))) passed = false;
    }
    const footer = $('footer') as HTMLElement;
    footer.getBoundingClientRect = () => ({ top: 3 * innerHeight }) as DOMRect;
    sections()?.seen([
        { target: $(`#${id}`)?.closest('section') as Element, isIntersecting: true },
    ]);
};

const marked = () =>
    [...document.querySelectorAll('[aria-current="location"]')].map(
        (link) => link.id || link.textContent
    );

describe("a page's contents", () => {
    it('throws without a nav around the element', () => {
        document.body.innerHTML = '<main class="dk-page"><a href="#fields">Fields</a></main>';
        expect(() => attachContents($('a') as HTMLElement)).toThrow(
            'a contents list needs its nav'
        );
    });

    it('attaches nothing for a signal already aborted', () => {
        const detach = attachContents($('#contents') as HTMLElement, {
            signal: AbortSignal.abort(),
        });
        expect(spies).toEqual([]);
        expect(sized).toEqual([]);
        detach();
    });

    it('returns one takedown when attached twice, from the nav or a part of it', () => {
        const detach = attachContents($('#contents') as HTMLElement);
        expect(attachContents($('.dk-contents-list') as HTMLElement)).toBe(detach);
        expect(spies).toHaveLength(2);
        detach();
    });

    it("watches each section once in the page's order, past a hash that won't decode", () => {
        const detach = attachContents($('#contents') as HTMLElement);
        // The sections the list names inside the page, and the page's end, the footer, the first
        // element after the page with a box.
        expect(sections()?.watched).toEqual([
            $('#fields')?.closest('section'),
            $('#choices')?.closest('section'),
            $('#scores')?.closest('section'),
        ]);
        expect(spies[1]?.watched).toEqual([$('footer')]);
        detach();
    });

    it("marks by the page's order and a section's first link, and leaves the page's own marks", async () => {
        const held = new AbortController();
        $('#nested')?.setAttribute('aria-current', 'location');
        $('#own')?.setAttribute('aria-current', 'location');
        attachContents($('#contents') as HTMLElement, { signal: held.signal });
        cross('fields');
        expect(marked()).toEqual(['Fields', 'nested', 'own']);
        // Choices comes first in the list and second in the page.
        cross('choices');
        expect(marked()).toEqual(['Choices', 'nested', 'own']);
        // Scores already carries the page's mark, so the function sets none of its own.
        cross('scores');
        expect(marked()).toEqual(['nested', 'own']);
        cross('choices');
        held.abort();
        await Promise.resolve();
        expect(marked()).toEqual(['nested', 'own']);
        expect(spies.every(({ off }) => off)).toBe(true);
        expect(sized.every(({ off }) => off)).toBe(true);
    });
});
