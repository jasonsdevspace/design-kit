import { isOff, parentElementOf, viewOf } from './find.js';
import { deepActive, framesOf, handBack, holds, homeOf, mayHandBack, placeNow } from './focus.js';
import { claimLine, hush, releaseLine, say } from './line.js';
import { type AttachOptions, join, keep, type Kept, teardown } from './teardown.js';
import { sizeWatch } from './watches.js';

/*
 * The toast, which shows a message with one action or none, keeps room for itself in an app's
 * frame, and hands focus back as it leaves. No entry of the package names this module, so a page
 * imports it only through `./controls`.
 */

/** How long a toast with no action stays while nothing holds it, in milliseconds. */
const TOAST_FOR = 5000;

/**
 * What a toast offers beside its message: the action's words, and what choosing it does.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#toast
 */
export type ToastAction = { readonly label: string; readonly onAction: () => void };

/**
 * Shows a message in a toast, with one action or none, and returns a function that dismisses that
 * message.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#toast
 */
export type ShowToast = (message: string, action?: ToastAction) => () => void;

const attachedToasts = new WeakMap<HTMLElement, Kept<ShowToast>>();

/**
 * The rows a toast takes, its content's height over the target's length, from one to five, or none
 * for a toast with no size or a target with no length.
 */
const rowsOf = (element: HTMLElement, target: number): string | undefined => {
    if (!target || !element.clientHeight) return undefined;
    const edges = getComputedStyle(element);
    const held =
        element.clientHeight - parseFloat(edges.paddingTop) - parseFloat(edges.paddingBottom);
    return String(Math.min(5, Math.max(1, Math.ceil(held / target - 0.02))));
};

/** Writes a data attribute only where its value changes, or takes it off where none is given. */
const markWith = (element: HTMLElement, name: string, value?: string) => {
    if (value === undefined) delete element.dataset[name];
    else if (element.dataset[name] !== value) element.dataset[name] = value;
};

/**
 * A frame's own part, its body or its dock: the frame's child of that name first, then one deeper
 * in the frame, inside a form for one, but never a part of a picture of a frame the frame holds.
 */
const partOf = (frame: HTMLElement | undefined, name: string) =>
    frame?.querySelector(`:scope > .dk-app-${name}`) ??
    frame?.querySelector(`.dk-app-${name}:not(.dk-picture, .dk-picture *)`);

/** The foot of a frame: the frame's dock, or its tab bar where it has no dock. */
const footOf = (frame: HTMLElement | undefined) => partOf(frame, 'dock') ?? partOf(frame, 'tabs');

/** The top and bottom of what the window shows, past a pinch zoom where the window tells it. */
const shownOf = (view: Window): readonly [number, number] => {
    const zoom = view.visualViewport;
    return zoom ? [zoom.offsetTop, zoom.offsetTop + zoom.height] : [0, view.innerHeight];
};

/** The top of an element where it starts in what the window shows, or none. */
const topInSight = (view: Window, box: Element): number | undefined => {
    const { top } = box.getBoundingClientRect();
    const [from, to] = shownOf(view);
    return top >= from && top < to ? top : undefined;
};

/**
 * Marks the frame a toast sits in with the rows the sheet keeps room for in its body, and says
 * whether the toast floats over that body. The sheet floats the toast and keeps the room only for a
 * body that is the frame's own child. A body anywhere else in the frame, inside a form for one,
 * takes no mark, and its toast takes its row above the dock, as does one whose body would keep less
 * than a row and a half above the room. A frame with no body, or a toast not yet measured, is left
 * floating.
 */
const floatsIn = (frame: HTMLElement, rows: string | undefined, target: number): boolean => {
    const body = partOf(frame, 'body');
    const own = !!body && parentElementOf(body) === frame;
    // An unmeasured toast keeps the two rows the sheet gives a mark with no count.
    markWith(frame, 'toastRows', own ? (rows ?? '') : undefined);
    if (!body || rows === undefined) return true;
    if (!own) return false;
    const room = body.clientHeight - parseFloat(getComputedStyle(body).scrollPaddingBottom);
    return room >= 1.5 * target;
};

