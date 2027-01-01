import { attachRemoteScreen } from 'design-kit-release/controls';

import { say } from './status-line.js';

/*
 * The live copy of the remote screen, attached as a page attaches it. Only the app pieces page
 * loads this script, after the one every page loads, so no other page downloads the screen's code.
 * No computer is behind it, so its picture is a still one drawn from the first HTML, and the page
 * never tells the screen of a first picture, which would say it connected as the page loads. Each
 * key the screen would send to the other computer is written in the code block after it instead.
 */

const remote = document.querySelector<HTMLElement>('main .site-copy:not([inert]) .dk-remote');
const keys = remote
    ?.closest('.site-copy')
    ?.querySelector<HTMLElement>(':scope > .site-shown-with .site-remote-keys');
if (remote && keys) {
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
    let sent = 0;
    attachRemoteScreen(remote, {
        onKey: (key) => {
            // The first key takes the place of the words that say none has been sent.
            const line = JSON.stringify(key);
            keys.textContent = sent === 0 ? line : `${keys.textContent}\n${line}`;
            sent += 1;
        },
        say,
    });
    // The copy waits hidden until its screen takes control, so no screen is shown that cannot.
    const copies = remote.closest<HTMLElement>('.site-state-copies');
    if (copies) copies.hidden = false;
}
