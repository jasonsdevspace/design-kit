# A part that keeps focus, walked by hand

The walks of [A part that keeps focus](../ACCESSIBILITY.md#a-part-that-keeps-focus), kept as
[Keeping a walk](../ACCESSIBILITY.md#keeping-a-walk) says, oldest first.

The walks of December 13, 2026, were made on the live ShelfLens store before the steps took their
present form, with the answer held 3 seconds by a delay pasted into the store's service worker and a
category link where the kit's page has a filter button. Each is kept under the walk it answers, with
its verdicts read against that walk's assertions.

## The late move heard where the visitor waits

### 2026-12-13, VoiceOver in Safari on macOS

- **Page.** The live ShelfLens store, wider than 768 pixels, Outerwear pressed on the Clothing page,
  the store's commit not recorded
- **Kit.** 0.9.13
- **Commit.** `ecfa88d8`, the tag of 0.9.13
- **Device.** A Mac, its model not recorded
- **System.** macOS 26.6.2
- **Reader.** VoiceOver, as macOS 26.6.2 ships it
- **Browser.** Safari 27.0
- **Settings.** "Keyboard focus follows VoiceOver cursor" not recorded for this walk, verbosity and
  text size not recorded
- **Precondition seen.** The old category links stayed about 3 seconds after the press, so the
  answer was late. DOM focus on Outerwear not recorded, with no focus log kept.
- **Logged.** `Outerwear, N products, heading level 1` said as focus landed, with the count not
  recorded, written as `N` as the script wrote it. The status line was heard after the move, its
  words not recorded.
- **Verdicts.** MUST the pressed link's line is the last focus line before the heading's:
  untestable, no focus log was kept. MUST the reader says the heading as focus lands: pass. SHOULD
  the status is said once, after the heading: not recorded, heard after the move but how often not
  kept.
- **Side effects.** The next VO-Right went on from the heading. In a separate try, the next Tab
  after the move went into the results toolbar.
- **Against the last block.** `First block`

### 2026-12-13, VoiceOver in Safari on iOS

- **Page.** The live ShelfLens store, upright, in the Filters drawer, Outerwear pressed on the
  Clothing page, the store's commit not recorded
- **Kit.** 0.9.13
- **Commit.** `ecfa88d8`, the tag of 0.9.13
- **Device.** An iPhone, its model not recorded
- **System.** iOS, its version not recorded
- **Reader.** VoiceOver, its version not recorded
- **Browser.** Safari, its version not recorded
- **Settings.** Not recorded
- **Precondition seen.** The old category links stayed about 3 seconds after the double tap, so the
  answer was late. DOM focus on Outerwear not recorded, with no focus log kept.
- **Logged.** `Filters` said as focus landed, and the drawer stayed open. Whether a status was heard
  was not recorded.
- **Verdicts.** MUST the pressed link's line is the last focus line before the target's: untestable,
  no focus log was kept. MUST the reader says the target as focus lands: untestable for the late
  move, since the drawer opens with focus on its title, `Filters`, which is also the kit's target
  there, so the walk could not tell a move from none. SHOULD the status is said once: not recorded.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

### 2026-12-13, TalkBack in Chrome on Android

- **Page.** The live ShelfLens store, upright, in the Filters drawer, Outerwear pressed on the
  Clothing page, the store's commit not recorded
- **Kit.** 0.9.13
- **Commit.** `ecfa88d8`, the tag of 0.9.13
- **Device.** A Pixel, its model not recorded
- **System.** Android, its version not recorded
- **Reader.** TalkBack, its version not recorded
- **Browser.** Chrome, its version not recorded
- **Settings.** Not recorded
- **Precondition seen.** The old category links stayed about 3 seconds after the double tap, so the
  answer was late. DOM focus on Outerwear not recorded, with no focus log kept.
- **Logged.** `Filters` said as focus landed, and the drawer stayed open. Whether a status was heard
  was not recorded.
- **Verdicts.** MUST the pressed link's line is the last focus line before the target's: untestable,
  no focus log was kept. MUST the reader says the target as focus lands: untestable for the late
  move, since the drawer opens with focus on its title, `Filters`, which is also the kit's target
  there, so the walk could not tell a move from none. SHOULD the status is said once: not recorded.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

### 2026-12-15, VoiceOver in Safari on macOS, focus following

- **Page.** The page under the steps, served on the local network by `vite --host`
- **Kit.** A pack of `e2bd53b8`, reading 0.9.14, holding 0.9.15's code
- **Commit.** `e2bd53b8`, on main
- **Device.** A Mac, Mac14,5
- **System.** macOS 26.6.2
- **Reader.** VoiceOver, as macOS 26.6.2 ships it
- **Browser.** Safari 27.0
- **Settings.** "Keyboard focus follows VoiceOver cursor" on, verbosity and text size not recorded
- **Precondition seen.** The focus logger ran in Safari's Web Inspector. Its `button "Blue"` line
  was logged as the reader reached Blue, before the press, which the steps count as the press's
  line.
- **Logged.** The focus log read `10:32:27.089 button "Blue"`,
  `10:32:39.070 h2#results-heading "Results, 14 found"` and `10:32:39.150 log "14 results."`.
  `Results, 14 found` was said as focus landed, and `14 results.` once, after the heading.
- **Verdicts.** MUST `button "Blue"` is the last focus line before the heading's: pass. MUST the
  reader says `Results, 14 found` as focus lands: pass. SHOULD the reader says `14 results.` once,
  after the heading: pass.
- **Side effects.** Not recorded
- **Against the last block.** `Changed` from the block of December 13: the kit's page in place of
  the ShelfLens store, a pack of 0.9.15's code in place of 0.9.13, the setting on where it was not
  recorded, and a focus log kept. The press's MUST went from untestable to pass and the SHOULD from
  not recorded to pass, and the reader still said the target as focus landed.

### 2026-12-15, VoiceOver in Safari on iOS

- **Page.** The page under the steps, served on the local network by `vite --host`
- **Kit.** A pack of `e2bd53b8`, reading 0.9.14, holding 0.9.15's code
- **Commit.** `e2bd53b8`, on main
- **Device.** An iPhone, its model not recorded
- **System.** iOS, its version not recorded
- **Reader.** VoiceOver, its version not recorded
- **Browser.** Safari 27.2
- **Settings.** Not recorded
- **Precondition seen.** Not recorded
- **Logged.** The focus log and the reader's words as the steps expect them, their lines not
  recorded.
- **Verdicts.** MUST `button "Blue"` is the last focus line before the heading's: pass. MUST the
  reader says `Results, 14 found` as focus lands: pass. SHOULD the reader says `14 results.` once,
  after the heading: pass.
- **Side effects.** Not recorded
- **Against the last block.** `Changed` from the block of December 13: the kit's page in place of
  the ShelfLens store's drawer, a pack of 0.9.15's code in place of 0.9.13, Safari's version
  recorded and a focus log kept. The target is the results heading, where the drawer's title was
  both where focus starts and the target, so the MUST for the reader's words went from untestable to
  pass. The press's MUST went from untestable to pass and the SHOULD from not recorded to pass.

### 2026-12-15, TalkBack in Chrome on Android

- **Page.** The page under the steps, served on the local network by `vite --host`
- **Kit.** A pack of `e2bd53b8`, reading 0.9.14, holding 0.9.15's code
- **Commit.** `e2bd53b8`, on main
- **Device.** A Pixel 10 Pro
- **System.** Android 17
- **Reader.** TalkBack, its version not recorded
- **Browser.** Chrome 159.0.8154.58
- **Settings.** Not recorded
- **Precondition seen.** Not recorded
- **Logged.** The focus log and the reader's words as the steps expect them, their lines not
  recorded.
- **Verdicts.** MUST `button "Blue"` is the last focus line before the heading's: pass. MUST the
  reader says `Results, 14 found` as focus lands: pass. SHOULD the reader says `14 results.` once,
  after the heading: pass.
- **Side effects.** Not recorded
- **Against the last block.** `Changed` from the block of December 13: the kit's page in place of
  the ShelfLens store's drawer, a pack of 0.9.15's code in place of 0.9.13, the Pixel's model,
  Android's and Chrome's versions recorded and a focus log kept. The target is the results heading,
  where the drawer's title was both where focus starts and the target, so the MUST for the reader's
  words went from untestable to pass. The press's MUST went from untestable to pass and the SHOULD
  from not recorded to pass.

## The reader not pulled back where the visitor read on

### 2026-12-13, VoiceOver in Safari on macOS, focus not following

- **Page.** The live ShelfLens store, wider than 768 pixels, Outerwear pressed on the Clothing page,
  the store's commit not recorded
- **Kit.** 0.9.13
- **Commit.** `ecfa88d8`, the tag of 0.9.13
- **Device.** A Mac, its model not recorded
- **System.** macOS 26.6.2
- **Reader.** VoiceOver, as macOS 26.6.2 ships it
- **Browser.** Safari 27.0
- **Settings.** "Keyboard focus follows VoiceOver cursor" off, verbosity and text size not recorded
- **Precondition seen.** The old category links stayed about 3 seconds after the press. Whether the
  reader moved on before the status was heard was not recorded.
- **Logged.** Not recorded
- **Verdicts.** MUST the pressed link's line is there: untestable, no focus log was kept. MUST the
  reader says the next item as it moves on: not recorded. MUST the reader says the item after it on
  the next move: untestable, whether the reader moved on before the answer landed was not recorded,
  though as kept the reader ended where it was moved and was not pulled back.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

### 2026-12-13, VoiceOver in Safari on iOS

- **Page.** The live ShelfLens store, upright, in the Filters drawer, Outerwear pressed on the
  Clothing page, the store's commit not recorded
- **Kit.** 0.9.13
- **Commit.** `ecfa88d8`, the tag of 0.9.13
- **Device.** An iPhone, its model not recorded
- **System.** iOS, its version not recorded
- **Reader.** VoiceOver, its version not recorded
- **Browser.** Safari, its version not recorded
- **Settings.** Not recorded
- **Precondition seen.** The old category links stayed about 3 seconds after the double tap. Whether
  the reader moved on before the status was heard was not recorded.
- **Logged.** Not recorded
- **Verdicts.** MUST the pressed link's line is there: untestable, no focus log was kept. MUST the
  reader says the next item as it moves on: not recorded. MUST the reader says the item after it on
  the next move: untestable for the late move, since the reader stayed where it was swiped to, which
  holds whether or not the kit moved focus.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

### 2026-12-13, TalkBack in Chrome on Android

- **Page.** The live ShelfLens store, upright, in the Filters drawer, Outerwear pressed on the
  Clothing page, the store's commit not recorded
- **Kit.** 0.9.13
- **Commit.** `ecfa88d8`, the tag of 0.9.13
- **Device.** A Pixel, its model not recorded
- **System.** Android, its version not recorded
- **Reader.** TalkBack, its version not recorded
- **Browser.** Chrome, its version not recorded
- **Settings.** Not recorded
- **Precondition seen.** The old category links stayed about 3 seconds after the double tap. Whether
  the reader moved on before the status was heard was not recorded.
- **Logged.** Not recorded
- **Verdicts.** MUST the pressed link's line is there: untestable, no focus log was kept. MUST the
  reader says the next item as it moves on: not recorded. MUST the reader says the item after it on
  the next move: untestable for the late move, since the reader stayed where it was swiped to, which
  holds whether or not the kit moved focus.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

### 2026-12-15, VoiceOver in Safari on macOS, focus not following

- **Page.** The page under the steps, served on the local network by `vite --host`
- **Kit.** A pack of `e2bd53b8`, reading 0.9.14, holding 0.9.15's code
- **Commit.** `e2bd53b8`, on main
- **Device.** A Mac, Mac14,5
- **System.** macOS 26.6.2
- **Reader.** VoiceOver, as macOS 26.6.2 ships it
- **Browser.** Safari 27.0
- **Settings.** "Keyboard focus follows VoiceOver cursor" off, verbosity and text size not recorded
- **Precondition seen.** Whether `Ceramic, button` was heard before `14 results.` was not recorded.
- **Logged.** `Ceramic, button`, then `Under $20, button` in the reader's words. The focus log's
  lines not recorded.
- **Verdicts.** MUST `button "Blue"` is the last focus line: pass. MUST the reader says
  `Ceramic, button`: pass. MUST the reader says `Under $20, button`: pass.
- **Side effects.** Not recorded
- **Against the last block.** `Changed` from the block of December 13: the kit's page in place of
  the ShelfLens store and a pack of 0.9.15's code in place of 0.9.13. Every MUST went from
  untestable or not recorded to pass, and the reader was still not pulled back.

### 2026-12-15, VoiceOver in Safari on iOS

- **Page.** The page under the steps, served on the local network by `vite --host`
- **Kit.** A pack of `e2bd53b8`, reading 0.9.14, holding 0.9.15's code
- **Commit.** `e2bd53b8`, on main
- **Device.** An iPhone, its model not recorded
- **System.** iOS, its version not recorded
- **Reader.** VoiceOver, its version not recorded
- **Browser.** Safari 27.2
- **Settings.** Not recorded
- **Precondition seen.** Not recorded
- **Logged.** Not recorded
- **Verdicts.** MUST `button "Blue"` is the last focus line: not recorded. MUST the reader says
  `Ceramic, button`: pass. MUST the reader says `Under $20, button`: pass.
- **Side effects.** Not recorded
- **Against the last block.** `Changed` from the block of December 13: the kit's page in place of
  the ShelfLens store's drawer, a pack of 0.9.15's code in place of 0.9.13 and Safari's version
  recorded. The MUSTs for the reader's words went from not recorded and untestable to pass, and the
  press's MUST from untestable to not recorded.

### 2026-12-15, TalkBack in Chrome on Android

- **Page.** The page under the steps, served on the local network by `vite --host`
- **Kit.** A pack of `e2bd53b8`, reading 0.9.14, holding 0.9.15's code
- **Commit.** `e2bd53b8`, on main
- **Device.** A Pixel 10 Pro
- **System.** Android 17
- **Reader.** TalkBack, its version not recorded
- **Browser.** Chrome 159.0.8154.58
- **Settings.** Not recorded
- **Precondition seen.** Not recorded
- **Logged.** Not recorded
- **Verdicts.** MUST `button "Blue"` is the last focus line: not recorded. MUST the reader says
  `Ceramic, button`: pass. MUST the reader says `Under $20, button`: pass.
- **Side effects.** Not recorded
- **Against the last block.** `Changed` from the block of December 13: the kit's page in place of
  the ShelfLens store's drawer, a pack of 0.9.15's code in place of 0.9.13, and the Pixel's model,
  Android's and Chrome's versions recorded. The MUSTs for the reader's words went from not recorded
  and untestable to pass, and the press's MUST from untestable to not recorded.

## The kit leaves focus alone once it moved on

### 2026-12-13, VoiceOver in Safari on macOS, focus following

- **Page.** The live ShelfLens store, wider than 768 pixels, Outerwear pressed on the Clothing page,
  the store's commit not recorded
- **Kit.** 0.9.13
- **Commit.** `ecfa88d8`, the tag of 0.9.13
- **Device.** A Mac, its model not recorded
- **System.** macOS 26.6.2
- **Reader.** VoiceOver, as macOS 26.6.2 ships it
- **Browser.** Safari 27.0
- **Settings.** "Keyboard focus follows VoiceOver cursor" on, verbosity and text size not recorded
- **Precondition seen.** The old category links stayed about 3 seconds after the press. The next
  link's focus line before the status line not recorded, with no focus log kept.
- **Logged.** Not recorded
- **Verdicts.** MUST the pressed link's line is there: untestable, no focus log was kept. MUST no
  heading line follows the next link's: untestable, no focus log was kept.
- **Side effects.** The reader went on where it was moved and was not pulled back.
- **Against the last block.** `First block`

### 2026-12-15, VoiceOver in Safari on macOS, focus following

- **Page.** The page under the steps, served on the local network by `vite --host`
- **Kit.** A pack of `e2bd53b8`, reading 0.9.14, holding 0.9.15's code
- **Commit.** `e2bd53b8`, on main
- **Device.** A Mac, Mac14,5
- **System.** macOS 26.6.2
- **Reader.** VoiceOver, as macOS 26.6.2 ships it
- **Browser.** Safari 27.0
- **Settings.** "Keyboard focus follows VoiceOver cursor" on, verbosity and text size not recorded
- **Precondition seen.** The focus log's `button "Ceramic"` line came before its `log "14 results."`
  line.
- **Logged.** No `h2#results-heading` line after the `button "Ceramic"` line. The log's other lines
  and the reader's words not recorded.
- **Verdicts.** MUST `button "Blue"` is the last focus line: not recorded. MUST no
  `h2#results-heading` line follows the `button "Ceramic"` line: pass.
- **Side effects.** Not recorded
- **Against the last block.** `Changed` from the block of December 13: the kit's page in place of
  the ShelfLens store, a pack of 0.9.15's code in place of 0.9.13, and a focus log kept. The MUST
  that no heading line follows went from untestable to pass, and the press's MUST from untestable to
  not recorded.

## A filter taken away while the visitor is in another window

Firefox was not walked for 0.9.15, on the owner's call of December 15, 2026, and its browser tests
dispatch the blur's `focusout`.

### 2026-12-15, no reader, Chrome on macOS

- **Page.** Not recorded
- **Kit.** Not recorded
- **Commit.** Not recorded
- **Device.** A Mac, Mac14,5
- **System.** macOS 26.6.2
- **Reader.** None, walked with a keyboard
- **Browser.** Chrome 159.0.8154.59
- **Settings.** Not recorded
- **Precondition seen.** Not recorded
- **Logged.** With an answer pending, the heading read `Results, 14 found` with DOM focus on it as
  the window came back, and Shift-Tab went to Under $20. With none, focus stayed on Ceramic, and
  Enter landed it on the heading. The focus log's lines not recorded.
- **Verdicts.** MUST the heading reads `Results, 14 found` and DOM focus is on it: pass. MUST
  Shift-Tab goes to Under $20: pass. With no answer pending, MUST DOM focus is on Ceramic: pass.
  MUST the last focus line after Enter is an `h2#results-heading` line: pass.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

### 2026-12-15, no reader, Safari on macOS

- **Page.** Not recorded
- **Kit.** Not recorded
- **Commit.** Not recorded
- **Device.** A Mac, Mac14,5
- **System.** macOS 26.6.2
- **Reader.** None, walked with a keyboard
- **Browser.** Safari 27.0
- **Settings.** Not recorded
- **Precondition seen.** Not recorded
- **Logged.** With an answer pending, the heading read `Results, 14 found` with DOM focus on it as
  the window came back, and Shift-Tab went to Under $20. With none, focus stayed on Ceramic, and
  Enter landed it on the heading. The focus log's lines not recorded.
- **Verdicts.** MUST the heading reads `Results, 14 found` and DOM focus is on it: pass. MUST
  Shift-Tab goes to Under $20: pass. With no answer pending, MUST DOM focus is on Ceramic: pass.
  MUST the last focus line after Enter is an `h2#results-heading` line: pass.
- **Side effects.** Not recorded
- **Against the last block.** `First block`