/**
 * Marks a shown toast with the rows it takes, its content's height over the target's length, which
 * the sheet's room counts by, from one to five, so the sheet keeps that much room for it. In an
 * app's frame it writes the same count on the frame, as data-toast-rows, empty for a toast it could
 * not measure, since the sheet keeps the room in the frame's body by that mark, where a rule that
 * read the toast from the frame would have Chromium restyle the whole frame for every change in it.
 * The mark is on the frame, the toast's own ancestor, so it lasts as long as the toast does,
 * through a body the page draws afresh. Where the body would keep less than a row and a half above
 * that room, or is not the frame's own child, it marks the toast to take its row above the dock
 * instead, takes the frame's mark off, and scrolls the page at once by as much as the frame's foot
 * moved where it started in sight, so the foot stays under the thumb. All are attributes rather
 * than styles, so a page's policy may refuse every style it did not serve, and each is written only
 * where it changes, so measuring a floating toast that has not changed restyles nothing. A toast in
 * a container out of sight, which has no size, is left unmarked until it is measured again. It
 * takes the frame it marked last and returns the one it found, marked or not, so the mark comes off
 * a frame the toast has left and a dismiss takes it off the element that carries it.
 */
const measureToast = (
    element: HTMLElement,
    close: HTMLElement,
    marked?: HTMLElement
): HTMLElement | undefined => {
    const frame = element.closest<HTMLElement>('.dk-app') ?? undefined;
    const foot = footOf(frame);
    // A frame the toast marked and has since left keeps no room for it.
    if (marked !== frame) delete marked?.dataset['toastRows'];
    const target = parseFloat(getComputedStyle(close).minWidth);
    const view = viewOf(element.ownerDocument);
    const before = view && foot ? topInSight(view, foot) : undefined;
    delete element.dataset['row'];
    const rows = rowsOf(element, target);
    markWith(element, 'rows', rows);
    if (frame && !floatsIn(frame, rows, target)) {
        element.dataset['row'] = '';
        delete frame.dataset['toastRows'];
        if (before !== undefined)
            view?.scrollBy({
                top: (foot?.getBoundingClientRect().top ?? 0) - before,
                behavior: 'instant',
            });
    }
    return frame;
};

/** What a toast holds in place as it comes and goes, and the control it keeps in sight. */
interface Held {
    readonly top: number;
    readonly focus?: Element | undefined;
}

/**
 * The control that shows focus where it is in the toast's own document and in the frame, outside
 * the foot and the toast, starts in sight, and ends above the toast's place, or none. A control
 * inside a frame of the page's origin is read in that frame's document and gives none, and one
 * inside a frame of another origin reads as the frame. A button that a tap gave focus, as Chrome on
 * Android gives it, shows none. An element that reaches down to the toast's place, as the frame's
 * body does where it takes focus, is not kept in sight, since the toast comes at its end, as the
 * scroll clear of a toast leaves one taller than its room.
 */
const focusKept = (
    element: HTMLElement,
    frame: HTMLElement,
    foot: Element,
    view: Window
): Element | undefined => {
    const active = deepActive(element);
    return active?.ownerDocument === element.ownerDocument &&
        holds(frame, active) &&
        !holds(foot, active) &&
        !holds(element, active) &&
        topInSight(view, active) !== undefined &&
        active.matches(':focus-visible') &&
        active.getBoundingClientRect().bottom <
            (element.closest('.dk-app-toast') ?? element).getBoundingClientRect().top - 1
        ? active
        : undefined;
};

/**
 * The top of the frame's foot, where it starts in sight, with the control that shows focus where
 * the hold may keep one in sight. A foot out of sight is held nowhere, so the lines a visitor is
 * reading stay where they are.
 */
const heldFrom = (element: HTMLElement): Held | undefined => {
    const view = viewOf(element.ownerDocument);
    const frame = element.closest<HTMLElement>('.dk-app');
    const foot = footOf(frame ?? undefined);
    const top = view && foot ? topInSight(view, foot) : undefined;
    if (!view || !frame || !foot || top === undefined) return undefined;
    return { top, focus: focusKept(element, frame, foot, view) };
};

