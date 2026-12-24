# A part that keeps focus, walked by hand

The walks of [A part that keeps focus](README.md#a-part-that-keeps-focus), kept as
[Keeping a walk](README.md#keeping-a-walk) says, oldest first.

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
- **Against the last block.** `First block`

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
- **Logged.** The focus log's lines and the reader's words not recorded. The walker found both as
  the steps give them.
- **Verdicts.** MUST `button "Blue"` is the last focus line before the heading's: pass. MUST the
  reader says `Results, 14 found` as focus lands: pass. SHOULD the reader says `14 results.` once,
  after the heading: pass.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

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
- **Logged.** The focus log's lines and the reader's words not recorded. The walker found both as
  the steps give them.
- **Verdicts.** MUST `button "Blue"` is the last focus line before the heading's: pass. MUST the
  reader says `Results, 14 found` as focus lands: pass. SHOULD the reader says `14 results.` once,
  after the heading: pass.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

### 2026-12-24, TalkBack in Chrome on Android

- **Page.** The page under the steps, how it was served not recorded
- **Kit.** 0.9.19
- **Commit.** `38592aaa`, the tag of 0.9.19
- **Device.** A Pixel 10 Pro
- **System.** Android, its version not recorded
- **Reader.** TalkBack, its version not recorded
- **Browser.** Chrome, its version not recorded
- **Settings.** Not recorded
- **Precondition seen.** Not recorded
- **Logged.** The walker confirmed hearing `Results, 14 found` as the filter went. The focus log's
  lines and the reader's other words not recorded.
- **Verdicts.** MUST `button "Blue"` is the last focus line before the heading's: not recorded. MUST
  the reader says `Results, 14 found` as focus lands: pass. SHOULD the reader says `14 results.`
  once, after the heading: not recorded.
- **Side effects.** Not recorded
- **Against the last block.** `Same` on the verdict both record, the reader saying
  `Results, 14 found`. The other two passed then and are not recorded here.

### 2026-12-24, VoiceOver on iPadOS

- **Page.** The page under the steps, how it was served not recorded
- **Kit.** 0.9.19
- **Commit.** `38592aaa`, the tag of 0.9.19
- **Device.** An iPad Pro, standing in for the iPhone the guide names
- **System.** iPadOS, its version not recorded
- **Reader.** VoiceOver, its version not recorded
- **Browser.** Not recorded
- **Settings.** Not recorded
- **Precondition seen.** Not recorded
- **Logged.** The walker confirmed hearing `Results, 14 found` as the filter went. The focus log's
  lines and the reader's other words not recorded.
- **Verdicts.** MUST `button "Blue"` is the last focus line before the heading's: not recorded. MUST
  the reader says `Results, 14 found` as focus lands: pass. SHOULD the reader says `14 results.`
  once, after the heading: not recorded.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

### 2026-12-24, NVDA in Chrome on Windows

- **Page.** The page under the steps, how it was served not recorded
- **Kit.** 0.9.19
- **Commit.** `38592aaa`, the tag of 0.9.19
- **Device.** A Windows machine, its model not recorded
- **System.** Windows, its version not recorded
- **Reader.** NVDA, its version not recorded
- **Browser.** Chrome, its version not recorded
- **Settings.** Not recorded
- **Precondition seen.** Not recorded
- **Logged.** The walker confirmed hearing `Results, 14 found` as the filter went. The focus log's
  lines and the reader's other words not recorded.
- **Verdicts.** MUST `button "Blue"` is the last focus line before the heading's: not recorded. MUST
  the reader says `Results, 14 found` as focus lands: pass. SHOULD the reader says `14 results.`
  once, after the heading: not recorded.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

### 2026-12-24, VoiceOver in Safari on macOS

- **Page.** The page under the steps, how it was served not recorded
- **Kit.** 0.9.19
- **Commit.** `38592aaa`, the tag of 0.9.19
- **Device.** A Mac laptop, its model not recorded
- **System.** macOS, its version not recorded
- **Reader.** VoiceOver, its version not recorded
- **Browser.** Safari, its version not recorded
- **Settings.** Not recorded
- **Precondition seen.** Not recorded
- **Logged.** The walker confirmed hearing `Results, 14 found` as the filter went. The focus log's
  lines and the reader's other words not recorded.
- **Verdicts.** MUST `button "Blue"` is the last focus line before the heading's: not recorded. MUST
  the reader says `Results, 14 found` as focus lands: pass. SHOULD the reader says `14 results.`
  once, after the heading: not recorded.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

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
- **Precondition seen.** `Ceramic, button` before `14 results.`, as the walker confirmed, the
  steps given having said to walk a try again where the status came first.
- **Logged.** `Ceramic, button`, then `Under $20, button` in the reader's words. The focus log's
  lines not recorded.
- **Verdicts.** MUST `button "Blue"` is the last focus line: not recorded. MUST the reader says
  `Ceramic, button`: pass. MUST the reader says `Under $20, button`: pass.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

### 2026-12-15, VoiceOver in Safari on iOS

- **Page.** The page under the steps, served on the local network by `vite --host`
- **Kit.** A pack of `e2bd53b8`, reading 0.9.14, holding 0.9.15's code
- **Commit.** `e2bd53b8`, on main
- **Device.** An iPhone, its model not recorded
- **System.** iOS, its version not recorded
- **Reader.** VoiceOver, its version not recorded
- **Browser.** Safari 27.2
- **Settings.** Not recorded
- **Precondition seen.** `Ceramic, button` before `14 results.`, as the walker confirmed, the
  steps given having said to walk a try again where the status came first.
- **Logged.** Not recorded
- **Verdicts.** MUST `button "Blue"` is the last focus line: not recorded. MUST the reader says
  `Ceramic, button`: pass. MUST the reader says `Under $20, button`: pass.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

### 2026-12-15, TalkBack in Chrome on Android

- **Page.** The page under the steps, served on the local network by `vite --host`
- **Kit.** A pack of `e2bd53b8`, reading 0.9.14, holding 0.9.15's code
- **Commit.** `e2bd53b8`, on main
- **Device.** A Pixel 10 Pro
- **System.** Android 17
- **Reader.** TalkBack, its version not recorded
- **Browser.** Chrome 159.0.8154.58
- **Settings.** Not recorded
- **Precondition seen.** `Ceramic, button` before `14 results.`, as the walker confirmed, the
  steps given having said to walk a try again where the status came first.
- **Logged.** Not recorded
- **Verdicts.** MUST `button "Blue"` is the last focus line: not recorded. MUST the reader says
  `Ceramic, button`: pass. MUST the reader says `Under $20, button`: pass.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

### 2026-12-24, TalkBack in Chrome on Android

- **Page.** The page under the steps, how it was served not recorded
- **Kit.** 0.9.19
- **Commit.** `38592aaa`, the tag of 0.9.19
- **Device.** A Pixel 10 Pro
- **System.** Android, its version not recorded
- **Reader.** TalkBack, its version not recorded
- **Browser.** Chrome, its version not recorded
- **Settings.** Not recorded
- **Precondition seen.** The walker moved on to Ceramic before the answer. The order of the words
  not recorded.
- **Logged.** The focus log's lines and the reader's words not recorded. The walker found the reader
  still on Ceramic once the answer had landed, not pulled back to the heading.
- **Verdicts.** MUST `button "Blue"` is the last focus line: not recorded. MUST the reader says
  `Ceramic, button`: not recorded. MUST the reader says `Under $20, button`: not recorded. The
  reader was not pulled back, which is what the walk asks.
- **Side effects.** Not recorded
- **Against the last block.** `Same` as far as both record it, the reader not pulled back. The words
  `Ceramic, button` and `Under $20, button` passed then and are not recorded here.

### 2026-12-24, VoiceOver on iPadOS

- **Page.** The page under the steps, how it was served not recorded
- **Kit.** 0.9.19
- **Commit.** `38592aaa`, the tag of 0.9.19
- **Device.** An iPad Pro, standing in for the iPhone the guide names
- **System.** iPadOS, its version not recorded
- **Reader.** VoiceOver, its version not recorded
- **Browser.** Not recorded
- **Settings.** Not recorded
- **Precondition seen.** The walker moved on to Ceramic before the answer. The order of the words
  not recorded.
- **Logged.** The focus log's lines and the reader's words not recorded. The walker found the reader
  still on Ceramic once the answer had landed, not pulled back to the heading.
- **Verdicts.** MUST `button "Blue"` is the last focus line: not recorded. MUST the reader says
  `Ceramic, button`: not recorded. MUST the reader says `Under $20, button`: not recorded. The
  reader was not pulled back, which is what the walk asks.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

### 2026-12-24, NVDA in Chrome on Windows

- **Page.** The page under the steps, how it was served not recorded
- **Kit.** 0.9.19
- **Commit.** `38592aaa`, the tag of 0.9.19
- **Device.** A Windows machine, its model not recorded
- **System.** Windows, its version not recorded
- **Reader.** NVDA, its version not recorded
- **Browser.** Chrome, its version not recorded
- **Settings.** Not recorded
- **Precondition seen.** The walker moved on to Ceramic before the answer. The order of the words
  not recorded.
- **Logged.** The focus log's lines and the reader's words not recorded. The walker found the reader
  still on Ceramic once the answer had landed, not pulled back to the heading.
- **Verdicts.** MUST `button "Blue"` is the last focus line: not recorded. MUST the reader says
  `Ceramic, button`: not recorded. MUST the reader says `Under $20, button`: not recorded. The
  reader was not pulled back, which is what the walk asks.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

### 2026-12-24, VoiceOver in Safari on macOS

- **Page.** The page under the steps, how it was served not recorded
- **Kit.** 0.9.19
- **Commit.** `38592aaa`, the tag of 0.9.19
- **Device.** A Mac laptop, its model not recorded
- **System.** macOS, its version not recorded
- **Reader.** VoiceOver, its version not recorded
- **Browser.** Safari, its version not recorded
- **Settings.** Whether "Keyboard focus follows VoiceOver cursor" was off, as the walk asks, not
  recorded
- **Precondition seen.** The walker moved on to Ceramic before the answer. The order of the words
  not recorded.
- **Logged.** The focus log's lines and the reader's words not recorded. The walker found the reader
  still on Ceramic once the answer had landed, not pulled back to the heading.
- **Verdicts.** MUST `button "Blue"` is the last focus line: not recorded. MUST the reader says
  `Ceramic, button`: not recorded. MUST the reader says `Under $20, button`: not recorded. The
  reader was not pulled back, which is what the walk asks.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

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
- **Against the last block.** `First block`

## A filter taken away while the visitor is in another window

Firefox was not walked for 0.9.15, on the owner's call of December 15, 2026. Until its walk on
0.9.19 only the browser tests held this one there, and they dispatch the blur's `focusout` rather
than blur a real window.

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

### 2026-12-24, no reader, Firefox on macOS

- **Page.** The page under the steps, how it was served not recorded
- **Kit.** 0.9.19
- **Commit.** `38592aaa`, the tag of 0.9.19
- **Device.** A Mac, its model not recorded
- **System.** macOS, its version not recorded
- **Reader.** None, as the walk asks, though the walker did not say so
- **Browser.** Firefox, its version not recorded
- **Settings.** Not recorded
- **Precondition seen.** Not recorded
- **Logged.** With an answer pending, DOM focus was on the results heading as the window came back,
  and Shift-Tab went to Under $20. Which way the walker came back, and the focus log's lines, not
  recorded.
- **Verdicts.** MUST the heading reads `Results, 14 found` and DOM focus is on it: pass for the
  focus, what the heading read not recorded. MUST Shift-Tab goes to Under $20: pass. With no answer
  pending, both MUSTs: not recorded.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

### 2026-12-24, NVDA in Chrome on Windows

- **Page.** The page under the steps, how it was served not recorded
- **Kit.** 0.9.19
- **Commit.** `38592aaa`, the tag of 0.9.19
- **Device.** A Windows machine, its model not recorded
- **System.** Windows, its version not recorded
- **Reader.** NVDA, its version not recorded
- **Browser.** Chrome, its version not recorded
- **Settings.** Not recorded
- **Precondition seen.** Not recorded
- **Logged.** With an answer pending, DOM focus was on the results heading as the window came back,
  and Shift-Tab went to Under $20. Which way the walker came back, and the focus log's lines, not
  recorded.
- **Verdicts.** MUST the heading reads `Results, 14 found` and DOM focus is on it: pass for the
  focus, what the heading read not recorded. MUST Shift-Tab goes to Under $20: pass. MUST the reader
  says `Results, 14 found` once, after the window's title: not recorded. With no answer pending,
  both MUSTs: not recorded.
- **Side effects.** Not recorded
- **Against the last block.** `First block`

### 2026-12-24, VoiceOver in Safari on macOS

- **Page.** The page under the steps, how it was served not recorded
- **Kit.** 0.9.19
- **Commit.** `38592aaa`, the tag of 0.9.19
- **Device.** A Mac laptop, its model not recorded
- **System.** macOS, its version not recorded
- **Reader.** VoiceOver, its version not recorded
- **Browser.** Safari, its version not recorded
- **Settings.** Not recorded
- **Precondition seen.** Not recorded
- **Logged.** With an answer pending, DOM focus was on the results heading as the window came back,
  and Shift-Tab went to Under $20. Which way the walker came back, and the focus log's lines, not
  recorded.
- **Verdicts.** MUST the heading reads `Results, 14 found` and DOM focus is on it: pass for the
  focus, what the heading read not recorded. MUST Shift-Tab goes to Under $20: pass. MUST the reader
  says `Results, 14 found` once, after the window's title: not recorded. With no answer pending,
  both MUSTs: not recorded.
- **Side effects.** Not recorded
- **Against the last block.** `First block`
