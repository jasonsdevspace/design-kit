import { byId, idsOf } from './find.js';
import { speakOn, unsay } from './line.js';
import type { Say } from './status.js';
import { type AttachOptions, join, keep, type Kept, teardown } from './teardown.js';

/*
 * A remote screen, which takes the keyboard for another computer while a visitor has control and
 * gives it back by a chord or the strip's button. No entry of the package names this module, so a
 * page imports it only through `./controls`.
 */

/** A key pressed or let go on the screen, by the key's place and by what it types. */
export type RemoteKey = { readonly down: boolean; readonly code: string; readonly key: string };

/** The options of `attachRemoteScreen`. */
export type RemoteOptions = AttachOptions & {
    /** Hears every key while the screen has control, each to send to the other computer. */
    readonly onKey?: ((key: RemoteKey) => void) | undefined;
    /** The keys, by `key`, pressed and let go with no other key, that give control back. */
    readonly chord?: readonly string[] | undefined;
    /** Whether focus alone takes control, which is off unless a page opts in. */
    readonly takeOnFocus?: boolean | undefined;
    readonly status?: HTMLElement | null | undefined;
    readonly say?: Say | undefined;
};

/** What a page does with a screen it has attached. */
export type RemoteScreen = {
    readonly take: () => void;
    readonly giveBack: () => void;
    /**
     * Tells the screen whether the picture is coming, said once as it changes: connected at the
     * first picture, then lost and back.
     */
    readonly picture: (on: boolean) => void;
};

const attached = new WeakMap<HTMLElement, Kept<RemoteScreen, RemoteOptions>>();

type Keyboard = { lock?: () => Promise<void>; unlock?: () => void };

/** The keys macOS still lifts while Command is down. */
const LIFTED = ['Meta', 'Shift', 'Control', 'Alt', 'AltGraph', 'CapsLock'];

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
 * Lets a screen take every key for another computer once a visitor presses Enter on it, selects it
 * or presses the strip's button, hands each to the page's `onKey`, and gives them back as Control,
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
    const part = {};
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
    const letGo = () => {
        for (const [code, key] of held) chosen.onKey?.({ down: false, code, key });
        held.clear();
        seen = new Set();
        alone = true;
    };
    // System shortcuts reach the other computer only in full screen, where browsers allow the lock.
    const lockKeys = () => {
        const wanted = control && !!document.fullscreenElement?.contains(screen);
        if (wanted === locked) return;
        locked = wanted;
        if (!wanted) {
            keyboard?.unlock?.();
            return;
        }
        // A browser that refuses the lock, by a rejection or a throw, leaves the page no error.
        try {
            void keyboard?.lock?.().catch(() => undefined);
        } catch {
            locked = false;
        }
    };
    const set = (on: boolean, spoken = true) => {
        if (on === control) return;
        control = on;
        if (!on) letGo();
        remote.toggleAttribute('data-control', on);
        lockKeys();
        if (spoken)
            speakOn(
                chosen,
                part,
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
    const stop = (event: Event) => {
        event.preventDefault();
        event.stopPropagation();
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
        // macOS sends no lift for a key other than a modifier pressed while Command is down, so it
        // is lifted at once there.
        if (mac && metaKey && !LIFTED.includes(key)) chosen.onKey?.({ down: false, code, key });
        else held.set(code, key);
    };
    const keyed = (event: KeyboardEvent) => {
        const { type, code, key } = event;
        if (!control) {
            // The Enter that takes control is not sent, and its lift then finds no press.
            if (type === 'keydown' && key === 'Enter' && !event.repeat && event.target === screen) {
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
    screen.addEventListener('keydown', keyed, { signal });
    screen.addEventListener('keyup', keyed, { signal });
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
        letGo();
        if (relatedTarget !== screen && relatedTarget !== button && document.hasFocus()) set(false);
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
    // a button is pressed, which gives control back before the click comes. A click from a key or
    // a reader, with no press before it, acts on the state now.
    let shown: boolean | null = null;
    button.addEventListener(
        'pointerdown',
        () => {
            shown = control;
        },
        { signal }
    );
    button.addEventListener(
        'pointercancel',
        () => {
            shown = null;
        },
        { signal }
    );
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
            // WebKit drops focus to the body as the button is pressed, so it is put on the button.
            if (document.activeElement === document.body) button.focus();
        },
        { signal }
    );
    // A click at rest takes control, a reader's among them, which comes with no press before it.
    // The press and lift it follows came at rest, so neither was sent, and no click is heard by the
    // page's listeners in either state.
    screen.addEventListener(
        'click',
        (event) => {
            stop(event);
            if (!control) take();
        },
        { signal }
    );
    // A page that wrote the state in its markup starts at rest, as the attach does.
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
            speakOn(
                chosen,
                part,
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
