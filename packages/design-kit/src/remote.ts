import { byId, idsOf } from './find.js';
import { speakOn, unsay } from './line.js';
import type { Say } from './status.js';
import { type AttachOptions, join, keep, type Kept, teardown } from './teardown.js';

/*
 * A remote screen, which takes the keyboard and the pointer for another computer while a visitor
 * has control and gives them back by a chord or the strip's button. No entry of the package names
 * this module, so a page imports it only through `./controls`.
 */

/** A key pressed or let go on the screen, by the key's place and by what it types. */
export type RemoteKey = { readonly down: boolean; readonly code: string; readonly key: string };

/**
 * A press, a move, a lift or a wheel on the screen, at a place in the picture's own pixels, or at
 * none while the pointer is locked, when only its movement is known.
 */
export type RemotePointer = {
    readonly type: 'pointerdown' | 'pointermove' | 'pointerup' | 'wheel';
    readonly x: number | null;
    readonly y: number | null;
    /**
     * The buttons down, as `buttons` gives them, and 0 for a move whose press was not sent. A second
     * button pressed or let go while another is held comes as a `pointermove` whose `buttons`
     * changed, so a page that sends one event for each button compares it with the last record's. A
     * second finger is never sent.
     */
    readonly buttons: number;
    /** A wheel's delta, or a move's movement. */
    readonly dx: number;
    readonly dy: number;
    /** A wheel's `deltaMode`, in pixels, lines or pages, and 0 for the rest. */
    readonly mode: number;
};

/** The options of `attachRemoteScreen`. */
export type RemoteOptions = AttachOptions & {
    /** Hears every key while the screen has control, each to send to the other computer. */
    readonly onKey?: ((key: RemoteKey) => void) | undefined;
    /** Hears every press, move, lift and wheel on the picture while the screen has control. */
    readonly onPointer?: ((pointer: RemotePointer) => void) | undefined;
    /**
     * Whether control locks the pointer to the screen, so only its movement is known, which is off
     * unless a page opts in.
     */
    readonly pointerLock?: boolean | undefined;
    /**
     * The keys, by `key`, pressed and let go with no other key, that give control back: Control,
     * Alt and Shift until a page sets it.
     */
    readonly chord?: readonly string[] | undefined;
    /**
     * Whether focus alone takes control, which is off unless a page opts in, since focus alone
     * taking every key would trap a visitor who only passes by with Tab.
     */
    readonly takeOnFocus?: boolean | undefined;
    /** The status line the changes are said on, such as the screen's own. */
    readonly status?: HTMLElement | null | undefined;
    /** What says the changes, for a page that has one already, such as React's `useStatus`. */
    readonly say?: Say | undefined;
};

/** What a page does with a screen it has attached. */
export type RemoteScreen = {
    /** Takes control and moves focus to the screen. */
    readonly take: () => void;
    /** Gives control back and leaves focus where it is. */
    readonly giveBack: () => void;
    /**
     * Tells the screen whether the picture is coming, said once as it changes: connected at the
     * first picture, then lost and back.
     */
    readonly picture: (on: boolean) => void;
};

const attached = new WeakMap<HTMLElement, Kept<RemoteScreen, RemoteOptions>>();

type Keyboard = { lock?: () => Promise<void>; unlock?: () => void };

/** The keys macOS and iOS still lift while Command is down. */
const LIFTED = ['Meta', 'Shift', 'Control', 'Alt', 'AltGraph', 'CapsLock'];

/** Asks for a lock a browser may refuse, by a rejection or a throw, with no error for the page. */
const ask = (lock: () => unknown) => {
    try {
        void Promise.resolve(lock()).catch(() => undefined);
        return true;
    } catch {
        return false;
    }
};

/** A remote screen's parts. A part it cannot do without is an error that names it. */
const partsOf = (remote: HTMLElement) => {
    const screen = remote.querySelector<HTMLElement>(':scope > .dk-remote-screen');
    const button = remote.querySelector<HTMLButtonElement>(
        ':scope > .dk-remote-strip > .dk-button'
    );
    if (!screen) throw new Error('a remote screen needs its .dk-remote-screen');
    if (!button) throw new Error('a remote screen needs a .dk-button in its .dk-remote-strip');
    return { screen, button };
};

/**
 * Lets a screen take every key and the pointer for another computer once a visitor presses Enter on
 * it, selects it or presses the strip's button, hands each key to the page's `onKey` and each
 * press, move, lift and wheel on the picture to its `onPointer`, and gives them back as Control,
 * Alt and Shift are pressed and let go with no other key, or as the button is pressed again. Pass
 * the `.dk-remote` that holds the screen and its strip. It throws where the markup lacks the screen
 * or the strip's button. The words are the page's: what the screen and the strip show in each
 * state are in the markup, and what is said is the wrapper's `data-taken`, `data-given`,
 * `data-connected`, `data-lost` and `data-back`, with English where one is missing.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#a-remote-screen
 */
