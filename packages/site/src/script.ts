import {
    attachCopyButton,
    attachDialog,
    attachPanel,
    attachRoving,
    attachSitePages,
    attachStatus,
    attachStepper,
    attachThemeSwitch,
    attachToast,
    chooseTheme,
} from 'design-kit-release/controls';

import { countVisit } from './analytics.js';

/*
 * The site's own script, which attaches the kit's theme switch and Pages button in the header,
 * puts a copy button beside each block of code, attaches the kit's steppers, dialogs, panels, toast
 * and arrow keys where a page shows them, and adds what the kit does not ship: tabs drawn where a
 * state's code has two blocks, the live copies of the states a reader can change, and the note a
 * tap on a preview or on a picture's button brings, said on the kit's status line. The theme script
 * the kit puts inline has already drawn the theme before this runs, so the switch shows the choice,
 * and saves and draws a new one. A choice is saved for the origin, so it holds on every page of
 * design-kit.dev. The behavior page's examples are attached by `behavior-script.ts`, which that
 * page alone loads, so no other page downloads their code. Each page also counts its own view, as
 * `analytics.ts` says, on the live address only.
 */
void countVisit();

/**
 * Shows the kit's switch in the page's own header, the first in its tools section, not one in a
 * picture of a header, and attaches it. A header's section whose switch does not come is taken
 * away, so no Settings region stays holding only the room copy's empty room, and a switch that
 * fails to attach leaves the rest of the page's pieces to attach.
 */
const tools = document.querySelector<HTMLElement>('body > .dk-site-header > .dk-site-header-tools');
const themeSwitch = tools?.querySelector<HTMLElement>(':scope > .dk-theme-switch');
try {
    if (themeSwitch) attachThemeSwitch(themeSwitch);
} catch (error) {
    // Reported as an uncaught error would be, so it still reaches the console, while the rest of
    // the script goes on to attach the page's other pieces.
    reportError(error);
}
if (tools && themeSwitch?.hidden !== false) tools.remove();

/*
 * The header's Pages button, which a phone with the text set larger shows in place of the pills,
 * their list its popover. The kit closes the list as focus leaves it or a page is picked.
 */
const pagesButton = document.querySelector<HTMLButtonElement>(
    'body > .dk-site-header .dk-site-pages-button'
);
if (pagesButton) attachSitePages(pagesButton);

/*
 * Where the contents list sits beside the content, on a screen as wide as the sheet's side column,
 * the link of the section in view is marked as the reader's place: the section that crosses a line
 * a third of the way down the window, or the last once the whole footer is in sight, since a short
 * last section never reaches the line. Between two sections the mark stays where it was, and above
 * the first it goes. A list too long for the window scrolls within itself to keep the marked link
 * in sight. A narrower screen shows the list in the page's flow, where nothing is marked.
 */
const wide = matchMedia('(min-width: 64rem)');
const listedAt = new Map<Element, HTMLAnchorElement>();
const listWords = document.querySelector('.site-toc-words');
let here: HTMLAnchorElement | undefined;
let first: HTMLAnchorElement | undefined;
let last: HTMLAnchorElement | undefined;
let atEnd = false;
for (const link of document.querySelectorAll<HTMLAnchorElement>('.site-toc-words>ul>li>a')) {
    // The id as the page wrote it, which a selector would refuse where it starts with a figure.
    const listedSection = document.getElementById(
        link.getAttribute('href')?.slice(1) ?? ''
    )?.parentElement;
    if (listedSection) listedAt.set(listedSection, (last = link));
    first ??= last;
}
const markHere = () => {
    const shown = wide.matches ? (atEnd ? last : here) : undefined;
    for (const link of listedAt.values()) link.ariaCurrent = link === shown ? 'location' : null;
    const at = shown?.getBoundingClientRect();
    const seen = listWords?.getBoundingClientRect();
    if (at && seen && (at.top < seen.top || at.bottom > seen.bottom)) {
        shown?.scrollIntoView({ block: 'nearest' });
    }
};
const spy = new IntersectionObserver(
    (entries) => {
        for (const { target, isIntersecting, boundingClientRect, rootBounds } of entries) {
            const link = listedAt.get(target);
            if (isIntersecting) here = link;
            else if (link === first && boundingClientRect.top > (rootBounds?.top ?? 0)) {
                here = undefined;
            }
        }
        markHere();
    },
    { rootMargin: '-33% 0px -67%' }
);
for (const listedSection of listedAt.keys()) spy.observe(listedSection);
const foot = document.querySelector('body>footer');
if (foot) {
    // The window's foot a pixel lower, so a footer drawn a fraction of a pixel past it counts.
    new IntersectionObserver(
        ([entry]) => {
            atEnd = entry?.isIntersecting === true;
            markHere();
        },
        { rootMargin: '0px 0px 1px', threshold: 1 }
    ).observe(foot);
}
wide.addEventListener('change', markHere);

