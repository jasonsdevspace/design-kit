# 49. The tokens are set on a shadow root's host and on a widget's container

**Status:** accepted

## Context

An app's search widget draws inside a shadow root on other people's pages, so a host page's rules
never reach it. The kit's component and base rules are classes inside `:where()`, so they match
inside a shadow root once its sheets are loaded there. The tokens did not, since they were set on
`:where(:root)`, which matches nothing inside a shadow tree. A widget on a page that loads the kit
took that page's values through its host, and a widget on any other page had no tokens at all, so
the app kept a copy of the kit's hidden text rule, every role and step set again on its own frame,
and its own headings, button and field.

What a widget needs is the kit's own values whatever page it sits on, held apart from the host page's,
while the host page's color scheme still reaches it, the one standard way a host themes a widget.

## Options

**A. The tokens on `:root, :host, .dk-widget`, the scheme on `:root` alone, and a reset on
`.dk-widget`.** Chosen. `:host` declares every token, so a host page's values on its own root never
reach a widget. A host page's rule on the host element itself wins over `:host`, and a property a
page sets is declared on no root and inherits from the host page, which leaves a host a way to theme
a widget on purpose. `dk-widget` is a class on an element inside the shadow tree, which no host rule
reaches, so it sets every token again and sets each property a page sets back to `initial`, along
with the switch the root sets on an app's page. A widget's container wears it to keep every host
value out.

**B. `:host` alone, with no class and no reset.** Rejected as the whole answer. A host page's rule on
the host element wins over `:host`, and the properties a page sets inherit from the host page, so a
widget could not keep a host page's values out. It stays inside option A as the form with no class.

**C. A separate sheet of tokens a widget loads in place of `tokens.css`.** Rejected. The kit declares
custom properties in `tokens.css` alone, and a second copy of the token block would drift from it,
the drift the app's own copy of the roles needs a test to catch.

## Decision

Option A. In `tokens.css`, `:where(:root) { color-scheme: light dark; }` stays on the root alone,
since on `:host` it would override the scheme the host page sets. Every token sits in
`:where(:root, :host, .dk-widget)`, and the values worked out from the tokens in
`:where(:root, :host, .dk-widget, .dk-look)`. `:where(.dk-widget)` sets every property a page sets,
and `--_dk-app-page`, to `initial`, so each piece falls back to the kit's default until the widget
sets its own on its container, unlayered in its root. A widget's container is written
`dk-widget dk-look`, so it takes the ground, text and font a page's body takes. A custom property
lives in `tokens.css` alone, so the text the host hands down through the host element, its style,
weight, caps, spacing, alignment, indent, case, shadow and white space, starts again on
`:where(.dk-widget)` in `components.css`, as a page's body starts from the browser's. The host's
direction is kept, so a widget on a page that reads right to left reads that way too, and a widget
that reads one way whatever the page writes `dir` on its container, which a reset of `direction`
would override.

## Consequences

- A page draws as before. `:host` in a document's sheet matches nothing, the scheme on the root
  alone draws the same, and the class is new.
- `tokens.css` grows from 8,453 bytes to 8,703 under its limit of 8.5 KiB, with one-line comments
  on the new rules, and `components.css` from 54,057 to 54,207 under its limit of 53 KiB.
- The class is a one-way door within 0.9.x. Once a widget depends on `dk-widget`, removing it breaks
  the widget.
- A property a page sets added to the sheets joins the reset, or the token test fails.
- The host page's color scheme reaches a widget through its host, and a host page that names none
  draws the light values.
- A widget's build leaves `light-dark()` as written, by the kit's `browserFloor()` or by loading the
  sheets as they ship.
- Support limits, written in the reference: a length in rem follows the host page's root size, as
  record 50 sets out. `@property --dk-covered-radius` is not registered from a shadow root's sheet.
  A picture for each theme shows in both, since the rules that hide it read the page's root. The
  pieces that read `:root:has()`, the app frame, the tab bar, a toast's lift and a modal dialog's
  hold on the page's scroll, stay pieces of a page. Under the kit's browser floor a widget draws no
  colors, as a page does.
- The hidden text is the kit's own rule inside a widget too, so a reader finds it as on a page.
  Whether that holds with TalkBack and VoiceOver in a widget rests on a hand check. NVDA has not
  been walked on it.

## How it is tested

The paths are in `packages/design-kit`.

- `e2e/widget.spec.ts`, in Chromium, Firefox and WebKit, adopts the three sheets as one constructed
  sheet into an open and a closed shadow root on a host page that loads no kit sheet. The button, a
  field, the eyebrow, a heading and hidden text compute as they do on a page that loads the kit. On
  a host page that sets `--dk-accent` and `--dk-focus` on its root and `--dk-bg` on the host
  element, a container with no `dk-widget` keeps the kit's accent and takes the host's ground and
  focus, and a `dk-widget` container keeps the kit's for all three. The widget draws in the host
  page's light and dark scheme and in the light one where the host names none, keeps its own band
  sides on an app's page, and its own rules on its container win over the kit's. On a host element
  that sets every inherited text property and the direction, a `dk-widget` container draws its
  pieces as a page does and keeps the host's direction.
- `e2e/waiting.spec.tsx` holds a waiting status inside an open and a closed shadow root that holds
  the kit's sheets empty until its own wait, as on a page.
- `src/tokens.test.ts` holds the reset on `dk-widget` to every property a page sets, read from the
  three sheets, and `--_dk-app-page`.
- [A widget in a shadow root](../hand-checks/README.md#a-widget-in-a-shadow-root) is the hand check
  of a widget's search box, whose walk reads the widget as a page is read, by the readers each
  release walks.

## Amendments

- 0.9.12: accepted.
