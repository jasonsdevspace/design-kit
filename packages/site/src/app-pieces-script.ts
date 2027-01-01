import { attachRemoteScreen } from 'design-kit-release/controls';

import { say } from './status-line.js';

/*
 * The app pieces page's own script, after the one every page loads, so no other page downloads the
 * remote screen's code: the live remote screen, attached as a page attaches it, and the listener
 * that stops a press on a row that is off, as the reference writes it.
 */

/*
 * A press on a row that is off, by a click, Enter or a middle click, is stopped, read as it lands,
 * in the capture phase before any listener below. The line under the rows shows the address's
 * query, so a press that got through, or one on a live row, is seen on a phone too.
 */
for (const type of ['click', 'auxclick']) {
    document.addEventListener(
        type,
        (event) => {
            if (
                event.target instanceof Element &&
                event.target.closest('a.dk-row[aria-disabled="true"]')
            ) {
                event.preventDefault();
            }
        },
        true
    );
}
for (const query of document.querySelectorAll<HTMLElement>('main .site-query')) {
    query.textContent = `Query: ${location.search || 'none'}`;
    query.hidden = false;
}

/** How many of the latest keys the list keeps, enough for a few words and their lifts. */
const KEPT = 24;

/** What the list says before the first key of a turn in control. */
const NONE = 'No keys sent yet.';

/*
 * The live copy of the remote screen. No computer is behind it, so its picture is a still one
 * drawn from the first HTML. The page says nothing of the picture as it loads, since
 * `picture(true)` would say it connected to a visitor who has done nothing yet. Stop the picture and Start the picture stand
 * in for a stream that stops and comes back, so the first start says it connected and each later
 * one that the picture is back. Each key the screen would send is written after it instead, from
 * the first of each turn in control.
 */
const remote = document.querySelector<HTMLElement>('main .site-copy:not([inert]) .dk-remote');
const after = remote?.closest('.site-copy')?.querySelector(':scope > .site-shown-with');
const keys = after?.querySelector<HTMLElement>('.site-remote-keys');
const toggle = after?.querySelector<HTMLButtonElement>('.site-picture');
const room = remote?.querySelector<HTMLElement>('.dk-remote-screen > .dk-room');
const picture = room?.querySelector<HTMLElement>(':scope > .dk-remote-picture');
const lost = room?.querySelector(':scope > .dk-room-copy > .dk-loading');
if (remote && keys && toggle && room && picture && lost) {
    // The strip says Option on a Mac, an iPhone or an iPad, as the markup writes it, and Alt
    // elsewhere, by the same test the screen gives back control by.
    if (!/^(Mac|iP)/.test(navigator.platform)) {
        const walker = document.createTreeWalker(
            remote.querySelector('.dk-remote-strip > p') ?? remote,
            NodeFilter.SHOW_TEXT
        );
        while (walker.nextNode()) {
            const text = walker.currentNode as Text;
            text.data = text.data.replaceAll('Option', 'Alt');
        }
    }
    let sent: string[] = [];
    const screen = attachRemoteScreen(remote, {
        onKey: (key) => {
            sent = [...sent, JSON.stringify(key)].slice(-KEPT);
            keys.textContent = sent.join('\n');
        },
        say,
    });
    // Each turn in control starts the list again, so its first line is the turn's first key, and
    // the Enter or press that took control is seen not to be sent.
    new MutationObserver(() => {
        if (!remote.hasAttribute('data-control')) return;
        sent = [];
        keys.textContent = NONE;
    }).observe(remote, { attributes: true, attributeFilter: ['data-control'] });
    // The no-picture line takes the picture's place as it stops, and the picture the line's as it
    // comes back, as the reference has a page do for its stream.
    const line = document.createElement('p');
    line.className = 'dk-loading';
    line.textContent = lost.textContent;
    let on = true;
    toggle.addEventListener('click', () => {
        on = !on;
        (on ? line : picture).replaceWith(on ? picture : line);
        toggle.textContent = on ? 'Stop the picture' : 'Start the picture';
        screen.picture(on);
    });
    // The copy waits hidden until its screen takes control, so no screen is shown that cannot.
    const copies = remote.closest<HTMLElement>('.site-state-copies');
    if (copies) copies.hidden = false;
}