/*
 * One copy button for each state's code, beside the title of its block, or beside the tabs where
 * the state has Markup and React, copied from the kit's `CopyButton` in a template the page draws,
 * since with no script there is nothing to copy with. The kit's function copies the block its tab
 * shows, or selects it where the browser will not let the page write to the clipboard, and says
 * which on one status line out of sight, and the button says it for a moment too.
 */

/** Each state's code on the page, its blocks one panel each. */
const codes = document.querySelectorAll<HTMLElement>('.site-code');

/** The landing page's install command, the kit's command with its own copy button at its end. */
const command = document.querySelector<HTMLElement>('.site-install > .dk-command');

/**
 * The status line's roles: `log` as the kit draws it from 0.9.9, and `status` before, so the page
 * finds its line over either.
 */
const LINE = ':is([role="log"], [role="status"])';

/** The kit's copy button and status line, as the page draws them in a template. */
const copyParts = document.querySelector<HTMLTemplateElement>('template#site-copy')?.content;
const buttonToCopy = copyParts?.querySelector<HTMLButtonElement>('.dk-copy');
const statusToCopy = copyParts?.querySelector<HTMLElement>(LINE);

/**
 * The status line, the kit's `CopyStatus`, in the main content from the start on a page with code,
 * since a screen reader may not hear a line added at the moment it speaks.
 */
const status =
    (codes.length === 0 && !command) || !statusToCopy
        ? undefined
        : document.importNode(statusToCopy, true);
if (status) (document.querySelector('main') ?? document.body).append(status);

/**
 * Says what the preview note says on the status line, through the kit's own function for it, the
 * line the copy buttons speak on too, so the two take turns by the kit's rules and neither empties
 * the other's words early.
 */
const say = status ? attachStatus(status) : () => undefined;

/** A block of code in a state's panel: its head, its word, its whole title and the block. */
interface Block {
    readonly panel: HTMLElement;
    readonly head: HTMLElement;
    readonly word: string;
    readonly title: string;
    readonly block: HTMLElement;
}

/** The blocks of one state's code, in the order the page wrote them. */
const blocksOf = (code: HTMLElement): Block[] =>
    [...code.querySelectorAll<HTMLElement>(':scope > .site-code-panel')].flatMap((panel) => {
        const head = panel.querySelector<HTMLElement>('.dk-code-head');
        const title = panel.querySelector('.site-code-name');
        const block = panel.querySelector<HTMLElement>('pre.dk-code');
        if (!head || !title || !block) return [];
        const word = panel.querySelector('.dk-code-title')?.textContent ?? '';
        return [{ panel, head, word, title: title.textContent, block }];
    });

/**
 * The copy button for a state's code, a copy of the kit's, attached to copy whichever block `shown`
 * gives when pressed.
 */
const copyButton = (made: HTMLButtonElement, shown: () => Block, line: HTMLElement) => {
    const button = document.importNode(made, true);
    const what = button.querySelector(':scope > .dk-visually-hidden');
    const copy = button.querySelector('.dk-copy-words > :first-child');
    const attach = () => attachCopyButton(button, { source: () => shown().block, status: line });
    let detach = attach();
    /**
     * Names the button for the block it copies now. One still saying Copied or Selected of the
     * block before is attached again, which has it say Copy, so it never says either of a block it
     * has not copied. A copy the clipboard has yet to answer is left to say on the status line what
     * happened.
     */
    const rename = () => {
        if (what) what.textContent = ` ${shown().title}`;
        if (copy?.hasAttribute('aria-hidden')) {
            detach();
            detach = attach();
        }
    };
    rename();
    return { button, rename };
};

/**
 * Makes a state's blocks tabs, as the tabs pattern has them: one tab in the tab order, the arrow
 * keys moving the choice and the focus around the row, Home and End to its ends, and a tab chosen
 * as it is focused, by the kit's arrow keys. The tabs are named for the state, as the summary is,
 * and each block's own head is hidden, since its tab names it. With no script the blocks stay one
 * above the other.
 */
