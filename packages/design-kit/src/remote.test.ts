// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { attachRemoteScreen, type RemoteOptions } from './remote.js';

/*
 * A remote screen's attach in jsdom: its parts, a later attach's options, a page's own chord, a key
 * let go as the window loses focus and as the page is hidden, the early lift macOS needs under
 * Command, Keyboard Lock asked for in full screen alone and refused with no error, a page's own
 * listeners kept out of the keys and clicks it takes, its messages in the page's words or English,
 * and what its teardown leaves.
 */

const MARKUP = `
    <h2 id="pc-name">Office PC</h2>
    <div class="dk-remote">
        <div class="dk-remote-screen" tabindex="0" role="application"
            aria-labelledby="pc-name pc-state">
            <span id="pc-state"><span class="dk-remote-rest">(not in control)</span
            ><span class="dk-remote-held">(in control)</span></span>
            <canvas class="dk-remote-picture" width="1920" height="1080"></canvas>
        </div>
        <div class="dk-remote-strip">
            <p>Press Enter, or select the screen, to take control of Office PC.</p>
            <button type="button" class="dk-button">Take control of Office PC</button>
        </div>
    </div>
    <button type="button" id="elsewhere">Settings</button>`;

const draw = () => {
    document.body.innerHTML = MARKUP;
    const remote = document.querySelector<HTMLElement>('.dk-remote')!;
    const screen = document.querySelector<HTMLElement>('.dk-remote-screen')!;
    const button = document.querySelector<HTMLButtonElement>('.dk-remote-strip > .dk-button')!;
    return { remote, screen, button };
};

const key = (target: Element, type: string, init: KeyboardEventInit) =>
    target.dispatchEvent(new KeyboardEvent(type, { bubbles: true, cancelable: true, ...init }));

/** Presses each key in order and then lets each go in the same order. */
const chord = (target: Element, keys: readonly (readonly [string, string])[]) => {
    for (const [name, code] of keys) key(target, 'keydown', { key: name, code });
    for (const [name, code] of keys) key(target, 'keyup', { key: name, code });
};

const CONTROL_ALT_SHIFT = [
    ['Control', 'ControlLeft'],
    ['Alt', 'AltLeft'],
    ['Shift', 'ShiftLeft'],
] as const;

const attached: AbortController[] = [];
const attach = (remote: HTMLElement, options: RemoteOptions = {}) => {
    const by = new AbortController();
    attached.push(by);
    return attachRemoteScreen(remote, { signal: by.signal, ...options });
};

/**
 * Stands in for the browser's full screen and Keyboard Lock, the lock refused or given. The lock
 * counts its calls itself, since a mock catches the promise it returns, and a rejection caught
 * there would never reach the page.
 */
const fullScreen = (element: Element | null, lock: () => Promise<void>) => {
    const keyboard = {
        locks: 0,
        unlocks: 0,
        lock: () => {
            keyboard.locks += 1;
            return lock();
        },
        unlock: () => {
            keyboard.unlocks += 1;
        },
    };
    Object.defineProperty(navigator, 'keyboard', { configurable: true, value: keyboard });
    let shown = element;
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => shown });
    const leave = () => {
        shown = null;
        document.dispatchEvent(new Event('fullscreenchange'));
    };
    return { keyboard, leave };
};

