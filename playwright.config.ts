import { defineConfig, devices, type PlaywrightTestProject } from '@playwright/test';

/*
 * The sheets, the theme script and the components in a real browser, since only a browser resolves
 * light-dark(), draws the focus ring, gives a page its storage and attaches a ref. The theme
 * script's tests serve their page from a test origin, from memory, and the kit's other tests write
 * it into the browser. The specs that run in WebKit and Firefox as well are listed in each engine's
 * project, each with its reason, and a test tagged `@no-webkit` or `@no-firefox` is left out of
 * that engine. A test tagged `@no-chromium` measures what only a Mac's system font shows, figures
 * of different widths, which CI's Linux Chromium draws alike, so it is left out of Chromium and
 * runs in each engine that lists its spec. Of the site's tests, its install spec and those tagged
 * `@webkit` run in WebKit as well. The site's tests open the built site, which the config builds
 * and serves under the path GitHub Pages gives it. A test tagged `@quarantine-` and an engine's
 * name, such as `@quarantine-webkit`, is left out of that engine's project and runs in that
 * engine's quarantine project, the same specs in the same engine, which the Quarantined
 * tests workflow runs on each push to main in a job that reports and does not block.
 */
/**
 * The port a run names in `E2E_PORT`, or 4180 where it names none. Any other value stops the run
 * here, since a mistyped port that fell back to 4180 would stop the run of another checkout, and a
 * port no server can take fails later in an error that never names the variable.
 */
const portFrom = (named: string | undefined): number => {
    if (named === undefined || named === '') return 4180;
    const port = /^\d+$/.test(named) ? Number(named) : Number.NaN;
    if (port >= 1024 && port <= 65535) return port;
    throw new Error(
        `E2E_PORT must be a whole number from 1024 to 65535, and it is ${JSON.stringify(named)}.`
    );
};

/**
 * The preview's port, and the origin the site's policy is written for, so its scripts load. A run
 * takes the port from `E2E_PORT`, so runs in two checkouts can each hold one, and it is read from
 * the environment and never picked here, since each worker reads this file again and would pick a
 * port of its own.
 */
const PORT = portFrom(process.env['E2E_PORT']);
const ORIGIN = `http://localhost:${String(PORT)}`;

/** The tag of a test held out of one engine's blocking run while it is flaky there. */
const quarantine = (engine: string): RegExp => new RegExp(`@quarantine-${engine}\\b`);

/**
 * Each engine's project, then its quarantine project, which runs the specs and tests the engine's
 * project would, in the same engine, but only those tagged for that engine's quarantine, which the
 * engine's own project leaves out.
 */
const withQuarantine = (projects: PlaywrightTestProject[]): PlaywrightTestProject[] => {
    const quarantined = projects.map(({ name = '', grep, grepInvert, ...project }) => {
        const tag = quarantine(name);
        // A pattern of the engine's project, grouped whole, so neither an alternation nor an anchor
        // in it reaches past the group, and matched only in a title that holds the tag as well.
        const tagged = (pattern: RegExp): RegExp =>
            new RegExp(`^(?=[\\s\\S]*${tag.source})[\\s\\S]*?(?:${pattern.source})`);
        const kept = [grepInvert ?? []].flat().filter((pattern) => pattern.source !== tag.source);
        return {
            ...project,
            name: `${name}-quarantine`,
            grep: [grep ?? /./].flat().map(tagged),
            ...(kept.length > 0 && { grepInvert: kept }),
        };
    });
    return [...projects, ...quarantined];
};