/**
 * Scrolls the page at once by as much as the frame's foot moved from the top it was held at, as a
 * toast shows, changes size or leaves. On a screen too short for the frame the toast takes its row
 * above the foot and the page scrolls whole, so where the page fitted the window, or the browser's
 * scroll anchor did not hold the foot, the foot would move under the thumb. Where the anchor held
 * it, it has not moved and nothing scrolls. A control that shows focus above the foot is kept in
 * sight, so the scroll stops where the control's top reaches the window's, and goes back by as much
 * where the anchor took it past. The scroll is instant, so a page that scrolls smoothly still has
 * the foot in place as it is read again.
 */
const holdFoot = (element: HTMLElement, { top, focus }: Held) => {
    const view = viewOf(element.ownerDocument);
    const now = footOf(
        element.closest<HTMLElement>('.dk-app') ?? undefined
    )?.getBoundingClientRect().top;
    if (!view || now === undefined) return;
    const by = Math.min(
        now - top,
        focus ? focus.getBoundingClientRect().top - shownOf(view)[0] : Infinity
    );
    if (by) view.scrollBy({ top: by, behavior: 'instant' });
};

/**
 * What the frame a document sits in shows inside its scrollbars, across and down. Each is the
 * document's client size or its visual viewport's, whichever is nearer the window's size, which
 * takes the scrollbars in, since WebKit scales one or the other by the frame's zoom, unlike the
 * places read inside it. Below a zoom of 1 the scaled size is always the farther, and above it the
 * farther wherever the zoom grows the size by more than two scrollbars. A document with no window,
 * or a window with no visual viewport, keeps its client size.
 */
export const shownIn = (inner: Document): readonly [number, number] => {
    const client = inner.scrollingElement ?? inner.documentElement;
    const win = viewOf(inner);
    const nearer = (size: number, seen = size, whole = size) =>
        Math.abs(whole - seen) < Math.abs(whole - size) ? seen : size;
    return [
        nearer(client.clientWidth, win?.visualViewport?.width, win?.innerWidth),
        nearer(client.clientHeight, win?.visualViewport?.height, win?.innerHeight),
    ];
};

/**
 * Scrolls the control that had focus as a message came, where a shown toast covers it, clear of the
 * toast by the scroll padding the sheet keeps under it. The toast is measured where it comes to
 * rest, without the rise it starts its entrance on, read from its computed translate and taken as
 * none where that is not in pixels. Where focus was in a frame of the page's own origin, it
 * measures the control read inside the frame, placed past the frame's border and padding, scaled
 * across and down as the frame is drawn, and cut to what the frame shows inside its scrollbars, so
 * a control the frame has scrolled out of sight counts as covered nowhere. A frame rotated or
 * skewed is measured by its bounding box. That control's own scroll into view moves the frame's
 * document and the page. One the toast leaves alone, beside it or above it, or one taller than the
 * room above the toast, such as the body of the app's frame, stays where it is.
 */
const clearOf = (element: HTMLElement, control: Element, via: readonly Element[]) => {
    const card = element.getBoundingClientRect();
    const rise = Number(
        /^\S+ (-?[\d.]+)px/.exec(String(getComputedStyle(element).translate))?.[1] ?? 0
    );
    let { top, right, bottom, left, height } = control.getBoundingClientRect();
    // Placed out through each frame it sits inside, the innermost first, into the toast's view.
    let inner = control.ownerDocument;
    for (const frame of via as HTMLElement[]) {
        const place = frame.getBoundingClientRect();
        const edges = (viewOf(frame.ownerDocument) ?? window).getComputedStyle(frame);
        const across = place.width / frame.offsetWidth;
        const down = place.height / frame.offsetHeight;
        const x = place.left + (frame.clientLeft + parseFloat(edges.paddingLeft)) * across;
        const y = place.top + (frame.clientTop + parseFloat(edges.paddingTop)) * down;
        const [wide, tall] = shownIn(inner);
        [top, right, bottom, left, height] = [
            y + Math.max(top, 0) * down,
            x + Math.min(right, wide) * across,
            y + Math.min(bottom, tall) * down,
            x + Math.max(left, 0) * across,
            height * down,
        ];
        inner = frame.ownerDocument;
    }
    if (
        bottom > Math.max(top, card.top - rise) &&
        top < card.bottom - rise &&
        right > Math.max(left, card.left) &&
        left < card.right &&
        height < card.top - rise
    )
        control.scrollIntoView({ block: 'nearest' });
};

