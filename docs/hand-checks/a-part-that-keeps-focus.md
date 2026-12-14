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
- **Logged.** `Outerwear, N products, heading level 1` said as focus landed, the count kept as the
  script's `N`. The status line was heard after the move, its words not recorded.
- **Verdicts.** MUST the pressed link's line is the last focus line before the heading's:
  untestable, no focus log was kept. MUST the reader says the heading as focus lands: pass. SHOULD
  the status is said once, after the heading: heard after the move, how often not recorded.
- **Side effects.** The next VO-Right went on from the heading.
- **Against the last block.** `First block`

### 2026-12-13, VoiceOver in Safari on iOS

- **Page.** The live ShelfLens store, upright, in the Filters drawer, Outerwear pressed on the
  Clothing page, the store's commit not recorded
- **Kit.** 0.9.13
- **Commit.** `ecfa88d8`, the tag of 0.9.13
- **Device.** An iPhone, its model not recorded
- **System.** Not recorded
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
- **Side effects.** Not recorded.
- **Against the last block.** `First block`

### 2026-12-13, TalkBack in Chrome on Android

- **Page.** The live ShelfLens store, upright, in the Filters drawer, Outerwear pressed on the
  Clothing page, the store's commit not recorded
- **Kit.** 0.9.13
- **Commit.** `ecfa88d8`, the tag of 0.9.13
- **Device.** A Pixel, its model not recorded
- **System.** Not recorded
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
- **Side effects.** Not recorded.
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
- **Logged.** Not recorded.
- **Verdicts.** MUST the pressed link's line is there: untestable, no focus log was kept. MUST the
  reader says the next item as it moves on: not recorded. MUST the reader says the item after it on
  the next move: pass, the reader ended where it was moved and was not pulled back, its words not
  recorded.
- **Side effects.** Not recorded.
- **Against the last block.** `First block`

### 2026-12-13, VoiceOver in Safari on iOS

- **Page.** The live ShelfLens store, upright, in the Filters drawer, Outerwear pressed on the
  Clothing page, the store's commit not recorded
- **Kit.** 0.9.13
- **Commit.** `ecfa88d8`, the tag of 0.9.13
- **Device.** An iPhone, its model not recorded
- **System.** Not recorded
- **Reader.** VoiceOver, its version not recorded
- **Browser.** Safari, its version not recorded
- **Settings.** Not recorded
- **Precondition seen.** The old category links stayed about 3 seconds after the double tap. Whether
  the reader moved on before the status was heard was not recorded.
- **Logged.** Not recorded.
- **Verdicts.** MUST the pressed link's line is there: untestable, no focus log was kept. MUST the
  reader says the next item as it moves on: not recorded. MUST the reader says the item after it on
  the next move: untestable for the late move, since the reader stayed where it was swiped to, which
  holds whether or not the kit moved focus.
- **Side effects.** Not recorded.
- **Against the last block.** `First block`

### 2026-12-13, TalkBack in Chrome on Android

- **Page.** The live ShelfLens store, upright, in the Filters drawer, Outerwear pressed on the
  Clothing page, the store's commit not recorded
- **Kit.** 0.9.13
- **Commit.** `ecfa88d8`, the tag of 0.9.13
- **Device.** A Pixel, its model not recorded
- **System.** Not recorded
- **Reader.** TalkBack, its version not recorded
- **Browser.** Chrome, its version not recorded
- **Settings.** Not recorded
- **Precondition seen.** The old category links stayed about 3 seconds after the double tap. Whether
  the reader moved on before the status was heard was not recorded.
- **Logged.** Not recorded.
- **Verdicts.** MUST the pressed link's line is there: untestable, no focus log was kept. MUST the
  reader says the next item as it moves on: not recorded. MUST the reader says the item after it on
  the next move: untestable for the late move, since the reader stayed where it was swiped to, which
  holds whether or not the kit moved focus.
- **Side effects.** Not recorded.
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
- **Precondition seen.** The old category links stayed about 3 seconds after the press.
- **Logged.** Not recorded.
- **Verdicts.** MUST the pressed link's line is there: untestable, no focus log was kept. MUST the
  next link's focus line comes before the status line: untestable, no focus log was kept. MUST no
  heading line follows it: untestable, no focus log was kept.
- **Side effects.** The reader went on where it was moved and was not pulled back.
- **Against the last block.** `First block`

## Tab after the late move

The kit's page has no step for this walk, since nothing after its results heading takes focus, so it
is kept as the store walked it.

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
- **Precondition seen.** The old category links stayed about 3 seconds after the press.
- **Logged.** Not recorded.
- **Verdicts.** MUST the next Tab after the move goes on from the results heading: pass, into the
  results toolbar.
- **Side effects.** Not recorded.
- **Against the last block.** `First block`
