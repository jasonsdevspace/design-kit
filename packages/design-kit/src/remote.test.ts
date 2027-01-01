// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { attachRemoteScreen, type RemoteOptions, type RemoteScreen } from './remote.js';

/*
 * A remote screen's attach in jsdom: its parts, a later attach's options, a page's own chord, a key
 * let go as the window loses focus and as the page is hidden, the early lift macOS needs under
 * Command, Keyboard Lock asked for in full screen alone and refused with no error, a page's own
 * listeners kept out of the keys and clicks it takes, its messages in the page's words or English,
 * and what its teardown leaves. For the pointer, a button still down lifted by each way a press
 * can end unseen, Pointer Lock asked for in control alone and refused with no error, its moves
 * given with no place, and a press taken on focus sending no lift and no button. A picture
 * with no size yet, a second finger and focus moving between the strip's button and the screen
 * send nothing, and a lift the browser lost is sent before what follows it. A lock the browser
 * ends gives control back, and no double-click or other button's click reaches the page.
 */

const MARKUP = `
    <h2 id="pc-name">Office PC</h2>
    <div class="dk-remote">
        <div class="dk-remote-screen" tabindex="0" role="application"
            aria-labelledby="pc-name pc-state">
            <span id="pc-state"><span class="dk-remote-rest">(not in control)</span
            ><span class="dk-remote-held">(in control)</span></span>
            <div class="dk-room-copy" aria-hidden="true" inert="">
                <canvas class="dk-remote-picture" width="1920" height="1080"></canvas>
            </div>
            <canvas class="dk-remote-picture" id="picture" width="1920" height="1080"></canvas>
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

/**
 * Draws the picture at half its own size from the window's corner, so a point in the window is
 * half the picture's pixels. jsdom lays nothing out, and the copy's picture keeps a box of none.
 */
const drawPicture = () => {
    vi.spyOn(document.getElementById('picture')!, 'getBoundingClientRect').mockReturnValue(
        new DOMRect(0, 0, 960, 540)
    );
};

const point = (target: Element, type: string, init: PointerEventInit = {}) =>
    target.dispatchEvent(
        new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            pointerId: 1,
            isPrimary: true,
            ...init,
        })
    );

/** A press at the picture's middle, with the left button. */
const MIDDLE = { clientX: 480, clientY: 270, buttons: 1 } as const;

const CONTROL_ALT_SHIFT = [
    ['Control', 'ControlLeft'],
    ['Alt', 'AltLeft'],
    ['Shift', 'ShiftLeft'],
] as const;

/** The end of a task, once its words are said. */
const settle = () => Promise.resolve();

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
        Reflect.deleteProperty(document, 'pointerLockElement');
        Reflect.deleteProperty(document, 'exitPointerLock');
        document.body.replaceChildren();
    });

    it.each([
        ['.dk-remote-screen', '<div class="dk-remote"></div>'],
        [
            'a .dk-button in its .dk-remote-strip',
            '<div class="dk-remote"><div class="dk-remote-screen"></div><div class="dk-remote-strip"></div></div>',
        ],
    ])('names a missing %s under a signal already aborted too', (part, markup) => {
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

    /** The lifts sent as Command, Shift and Z are pressed on the platform given. */
    const liftsUnderCommand = (platform: string) => {
        vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);
        const { remote, screen } = draw();
        const onKey = vi.fn();
        attach(remote, { onKey }).take();
        key(screen, 'keydown', { key: 'Meta', code: 'MetaLeft', metaKey: true });
        key(screen, 'keydown', { key: 'Shift', code: 'ShiftLeft', metaKey: true });
        key(screen, 'keydown', { key: 'z', code: 'KeyZ', metaKey: true });
        return onKey.mock.calls.filter(([sent]) => !(sent as { down: boolean }).down);
    };

    it.each(['MacIntel', 'iPhone'])('lifts a letter under Command at once on %s', (platform) => {
        expect(liftsUnderCommand(platform)).toEqual([[{ down: false, code: 'KeyZ', key: 'z' }]]);
    });

    it('waits for the lift of a letter under Command on Win32', () => {
        expect(liftsUnderCommand('Win32')).toEqual([]);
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

    it('says each change once, in English with the computer named', async () => {
        const { remote, screen } = draw();
        const say = vi.fn();
        const control = attach(remote, { say });
        control.picture(true);
        control.picture(true);
        await settle();
        control.take();
        control.take();
        await settle();
        chord(screen, CONTROL_ALT_SHIFT);
        await settle();
        control.picture(false);
        control.picture(false);
        await settle();
        control.picture(true);
        await settle();
        expect(say.mock.calls.map(([words]) => words as string)).toEqual([
            'Connected to Office PC.',
            'In control of Office PC.',
            'No longer in control of Office PC.',
            'No picture from Office PC. Check that it is on.',
            'The picture from Office PC is back.',
        ]);
    });

    it("says each change in the wrapper's words where the page gives them", async () => {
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
        for (const change of [
            () => control.picture(true),
            () => control.take(),
            () => control.giveBack(),
            () => control.picture(false),
            () => control.picture(true),
        ]) {
            change();
            await settle();
        }
        expect(say.mock.calls.map(([said]) => said as string)).toEqual(Object.values(words));
    });

    it('lets every key go, says nothing and leaves the words as the markup drew them once taken down', async () => {
        const { remote, screen } = draw();
        const before = remote.innerHTML;
        const onKey = vi.fn();
        const say = vi.fn();
        attach(remote, { onKey, say }).take();
        key(screen, 'keydown', { key: 'a', code: 'KeyA' });
        await settle();
        say.mockClear();
        for (const by of attached.splice(0)) by.abort();
        await Promise.resolve();
        expect(remote.hasAttribute('data-control')).toBe(false);
        expect(remote.innerHTML).toBe(before);
        expect(onKey).toHaveBeenLastCalledWith({ down: false, code: 'KeyA', key: 'a' });
        expect(say).not.toHaveBeenCalled();
    });
    it('says nothing of a change made after its abort, in the task it is taken down in', async () => {
        const { remote } = draw();
        const say = vi.fn();
        const control = attach(remote, { say });
        for (const by of attached.splice(0)) by.abort();
        control.picture(false);
        await settle();
        expect(say).not.toHaveBeenCalled();
    });

    it('starts at rest where the markup drew the screen in control', () => {
        const { remote, screen } = draw();
        remote.setAttribute('data-control', '');
        const onKey = vi.fn();
        attach(remote, { onKey });
        expect(remote.hasAttribute('data-control')).toBe(false);
        screen.focus();
        key(screen, 'keydown', { key: 'a', code: 'KeyA' });
        expect(onKey).not.toHaveBeenCalled();
    });

    it('takes control as focus arrives where the page passes takeOnFocus', async () => {
        const { remote, screen } = draw();
        const say = vi.fn();
        attach(remote, { takeOnFocus: true, say });
        screen.focus();
        expect(remote.hasAttribute('data-control')).toBe(true);
        await settle();
        expect(say.mock.calls.map(([words]) => words as string)).toEqual([
            'In control of Office PC.',
        ]);
    });

    it('says connected, not back, at a first picture that follows a lost one', async () => {
        const { remote } = draw();
        const say = vi.fn();
        const control = attach(remote, { say });
        control.picture(false);
        await settle();
        control.picture(true);
        await settle();
        expect(say.mock.calls.map(([words]) => words as string)).toEqual([
            'No picture from Office PC. Check that it is on.',
            'Connected to Office PC.',
        ]);
    });

    it("gives control back by a reader's activation of the strip's button, with focus left on it", async () => {
        const { remote, button } = draw();
        const say = vi.fn();
        const control = attach(remote, { say });
        control.take();
        await settle();
        button.focus();
        expect(remote.hasAttribute('data-control'), 'on the button').toBe(true);
        button.click();
        expect(remote.hasAttribute('data-control')).toBe(false);
        expect(document.activeElement).toBe(button);
        await settle();
        expect(say.mock.calls.map(([words]) => words as string)).toEqual([
            'In control of Office PC.',
            'No longer in control of Office PC.',
        ]);
    });

    it("keeps a page's capture listeners out of the keys it takes", () => {
        const { remote, screen } = draw();
        const heard = vi.fn();
        // Those that capture on the document and on a part around the screen, as React's do, added
        // before the attach, and one that captures on the window added after it.
        document.addEventListener('keydown', heard, true);
        document.body.addEventListener('keydown', heard, true);
        attach(remote).take();
        window.addEventListener('keydown', heard, true);
        key(screen, 'keydown', { key: 'a', code: 'KeyA' });
        window.removeEventListener('keydown', heard, true);
        document.removeEventListener('keydown', heard, true);
        document.body.removeEventListener('keydown', heard, true);
        expect(heard).not.toHaveBeenCalled();
    });

    it('takes nothing by an Enter that repeats onto the screen at rest', () => {
        const { remote, screen } = draw();
        attach(remote);
        screen.focus();
        key(screen, 'keydown', { key: 'Enter', code: 'Enter', repeat: true });
        expect(remote.hasAttribute('data-control')).toBe(false);
    });

    /** The words put on a status line, once each wait to put them in has passed. */
    const onLine = async (line: HTMLElement) => {
        await vi.advanceTimersByTimeAsync(150);
        return [...line.children].map((said) => said.textContent);
    };

    it.each([
        [
            'control given back as the picture is lost',
            (control: ReturnType<typeof attach>) => {
                control.take();
            },
            (control: ReturnType<typeof attach>) => {
                control.giveBack();
                control.picture(false);
            },
            ['No longer in control of Office PC. No picture from Office PC. Check that it is on.'],
        ],
        [
            'control taken by a click as the first picture comes',
            () => undefined,
            (control: ReturnType<typeof attach>, screen: HTMLElement) => {
                screen.click();
                control.picture(true);
            },
            ['In control of Office PC. Connected to Office PC.'],
        ],
    ])(
        'says both changes on its line as one message, in order, for %s in one task',
        async (_case, before, both, words) => {
            vi.useFakeTimers();
            try {
                const { remote, screen } = draw();
                const line = document.createElement('div');
                line.setAttribute('role', 'log');
                document.body.append(line);
                const control = attach(remote, { status: line });
                before(control);
                await onLine(line);
                line.replaceChildren();
                both(control, screen);
                expect(await onLine(line)).toEqual(words);
            } finally {
                vi.useRealTimers();
            }
        }
    );

    it('leaves both changes heard through a say that keeps only its latest words', async () => {
        const { remote } = draw();
        // As useStatus keeps a hook's words, each message in the place of the one before.
        let latest = '';
        const say = (words: unknown) => {
            latest = String(words);
        };
        const control = attach(remote, { say });
        control.take();
        await settle();
        control.giveBack();
        control.picture(false);
        await settle();
        expect(latest).toBe(
            'No longer in control of Office PC. No picture from Office PC. Check that it is on.'
        );
    });
    it.each([
        ['a lost capture', (screen: HTMLElement) => point(screen, 'lostpointercapture')],
        ['pointercancel', (screen: HTMLElement) => point(screen, 'pointercancel')],
        ['control ending', (_screen: HTMLElement, control: RemoteScreen) => control.giveBack()],
        [
            'focus leaving for another window',
            (screen: HTMLElement) => {
                vi.spyOn(document, 'hasFocus').mockReturnValue(false);
                screen.dispatchEvent(new FocusEvent('focusout', { relatedTarget: null }));
            },
        ],
        [
            'the page hidden',
            () => {
                Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
                document.dispatchEvent(new Event('visibilitychange'));
            },
        ],
    ])('lifts a button still down once, where it was, on %s', (_how, end) => {
        const { remote, screen } = draw();
        drawPicture();
        const onPointer = vi.fn();
        const control = attach(remote, { onPointer });
        control.take();
        point(screen, 'pointerdown', MIDDLE);
        end(screen, control);
        expect(onPointer.mock.calls.map(([sent]) => sent as object)).toEqual([
            { type: 'pointerdown', x: 960, y: 540, buttons: 1, dx: 0, dy: 0, mode: 0 },
            { type: 'pointerup', x: 960, y: 540, buttons: 0, dx: 0, dy: 0, mode: 0 },
        ]);
        // Lifted once, so the button's own lift after sends nothing more.
        point(screen, 'pointerup', { clientX: 480, clientY: 270 });
        expect(onPointer).toHaveBeenCalledTimes(2);
    });

    /**
     * Stands in for the browser's Pointer Lock, asked for by the screen and given or refused. The
     * lock counts its calls itself, as the Keyboard Lock's does, since a mock catches the promise.
     */
    const pointerLock = (screen: HTMLElement, lock: () => unknown) => {
        const asked = { times: 0 };
        Object.defineProperty(screen, 'requestPointerLock', {
            configurable: true,
            value: () => {
                asked.times += 1;
                return lock();
            },
        });
        const exited = vi.fn();
        Object.defineProperty(document, 'exitPointerLock', { configurable: true, value: exited });
        let locked: Element | null = null;
        Object.defineProperty(document, 'pointerLockElement', {
            configurable: true,
            get: () => locked,
        });
        return {
            asked,
            exited,
            lock: () => {
                locked = screen;
                document.dispatchEvent(new Event('pointerlockchange'));
            },
            unlock: () => {
                locked = null;
                document.dispatchEvent(new Event('pointerlockchange'));
            },
        };
    };

    it('asks for Pointer Lock only as control is taken, and gives each move with no place', () => {
        const { remote, screen } = draw();
        drawPicture();
        const { asked, exited, lock } = pointerLock(screen, () => Promise.resolve());
        const onPointer = vi.fn();
        const control = attach(remote, { onPointer, pointerLock: true });
        expect(asked.times, 'at rest').toBe(0);
        control.take();
        expect(asked.times).toBe(1);
        lock();
        point(screen, 'pointermove', { clientX: 0, clientY: 0, movementX: 5, movementY: -3 });
        expect(onPointer).toHaveBeenLastCalledWith({
            type: 'pointermove',
            x: null,
            y: null,
            buttons: 0,
            dx: 5,
            dy: -3,
            mode: 0,
        });
        control.giveBack();
        expect(exited).toHaveBeenCalledTimes(1);
    });

    it('asks for no Pointer Lock where the page does not opt in', () => {
        const { remote, screen } = draw();
        const { asked } = pointerLock(screen, () => Promise.resolve());
        attach(remote).take();
        expect(asked.times).toBe(0);
    });

    it.each([
        ['rejects', () => Promise.reject(new Error('refused'))],
        [
            'throws',
            () => {
                throw new Error('refused');
            },
        ],
    ])('lets no Pointer Lock that %s reach the page as an error', async (_how, lock) => {
        const { remote, screen } = draw();
        pointerLock(screen, lock);
        const refused = vi.fn();
        process.on('unhandledRejection', refused);
        expect(() => {
            attach(remote, { pointerLock: true }).take();
        }).not.toThrow();
        await new Promise((done) => setTimeout(done, 20));
        process.off('unhandledRejection', refused);
        expect(refused).not.toHaveBeenCalled();
        expect(remote.hasAttribute('data-control')).toBe(true);
    });

    it('sends no lift, and only moves with no buttons, of a press that took control on focus', () => {
        const { remote, screen } = draw();
        drawPicture();
        const onPointer = vi.fn();
        attach(remote, { onPointer, takeOnFocus: true });
        point(screen, 'pointerdown', MIDDLE);
        screen.focus();
        expect(remote.hasAttribute('data-control')).toBe(true);
        point(screen, 'pointermove', { clientX: 490, clientY: 270, buttons: 1 });
        point(screen, 'pointerup', { clientX: 490, clientY: 270 });
        expect(onPointer.mock.calls.map(([sent]) => sent as object)).toEqual([
            { type: 'pointermove', x: 980, y: 540, buttons: 0, dx: 0, dy: 0, mode: 0 },
        ]);
    });
    it('sends nothing of a press on a video with no size yet', () => {
        const { remote, screen } = draw();
        const picture = document.getElementById('picture')!;
        const video = document.createElement('video');
        video.className = 'dk-remote-picture';
        picture.replaceWith(video);
        vi.spyOn(video, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 960, 540));
        const onPointer = vi.fn();
        attach(remote, { onPointer }).take();
        point(screen, 'pointerdown', MIDDLE);
        point(screen, 'pointerup', { clientX: 480, clientY: 270 });
        expect(onPointer).not.toHaveBeenCalled();
    });

    it("keeps a press down as focus moves from the strip's button to the screen", () => {
        const { remote, screen, button } = draw();
        drawPicture();
        const onPointer = vi.fn();
        attach(remote, { onPointer }).take();
        button.focus();
        point(screen, 'pointerdown', MIDDLE);
        screen.focus();
        expect(onPointer.mock.calls.map(([sent]) => (sent as { type: string }).type)).toEqual([
            'pointerdown',
        ]);
    });

    it('sends nothing of a second finger, and lifts the first only for its own end', () => {
        const { remote, screen } = draw();
        drawPicture();
        const onPointer = vi.fn();
        attach(remote, { onPointer }).take();
        point(screen, 'pointerdown', MIDDLE);
        const second = { pointerId: 2, isPrimary: false } as const;
        point(screen, 'pointerdown', { ...MIDDLE, ...second });
        point(screen, 'pointermove', { clientX: 490, clientY: 270, buttons: 1, ...second });
        point(screen, 'pointercancel', second);
        point(screen, 'lostpointercapture', second);
        expect(onPointer.mock.calls.map(([sent]) => (sent as { type: string }).type)).toEqual([
            'pointerdown',
        ]);
    });

    it('sends a lift the browser lost where it was, before a move with no buttons', () => {
        const { remote, screen } = draw();
        drawPicture();
        const onPointer = vi.fn();
        attach(remote, { onPointer }).take();
        point(screen, 'pointerdown', MIDDLE);
        point(screen, 'pointermove', { clientX: 490, clientY: 280, buttons: 0 });
        expect(onPointer.mock.calls.map(([sent]) => sent as object)).toEqual([
            { type: 'pointerdown', x: 960, y: 540, buttons: 1, dx: 0, dy: 0, mode: 0 },
            { type: 'pointerup', x: 960, y: 540, buttons: 0, dx: 0, dy: 0, mode: 0 },
            { type: 'pointermove', x: 980, y: 560, buttons: 0, dx: 0, dy: 0, mode: 0 },
        ]);
    });
    it.each(['at rest', 'in control'])(
        "keeps a page's dblclick and auxclick listeners from the screen %s",
        (state) => {
            const { remote, screen } = draw();
            const heard = vi.fn();
            document.addEventListener('dblclick', heard);
            document.addEventListener('auxclick', heard);
            const control = attach(remote);
            if (state === 'in control') control.take();
            screen.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
            screen.dispatchEvent(
                new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 })
            );
            document.removeEventListener('dblclick', heard);
            document.removeEventListener('auxclick', heard);
            expect(heard).not.toHaveBeenCalled();
        }
    );

    it('gives control back, said once, as the browser ends the Pointer Lock', async () => {
        const { remote, screen } = draw();
        const { lock, unlock } = pointerLock(screen, () => Promise.resolve());
        const say = vi.fn();
        attach(remote, { say, pointerLock: true }).take();
        lock();
        await settle();
        unlock();
        expect(remote.hasAttribute('data-control')).toBe(false);
        await settle();
        expect(say.mock.calls.map(([words]) => words as string)).toEqual([
            'In control of Office PC.',
            'No longer in control of Office PC.',
        ]);
    });

    it('says nothing more as the Pointer Lock goes after the page gives control back', async () => {
        const { remote, screen } = draw();
        const { lock, unlock } = pointerLock(screen, () => Promise.resolve());
        const say = vi.fn();
        const control = attach(remote, { say, pointerLock: true });
        control.take();
        lock();
        control.giveBack();
        unlock();
        control.take();
        await settle();
        expect(say.mock.calls.map(([words]) => words as string)).toEqual([
            'In control of Office PC. No longer in control of Office PC. In control of Office PC.',
        ]);
        expect(remote.hasAttribute('data-control')).toBe(true);
    });

    it('keeps control as a lock ends where the page does not opt in', () => {
        const { remote, screen } = draw();
        const { lock, unlock } = pointerLock(screen, () => Promise.resolve());
        attach(remote).take();
        lock();
        unlock();
        expect(remote.hasAttribute('data-control')).toBe(true);
    });
});