const tabsFor = (code: HTMLElement, blocks: readonly Block[], showing: (block: Block) => void) => {
    const list = document.createElement('div');
    list.className = 'dk-tabs';
    list.setAttribute('role', 'tablist');
    list.setAttribute(
        'aria-label',
        code.querySelector('summary .dk-visually-hidden')?.textContent ?? 'The code'
    );
    const tabs = blocks.map((block) => {
        const id = block.block.getAttribute('aria-labelledby') ?? '';
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.className = 'dk-tab';
        tab.id = `${id}-tab`;
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-controls', `${id}-panel`);
        tab.textContent = block.word;
        block.panel.id = `${id}-panel`;
        block.panel.setAttribute('role', 'tabpanel');
        block.panel.setAttribute('aria-labelledby', tab.id);
        block.head.hidden = true;
        return tab;
    });
    let chosen = 0;
    const show = (index: number) => {
        chosen = index;
        blocks.forEach((block, at) => {
            const picked = at === index;
            tabs[at]?.setAttribute('aria-selected', String(picked));
            block.panel.hidden = !picked;
            if (picked) showing(block);
        });
    };
    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => {
            show(index);
        });
    });
    list.append(...tabs);
    show(0);
    // The arrow keys are the kit's, attached once the row is on the page, where its stop is placed.
    const keys = () =>
        attachRoving(list, {
            current: () => tabs[chosen] ?? null,
            onMove: (tab) => {
                const index = tabs.indexOf(tab as HTMLButtonElement);
                if (index >= 0) show(index);
            },
        });
    return { list, keys };
};

/** The install command's copy button, which copies the command and says so on the status line. */
const commandCopy = command?.querySelector<HTMLButtonElement>(':scope > .dk-copy');
const commandBlock = command?.querySelector<HTMLElement>(':scope > pre.dk-code');
if (status && commandCopy && commandBlock)
    attachCopyButton(commandCopy, { source: () => commandBlock, status });

for (const code of codes) {
    const blocks = blocksOf(code);
    const [first] = blocks;
    if (!first || !status || !buttonToCopy) continue;
    let shown = first;
    const { button, rename } = copyButton(buttonToCopy, () => shown, status);
    if (blocks.length === 1) {
        first.head.append(button);
        continue;
    }
    // The tabs and the button share the kit's code head, which gives the tabs the room the button
    // leaves and wraps the button under their rule at its end.
    const bar = document.createElement('div');
    bar.className = 'dk-code-head';
    const { list, keys } = tabsFor(code, blocks, (block) => {
        shown = block;
        rename();
    });
    bar.append(list, button);
    code.querySelector(':scope > summary')?.after(bar);
    // The code sits in a details shut until a reader opens it, where no tab can take the stop yet,
    // so the keys are attached as it first opens, or at once where it is open already.
    if (!(code instanceof HTMLDetailsElement) || code.open) keys();
    else {
        // Only once it is open, since an open and a shut in one task fire one toggle, shut.
        const opened = () => {
            if (!code.open) return;
            code.removeEventListener('toggle', opened);
            keys();
        };
        code.addEventListener('toggle', opened);
    }
}

/*
 * The states of the switch and the copy button. The live copy of each is attached as a page
 * attaches it, so the switch on the page shows the page's choice and saves a new one, and the copy
 * button copies the block beside it. The copy in the other theme is inert, so it is not attached,
 * and since the kit keeps a switch hidden until a script attaches it, a picture is shown by hand
 * with its own theme chosen, so it never shows a choice its colors are not in. A switch pictured in
 * a strip is a picture in the visitor's theme too, so it shows the page's own theme.
 */
