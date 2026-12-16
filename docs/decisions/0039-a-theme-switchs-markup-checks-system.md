# 39. A theme switch's markup checks System

**Status:** accepted

## Context

A theme switch waits hidden until `attachThemeSwitch` shows it with the choice the page draws, as
record 13 has it. Its markup checked no radio, and `ThemeSwitch` wrote no `checked` prop, so React
never undoes what the attach function sets.

In 0.9.12 an inert picture draws a switch as attached, by the sheet alone, since no script attaches
a picture, as record 13's amendment of that release has it. A switch written as the reference wrote
it then showed three choices with none chosen under a button that says System, a state an attached
switch never has. By the kit's drop-in rule that is the kit's to fix, not the page's.

## Options

**A. A sheet rule that draws System chosen where nothing is checked.** Rejected. It costs 104 bytes
gzipped on every page, draws a choice the radios do not hold, so a page or a screen reader reading
them finds none, and gives the sheet a second way to draw a choice beside the checked radio.

**B. The choice of the page that draws the picture, such as the theme a copy is drawn in.**
Rejected. The sheet cannot know it, and setting it takes the script a picture does without.

**C. The markup checks System.** Chosen.

## Decision

Option C. The reference's switch checks the System radio, and `ThemeSwitch` gives it
`defaultChecked`. React writes a default into the markup once and never puts it back, so the
reason the component writes no `checked` still holds, and the attach function still checks the
stored choice before the live switch shows.

## Consequences

- A switch no script attaches, in an inert picture or on a page that never attaches it, shows
  System, as a first visit's switch does.
- A visitor sees no change, since the live switch stays hidden until its attach checks the stored
  choice in place of System.
- A form restored by Back never shows two choices checked before the attach runs, since radios that
  share a name keep one checked.
- A form's reset puts back the checked default, System, so `attachThemeSwitch` checks the choice the
  page draws again once the reset has run.
- A page that pictures a switch in each theme shows System in both, rather than each copy's theme.
- A page that writes the switch by hand writes `checked` on System, as the reference does.
- The sheet does not change.

## How it is tested

The paths are in `packages/design-kit`.

- `src/react.test.tsx` draws `ThemeSwitch` with System alone checked.
- `e2e/attach.spec.tsx` attaches a switch under a saved choice and finds that choice alone checked,
  and finds it checked again after the reset of a form that holds the switch.
- `e2e/picture.spec.tsx` finds System checked in a switch in an inert picture.

## Amendments

- 0.9.12: accepted.
