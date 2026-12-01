import { describe, expect, it } from 'vitest';

import { APP } from '../../design-kit/examples/pieces.js';
import { kitClassesIn, pieceOf, piecesOf, SECTIONED } from './classes.js';

/*
 * The classes a state's card lists after the class or attribute that makes it: its own piece's,
 * and none of another piece with a section of its own.
 */

describe("a kit class's piece", () => {
    it('is its first word, one piece in the singular and the plural', () => {
        expect(pieceOf('dk-app-dock')).toBe('app');
        expect(pieceOf('dk-toast-close')).toBe('toast');
        expect(pieceOf('dk-rows')).toBe(pieceOf('dk-row-title'));
        expect(pieceOf('dk-choices-row')).toBe(pieceOf('dk-choice-words'));
    });

    it('is shown in a section of its own for each class a state is made with', () => {
        const frame = APP.find(({ name }) => name === 'App frame');
        expect(frame && [...piecesOf(frame)]).toEqual(['app']);
        for (const piece of ['button', 'toast', 'tabbar', 'field', 'stepper', 'row', 'panel'])
            expect(SECTIONED, piece).toContain(piece);
    });
});

describe("the classes a state's card lists", () => {
    const frame = new Set(['app']);
    const markup = `<div class="dk-app">
    <header class="dk-app-bar"><h1 class="dk-app-title">Round 3</h1></header>
    <button class="dk-button dk-button-text" type="button">Players</button>
    <div class="dk-toast"><span class="dk-visually-hidden">Saved</span></div>
    <nav class="dk-app-tabs"><ul class="dk-tabbar"></ul></nav>
    <span class="dk-icon"></span>
</div>`;

    it('are the classes of its own piece past the ones its attribute names, in order', () => {
        expect(kitClassesIn(markup, 'class="dk-app"', frame)).toEqual([
            'dk-app-bar',
            'dk-app-title',
            'dk-app-tabs',
            'dk-icon',
        ]);
    });

    it('leave out the class that hides words, and every piece with a section of its own', () => {
        const listed = kitClassesIn(markup, 'data-shown', frame);
        expect(listed).toContain('dk-app');
        for (const name of ['dk-visually-hidden', 'dk-button', 'dk-toast', 'dk-tabbar'])
            expect(listed).not.toContain(name);
    });

    it("keep another piece's classes in that piece's own section", () => {
        expect(kitClassesIn(markup, 'class="dk-toast"', new Set(['toast', 'button']))).toEqual([
            'dk-button',
            'dk-button-text',
            'dk-icon',
        ]);
    });
});