for (const group of document.querySelectorAll<HTMLElement>(
    'main .site-copy:not([inert]) .dk-theme-switch'
)) {
    attachThemeSwitch(group);
}
const pictured = [
    ...document.querySelectorAll<HTMLElement>('main .site-copy[inert] .dk-theme-switch'),
].map((group) => {
    const radios = [...group.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
    // The button holds every choice's word, as the kit's attach writes them, so the sheet sets
    // them one over another and the picture is as wide as the widest, as the live switch is.
    const words = radios.map((radio) => {
        const word = document.createElement('span');
        word.textContent = radio.nextElementSibling?.textContent ?? '';
        return word;
    });
    group.querySelector('.dk-theme-switch-button')?.replaceChildren(...words);
    // A picture that offers no radio for its theme keeps the word it last showed, or its first,
    // as the kit's switch does, so its button shows one word.
    return { group, radios, words, seen: 0 };
});
/**
 * Shows each pictured switch with its copy's theme chosen, its button showing that choice's word
 * alone, again on every change of the page's theme, so a picture never shows a choice its colors
 * are not in.
 */
const pictureSwitches = () => {
    const shown = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const other = shown === 'dark' ? 'light' : 'dark';
    for (const picture of pictured) {
        const { group, radios, words } = picture;
        group.hidden = false;
        const choice = group.closest('.site-other') ? other : shown;
        const chosen = radios.findIndex((radio) => radio.value === choice);
        if (chosen >= 0) {
            picture.seen = chosen;
            radios.forEach((radio, at) => {
                radio.checked = at === chosen;
            });
        }
        words.forEach((word, at) => {
            if (at === picture.seen) word.removeAttribute('aria-hidden');
            else word.setAttribute('aria-hidden', 'true');
        });
    }
};
if (pictured.length > 0) {
    pictureSwitches();
    new MutationObserver(pictureSwitches).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme'],
    });
}
// A state's copy button says what it did on the status line drawn beside it, as the React shown
// for the state attaches it, and on the page's own line where its copy draws none.
for (const button of document.querySelectorAll<HTMLButtonElement>('main .site-copy .dk-copy')) {
    const block = button.parentElement?.querySelector<HTMLElement>('pre.dk-code');
    const line = button.parentElement?.querySelector<HTMLElement>(`:scope > ${LINE}`) ?? status;
    if (button.closest('[inert]') || !block || !line) {
        button.hidden = false;
        continue;
    }
    attachCopyButton(button, { source: () => block, status: line });
}

/*
 * The live copies of the toggles, each of which flips what it says it is, so what it says stays
 * true after it is pressed. A toggle in a row of tabs is one choice of the row's, so pressing it
 * turns it on and the others off, and pressing the one that is on leaves it on. The previews in
 * the other theme stay as they are drawn.
 */
for (const toggle of document.querySelectorAll<HTMLButtonElement>(
    'main .site-copy:not([inert]) button[aria-pressed]'
)) {
    toggle.addEventListener('click', () => {
        if (toggle.getAttribute('aria-disabled') === 'true') return;
        const row = toggle.closest('.dk-tabs');
        if (row === null) {
            toggle.setAttribute(
                'aria-pressed',
                String(toggle.getAttribute('aria-pressed') !== 'true')
            );
            return;
        }
        for (const each of row.querySelectorAll('.dk-tab[aria-pressed]')) {
            each.setAttribute('aria-pressed', String(each === toggle));
        }
    });
}

/** The copies of the states a reader can change, which the previews beside them are not. */
const LIVE = 'main .site-copy:not([inert])';

/*
 * The live copies of the rows that each hold a button and of the list with nothing in it yet.
 * Remove takes its row away, and once every row is gone the list's empty state, the kit's own as
 * the page draws it, takes the list's place. Add a player brings the players back, in either copy.
 * Focus goes where the visitor carries on, to the next row's Remove or to Add a player, since the
 * button pressed is gone, and the status line says what changed.
 */
const players = document.querySelector(`${LIVE} .dk-rows:has(.dk-row > .dk-button)`);
const nobody = document.querySelector(`${LIVE} .dk-empty`);
if (players && nobody) {
    const made = { players: players.cloneNode(true), nobody: nobody.cloneNode(true) };
    /** Puts a fresh copy of what the page drew in place of `gone`, focusing its first button. */
    const swap = (gone: Element, drawn: Node) => {
        const shown = drawn.cloneNode(true) as Element;
        gone.replaceWith(shown);
        shown.querySelector('button')?.focus();
        return shown;
    };
    for (const copy of [players.closest('.site-copy'), nobody.closest('.site-copy')]) {
        copy?.addEventListener('click', (event) => {
            const button = event.target instanceof Element ? event.target.closest('button') : null;
            const row = button?.closest('.dk-rows > li');
            const empty = button?.closest('.dk-empty');
            if (row?.parentElement) {
                const name = row.querySelector('.dk-row-title')?.textContent ?? '';
                const next = row.nextElementSibling ?? row.previousElementSibling;
                if (next) {
                    row.remove();
                    next.querySelector('button')?.focus();
                    say(`${name} removed.`);
                } else {
                    swap(row.parentElement, made.nobody);
                    say(`${name} removed. No players yet.`);
                }
            } else if (empty) {
                const shown = swap(empty, made.players);
                const names = [...shown.querySelectorAll('.dk-row-title')].map(
                    (title) => title.textContent
                );
                say(`${new Intl.ListFormat('en').format(names)} added.`);
            }
        });
    }
}