describe('attachRemoteScreen', () => {
    afterEach(() => {
        for (const by of attached.splice(0)) by.abort();
        vi.restoreAllMocks();
        Reflect.deleteProperty(navigator, 'keyboard');
        Reflect.deleteProperty(document, 'fullscreenElement');
        Reflect.deleteProperty(document, 'hidden');
        document.body.replaceChildren();
    });

    it.each([
        ['<div class="dk-remote"></div>', '.dk-remote-screen'],
        [
            '<div class="dk-remote"><div class="dk-remote-screen"></div><div class="dk-remote-strip"></div></div>',
            'a .dk-button in its .dk-remote-strip',
        ],
    ])('names a missing part under a signal already aborted too', (markup, part) => {
        document.body.innerHTML = markup;
        expect(() =>
            attachRemoteScreen(document.querySelector<HTMLElement>('.dk-remote')!, {
                signal: AbortSignal.abort(),
            })
        ).toThrow(part);
    });

    it('sends keys to the newest holder of a screen attached again', () => {
        const { remote, screen } = draw();
        const first = vi.fn();
        const second = vi.fn();
        attach(remote, { onKey: first }).take();
        attach(remote, { onKey: second });
        key(screen, 'keydown', { key: 'b', code: 'KeyB' });
        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledWith({ down: true, code: 'KeyB', key: 'b' });
    });

    it("gives control back by the page's own chord alone", () => {
        const { remote, screen } = draw();
        attach(remote, { chord: ['Control', 'Alt'] }).take();
        chord(screen, CONTROL_ALT_SHIFT);
        expect(remote.hasAttribute('data-control'), 'Control, Alt and Shift').toBe(true);
        chord(screen, CONTROL_ALT_SHIFT.slice(0, 2));
        expect(remote.hasAttribute('data-control'), 'Control and Alt').toBe(false);
    });

    it('lets a key go and keeps control as the window loses focus', () => {
        const { remote, screen } = draw();
        const onKey = vi.fn();
        attach(remote, { onKey }).take();
        key(screen, 'keydown', { key: 'a', code: 'KeyA' });
        vi.spyOn(document, 'hasFocus').mockReturnValue(false);
        screen.dispatchEvent(new FocusEvent('focusout', { relatedTarget: null }));
        expect(onKey).toHaveBeenLastCalledWith({ down: false, code: 'KeyA', key: 'a' });
        expect(remote.hasAttribute('data-control')).toBe(true);
    });

    it('lets a key go as the page is hidden', () => {
        const { remote, screen } = draw();
        const onKey = vi.fn();
        attach(remote, { onKey }).take();
        key(screen, 'keydown', { key: 'a', code: 'KeyA' });
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        document.dispatchEvent(new Event('visibilitychange'));
        expect(onKey).toHaveBeenLastCalledWith({ down: false, code: 'KeyA', key: 'a' });
        // Let go once, so its own lift after sends nothing more.
        key(screen, 'keyup', { key: 'a', code: 'KeyA' });
        expect(onKey).toHaveBeenCalledTimes(2);
    });

    it.each([
        ['MacIntel', true],
        ['iPhone', true],
        ['Win32', false],
    ])('on %s, lifts a letter under Command at once: %s', (platform, early) => {
        vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);
        const { remote, screen } = draw();
        const onKey = vi.fn();
        attach(remote, { onKey }).take();
        key(screen, 'keydown', { key: 'Meta', code: 'MetaLeft', metaKey: true });
        key(screen, 'keydown', { key: 'Shift', code: 'ShiftLeft', metaKey: true });
        key(screen, 'keydown', { key: 'z', code: 'KeyZ', metaKey: true });
        const lifts = onKey.mock.calls.filter(([sent]) => !(sent as { down: boolean }).down);
        expect(lifts).toEqual(early ? [[{ down: false, code: 'KeyZ', key: 'z' }]] : []);
    });

    it('asks for Keyboard Lock in control in full screen, and lets it go as either ends', () => {
        const { remote } = draw();
        const { keyboard, leave } = fullScreen(remote, () => Promise.resolve());
        const control = attach(remote);
        expect(keyboard.locks).toBe(0);
        control.take();
        expect(keyboard.locks).toBe(1);
        control.giveBack();
        expect(keyboard.unlocks).toBe(1);
        control.take();
        leave();
        expect(keyboard.locks).toBe(2);
        expect(keyboard.unlocks).toBe(2);
    });

    it('asks for no Keyboard Lock in control outside full screen', () => {
        const { remote } = draw();
        const { keyboard } = fullScreen(null, () => Promise.resolve());
        attach(remote).take();
        expect(keyboard.locks).toBe(0);
    });

    it.each([
        ['rejects', () => Promise.reject(new Error('refused'))],
        [
            'throws',
            () => {
                throw new Error('refused');
            },
        ],
    ])('lets no Keyboard Lock that %s reach the page as an error', async (_how, lock) => {
        const { remote } = draw();
        fullScreen(remote, lock);
        // A rejection no one catches reaches Node's process under jsdom, not the window.
        const refused = vi.fn();
        process.on('unhandledRejection', refused);
        expect(() => {
            attach(remote).take();
        }).not.toThrow();
        await new Promise((done) => setTimeout(done, 20));
        process.off('unhandledRejection', refused);
        expect(refused).not.toHaveBeenCalled();
        expect(remote.hasAttribute('data-control')).toBe(true);
    });

    it("keeps a page's listeners out of the keys and the clicks it takes", () => {
        const { remote, screen } = draw();
        const heard = vi.fn();
        document.addEventListener('keydown', heard);
        document.addEventListener('click', heard);
        attach(remote);
        screen.click();
        expect(remote.hasAttribute('data-control')).toBe(true);
        key(screen, 'keydown', { key: 'a', code: 'KeyA' });
        screen.click();
        document.removeEventListener('keydown', heard);
        document.removeEventListener('click', heard);
        expect(heard).not.toHaveBeenCalled();
    });

    it('lets a click from a key act on the state now, after a press that dragged off', () => {
        const { remote, button } = draw();
        const control = attach(remote);
        control.take();
        // Pressed in control and dragged off, so no click came, then control ended elsewhere.
        button.dispatchEvent(new Event('pointerdown'));
        control.giveBack();
        button.dispatchEvent(new MouseEvent('click', { detail: 0 }));
        expect(remote.hasAttribute('data-control')).toBe(true);
    });

    it('says each change once, in English with the computer named', () => {
        const { remote, screen } = draw();
        const say = vi.fn();
        const control = attach(remote, { say });
        control.picture(true);
        control.picture(true);
        control.take();
        control.take();
        chord(screen, CONTROL_ALT_SHIFT);
        control.picture(false);
        control.picture(false);
        control.picture(true);
        expect(say.mock.calls.map(([words]) => words as string)).toEqual([
            'Connected to Office PC.',
            'In control of Office PC.',
            'No longer in control of Office PC.',
            'No picture from Office PC. Check that it is on.',
            'The picture from Office PC is back.',
        ]);
    });

    it("says each change in the wrapper's words where the page gives them", () => {
        const { remote } = draw();
        const words = {
            'data-connected': 'Office PC is up.',
            'data-taken': 'Keys go to Office PC.',
            'data-given': 'Keys stay here.',
            'data-lost': 'Office PC is dark.',
            'data-back': 'Office PC is lit.',
        };
        for (const [name, value] of Object.entries(words)) remote.setAttribute(name, value);
        const say = vi.fn();
        const control = attach(remote, { say });
        control.picture(true);
        control.take();
        control.giveBack();
        control.picture(false);
        control.picture(true);
        expect(say.mock.calls.map(([said]) => said as string)).toEqual(Object.values(words));
    });

    it('lets every key go, says nothing and leaves the words as the markup drew them once taken down', async () => {
        const { remote, screen } = draw();
        const before = remote.innerHTML;
        const onKey = vi.fn();
        const say = vi.fn();
        attach(remote, { onKey, say }).take();
        key(screen, 'keydown', { key: 'a', code: 'KeyA' });
        say.mockClear();
        for (const by of attached.splice(0)) by.abort();
        await Promise.resolve();
        expect(remote.hasAttribute('data-control')).toBe(false);
        expect(remote.innerHTML).toBe(before);
        expect(onKey).toHaveBeenLastCalledWith({ down: false, code: 'KeyA', key: 'a' });
        expect(say).not.toHaveBeenCalled();
    });
});