/**
 * Returns the function that shows a message in a toast and says it to a screen reader. Pass the
 * toast's element, on the page from the start, and it throws where the markup lacks its message,
 * status line, action or close button. A message with no action leaves after five seconds, and one
 * with an action stays until it is dismissed or another replaces it. Only its `signal` takes it
 * down.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#toast
 */
export const attachToast = (element: HTMLElement, options?: AttachOptions): ShowToast => {
    const idle: ShowToast = () => () => undefined;
    // A toast already attached is handed back as it is, before its parts are looked for, so one
    // whose markup has since lost a part still returns what shows a message. A signal already
    // aborted does nothing to it.
    const already = join(attachedToasts, element, options, idle);
    if (already) return already;
    const part = <T extends HTMLElement>(name: string) => {
        const found = element.querySelector<T>(`.dk-toast-${name}`);
        if (!found) throw new Error(`a toast needs its ${name}`);
        return found;
    };
    const message = part('message');
    const status = part('status');
    const actionButton = part<HTMLButtonElement>('action');
    const close = part<HTMLButtonElement>('close');
    // Checked after the parts, so markup missing one throws at its first attach whatever the
    // signal.
    if (options?.signal?.aborted) return idle;
    const down = teardown(options?.signal);
    // The toast speaks on its own line as a part of its own, so a message replaces the last.
    const speaker = {};
    const { signal } = down;
    // The document the toast sits in, a frame's where the page attaches it inside one, where the
    // keys are heard. One with no window, as a template's copy or a parsed document is before the
    // page puts it in, counts as the page's, which takes the toast in.
    const doc = viewOf(element.ownerDocument) ? element.ownerDocument : document;
    // Safari focuses a pressed button only where it has a tabindex, so a press of either button
    // leaves focus in the toast and it goes back as the toast hides. A page's own is kept.
    const given = [actionButton, close].filter((button) => !button.hasAttribute('tabindex'));
    for (const button of given) button.tabIndex = 0;
    // The toast's own line, let go of as an earlier attach was taken down, speaks for this one.
    claimLine(status);
    // The frame the toast last marked, so the mark comes off the element that carries it.
    let marked: HTMLElement | undefined;
    // While a message is shown, the toast is measured again whenever its size or the screen's
    // changes, a turned phone or a new text size among them, so its room never goes stale.
    const measure = () => {
        marked = measureToast(element, close, marked);
    };
    // The top of the frame's foot as the message being shown came, held while it is shown, whether
    // the size watch has reported the toast's size since, and the toast's height at the last hold.
    let held: Held | undefined;
    let unreported = false;
    let drawn = 0;
    const heightOf = () => element.getBoundingClientRect().height;
    const holdAgain = () => {
        if (held) holdFoot(element, held);
        drawn = heightOf();
    };
    const remeasure = () => {
        measure();
        holdAgain();
    };
    // A toast whose size lands after it is drawn, as one does where a visitor asks for less motion,
    // holds the foot again from where the message came. One the same height as at the last hold
    // takes the foot's top again, so a scroll the page made as it showed the message stands.
    const watched = () => {
        unreported = false;
        measure();
        if (held && heightOf() === drawn) held = heldFrom(element);
        else holdAgain();
    };
    // A window that changes size moves the foot itself, so the foot is held from where it is now.
    const resized = () => {
        measure();
        if (held) held = heldFrom(element);
        drawn = heightOf();
    };
    const watch = sizeWatch(watched);
    // A message that replaces a shown one takes the foot's top afresh, so a scroll the visitor made
    // stands, unless the last message's size has not landed yet, where it keeps that one's top.
    const heldNow = () => (shown && unreported && heightOf() !== drawn ? held : heldFrom(element));
    let timer = 0;
    // Each message's number, which only grows, so what dismisses one never dismisses a later one.
    let count = 0;
    let shown = 0;
    let hovered = false;
    let focused = false;
    // Whether focus was in the toast as it was taken from the page, read for the handback alone.
    let leftWith = false;
    let onAction: (() => void) | undefined;
    // The control focus came into the toast from, where focus was as the latest message came, and
    // the element that last lost focus, read inside open shadow roots, which an event's related
    // target names only by its host.
    let cameFrom: Element | undefined;
    let arrivedAt: Element | undefined;
    let lost: Element | undefined;
    // The frames that control sits inside, from its own document out to the toast's, the innermost
    // first, read as the message came, since a frame that loads its page again leaves the control's
    // old document with no window to find them by.
    let via: Element[] = [];
    const wait = () => {
        window.clearTimeout(timer);
        if (shown && !onAction && !hovered && !focused) {
            timer = window.setTimeout(dismiss, TOAST_FOR);
        }
    };
    // Focus goes back to the control it came in from, then to where it was as the message came,
    // passed over inside a frame where it is marked off, then to each frame around it, the
    // innermost first, then to the body of the app's frame or the page's main content, as the toast
    // leaves or on F8 in it.
    const giveBack = () => {
        handBack(cameFrom, via[0] && isOff(arrivedAt) ? null : arrivedAt, ...via, homeOf(element));
    };
    // F8 with no modifier, and not held, moves focus to a shown action from anywhere on the page,
    // and from in the toast back by the walk a dismiss hands it back by, with the toast still
    // shown. The document hears it only while a message with an action is shown, so a toast hears
    // no key while it has nothing to offer and keeps nothing alive once it hides. A press a page
    // has handled, one that converts text in an input method, which Safari marks by key code 229,
    // one where focus is in another toast, which hears it itself, and one where focus stays put
    // keep their default.
    const onKey = (event: KeyboardEvent) => {
        if (
            event.key !== 'F8' ||
            event.repeat ||
            event.shiftKey ||
            event.ctrlKey ||
            event.altKey ||
            event.metaKey ||
            event.isComposing ||
            event.keyCode === 229 ||
            event.defaultPrevented ||
            !element.isConnected
        )
            return;
        const before = deepActive(element);
        if (holds(element, before)) giveBack();
        else if (before?.closest('.dk-toast')) return;
        else actionButton.focus();
        if (deepActive(element) !== before) event.preventDefault();
    };
    const dismiss = () => {
        window.clearTimeout(timer);
        // Focus goes back by the rule every piece hands it back by, the toast having had it as it
        // left where focus was in it as it was taken from the page.
        const hadFocus = mayHandBack(element, !element.isConnected && (focused || leftWith));
        const leaving = heldFrom(element);
        held = undefined;
        shown = 0;
        focused = false;
        leftWith = false;
        onAction = undefined;
        // Focus that was in the toast goes back by its walk. The shown state and the mark on the
        // frame come off first, so the room the sheet keeps under a shown toast is gone and the
        // control focus goes to is not scrolled clear of a toast that is leaving. The buttons stay
        // drawn until after, so no engine moves focus off a hidden button ahead of the handback,
        // and where nothing takes focus, it leaves the toast for the page's body rather than
        // staying on a hidden button, as WebKit and Firefox would leave it.
        element.classList.remove('dk-toast-shown');
        delete element.dataset['shown'];
        delete element.dataset['rows'];
        delete element.dataset['row'];
        // Off the frame the toast marked, and off the one it sits in, which a page that drew the
        // toast shown marked itself.
        delete marked?.dataset['toastRows'];
        delete element.closest<HTMLElement>('.dk-app')?.dataset['toastRows'];
        marked = undefined;
        if (leaving) holdFoot(element, leaving);
        if (hadFocus) {
            giveBack();
            const now = deepActive(element);
            if (holds(element, now)) (now as HTMLElement).blur();
        }
        via = [];
        message.textContent = '';
        actionButton.textContent = '';
        actionButton.hidden = true;
        actionButton.removeAttribute('aria-keyshortcuts');
        doc.removeEventListener('keydown', onKey);
        close.hidden = true;
        watch?.disconnect();
        viewOf(doc)?.removeEventListener('resize', resized);
        hush(status);
    };
    const show: ShowToast = (words, action) => {
        if (signal.aborted) return () => undefined;
        // Read as the toast's document sees it, so a blank body in another frame is that frame.
        const active = placeNow(doc, element);
        let reached = false;
        if (!holds(element, active))
            [arrivedAt, via, reached] = [active ?? undefined, ...framesOf(active, doc)];
        held = heldNow();
        unreported = true;
        const id = (shown = count += 1);
        message.textContent = words;
        say(status, speaker, action ? `${words} ${action.label} is available.` : words, {
            keep: true,
        });
        // Focus on an action that this message does not have moves to the close button.
        if (!action && deepActive(element) === actionButton) close.focus();
        onAction = action?.onAction;
        actionButton.textContent = action?.label ?? '';
        actionButton.hidden = !action;
        // Added once however many messages with an action are shown, as the DOM ignores the same
        // listener again, and taken off by a message with none.
        if (action) {
            actionButton.setAttribute('aria-keyshortcuts', 'F8');
            doc.addEventListener('keydown', onKey, { signal });
        } else {
            actionButton.removeAttribute('aria-keyshortcuts');
            doc.removeEventListener('keydown', onKey);
        }
        close.hidden = false;
        element.classList.add('dk-toast-shown');
        element.dataset['shown'] = '';
        remeasure();
        watch?.observe(element);
        // Added once however many messages are shown, as the DOM ignores the same listener again.
        viewOf(doc)?.addEventListener('resize', resized, { signal });
        // Only where focus was outside the toast as the message came, since focus in it needs no
        // room, and in the toast's document or a frame inside it, since a control on the page or
        // in another frame is measured in a view the toast is not drawn in.
        if (reached && arrivedAt) clearOf(element, arrivedAt, via);
        wait();
        return () => {
            if (shown === id) dismiss();
        };
    };
    actionButton.addEventListener(
        'click',
        () => {
            const chosen = onAction;
            dismiss();
            chosen?.();
        },
        { signal }
    );
    close.addEventListener(
        'click',
        () => {
            dismiss();
        },
        { signal }
    );
    element.addEventListener(
        'keydown',
        (event) => {
            if (event.key === 'Escape' && shown) dismiss();
        },
        { signal }
    );
    // A pointer that rests where a toast was keeps holding the next one, until it moves away.
    element.addEventListener(
        'pointerenter',
        () => {
            hovered = true;
            wait();
        },
        { signal }
    );
    element.addEventListener(
        'pointerleave',
        () => {
            hovered = false;
            wait();
        },
        { signal }
    );
    element.addEventListener(
        'focusin',
        ({ relatedTarget }) => {
            // Each entry from outside names the control focus came in from, and one from nowhere
            // names none, so focus then goes back to where it was as the message came. The element
            // that last lost focus stands in only where the related target holds it, through the
            // shadow trees and slots `holds` climbs, since a page that stops a focusout leaves an
            // older one there.
            if (!holds(element, relatedTarget as Node | null)) {
                cameFrom = relatedTarget
                    ? ((holds(relatedTarget as Element, lost ?? null)
                          ? lost
                          : relatedTarget) as Element)
                    : undefined;
            }
            focused = true;
            wait();
        },
        { signal }
    );
    element.addEventListener(
        'focusout',
        () => {
            // Read a microtask later, where focus has settled, so focus that leaves and comes back
            // in one task stays in. Chromium fires focusout as a toast with focus in it is taken
            // from the page, and WebKit and Firefox fire none, so focus that left with the toast
            // is kept apart for the handback.
            queueMicrotask(() => {
                if (!element.isConnected) leftWith ||= focused;
                focused = element.isConnected && holds(element, deepActive(element));
                wait();
            });
        },
        { signal }
    );
    // Focus a visitor moves outside the toast, or a press while it is off the page, is theirs, so a
    // toast held off the page forgets it had focus and hands nothing back over their move.
    const forget = ({ type, target }: Event) => {
        if (type === 'focusin' ? !holds(element, target as Node) : !element.isConnected)
            focused = leftWith = false;
    };
    for (const type of ['focusin', 'pointerdown'])
        doc.addEventListener(type, forget, { capture: true, signal });
    doc.addEventListener(
        'focusout',
        (event) => {
            lost = event.composedPath()[0] as Element;
        },
        { capture: true, signal }
    );
    // Run once as the signal aborts, since a toast returns what shows a message and no detach.
    down.add(() => {
        dismiss();
        releaseLine(status);
        // A tabindex the page has set since is the page's.
        for (const button of given)
            if (button.getAttribute('tabindex') === '0') button.removeAttribute('tabindex');
    });
    return keep(attachedToasts, element, down, show);
};