/*
 * The live copies of the pads of keys, which write into the outputs over them. A figure goes on the
 * end of the points to add, up to three, Delete takes the last one off, and Add adds them to the
 * total and clears them, so they are never counted twice. A key of points adds its points to the
 * total.
 */
for (const total of document.querySelectorAll<HTMLOutputElement>(`${LIVE} output[name="total"]`)) {
    const copy = total.closest('.site-copy');
    const entry = copy?.querySelector<HTMLOutputElement>('output[name="entry"]');
    copy?.querySelector('.dk-button-grid')?.addEventListener('click', (event) => {
        const key =
            event.target instanceof Element
                ? (event.target.closest('button')?.textContent.trim() ?? '')
                : '';
        const points = /^\+(\d+)$/.exec(key)?.[1];
        if (points) total.value = String(Number(total.value) + Number(points));
        if (!entry) return;
        if (/^\d$/.test(key)) {
            if (entry.value === '0') entry.value = key;
            else if (entry.value.length < 3) entry.value += key;
        } else if (key === 'Delete') {
            entry.value = entry.value.slice(0, -1) || '0';
        } else if (key === 'Add') {
            total.value = String(Number(total.value) + Number(entry.value));
            entry.value = '0';
        }
    });
}

// Each panel a live button opens is the kit's to open and close, its corner Close among them. A
// theme switch's button is the kit's switch to open, and a button naming no panel is passed over,
// since attachPanel refuses it and would stop the rest of this script.
for (const opener of document.querySelectorAll<HTMLButtonElement>(
    'main .site-copy:not([inert]) button[aria-expanded][aria-controls]:not(.dk-theme-switch-button)'
)) {
    if (opener.getAttribute('aria-controls')?.trim()) attachPanel(opener);
}

/*
 * Every stepper, the previews among them, since the kit hides a stepper's buttons until it is
 * attached and a preview without them would be a bare number field. The kit shows the error of a
 * stepper given a number past its limit as it attaches it, with nothing said, describes the field
 * by it and marks it invalid, so the live copy and its previews show the state they name, and it
 * takes the error away once the number is right.
 */
for (const stepper of document.querySelectorAll<HTMLElement>('main .site-copy .dk-stepper')) {
    attachStepper(stepper);
}

/*
 * The live copy of each dialog, and the pieces together's, opened by the button that names it,
 * which focus returns to when it closes. The previews draw the dialog in place, and are never
 * attached.
 */
for (const dialog of document.querySelectorAll<HTMLDialogElement>(
    'main .site-copy:not([inert]) .dk-dialog, main .site-together .dk-dialog'
)) {
    const open = attachDialog(dialog);
    const opener = document.querySelector<HTMLButtonElement>(
        `main button[aria-controls="${CSS.escape(dialog.id)}"]`
    );
    if (!opener) continue;
    opener.addEventListener('click', open);
    // An opener that waits hidden until its dialog works is shown now that it does.
    opener.hidden = false;
}

/*
 * The toast's live copy: a button that shows a toast with Undo, and Undo shows one with no action,
 * so the one toast shows both kinds, the one that waits and the one that leaves on its own.
 */
const toastShow = document.querySelector<HTMLButtonElement>('main .site-toast-show');
const toast = toastShow?.closest('.site-copy')?.querySelector<HTMLElement>('.dk-toast');
if (toast && toastShow) {
    const show = attachToast(toast);
    // The copy and its button wait hidden until the toast can be shown.
    const copies = toastShow.closest<HTMLElement>('.site-state-copies');
    if (copies) copies.hidden = false;
    toastShow.hidden = false;
    toastShow.addEventListener('click', () => {
        show('Round 3 saved.', {
            label: 'Undo',
            onAction: () => show('Round 3 is back as it was.'),
        });
    });
}

/*
 * A preview does nothing when it is tapped, since it is inert, so the tap is answered: a note under
 * the state's two copies says the copy is only a preview, points to the one marked Live and offers
 * to switch to the other theme, and the status line says the same to a screen reader, naming the
 * live copy by its theme, since the Live mark is hidden from it. The keyboard never reaches a
 * preview, so the note is never needed there, and it adds nothing to the keyboard's path until a
 * tap brings it. It closes on Escape, on a tap anywhere else, and whenever the page's theme
 * changes, by its button, the page's own switch, the system or another tab, so it never names a theme
 * the preview is not in. A picture is a picture in either theme, so a tap on a button or a link in
 * one brings the same note saying only that it is a picture, and a tap anywhere else on it is left
 * alone, as a tap on a page's words is.
 */
