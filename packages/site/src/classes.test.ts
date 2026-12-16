import { describe, expect, it } from 'vitest';

import { kitClassesIn, listedIn, SECTIONS } from './classes.js';

/*
 * The classes a state's card lists after the class or attribute that makes it: those its section
 * owns and those no section owns, and none only another section owns.
 */

/** The classes a section owns, by its heading's id, or a test that fails for a section not found. */
const owns = (id: string) => {
    const pieces = SECTIONS.get(id);
    if (pieces === undefined) throw new Error(`no section ${id}`);
    return pieces;
};

describe('the classes a section owns', () => {
    it('are each class its states name, and every class that starts with one and a hyphen', () => {
        expect(listedIn(owns('app-frame'), 'dk-app-dock')).toBe(true);
        expect(listedIn(owns('toast'), 'dk-toast-close')).toBe(true);
        expect(listedIn(owns('app-frame'), 'dk-toast-close')).toBe(false);
    });

    it('go to the grid for its own classes and to Buttons for a button', () => {
        expect(listedIn(owns('button-grid'), 'dk-button-grid-tall')).toBe(true);
        expect(listedIn(owns('button-grid'), 'dk-button')).toBe(false);
        expect(listedIn(owns('buttons'), 'dk-button-quiet')).toBe(true);
        for (const section of ['buttons', 'copy-button', 'its-palette']) {
            expect(listedIn(owns(section), 'dk-button-grid'), section).toBe(false);
            expect(listedIn(owns(section), 'dk-button-grid-tall'), section).toBe(false);
        }
    });

    it('go to the section that names a class, not to one that names only the start of it', () => {
        expect(listedIn(owns('fields'), 'dk-choice-field')).toBe(true);
        expect(listedIn(owns('checkbox-field'), 'dk-choice-field')).toBe(false);
        expect(listedIn(owns('stepper'), 'dk-field-label')).toBe(true);
    });

    it("are shared with the sections of a class's start where the section that names it names that start too", () => {
        expect(listedIn(owns('stepper'), 'dk-field-error')).toBe(true);
        expect(listedIn(owns('fields'), 'dk-field-error')).toBe(true);
        expect(listedIn(owns('callouts'), 'dk-field-error')).toBe(false);
    });

    it('go to the one section that draws a class no section names, before a section that names its start', () => {
        // Content page names dk-page, and only the page numbers among the buttons draw its gap.
        expect(listedIn(owns('buttons'), 'dk-page-gap')).toBe(true);
        expect(listedIn(owns('content-page'), 'dk-page-gap')).toBe(false);
        expect(listedIn(owns('fields'), 'dk-choice-hint')).toBe(true);
        expect(listedIn(owns('checkbox-field'), 'dk-choice-hint')).toBe(false);
        expect(listedIn(owns('checkbox-field'), 'dk-field-intro')).toBe(true);
        expect(listedIn(owns('fields'), 'dk-field-intro')).toBe(false);
    });

    it("include the own palette page's pieces", () => {
        expect(listedIn(owns('its-palette'), 'dk-button-accent')).toBe(true);
    });

    it('keep a word that ends in s whole, so tabs and a tab bar stay apart', () => {
        expect(listedIn(owns('tab-bar'), 'dk-tabbar')).toBe(true);
        expect(listedIn(owns('tab-bar'), 'dk-tab')).toBe(false);
        expect(listedIn(owns('tabs'), 'dk-tabbar')).toBe(false);
    });

    it('include a class no section owns, and never the class that hides words', () => {
        expect(listedIn(owns('fields'), 'dk-input')).toBe(true);
        expect(listedIn(owns('fields'), 'dk-visually-hidden')).toBe(false);
    });

    it('are some class for every section on a page of states', () => {
        expect([...SECTIONS].filter(([, pieces]) => pieces.size === 0).map(([id]) => id)).toEqual(
            []
        );
    });
});

describe("the classes a state's card lists", () => {
    const markup = `<div class="dk-app">
    <header class="dk-app-bar"><h1 class='dk-app-title'>Round 3</h1></header>
    <button class="dk-button dk-button-text" type="button">Players</button>
    <div class="dk-toast"><span class="dk-visually-hidden">Saved</span></div>
    <nav class="dk-app-tabs"><ul class="dk-tabbar"></ul></nav>
    <span class="dk-icon"></span>
</div>`;

    it('are the classes it may list past the ones its attribute names, in order', () => {
        expect(kitClassesIn(markup, 'class="dk-app"', owns('app-frame'))).toEqual([
            'dk-app-bar',
            'dk-app-title',
            'dk-app-tabs',
            'dk-icon',
        ]);
    });

    it('are found at the start of the markup and in single quotes', () => {
        expect(kitClassesIn(`class='dk-app-bar' x`, 'data-shown', owns('app-frame'))).toEqual([
            'dk-app-bar',
        ]);
    });
});