export const attachRemoteScreen = (
    remote: HTMLElement,
    options: RemoteOptions = {}
): RemoteScreen => {
    const idle: RemoteScreen = {
        take: () => undefined,
        giveBack: () => undefined,
        picture: () => undefined,
    };
    const already = join(attached, remote, options, idle);
    if (already) return already;
    const { screen, button } = partsOf(remote);
    if (options.signal?.aborted) return idle;
    const down = teardown(options.signal, options);
    const { signal } = down;
    let chosen: Partial<RemoteOptions> = options;
    down.set = (next) => {
        chosen = next;
    };
    // The changes of one task, such as control given back as the picture is lost, are said as one
    // message once the task's own code is done, in the order they came, through `status` or `say`
    // alike. Two parts on the line would keep both only for `status`, since a page's `say`, as
    // `useStatus` gives it, keeps only its latest words. Words of a change made after the abort,
    // in the task the attach is taken down in, are never said.
    const part = {};
    let pending: string[] = [];
    const speak = (words: string) => {
        if (pending.push(words) > 1) return;
        queueMicrotask(() => {
            const message = pending.join(' ');
            pending = [];
            if (!signal.aborted) speakOn(chosen, part, message);
        });
    };
    // The computer's name is the words of the element the screen's name is read from first.
    const said = (attribute: string, english: string) =>
        remote.getAttribute(attribute) ??
        english.replace(
            'NAME',
            byId(screen, idsOf(screen, 'aria-labelledby')[0] ?? '')?.textContent.trim() ?? ''
        );
    const mac = /^(Mac|iP)/.test(navigator.platform);
    // Each key sent down and not yet up, by its place, so each is let go once.
    const held = new Map<string, string>();
    // The keys down since none were, and whether every one of them is in the chord.
    let seen = new Set<string>();
    let alone = true;
    let control = false;
    // Whether the picture is coming, unknown until the page first says, and whether it has come.
    let pictured: boolean | null = null;
    let connected = false;
    let locked = false;
    const keyboard = (navigator as Navigator & { keyboard?: Keyboard }).keyboard;
    // The last record sent of a press still down, so a button the other computer holds is lifted
    // where it last was.
    let pressing: RemotePointer | null = null;
    let pressingId = 0;
    const lifted = () => {
        if (pressing)
            chosen.onPointer?.({ ...pressing, type: 'pointerup', buttons: 0, dx: 0, dy: 0 });
        pressing = null;
    };
    // A press is kept down where focus only moves between the screen and the strip's button, as a
    // press on the screen moves it back, and every key is let go.
    const letGo = (pointer = true) => {
        if (pointer) lifted();
        for (const [code, key] of held) chosen.onKey?.({ down: false, code, key });
        held.clear();
        seen = new Set();
        alone = true;
    };
    // System shortcuts reach the other computer only in full screen, where browsers allow the lock.
    const lockKeys = () => {
        const wanted = control && !!document.fullscreenElement?.contains(screen);
        if (wanted === locked) return;
        if (wanted) locked = ask(() => keyboard?.lock?.());
        else {
            locked = false;
            keyboard?.unlock?.();
        }
    };
    const set = (on: boolean, spoken = true) => {
        if (on === control) return;
        control = on;
        if (!on) letGo();
        remote.toggleAttribute('data-control', on);
        lockKeys();
        // The pointer is locked only as control is taken, in the visitor's own press or key, since a
        // browser grants the lock only in one.
        if (on && chosen.pointerLock) ask(() => screen.requestPointerLock());
        else if (!on && document.pointerLockElement === screen) document.exitPointerLock();
        if (spoken)
            speak(
                on
                    ? said('data-taken', 'In control of NAME.')
                    : said('data-given', 'No longer in control of NAME.')
            );
    };
    // The state is set before focus moves, so the focus that follows finds control taken.
    const take = () => {
        set(true);
        screen.focus();
    };
    // Stopped for every listener after this one, those on the same element included.
    const stop = (event: Event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
    };
    const pressed = ({ code, key, repeat, metaKey }: KeyboardEvent) => {
        // A key down before control started repeats with no first press, and is not sent.
        if (repeat && !held.has(code)) return;
        if (!held.size) {
            seen = new Set();
            alone = true;
        }
        seen.add(key);
        if (!(chosen.chord ?? ['Control', 'Alt', 'Shift']).includes(key)) alone = false;
        chosen.onKey?.({ down: true, code, key });
        // macOS and iOS send no lift for a key other than a modifier pressed while Command is
        // down, so it is lifted at once there.
        if (mac && metaKey && !LIFTED.includes(key)) chosen.onKey?.({ down: false, code, key });
        else held.set(code, key);
    };
    // Read on the window as it captures, so a page's own listeners hear none of the screen's keys
    // in control, those that capture on the document or a part around the screen included, as
    // React's do. Only one on the window that captures, added before this, hears a key first.
    const keyed = (event: KeyboardEvent) => {
        if (event.composedPath()[0] !== screen) return;
        const { type, code, key } = event;
        if (!control) {
            // The Enter that takes control is not sent, and its lift then finds no press.
            if (type === 'keydown' && key === 'Enter' && !event.repeat) {
                stop(event);
                take();
            }
            return;
        }
        stop(event);
        if (type === 'keydown') pressed(event);
        // A lift is sent only for a press that was, so the chord's test reads only keys sent.
        else if (held.delete(code)) {
            chosen.onKey?.({ down: false, code, key });
            const chord = chosen.chord ?? ['Control', 'Alt', 'Shift'];
            if (!held.size && alone && chord.every((one) => seen.has(one))) set(false);
        }
    };
    window.addEventListener('keydown', keyed, { capture: true, signal });
    window.addEventListener('keyup', keyed, { capture: true, signal });
    screen.addEventListener(
        'focusin',
        () => {
            if (chosen.takeOnFocus) set(true);
        },
        { signal }
    );
    // Keys are let go as focus leaves the screen, and control ends once focus lands elsewhere in
    // the page but the strip's button, whose click gives it back. A window that loses focus keeps
    // the screen as its document's focus, and control with it.
    const left = ({ relatedTarget }: FocusEvent) => {
        const away = relatedTarget !== screen && relatedTarget !== button;
        letGo(away);
        if (away && document.hasFocus()) set(false);
    };
    screen.addEventListener('focusout', left, { signal });
    button.addEventListener('focusout', left, { signal });
    document.addEventListener(
        'visibilitychange',
        () => {
            if (document.hidden) letGo();
        },
        { signal }
    );
    document.addEventListener('fullscreenchange', lockKeys, { signal });
    // The button does what it showed as it was pressed, since WebKit moves focus off the screen as
    // a button is pressed, which gives control back before the click comes. A click with no
    // pointer behind it, `detail` 0 as a key's or a reader's is, acts on the state now, so a press
    // dragged off earlier leaves nothing stale.
    let shown: boolean | null = null;
    button.addEventListener(
        'pointerdown',
        () => {
            shown = control;
        },
        { signal }
    );
    // A press on the button let go away from it, or canceled, brings no click, and control ends
    // there. Otherwise Chromium and Firefox would leave focus on the button in control, where the
    // screen hears no key, so each key would reach the page. WebKit has ended control at the press.
    // Ending it, rather than hearing keys on the button too, keeps the button's own Enter and
    // Space.
    const released = (event: PointerEvent) => {
        if (event.type === 'pointerup' && button.contains(event.target as Node)) return;
        const was = shown;
        shown = null;
        if (was) set(false);
    };
    window.addEventListener('pointerup', released, { capture: true, signal });
    window.addEventListener('pointercancel', released, { capture: true, signal });
    button.addEventListener(
        'click',
        ({ detail }) => {
            const was = detail > 0 ? (shown ?? control) : control;
            shown = null;
            if (!was) {
                take();
                return;
            }
            set(false);
            // WebKit drops focus to the body as the button is pressed, so it is put on the button,
            // and elsewhere focus stays where it is, so the button is not read twice.
            if (document.activeElement === document.body) button.focus();
        },
        { signal }
    );
    // A click at rest takes control, a reader's among them, which comes with no press before it.
    // The press and lift it follows came at rest, so neither was sent, and a double-click's second
    // press comes in control and is sent as a click of its own. No click of any kind is heard by
    // the page's listeners in either state.
    for (const type of ['click', 'dblclick', 'auxclick'])
        screen.addEventListener(
            type,
            (event) => {
                stop(event);
                if (type === 'click' && !control) take();
            },
            { signal }
        );
    // A lock the browser ends, by Escape or by another window, gives control back, since the
    // browser tells the visitor that is the way out.
    let pointerHeld = false;
    document.addEventListener(
        'pointerlockchange',
        () => {
            const now = document.pointerLockElement === screen;
            if (pointerHeld && !now) set(false);
            pointerHeld = now && !!chosen.pointerLock;
        },
        { signal }
    );
    // A place in the picture's own pixels, the letterbox left out, or null outside it. A press
    // begun inside the picture is held to its nearest edge while it is down, so its lift is sent.
    const mapped = ({ clientX, clientY }: MouseEvent) => {
        const picture = screen.querySelector<
            HTMLVideoElement & HTMLCanvasElement & HTMLImageElement
        >('.dk-remote-picture:not(.dk-room-copy *)');
        if (!picture) return null;
        const width = picture.videoWidth || picture.naturalWidth || picture.width;
        const height = picture.videoHeight || picture.naturalHeight || picture.height;
        const box = picture.getBoundingClientRect();
        const scale = Math.min(box.width / width, box.height / height);
        // A picture with no size yet, such as a video with no frame and no `width`, has no place.
        if (!(width && height && scale > 0)) return null;
        const x = (clientX - box.left - (box.width - width * scale) / 2) / scale;
        const y = (clientY - box.top - (box.height - height * scale) / 2) / scale;
        if (!pressing && (x < 0 || y < 0 || x >= width || y >= height)) return null;
        return {
            x: Math.min(Math.max(Math.floor(x), 0), width - 1),
            y: Math.min(Math.max(Math.floor(y), 0), height - 1),
        };
    };
    // A wheel gives its delta and its mode, and a pointer, which has neither, its movement.
    const recordOf = (
        event: PointerEvent | WheelEvent,
        type: RemotePointer['type'],
        at: { x: number | null; y: number | null }
    ): RemotePointer => {
        const { deltaX, deltaY, deltaMode, movementX, movementY } = event as Partial<WheelEvent>;
        return {
            type,
            ...at,
            buttons: pressing || type === 'pointerdown' ? event.buttons : 0,
            dx: deltaX ?? movementX ?? 0,
            dy: deltaY ?? movementY ?? 0,
            mode: deltaMode ?? 0,
        };
    };
    const pointed = (event: PointerEvent | WheelEvent) => {
        if (!control) return;
        stop(event);
        // Only the first finger or pen is the pointer. A second is stopped and never sent.
        if ((event as PointerEvent).isPrimary === false) return;
        const type = event.type as RemotePointer['type'];
        // A press whose lift the browser never gave, such as one let go outside the window, is
        // lifted where it was before anything with no button down is sent.
        if (pressing && !event.buttons && type !== 'pointerup') lifted();
        const at = document.pointerLockElement === screen ? { x: null, y: null } : mapped(event);
        // No lift, and no move with a button held, is sent unless its press was, so neither the
        // press that took control nor one begun outside the screen leaves a button down.
        if (!at || (type === 'pointerup' && !pressing)) return;
        const sent = recordOf(event, type, at);
        if (type === 'pointerdown') {
            // Capture keeps the press's moves and its lift on the screen once it leaves it.
            try {
                screen.setPointerCapture((event as PointerEvent).pointerId);
            } catch {
                // Refused under Pointer Lock, which keeps the pointer on the screen already, and
                // for a press a script made, with no pointer to capture, as in jsdom.
            }
            pressing = sent;
            pressingId = (event as PointerEvent).pointerId;
        } else if (type === 'pointerup') pressing = null;
        else if (pressing) pressing = sent;
        chosen.onPointer?.(sent);
    };
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'wheel'])
        screen.addEventListener(type, pointed as EventListener, { signal, passive: false });
    // A capture lost or a press canceled with a button still down lifts it, for its own pointer.
    for (const type of ['lostpointercapture', 'pointercancel'] as const)
        screen.addEventListener(
            type,
            ({ pointerId }: PointerEvent) => {
                if (pointerId === pressingId) lifted();
            },
            { signal }
        );
    // A menu or a drag of the picture would cancel the press, so in control neither starts.
    for (const type of ['contextmenu', 'dragstart'])
        screen.addEventListener(
            type,
            (event) => {
                if (control) stop(event);
            },
            { signal }
        );
    // The screen starts at rest whatever the markup wrote, so the held example's `data-control`
    // never shows control with no key taken.
    remote.removeAttribute('data-control');
    down.add(() => {
        set(false, false);
        // The screen's own words are taken off its line, or out of their wait there, so a change
        // said just before the teardown is never heard after it. A page's own `say` keeps what it
        // was handed.
        if (!chosen.say && chosen.status) unsay(chosen.status, part);
    });
    const handle: RemoteScreen = {
        take: () => {
            if (!signal.aborted) take();
        },
        giveBack: () => {
            if (!signal.aborted) set(false);
        },
        picture: (on) => {
            if (signal.aborted || on === pictured) return;
            pictured = on;
            // The first picture answers the connecting line, whose place would be silent, and
            // each later one is the picture come back.
            speak(
                !on
                    ? said('data-lost', 'No picture from NAME. Check that it is on.')
                    : connected
                      ? said('data-back', 'The picture from NAME is back.')
                      : said('data-connected', 'Connected to NAME.')
            );
            connected ||= on;
        },
    };
    return keep(attached, remote, down, handle);
};