const previews = [
    ...document.querySelectorAll<HTMLElement>(
        'main .site-state:not(.site-state-pictured) .site-other'
    ),
];
/**
 * The buttons and links the pictures on a page of states draw, which look as though a tap would do
 * something, read at each tap so one drawn into a picture later counts.
 */
const pressables = () => [
    ...document.querySelectorAll<HTMLElement>(
        'main .site-state-pictured .site-copy :is(a[href], button)'
    ),
];
if (previews.length > 0 || pressables().length > 0) {
    /** The system's theme, light where the browser cannot say, as the theme script reads it. */
    const systemTheme = () => {
        try {
            return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        } catch {
            return 'light';
        }
    };
    /** The theme the page is drawn in, as a script set it or as the system's where none set it. */
    const pageTheme = () => document.documentElement.getAttribute('data-theme') ?? systemTheme();
    let note: HTMLElement | undefined;
    /** The live copy beside the open note's preview, where focus goes when the note takes it away. */
    let live: HTMLElement | undefined;
    const closeNote = () => {
        const hadFocus = note?.contains(document.activeElement) ?? false;
        note?.remove();
        note = undefined;
        if (hadFocus && live) {
            live.tabIndex = -1;
            live.focus();
        }
    };
    /** The note for a button or a link in a picture, after both of the state's copies. */
    const pictureNote = (pressable: HTMLElement) => {
        closeNote();
        live = undefined;
        const copies = pressable.closest('.site-state-copies');
        if (copies === null) return;
        const only = 'This is only a picture, so its buttons and links do nothing.';
        note = document.createElement('p');
        note.className = 'site-preview-note';
        note.append(only);
        copies.append(note);
        say(only);
    };
    const noteFor = (preview: HTMLElement) => {
        closeNote();
        live =
            preview.parentElement?.querySelector<HTMLElement>(':scope > .site-copy:not([inert])') ??
            undefined;
        const shown = pageTheme();
        const theme = shown === 'dark' ? 'light' : 'dark';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'dk-button dk-button-text';
        button.textContent = `switch to ${theme}`;
        button.addEventListener('click', () => {
            chooseTheme(theme);
            say(`The theme is ${theme} now.`);
        });
        const only = `This is only a preview of the ${theme} theme.`;
        note = document.createElement('p');
        note.className = 'site-preview-note';
        note.append(`${only} Try the one marked Live, or `, button, '.');
        preview.after(note);
        say(`${only} Try the ${shown} one.`);
    };
    // Any change to the page's theme closes the note, whatever made it.
    new MutationObserver(closeNote).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme'],
    });
    /**
     * The preview, or the button or link in a picture, whose box a pointer is in, on it or on an
     * element that holds it. A link that wraps is in a box for each of its lines. A box of a pixel
     * or less is one out of sight, as a skip link is until the keyboard reaches it, so a tap on its
     * spot is a tap on the words around it.
     */
    const tappedAt = (event: MouseEvent) => {
        const target = event.target;
        if (!(target instanceof Node)) return undefined;
        return [...previews, ...pressables()].find((element) => {
            if (!(element.contains(target) || target.contains(element))) return false;
            return [...element.getClientRects()].some(
                (box) =>
                    box.width > 1 &&
                    box.height > 1 &&
                    event.clientX >= box.left &&
                    event.clientX <= box.right &&
                    event.clientY >= box.top &&
                    event.clientY <= box.bottom
            );
        });
    };
    // A tap on an inert copy is given to an element that holds it, the root in some browsers, so a
    // tap is on a preview, or on a button or link in a picture, when it starts and ends inside its
    // box. A drag that only ends there is not a tap on it.
    let pressed: HTMLElement | undefined;
    document.addEventListener('pointerdown', (event) => {
        pressed = tappedAt(event);
    });
    document.addEventListener('click', (event) => {
        if (event.target instanceof Node && note?.contains(event.target)) return;
        const tapped = tappedAt(event);
        if (tapped && tapped === pressed) {
            if (previews.includes(tapped)) noteFor(tapped);
            else pictureNote(tapped);
        } else closeNote();
        pressed = undefined;
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && note && !event.defaultPrevented) closeNote();
    });
}