export default defineConfig({
    testDir: 'packages',
    testMatch: '*/e2e/*.spec.{ts,tsx}',
    fullyParallel: true,
    forbidOnly: Boolean(process.env['CI']),
    // Left alone, a run takes half the machine's cores, and heavy browser runs have brought a
    // developer's machine down. A `--workers` flag still wins, and CI keeps Playwright's default.
    ...(process.env['CI'] ? {} : { workers: 2 }),
    retries: process.env['CI'] ? 1 : 0,
    // A test that passes only on its retry fails the run, so a flake is named rather than hidden.
    failOnFlakyTests: Boolean(process.env['CI']),
    // In CI, an annotation on each failure too, and the report kept from a failed run.
    reporter: process.env['CI'] ? [['list'], ['github'], ['html', { open: 'never' }]] : 'list',
    use: { trace: 'retain-on-failure', baseURL: ORIGIN },
    webServer: {
        command: `npm run site && npm exec --workspace @jasonsdevspace/design-kit-site --no -- vite preview --port ${String(PORT)} --strictPort`,
        // The site's policy names the origin its scripts come from, here the preview's.
        env: { SITE_ORIGIN: ORIGIN },
        url: `${ORIGIN}/`,
        // Built fresh for every run, so a preview left running never serves an older build.
        reuseExistingServer: false,
        timeout: 120_000,
    },
    projects: withQuarantine([
        {
            name: 'chromium',
            // A test tagged `@no-chromium` measures what only a Mac's system font shows, figures of
            // different widths, which CI's Linux Chromium draws alike.
            grepInvert: [/@no-chromium/, quarantine('chromium')],
            use: { ...devices['Desktop Chrome'] },
        },
        // The pieces Safari draws its own way, in its engine too.
        {
            name: 'webkit',
            testMatch: [
                // A press on an off choice, by each engine's own order of a click, Space and an
                // arrow key.
                'design-kit/e2e/choice-off.spec.tsx',
                // The shipped sheets beside their source, whose opened selectors each engine matches
                // its own way.
                'design-kit/e2e/shipped.spec.ts',
                // The still clock the specs share, which each engine's page runs.
                'design-kit/e2e/clock.spec.ts',
                // The pages a test opens under a thumb, in a context with a phone's settings.
                'design-kit/e2e/thumb.spec.ts',
                // A bar that stays put and a height that follows the browser's own bars, and a
                // title's words measured in the Mac's system font.
                'design-kit/e2e/app.spec.ts',
                // A bar stuck to the bottom of the screen, clear of the home indicator, and its
                // labels measured in the Mac's system font.
                'design-kit/e2e/tabbar.spec.ts',
                // A header stuck to the top of the screen, and where each engine scrolls focus and
                // a jump in the page under it.
                'design-kit/e2e/site-header-pinned.spec.ts',
                // A header's pages behind their button, whose list is placed by each engine's anchor
                // positioning, and closes by its own light dismiss.
                'design-kit/e2e/site-header-fold.spec.tsx',
                // Where focus is after a press by pointer, which Safari leaves off the button.
                'design-kit/e2e/toast.spec.tsx',
                // The native dialog, its scrim and its sheet at the bottom edge.
                'design-kit/e2e/dialog.spec.ts',
                // Where a dialog React draws opens, by each engine's own first focus.
                'design-kit/e2e/dialog-react.spec.tsx',
                // A copied dialog's opener, which a press in Safari gives no focus to go back to.
                'design-kit/e2e/attached-examples.spec.tsx',
                // A dialog's Close closing it with no script, in the native dialog, its ring on
                // focus, and its place measured in the Mac's system font.
                'design-kit/e2e/close.spec.ts',
                // A number field's inner room, and a press by pointer that gives no focus.
                'design-kit/e2e/stepper.spec.tsx',
                // A slider's parts, which each engine draws its own way, its events as a drag lets
                // go and its words kept to a value the engine puts back.
                'design-kit/e2e/slider.spec.tsx',
                // Where focus goes as a stepper is taken down, which is each engine's own.
                'design-kit/e2e/stepper-takedown.spec.tsx',
                // A stepper attached again from a focusout handler, an event each engine fires.
                'design-kit/e2e/stepper-say.spec.tsx',
                // A press the page puts back, and React writing a controlled value back, in each
                // engine's number field.
                'design-kit/e2e/stepper-refuse.spec.tsx',
                // A press refused by dk-step, read from a copy of each engine's number field.
                'design-kit/e2e/stepper-veto.spec.tsx',
                // A stepper's height beside a field's, by each engine's number field.
                'design-kit/e2e/stepper-height.spec.tsx',
                // What a table's frame scrolls to as the keyboard reaches a link or a ring in its
                // outer cells, by Safari's own focus scroll, its pinned column, its shade where a
                // browser ties an animation to a scroll, and a narrow table's fit in the Mac's
                // system font.
                'design-kit/e2e/table.spec.ts',
                // Every rule that hides a box, in each engine's layout of every way of writing.
                'design-kit/e2e/hidden.spec.ts',
                // A link hidden until focused, reached by the keyboard and shown in place.
                'design-kit/e2e/hidden-until-focus.spec.ts',
                // A dialog, closed or open, and a link hidden until focused, which each engine
                // draws or reaches its own way, and a piece hidden until found, which not every
                // engine draws, among the steps a piece out of sight passes over.
                'design-kit/e2e/out-of-sight.spec.ts',
                // How a phone's rows, each kind in a spec of its own, are pressed and reached by
                // the keyboard, the rings that shows, and words measured in the Mac's system font.
                'design-kit/e2e/rows.spec.ts',
                'design-kit/e2e/rows-actions.spec.ts',
                'design-kit/e2e/rows-covered.spec.ts',
                'design-kit/e2e/rows-figures.spec.ts',
                'design-kit/e2e/rows-marks.spec.ts',
                'design-kit/e2e/rows-off.spec.ts',
                'design-kit/e2e/rows-options.spec.ts',
                'design-kit/e2e/rows-pictures.spec.ts',
                'design-kit/e2e/rows-tiles.spec.ts',
                // Where focus goes after a real press, built around Safari's way.
                'design-kit/e2e/panel.spec.ts',
                // A dark part and what opens from it, by each engine's own reading of a scheme.
                'design-kit/e2e/dark-part.spec.tsx',
                // A remote screen's picture, which Safari draws at 300 by 150 before a video's
                // first frame where its width is automatic, its ring and room in each engine, and
                // its strip's button, which Safari's press takes focus off the screen for.
                'design-kit/e2e/remote-screen.spec.ts',
                // A panel under its button: the press that gives Safari's button and boxes focus.
                'design-kit/e2e/popover.spec.tsx',
                // A toolbar's sheet and the panels nested in it, where Safari leaves focus in a
                // nested popover that closes and gives a pressed button none.
                'design-kit/e2e/toolbar.spec.ts',
                // The clipboard, which Safari lets a press write to and refuses a read from.
                'design-kit/e2e/attach.spec.tsx',
                // How a pressing thumb and a pointer change the pieces, the focus rings Safari
                // draws, words measured in the Mac's system font, and a current button drawn as a
                // place. The theme switch collapsed in a strip runs in WebKit under attach.
                'design-kit/e2e/pieces.spec.ts',
                // A grid's columns, which rest on each engine's sums of a share and clamps.
                'design-kit/e2e/buttongrid-columns.spec.ts',
                // Where Tab goes after a press on a cell, by each engine's own order of Tab.
                'design-kit/e2e/roving.spec.tsx',
                // Two actions sharing a phone's row, by each engine's widths of the words.
                'design-kit/e2e/dock.spec.ts',
                // Focus moved to a heading as a load starts again, by each engine's own focus, and
                // its words measured in the Mac's system font.
                'design-kit/e2e/try-again.spec.tsx',
                // A control kept in view as a live callout's words go in above it, by each engine's
                // focus scroll, and what Tab reaches while they wait.
                'design-kit/e2e/callout-room.spec.tsx',
                // Words measured in the Mac's system font.
                'design-kit/e2e/stack.spec.ts',
                // A breadcrumb's trail wrapped in each engine's layout.
                'design-kit/e2e/breadcrumb.spec.ts',
                // A long first word broken at a phone's width, by each engine's line breaks.
                'design-kit/e2e/split.spec.ts',
                // A field as wide as its longest word where a frame sizes it by its content, a long
                // code broken and a squeeze given way to, by words measured in the Mac's system
                // font and each engine's rounding of a least width, a select's own width, and a
                // label's list in each engine's tree.
                'design-kit/e2e/field-width.spec.tsx',
                // A long word broken inside a choice, a callout and a label at a phone's width in the
                // Mac's system font, a short word kept whole where content sizes it, by each
                // engine's rounding of its least width, and a choice's box passing under a table's
                // pinned column.
                'design-kit/e2e/long-word.spec.tsx',
                // Focus back on the search field as the list comes back, words measured in the
                // Mac's system font, and a long word broken at a phone's width while words that fit
                // keep their size where a holder sizes the empty state by its content, by each
                // engine's line breaks and cyclic percentages.
                'design-kit/e2e/empty.spec.tsx',
                // A heading broken between words only, by each engine's line breaks.
                'design-kit/e2e/hero.spec.ts',
                // A picture beside its facts or over them, by each engine's wrapping of a flex row,
                // and a video's controls reached by the keyboard, which each engine draws its own
                // way.
                'design-kit/e2e/subject.spec.ts',
                // A content page's room at its end, matched with a band's, in each engine's
                // layout.
                'design-kit/e2e/bands.spec.ts',
                // A field's named measure, held to its width in each engine's layout.
                'design-kit/e2e/field-measure.spec.tsx',
                // A page that ends in a footer, its column and its footer's place, in each engine's
                // layout.
                'design-kit/e2e/footer-page.spec.ts',
                // The native bar, which each engine draws its own way.
                'design-kit/e2e/progress.spec.tsx',
                // A box's name and description in each engine's tree, a tap on its words, and the
                // order of keyboard stops before it.
                'design-kit/e2e/consent.spec.tsx',
                // A lone box's name and description in each engine's tree, a refused submit that
                // focuses it, and its label's target and reflow in each engine's layout.
                'design-kit/e2e/checkbox.spec.tsx',
                // Focus on the first field in error after a submit by Enter.
                'design-kit/e2e/checked.spec.tsx',
                // Focus on a summary's heading and on the field a line leads to, by each engine's
                // focus and scroll, a link Safari gives no focus among them.
                'design-kit/e2e/error-summary.spec.tsx',
                // Focus handed back inside a shadow root, from where Safari leaves it.
                'design-kit/e2e/shadow.spec.ts',
                // A signal's abort and what follows it, the dialog's close event among them.
                'design-kit/e2e/teardown.spec.tsx',
                // Where focus falls as a control leaves, which is each engine's own.
                'design-kit/e2e/focus.spec.tsx',
                // Focus moved from a control a later change takes away, which only Chromium tells of
                // by an event, and a click Safari leaves without focus.
                'design-kit/e2e/kept-focus.spec.tsx',
                // A press heard through the presses' own entry, which each engine sends its own way.
                'design-kit/e2e/arrival-presses.spec.tsx',
                // What a piece leaves running once taken down, counted in every engine.
                'design-kit/e2e/leaks.spec.tsx',
                // The hooks under StrictMode, whose second run meets each engine's focus and
                // events.
                'design-kit/e2e/strict.spec.tsx',
                // A busy button ignoring a press by pointer, Enter, Space or a form, which each
                // engine sends its own way, its wait said once, its dots in forced colors, which
                // each engine emulates its own way, and kept clear of words measured in the Mac's
                // system font.
                'design-kit/e2e/busy.spec.tsx',
                // Where focus is after a refusal and a reset, which Safari sets its own way.
                'design-kit/e2e/form.spec.tsx',
                // A row of fields holding each engine's stepper and labels inside the length it
                // wraps by, and a placeholder, which each engine draws in a color of its own.
                'design-kit/e2e/fields.spec.tsx',
                // A date or a time field, which Safari never counts as focused by the keyboard.
                'design-kit/e2e/dated.spec.ts',
                // A file field's ring and chooser, since Safari leaves focus off a control a click
                // lands on and hands a file input its own keys.
                'design-kit/e2e/file.spec.ts',
                // A read-only value sized to its words, by each engine's field-sizing and line box.
                'design-kit/e2e/readonly.spec.tsx',
                // Focus read through frames, by each engine's record of focus in a frame.
                'design-kit/e2e/seen.spec.ts',
                // A press on a frame's scrollbar, which takes no focus in Safari either.
                'design-kit/e2e/frame-scrollbar.spec.ts',
                // Every place focus can be against every piece that reads it, in each engine.
                'design-kit/e2e/focus-grid.spec.tsx',
                // A look's text, leading and fields, by each engine's inheritance of a font into
                // its form controls.
                'design-kit/e2e/look.spec.ts',
                // A waiting line in the first HTML, shown and joining each engine's tree at its
                // wait, and gone with script off.
                'design-kit/e2e/waiting.spec.tsx',
                // A busy part's loading line, its wait and its width, by each engine's animation
                // delay and layout.
                'design-kit/e2e/loading.spec.tsx',
                // A kept room's stand-ins, by each engine's hold of a `position` from a keyframe
                // through its delay by backwards fill, its static position of an absolutely
                // positioned grid child, its cyclic percentages and a popover's sizing, and its
                // `sideways-rl`.
                'design-kit/e2e/room.spec.tsx',
                // The kit's sheets and tokens inside a shadow root, by each engine's matching of
                // the host from a shadow tree's sheet.
                'design-kit/e2e/widget.spec.ts',
                // Words a status line takes where each engine leaves it out of the tree, by its
                // inert, its modal dialog and what it draws.
                'design-kit/e2e/hear.spec.ts',
                // A status line inside an open side panel and on the page behind it, each heard
                // where it is written, where each engine makes the page behind the panel inert.
                'design-kit/e2e/status-heard.spec.tsx',
                // The site's install command held whole in its block, by each engine's widths of
                // its monospace words.
                'site/e2e/install.spec.ts',
                // The site's tests tagged `@webkit`, the room a contrast grid keeps for its widest
                // pinned ground, measured by each engine's widths of the words.
                'site/e2e/tokens.spec.ts',
            ],
            // Every kit spec listed, the site's install spec whole, and of the tokens page's spec
            // only the tests tagged for this engine.
            grep: [/ design-kit\/e2e\//, / site\/e2e\/install\.spec\.ts /, /@webkit\b/],
            grepInvert: [/@no-webkit/, quarantine('webkit')],
            use: { ...devices['Desktop Safari'] },
        },
        // The pieces Firefox draws its own way, in its engine too.
        {
            name: 'firefox',
            testMatch: [
                // A press on an off choice, by each engine's own order of a click, Space and an
                // arrow key.
                'design-kit/e2e/choice-off.spec.tsx',
                // The shipped sheets beside their source, whose opened selectors each engine matches
                // its own way.
                'design-kit/e2e/shipped.spec.ts',
                // The still clock the specs share, which each engine's page runs.
                'design-kit/e2e/clock.spec.ts',
                // The words a browser keeps from a form sent, which Firefox lists over the page.
                'design-kit/e2e/history.spec.ts',
                // Where each engine scrolls focus and a jump in the page under a pinned header.
                'design-kit/e2e/site-header-pinned.spec.ts',
                // A header's pages behind their button, whose list is placed by each engine's anchor
                // positioning, and closes by its own light dismiss.
                'design-kit/e2e/site-header-fold.spec.tsx',
                // A busy button ignoring a press by pointer, Enter, Space or a form, which each
                // engine sends its own way, its wait said once, and its dots in forced colors,
                // which each engine emulates its own way.
                'design-kit/e2e/busy.spec.tsx',
                // A number field keeps its spin buttons unless `appearance: textfield` takes them.
                'design-kit/e2e/stepper.spec.tsx',
                // A slider's parts, which each engine draws its own way, its events as a drag lets
                // go and its words kept to a value the engine puts back.
                'design-kit/e2e/slider.spec.tsx',
                // Where focus goes as a stepper is taken down, which is each engine's own.
                'design-kit/e2e/stepper-takedown.spec.tsx',
                // A stepper attached again from a focusout handler, an event each engine fires.
                'design-kit/e2e/stepper-say.spec.tsx',
                // A press the page puts back, and React writing a controlled value back, in each
                // engine's number field.
                'design-kit/e2e/stepper-refuse.spec.tsx',
                // A press refused by dk-step, read from a copy of each engine's number field.
                'design-kit/e2e/stepper-veto.spec.tsx',
                // A stepper's height beside a field's, by each engine's number field.
                'design-kit/e2e/stepper-height.spec.tsx',
                // Lengths Firefox rounds to a sixty-fourth of a pixel, and a toggle tapped under a
                // coarse pointer, in a Firefox launched with one.
                'design-kit/e2e/controls.spec.tsx',
                // Lengths Firefox rounds to a sixty-fourth of a pixel, and a pill, a tab and a
                // brand pressed under a coarse pointer, in a Firefox launched with one.
                'design-kit/e2e/pieces.spec.ts',
                // The pages a test opens under a thumb, in a Firefox of their own and its contexts.
                'design-kit/e2e/thumb.spec.ts',
                // A frame's shade, drawn only where a browser ties an animation to a scroll, which
                // Firefox runs a frame late, what the frame scrolls to as the keyboard reaches a
                // link, and a narrow table's fit.
                'design-kit/e2e/table.spec.ts',
                // What ends a table's row at a large text size, in a Firefox launched with one, by
                // each engine's sums of what crosses two of a grid's tracks.
                'design-kit/e2e/rows-table.spec.ts',
                // Every rule that hides a box, in each engine's layout of every way of writing.
                'design-kit/e2e/hidden.spec.ts',
                // A link hidden until focused, reached by the keyboard and shown in place.
                'design-kit/e2e/hidden-until-focus.spec.ts',
                // A dialog, closed or open, and a link hidden until focused, which each engine
                // draws or reaches its own way, and a piece hidden until found, which not every
                // engine draws, among the steps a piece out of sight passes over.
                'design-kit/e2e/out-of-sight.spec.ts',
                // A grid's columns, which rest on each engine's sums of a share and clamps.
                'design-kit/e2e/buttongrid-columns.spec.ts',
                // The native bar, which each engine draws its own way.
                'design-kit/e2e/progress.spec.tsx',
                // A box's name and description in each engine's tree, a tap on its words, and the
                // order of keyboard stops before it.
                'design-kit/e2e/consent.spec.tsx',
                // A lone box's name and description in each engine's tree, a refused submit that
                // focuses it, and its label's target and reflow in each engine's layout.
                'design-kit/e2e/checkbox.spec.tsx',
                // Focus on the first field in error after a submit by Enter.
                'design-kit/e2e/checked.spec.tsx',
                // Focus on a summary's heading and on the field a line leads to, by each engine's
                // focus and scroll, a link Safari gives no focus among them.
                'design-kit/e2e/error-summary.spec.tsx',
                // Focus handed back inside a shadow root.
                'design-kit/e2e/shadow.spec.ts',
                // A signal's abort and what follows it, the dialog's close event among them.
                'design-kit/e2e/teardown.spec.tsx',
                // Where focus falls as a control leaves, which is each engine's own.
                'design-kit/e2e/focus.spec.tsx',
                // Focus moved from a control a later change takes away, which only Chromium tells of
                // by an event.
                'design-kit/e2e/kept-focus.spec.tsx',
                // A press heard through the presses' own entry, which each engine sends its own way.
                'design-kit/e2e/arrival-presses.spec.tsx',
                // What a piece leaves running once taken down, counted in every engine.
                'design-kit/e2e/leaks.spec.tsx',
                // Focus handed back by where it came from, and by a key past a frame of another
                // origin.
                'design-kit/e2e/toast.spec.tsx',
                // The hooks under StrictMode, whose second run meets each engine's focus and
                // events.
                'design-kit/e2e/strict.spec.tsx',
                // Focus handed back to the dialog's opener, an SVG link too, by each engine's
                // focus.
                'design-kit/e2e/dialog.spec.ts',
                // Where a dialog React draws opens, by each engine's own first focus.
                'design-kit/e2e/dialog-react.spec.tsx',
                // Focus handed back as the panel closes, to an SVG link too, by each engine's
                // focus.
                'design-kit/e2e/panel.spec.ts',
                // A dark part and what opens from it, by each engine's own reading of a scheme.
                'design-kit/e2e/dark-part.spec.tsx',
                // A remote screen's room and picture, its ring, which Firefox draws at its own
                // width and offset, and its edge in forced colors.
                'design-kit/e2e/remote-screen.spec.ts',
                // A panel under its button, closed as focus leaves it, for a frame too, which Firefox
                // names a task late.
                'design-kit/e2e/popover.spec.tsx',
                // A toolbar's sheet and the panels nested in it, where Firefox drops focus on the
                // page as a nested popover closes, and its height in a flex column.
                'design-kit/e2e/toolbar.spec.ts',
                // Where focus is after a refusal, and a field's error drawn again while it stands.
                'design-kit/e2e/form.spec.tsx',
                // A row of fields holding each engine's stepper and labels inside the length it
                // wraps by, and a placeholder, which each engine draws in a color of its own.
                'design-kit/e2e/fields.spec.tsx',
                // A short word kept whole where a frame sizes a field by its content, by each
                // engine's rounding of its least width, a select's own width, no word broken at any
                // root size, and a label's list in each engine's tree.
                'design-kit/e2e/field-width.spec.tsx',
                // A short word kept whole in a choice, a callout and a label where content sizes it,
                // by each engine's rounding of its least width, a long word broken inside a label,
                // and a choice's box passing under a table's pinned column.
                'design-kit/e2e/long-word.spec.tsx',
                // A control kept in view as a live callout's words go in above it, by each engine's
                // focus scroll, and what Tab reaches while they wait.
                'design-kit/e2e/callout-room.spec.tsx',
                // A date or a time field's ring, drawn once where the field is focused two ways.
                'design-kit/e2e/dated.spec.ts',
                // A file field's ring and chooser, by the keys and clicks Firefox hands a file input.
                'design-kit/e2e/file.spec.ts',
                // What the keyboard reaches kept clear of the bar at a root size the page sets.
                'design-kit/e2e/tabbar.spec.ts',
                // A read-only value sized to its words, by each engine's field-sizing and line box.
                'design-kit/e2e/readonly.spec.tsx',
                // Focus read through frames, by each engine's record of focus in a frame.
                'design-kit/e2e/seen.spec.ts',
                // Every place focus can be against every piece that reads it, in each engine.
                'design-kit/e2e/focus-grid.spec.tsx',
                // A look's text, leading and fields, by each engine's inheritance of a font into
                // its form controls.
                'design-kit/e2e/look.spec.ts',
                // A content page's room at its end, matched with a band's, in each engine's
                // layout.
                'design-kit/e2e/bands.spec.ts',
                // A field's named measure, held to its width in each engine's layout.
                'design-kit/e2e/field-measure.spec.tsx',
                // A picture for one theme, by the theme, the scheme and paper, and when each
                // engine fetches a lazy one.
                'design-kit/e2e/hidden.spec.ts',
                // A page that ends in a footer, its column and its footer's place, in each engine's
                // layout.
                'design-kit/e2e/footer-page.spec.ts',
                // A waiting line in the first HTML, shown and joining each engine's tree at its
                // wait, and gone with script off.
                'design-kit/e2e/waiting.spec.tsx',
                // A busy part's loading line, its wait and its width, by each engine's animation
                // delay and layout.
                'design-kit/e2e/loading.spec.tsx',
                // A kept room's stand-ins, by each engine's hold of a `position` from a keyframe
                // through its delay by backwards fill, its static position of an absolutely
                // positioned grid child, its cyclic percentages and a popover's sizing, and its
                // `sideways-rl`.
                'design-kit/e2e/room.spec.tsx',
                // The kit's sheets and tokens inside a shadow root, by each engine's matching of
                // the host from a shadow tree's sheet.
                'design-kit/e2e/widget.spec.ts',
                // Words a status line takes where each engine leaves it out of the tree, by its
                // inert, its modal dialog and what it draws.
                'design-kit/e2e/hear.spec.ts',
                // A status line inside an open side panel and on the page behind it, each heard
                // where it is written, where each engine makes the page behind the panel inert.
                'design-kit/e2e/status-heard.spec.tsx',
                // An off row's pointer, ring and weight, and its gray in forced colors, by each
                // engine's own cursor for a link with no address and its system colors.
                'design-kit/e2e/rows-off.spec.ts',
            ],
            grepInvert: [/@no-firefox/, quarantine('firefox')],
            use: {
                ...devices['Desktop Firefox'],
                launchOptions: {
                    // Firefox keeps the words a form sent for every context of the browser, and a
                    // press made as it lists them under a field typed again never reaches the page.
                    firefoxUserPrefs: { 'browser.formfill.enable': false },
                },
            },
        },
    ]),
});
