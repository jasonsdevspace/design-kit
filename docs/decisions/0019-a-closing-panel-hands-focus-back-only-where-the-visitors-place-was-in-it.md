# 19. A closing panel hands focus to its button only where the visitor's place was in it

**Status:** accepted, amended in 0.10.0

## Context

`attachPanel` hides a panel on a press of its button or its corner Close, and when a page calls
`set(false)`. Focus on something in a panel that hides is lost, and the keyboard and a screen
reader start again from the top of the page. A panel is a disclosure, not a dialog: it takes no
focus as it opens and holds none while open, so focus may be anywhere when it closes, the body
among them while a visitor reads. A close can come from the Close, from a Done of the page's own
that waits on a save or draws itself away, from a link whose router moves focus, from another
panel or from a timer, and the kit cannot tell from the call whether a visitor meant it.

Safari does not focus a button a pointer presses unless it has a tabindex of its own. It focuses
the nearest ancestor that takes focus, such as a main or an app frame's body with a tabindex of
-1, else nothing. Chromium, and Firefox since its version 88, focus the pressed button. Four rules
tried for 0.8.5 each failed a case. Moving focus only where it was in the panel left Safari's
press of the Close on the body. Handing it back for the Close alone left a Done of the page's own
on the body. Taking any focus on the body as lost pulled a visitor back to the button when a page
closed the panel on a timer. Counting focus on what holds the panel as the panel's, after a click
in it, pulled focus back from a main a router had focused, and from where the keyboard had gone
since.

React Aria, Radix and Ariakit decide from where focus is, and whether the visitor pressed or
focused something outside, as the close happens, and Headless UI's `close` hands focus to the
button every time. None of them treats a close from code or a late one differently. React Aria's
`FocusScope` restores focus only where it is inside the scope, or on the body after being in it.
Radix's and Ariakit's popovers hand it back unless the visitor interacted outside, and Ariakit's
also unless focus is on something outside other than the body. For Safari, React Aria's
`useFocusable` and Ariakit's `Focusable` give the buttons they draw an explicit tabindex, since
WebKit, from Safari 17, lets a pressed form control take focus once its tabindex is set
(`HTMLFormControlElement::isMouseFocusable`). React Aria stopped focusing on pointerdown, since it
broke drag and drop, `:active` in Firefox and `:focus-visible` on a click.

A page can attach its dialog, a panel's button, a stepper, a form or a group of cells to an element
inside a frame of its own origin that it drives. Before 0.9.4, each read focus from the page's
document, where focus anywhere in the frame reads as the frame, and the panels listened for presses,
focus and Escape on the page's document, which never hears the frame's. So a dialog in the frame
handed focus back to the frame rather than the control in it that opened it, or to nothing, a
panel's button in the frame did nothing, a stepper hid the button that had focus as its value turned
read only and handed nothing back as it was taken down, and a group of cells found none of the
frame's cells, so it gave the group no stop and its arrows moved nothing. A focus request compared
focus as the page sees it, so a visitor's move between two controls of a frame read as no move and
the request took focus from them. The form and the group also told the frame's controls by the
page's own classes, which a frame's are not, so a form in the frame let a submit through with
nothing checked. The listeners that note a visitor's presses for a focus request sat on the page's
document alone, so a key inside a frame left a press on the page standing for a view to take focus
from where the visitor went on, and a press inside a frame never counted, so the view it brought
took no focus. A focus request looked its id up only in the root where focus was, so a widget's
button in a shadow root that asked for a heading in the page's markup found nothing and focus fell
to the page's main content, and a request asked with focus in a frame inside a shadow root looked
only in that root.

Back and Forward send no press the page hears, since the key, the toolbar's button, a mouse's back
button and a swipe that go back reach the page only as the traversal itself. `popstate`, which fires
for a traversal, fires as well for a fragment a link or a script sets, so it cannot tell Back from a
link to a fragment, a handler that sets the fragment or a scroll spy's hash. A router that draws
Back in a transition commits a frame or more later, and a data router only once its data loads, and
no event says when. A Back control on the page starts its traversal a task or more after its press,
measured at under ten milliseconds in every engine, and nothing on the traversal marks it as the
control's.

## Options

**A. The path of the last click, with focus on what holds the panel counted as the panel's.**
What the earlier 0.8.5 changes built. Rejected, since a router's focus on a main that holds the
panel, after a click in it, read as focus lost and was pulled back, and so was focus the keyboard
took out of the panel and lost, because a path kept from clicks alone does not see focus move.

**B. A flag set by a press or focus outside the panel, handing focus back on the body unless it
is set.** What Radix's and Ariakit's popovers do. Rejected for a panel, since a popover takes
focus as it opens and a panel does not: a visitor reading the page by a screen reader's swipe or
browse cursor fires no press and no focus, so a page's close on a timer would pull them back to
the button.

**C. A panel that takes focus, and one rule decided by focus as the panel closes.** The kit gives
the panel a tabindex of -1, so a press in it leaves focus in it in every engine, and keeps the
path of the last focus or press as evidence that the visitor's place was in the panel.

Pieces inside a frame of the page's own origin, and the presses a focus request hears there, were
weighed apart.

**D. The page's listeners follow focus into the frame.** Rejected for the panels, as record 29
rejects it for the toast, since the page would add listeners to every frame focus enters, and still
read focus as the frame. Turned down alone for the listeners that note presses, for another reason:
a frame that loads another page while focus stays in it, as a form sent inside it does, is entered
by no move of focus, and a page script's click in a frame focus never entered moves none either, so
each would go unheard. The listeners that note presses hear only a frame a piece is attached in,
below.

**E. Each piece reads focus in the document it sits in.** Rejected once built. A frame's own record
of focus reads as nothing once a visitor moves on to the page, so a page's close of a dialog or a
panel in the frame took that for focus fallen to nowhere and pulled focus back into the frame,
against this record's rule that focus a visitor put elsewhere stays, and a dialog in the frame
opened from a button of the page's judged its hand back in the frame and passed that button over.
Guarding each case would compute the next option backward.

**F. The public `activeOf` reads from the page down, and every read uses it.** Rejected once built.
Focus followed into frames is right for a piece that keeps a place to hand back to, but a focus
request's `from` came from it too, so a request asked with focus in a frame looked its id up in the
frame, and values stored through the deep reader were compared through a view that took any blank
body for nothing in the asker's document, so a request dropped where a frame left the page and a
walk ended where focus fell to the page's body. A public function that reads deep could not be taken
back once a release shipped it.

**G. Focus is kept as it is and compared and judged through one view.** One private reader follows
focus from the page's document into each shadow root that holds it and into each frame of the page's
own origin that has it, an object showing a document among them, to the control focused inside or to
the frame's body where nothing is, and a frame of another origin reads as the frame. A frame's
record is read only while focus is in the frame, so a control it last focused is never taken for
focus. What the kit stores, the focus it notes it handed back, what had focus as a dialog opened and
where focus was as a request was asked, is that element as it is, except that a blank body is kept
as `seen` reads it for the piece's own document. Every comparison reads both sides through `seen`,
for one document, and nowhere means `seen` reads null for the asker's: a piece asks for its own
document and a focus request for the document where focus was as it was asked. Through `seen`, a
body no one can type in is nothing in that document, an element of the document or of one around it
is itself, and an element of any other frame, one the document holds or one beside it, reads as the
frame that holds it at the document's level, so focus a visitor put in another frame's blank space,
or on the page around a frame, stays theirs. An editor's body, editable or in design mode, counts as
focus wherever it is. The walk that hands focus back counts focus fallen to any blank body as no
move of the page's. `activeOf` stays as 0.9.3 had it, followed into shadow roots only, and stays
public for a page that passes `from` itself, while no part of the kit calls it. A request finds its
id and the home it falls back to from the page's view of where focus was, the frame where focus was
in one. The id is looked for in the root that view sits in, then in each root around it out through
the hosts to the page's document, in one walk from the one read of focus, so a widget's own id wins
over the same id on the page and a widget's button that asks for a heading in the page's markup
finds it. A frame inside a shadow root starts the walk in that root, and focus inside a closed
shadow root reads as its host, so with no `from` the walk starts in the root the host sits in and
finds no id inside the closed root. Focus inside a frame of the page's origin held by one of another
origin reads as that outer frame, as the page reads it, since the page cannot reach the inner frame.
A piece that holds an element inside a closed root reads focus inside that root through it, so a
request given such an element as `from`, a stepper, a form's refusal, a panel, a theme switch and
the hooks there compare focus where it is rather than at the host, and views brought by one press
are ordered as the page draws them, through shadow roots. The kit also hears the presses and keys
inside each closed root it has read focus in, by listeners on the root itself, since the kit's
listeners on the page's document hear only the host, and a press keeps the control it was made on,
so a view a press there draws for the first time reads where focus was through that control as it
renders, before anything in the view can take focus. Following every read made with no node into the
roots the kit has heard was turned down, since what a read sees would then hang on which piece read
first. Patching `attachShadow` was turned down, since it misses a root attached before the kit
loads, and so was an entry a page calls to hear a root, since a piece is a drop-in a page calls
nothing more to use. Reading again as the heading attaches was turned down, since it takes a field
the view focuses above its heading for the visitor's place. Looking in the page's document first was
turned down, since it let the page's id win over the widget's own. The cost is that a widget's id
missing from its own root as the request lands, one the widget has not drawn yet, finds an element
of the page that shares it, where the request fell back before. A late request from
`useFocusAfterDraw` looks an id up by the same walk, from where focus was as it was asked. The walk
ends at the root that is no shadow root, told by its node type, since a document's named elements
answer for `'host' in` it, so a page with a form named host held the walk forever.

**H. Compare focus alone, at the press or as the view draws, for a view that loads after a press.**
Rejected. Safari gives a clicked checkbox no focus, so focus reads the same before and after a
visitor ticks one while results load, and the view took focus from the choice they made. The count
of inputs since the press tells that the visitor acted, and focus is compared as well, for a move no
input shows, a script's or VoiceOver's on macOS.

**I. A key change that lands with no press standing while focus is where the kit put it.** Rejected.
Focus stays on a heading the kit placed while a visitor reads, since NVDA, JAWS, VoiceOver on iOS
and TalkBack leave focus where it is as their cursor moves, so a poll that changed another view's
key minutes later took focus, and so did a section that loaded into a panel, from the panel's
heading.

**J. A press no view spends, judged only against where focus was at the press.** Rejected. Results
drawn behind a loading view more than five seconds after a press on a button that stays took no
focus, where they took it before, and a button given the ref whose press changes its own key held
focus where it was at the press, so any view drawn in the next five seconds took it.

**K. A longer limit for focus fallen to the body.** Rejected. Upload time has no ceiling, so any
limit cuts a slow upload at an arbitrary place, and a poll inside the limit still takes focus from
the body, so the poll case is narrowed but not closed. No number is both longer than the slowest
upload and shorter than the soonest poll.

**L. Only the first views after focus falls to the body take the press.** Rejected. The browser
sends no event as focus falls, since removing a focused element sends no blur in most engines and a
WebKit file field never had focus to lose, so it needs an observer over the document while a press
stands, and a notice a poll draws is the first view after a Delete, so it still takes focus unless a
limit spends the press first, which is option K with more to keep.

**M. `popstate`, with a fragment navigation within a moment of a press taken for the press's own.**
Rejected once built. A handler that takes longer than the moment to set the fragment, as on a slow
phone, outlasts any moment and counts as Back, so the press it made is replaced and its view takes
no focus, and a fragment or an address a page script sets with no input counts as Back and takes
focus.

**N. A flag a press sets and a microtask clears, read at `popstate`.** Rejected by measurement. In
all three engines the microtask checkpoint runs as each listener of a visitor's click returns, so
the flag is gone before a button's own handler sets the fragment and before a link's default action
navigates. Only a script's `click()` keeps it.

**O. The Navigation API, with `popstate` and its moment where the API is missing.** Rejected. It
keeps both faults of option M in the browsers it serves, since nothing `popstate` carries, nor the
history's length, tells a traversal from a page's own entry, it is a second path no engine the tests
run takes unless a test strips the API, and it costs `useArrivalFocus` 50 bytes over the Navigation
API alone, past its limit. In those browsers the fallback moves focus with no input for a fragment a
script sets, while no focus on Back is the browser's own behavior, which a visitor can recover from.

**P. A traversal's press that stands half a second where no view asks, or one frame.** Rejected. A
transition commits a frame or more after Back and a data router only once its data loads, so a frame
loses them, and half a second is a number chosen rather than measured, which a slow transition or
loader outlasts. Ending the press at Back's first views ties it to what the page drew for Back
rather than to a clock.

**Q. A flag set as a press is heard and read as the traversal starts.** Rejected by measurement.
`navigate` never fires inside the call to `history.back()`, `navigation.back()` or `history.go(-1)`,
nor in the press's task, in any engine, and no task queued at the press orders reliably against it.
`userInitiated` and `navigator.userActivation` tell nothing either, since they disagree across
engines and a click's activation outlasts the browser's Back.

**R. Any standing press keeps a traversal that follows it.** Rejected. A press that drew no view
that asks stands for five seconds, so the browser's Back within them, after a disclosure or a copy
button, would bring focus to a view Back draws for the first time and scroll to its heading, against
the browser's scroll restoration, and a data router's Back after an older press would stand by that
press's clock rather than Back's.

## Decision

Option C. When a panel closes, however it closes, the kit hands focus to its button where focus is
in the panel, or where focus is on the body or nowhere and the visitor's last place was in the
panel, and leaves focus anywhere else where it is. The visitor's last place is the path, from what
it reached up, of the last focus that moved, by the visitor or by a page's code, or of the visitor's
last press. A path rather than an element, so a Done the page draws away or turns off while it waits
still counts as the panel's. A press by a page's script is not the visitor's and is not kept. The
button focus goes to is the one pressed or the one that opened the panel, else the first attached
button that names it and takes focus, else the first thing after the panel the keyboard reaches by
Tab, else the app frame's body or the page's main content. Where focus goes back and the visitor's
last press was a link in the panel to a place on the same page outside it, one that opens no new tab
and downloads nothing, focus goes to that place instead, since following the link moved the
keyboard's starting point there. The toast and a dialog taken down by its signal hand focus back by
the same rule, focus in the piece, or on the body or nowhere where the piece had it as it left,
which the kit states once, as record 23 has it. F8 pressed in a shown toast sends focus back by the
toast's walk with the toast still shown, as record 29 has it.

`moveFocus`, which moves focus once a change is drawn, falls back by the same walk: where its target
is gone, hidden, inert, disabled or off, focus goes to the first of its fallbacks that takes it and
then to the app frame's body or the page's main content, so a panel and a page fall back alike and
focus never falls to the page. Focus the kit has handed back since a request was asked counts as
free for it, so a request asked as a panel, a toast or a dialog closes still lands, as record 23
has it.

A page may ask `moveFocus`, and `useFocusAfterDraw` with it, to focus without scrolling, through
`preventScroll`, named for the option of the browser's own `focus` it passes on: `true` spares the
target and every fallback, and `'fallbacks'` spares the fallbacks and the walk to the app frame's
body or the main content while the target still scrolls into view. A fallback is often a heading far
above where the visitor was reading, while the target is most often where they were working. The
default stays a scroll, so the place focus lands comes into view, where React Aria's `focusSafely`
focuses without scrolling by default, and a page asks for less. A refused form does not rest on the
default. It scrolls its field into view itself, with the field's label or legend and its error, and
focuses it without the browser's scroll, as record 21 has it. It goes through the landing a request
shares and not through `moveFocus`, which reads the option a frame before the form knows whether a
summary or a field takes focus. Keeping the viewport still trades a
sighted keyboard user's view of focus for a reader's place on the page, so the kit scrolls by
default and the reference says when not to. The option reaches the walk only through a request, so
the toast, the panel, the dialog and the stepper hand focus back as they did. `focusOnArrival` takes
no such option, since an arrival is a new view, and focus landed out of sight there leaves a sighted
keyboard user, and a magnifier that follows focus, with no focus to see, against WCAG 2.4.7. An app
frame's body is focused without scrolling whatever a request asks, since it scrolls itself.

A view's arrival answers the visitor's last press, which the kit keeps with the control pressed, the
button or the link a click on something inside it activates, or for a submit the field focus is on
inside the form, but for a file field, else the button that sent it, else the form, so a view that
replaces it reads the control as where focus was, where focus was as it was made, read into a closed
shadow root around that control, and the count of inputs once it was counted. A later input only
counts on, and lets go of the control and of where focus was, so a frame or a view gone from the
page is not held, so no input since the press reads the same in every engine, a checkbox Safari
gives no focus among them. A view, first drawn or with a key that changed, takes focus only where no
input has come since and focus is still free against where it was at the press, by the check a
request lands by, with frames, closed roots, a dialog's handback and the kit's handbacks since the
press: on the control pressed, on the body, or where the kit handed it back. Focus the visitor or a
script moved stays where it is, as React Aria's `FocusScope` restores focus on unmount only where it
is still inside the scope or on the body, and `focusSafely` checks again that focus has not moved
before it lands. Focus on a control stands for five seconds, since only VoiceOver on macOS moves
focus with its cursor by default, while NVDA since 2025.1, JAWS, VoiceOver on iOS and TalkBack leave
it where it was, so for their users time is the only guard. Focus fallen to the body stands at any
delay for a view drawn in place of the control pressed, one that began with that control still on
the page and removes it, since the visitor's place left with it, as WCAG 2.4.3 asks, while a press
in Safari on a button that stays, which leaves focus on the body, keeps the five seconds. The kit
cannot tell a view drawn in the control's stead from one a poll draws after a Delete removed its row
by anything it sees at the ask, since in both the control is gone, focus is on the body and no input
came, so it tells them by whether the control was still on the page as the view began.
`useArrivalFocus` reads where focus was as it renders, before the commit that removes the control,
and where that read gives the body, a frame's body or nothing while the control pressed is still on
the page, as Safari leaves it after a press, it takes that control as where focus was. A control
that leaves first, as a button a status line replaces at once, keeps the five seconds. A page
without React that removes the control before it asks gives that control as `from`. A key change
needs a press still standing, so a poll or a timer that changes the key moves nothing.

A file chosen in a file field and a drop whose `dataTransfer` carries files count as presses, unless
the field, the zone or anything around the drop's target is off or in a row of tabs, as for any
press, or the drop goes into a text field or an editable area, which is typing, an input that leaves
no press, as a key that types is, heard on the page's document, in each closed shadow root the kit
hears and, for a file chosen, whose `change` does not leave its root, in each open root the kit
hears. A file chosen in a field that stays brings no focus, since WCAG 3.2.2 treats it as a setting,
as it treats a select, and the view it brings takes focus at any delay only where its drawing
removes the field and focus fell to the body. Any other change or drop counts for nothing, since the
click or the keys that made it were counted. Inside a closed shadow root the kit hears, the root's
target decides, so a drop the page saw only on the root's host is no press where that target is off
or editable. A drop zone also offers a file field or a button, as WCAG 2.1.1 and 2.5.7 ask, which
the kit cannot check, so the reference says it.

Back and Forward between entries of the page's document count as a press in a browser with the
Navigation API, heard as `currententrychange` on `navigation` where its `navigationType` is
`traverse`, with focus where it is taken as where focus was. It fires once the entry has changed in
this document and before `popstate`, so the press is noted before a router's own listener reads its
new key, and a fragment a link or a handler sets, an entry pushed and an address replaced are `push`
or `replace`, so none displaces a press or counts as one, however long the handler takes. `navigate`
gives the same types, but fires as a traversal starts, while a page may still stop it. The press
stands as any press does, until the next input or for five seconds with focus on a control, and the
first views that ask after it spend it. It stands only for a view whose key changed, so a view Back
draws for the first time spends the press but never joins Back's views, and leaves the browser's
scroll restoration alone, and whatever loads after Back's views takes nothing. A view called off
before it lands hands the press back, as any press is handed back, so React's second run in
development still takes focus. A transition or a data router that commits within five seconds takes
focus, and one whose drawing removes the control focus was on takes it at any delay, as any press's
view does. A browser without the Navigation API notes no traversal and adds no listener for one, so
Back and Forward bring no focus there. A traversal that follows a standing press within a tenth of a
second, with no input since, keeps that press, since a Back control on the page that goes back as it
is pressed brings its traversal within a few milliseconds, while the browser's Back sends the page
nothing and needs the visitor to reach the browser first. Keyboard Back sends a key the kit counts
as a move, which clears the press before the traversal. So the control's views follow a press's
rules, a view it draws for the first time taking focus, and a control that goes back later, as after
a save or an animation, gets the browser's Back.

Where the views a press brings land with no input since, the press goes on to the place focus
landed, with nothing kept as where focus was, so it stands only where focus fell to the body from
that place, for a view that began while focus was still there, and never by the five seconds.
Results drawn in place of a loading view that took focus then take it, at any delay, whether drawn
anew or with a key that changed, as `changed` reached them before, while a section that loads into a
panel finds focus on the panel's heading and takes nothing. The rule tells a view drawn in place of
another from one drawn beside it by where focus is, not by a guess at which view replaced which, so
a loading view that stays on the page keeps focus as the results arrive beside it, and the reference
tells a page to draw the results in its place or say them on the status line. Back and Forward hand
nothing on.

Where a place is focused with a scroll, the walk lays the page out first, by reading the box of the
document's root element. WebKit runs the scroll a `focus()` asks for a task later, where HTML's
`focus()` scrolls inside the call, and drops it where the page's scroll position changes before
then, whatever changes it. A panel closing above the view changes it by scroll anchoring, and a
toast leaving a page scrolled to its end changes it as the page gives back the room the toast took,
so in WebKit both handed focus to a control left out of sight. Laid out first, the page settles
before the focus asks its scroll. The read is on the root, since a panel just hidden has no box and
reading its box lays nothing out in WebKit, and it is made in the walk every handback and focus
request focuses by, so one place covers every piece, and only where the focus scrolls. A dialog
does not share the fault, since it hands focus back in its close event, a later task, and a modal
sits in the top layer, so closing it moves the page only where the page's scrollbar takes room and
comes back as the page's `overflow: hidden` comes off. A scroller inside the page, an app frame's
body among them, and a frame do not share it either, measured. WebKit's [bug 318168: Focus-scroll
paints an incorrect frame when scroll-anchoring adjusts scrollTop before the focus-scroll timer
fires](https://bugs.webkit.org/show_bug.cgi?id=318168), read 2026-12-03, describes the late scroll.
A refused form's field is focused without the browser's scroll, so no read is made for it.
`e2e/form.spec.tsx` holds the scroll the form asks for itself, in Chromium, WebKit and Firefox.

The kit writes `tabindex="0"` on an attached button as it is attached, `tabindex="0"` on a panel's
corner Close and `tabindex="-1"` on the panel as the panel opens or closes and as a press in it
begins, and `tabindex="-1"` on the place a link sends focus to, each where it has none of its own.
It never changes a tabindex a page set, so a toolbar that moves its own tabindex among its buttons
keeps it. Escape with focus in a panel or on its button closes the innermost such panel and marks
the press handled, so a dialog around the panel stays open. It leaves alone an Escape the page has
already handled, one that ends typing in a script such as Japanese, one on a panel's button that is
off, one in a dialog or a popover inside the panel, and one on a search with words in it or on a
combobox or a button whose list or menu is open, where Escape means something of its own.

A panel stays the kit's while an attached button names it. Once the button that opened it is let
go while it is open, by its `detach` or its signal, as record 22 has it, Escape and its Close both
still close it, focus goes back to the first attached button that names it, as above, and the
button let go takes `aria-expanded="false"`, since it no longer follows the panel. A button
attached for it while it is open takes it where no attached button named it, so a button drawn
again keeps it. Once none names it, neither closes it, and the page holds it as it is. Before
0.9.3, the Close closed such a panel while Escape did not, since Escape followed the button that
opened it and the Close any button that named it. The one rule follows the buttons, chosen over
closing the panel as its button is let go, which would move focus and change the page in the
moment a page takes a button away or draws it again.

An option on `set` to hand focus back stays turned down, since every page would have to ask for
it and the drop-in rule has the kit do it.

For pieces inside a frame, option G. The dialog finds its opener, an element or an event of the
frame's or the page's, from the deep reader, and hands focus back to an opener in the frame or on
the page alike. What had focus as it opened is kept as the deep reader gives it, a blank body of the
dialog's document or one around it counting as nothing and one of another frame as that frame, and
focus that reads the same through `seen` as the dialog closes counts as the browser's handback: the
engines measured differ there, Chromium leaving focus on the frame's body, WebKit on the closed
dialog's control and Firefox on the page's opener, and none puts it on the frame's earlier control.
A dialog in a frame makes only that frame inert, so a page that needs the whole view held opens the
dialog on the page. A panel's button keeps the document it was attached in, the page's where that
document has no window, as a template's copy has before the page takes it in, the listeners every
panel shares are added to each document that holds an attached button and taken off with the last
button in it or once that document has lost its window, and on a closed shadow root that holds an
attached button, since the page sees a press, focus or a key there only as one on the host, and the
panel's id, its buttons, the button that opened it and whether it has started are kept for each root
that holds a panel, a document or a shadow root, found from the button's own root out through each
host as the button is attached and kept from then on, so no read moves state between roots, and a
panel of the page and one of a frame or of a widget's shadow root that share an id stay apart. A
screen reader follows `aria-controls` only within one root, so a button that names a panel in
another root is heard with its expanded state alone. The stepper and a group of cells read focus
through `seen` for the document they sit in, the page's where it has no window, so a stepper keeps a
button with focus shown as its value turns read only and hands focus to its value or itself in the
frame as it is taken down, and a group hands focus on where focus fell to the frame's body. The
form, the group and a table's frame tell a control by its name and an element by its node type
rather than by the page's classes. Each stays in the document it was attached in, so a page that
moves one into another takes it down and attaches it again.

A focus request reads focus once, as it is asked, and keeps two views of that one read: the element
as the deep reader gives it, or the one a page passes as `from`, as the dialog and the toast keep a
place, and the page's view of it through `seen`, the frame where that element sits in one. It
compares the element in the document it sits in while that document is still the one its frame
shows, so a move between two controls of a frame counts as the visitor's and the request drops.
Where the frame has left the page or loaded another page since, it compares the page's view in the
page's document, as 0.9.3 compared every request. The window is asked for its document, since
Firefox still gives the window of a document its frame has left. One rule stands around that view: a
body no one can type in that `seen` reads as itself, which is only one of a document around the
request's, the page's around the frame, counts as free for the request, as the page's own body
always has, since Chromium drops focus to the page's body from a frame the page hides while a
request asked inside it waits. The pieces keep that body as elsewhere, so a visitor's click on the
page around a frame still stays theirs as a piece in the frame closes. The React hooks take where
focus was from the request's module as they ask, so they read no focus of their own.

The listeners the controls' shared module adds as it loads, which note a visitor's presses for a
focus request, sit on the page's document, beside one there for focus entering an open shadow root
and one on the page's window for its blur. A frame of the page's own origin is heard only while a
piece is attached in it, or while a heading `useArrivalFocus` holds is drawn in it, on that frame's
document and on the document of each frame around it out to the page, as React Aria hears a window's
focus only once `addWindowFocusTracking` is called with an element inside it. Each document is held
by a count of the pieces in it, so it is heard once however many pieces it holds, and its listeners
come off with the last piece's takedown, or as the next piece is attached anywhere once its frame
has left the page without a takedown, as a panel lets go of a frame's document. In 0.9.9 these
listeners start only once a page loads `focusOnArrival` or `useArrivalFocus`, which hear then each
frame and shadow root a piece already holds, as record 13 has it, so a press made before then is
not heard. The listeners are
the module's one set, the same functions on each document, which the DOM keeps once however often
one is reached, so a document written anew with `open()`, which takes every listener off it, is
heard again as the next piece is attached in it. They tell an event by its type and its target by
its node type, and pass over a keydown with no key, as autofill sends. Neither the dialog nor the
panels read them. Hearing every frame of the page's origin from the page's load, by a walk of
`window.frames` as the module loaded, at each frame's load, on each blur and after each frame's
`pagehide`, with a bounded walk of the frames of the page's origin inside a frame of another origin,
was built in 0.9.4 and 0.9.6 and dropped in 0.9.6, since neither React Aria nor focus-trap hears a
frame a component never asked from, and none of the leading libraries reaches a frame inside a frame
of another origin. A press inside a frame that holds no piece, as a click in an iframe editor's
content, counts for no press of the page's, so a view it brings leaves focus where the visitor is,
which is the safe way to fail.

A press is meant to stand only while the page can hear what follows it. Where the page's window
loses focus while the page keeps it, or focus leaves a control of a frame a piece holds, heard by a
capture `focusout` on that frame's document, or by a `blur` on its window where the frame's body had
focus, as Safari and Firefox on macOS leave it after a press on a button, since the page's window
sees no blur as focus goes on from the frame into a frame inside it, focus is read through the one
reader a microtask later. Where the read ends on a frame that shows no document, one of another
origin or one sandboxed without `allow-same-origin`, the standing press is cleared, as a key that
moves focus clears it, counted as an input so a focus request called off cannot hand it back. Where
no input has been heard since, it is cleared too where the read ends inside a frame whose document
no piece holds. Where the read ends on the page after the page's window lost focus, or on the body
of the held frame focus left, it is read again a task later, since Firefox gives the body during the
blur by the order of the HTML standard's focus update steps, a frame's document reads its body until
the move is done, and a browser may still say the page has focus during the blur as the visitor
switches to another app or a sheet for a payment, a passkey or a file opens over the page. Then an
element of the page other than its body, as the host of a closed shadow root a frame sits in, clears
the press, while the body, or focus that has left the browser window, clears nothing. Focus a page
script moves into a frame that holds a piece leaves the press standing, since the next input there
is heard, though the view then leaves focus where the script put it, and so does a press made there
with no pause between down and up, as a tap in Firefox on Android or a screen reader's default
action makes it. A press made in a frame that has since gone on to another page, as a card form sent
to a bank's check, counts for nothing once that frame's window shows another document, told as a
view asks, with no listener on the frame's window, so a view the press brings leaves focus on the
frame the visitor is in. A press in a frame the press itself takes from the page, whose document
then has no window, still counts, as an overlay's Continue makes it. Once the last piece in a frame
is taken down, a press made there, or standing while focus is there, is cleared, since an input
there goes unheard from then on. A frame newly held has each open shadow root around its focus
heard, as the page's are as the kit loads. A document a piece holds whose frame left the page
without a takedown is let go as the next piece is attached or focus is next followed. A document
whose frames do not reach the page, as one inside a frame of another origin, is neither read nor
heard, even with a piece attached in it. A piece's element moved into another document after its
attach is taken down and attached again, as record 29 has it for the toast, since the documents it
is heard in are those it sat in as it was attached. A mousedown on the scrollbar of a frame of
another origin leaves focus on the page in Chromium and WebKit, measured with a scrollbar drawn
beside the content and held by a test, so a press stands through a scroll there as through a scroll
on the page. Firefox draws its scrollbars over the content in a run with no screen, where a press at
a frame's edge lands in the frame, focuses it and clears the press, so whether a scrollbar Firefox
draws beside the content takes focus was not probed, and no test holds it.

## Consequences

- A press on a panel's text puts focus on the panel in every engine, with no ring, since the base
  sheet draws none on an element with a tabindex of -1.
- In Safari's default settings the attached buttons and Closes are stops for Tab where the page's
  other buttons are not, as with the libraries that give their buttons a tabindex.
- A panel the page draws again while it is open takes its tabindexes as a press in it begins, before
  Safari decides where the press puts focus.
- Focus handed back scrolls the button into view, where React Aria, Radix, Ariakit and Headless
  UI's popover restore focus without scrolling, since a panel sits in the page's flow and its
  button may be off screen. A page's own focus request may ask not to scroll, and a handback never
  does.
- A focus that scrolls lays out the page once before it, which the browser's scroll would do
  anyway. The read comes before the focus, so a layout after it still drops the scroll in WebKit:
  a page's own `focus` listener that changes the page's flow above the control, and a change to the
  flow later in the task that hands focus back.
- The fallback after the buttons passes over anything with a tabindex of -1, so an open panel
  after the one closing does not take focus in its place. It is the one step that reads every
  element of the page that takes focus, so it is looked for only once the place a link went to and
  every button has refused focus, inside the same walk, and a close whose button takes focus
  searches nothing.
- TalkBack and VoiceOver on iOS are walked on a device before a release that changes this, since a
  focusable panel may be read as one stop, which no browser test shows.
- Back and Forward bring no focus in Safari before 26.2, every browser on iOS 18, and Firefox before
  147, where 0.9.8 brought it through `changed`, so there focus stays where the browser leaves it,
  and the accessibility notes give it as a known limit.
- Where Back draws no view that asks, a key a fetch changes within five seconds, with focus still
  where it was, takes focus, as a press's slow view does.
- A Back control on the page that goes back more than a tenth of a second after its press brings no
  focus to a view drawn for the first time, as the browser's Back does not, and the accessibility
  notes give it as a known limit. A mouse's back button pressed within a tenth of a second of a
  click on the page counts as that click.

Nearly every gap left in the frames a focus request hears fails safe, losing a press rather than
leaving one standing. Two do not:

- A frame in a closed shadow root entered from a heard frame, or entered from the page where a frame
  of the page's origin holds that closed root, leaves the press standing. The read ends on a host
  that is not in the window that lost focus, and nothing tells a closed host from an element the
  page moved focus to, so no guess is made.
- A frame rewritten with `open()` leaves the press standing while it is being written. Its document
  lost its listeners and is heard again from the load its `close()` gives.

What no fix reaches, each failing safe:

- A panel the page draws after attaching its button, in a root other than the one the button's panel
  was found in as it was attached, or the button's own where none was, is never found. Finding it
  would move the panel's state between roots inside a read, with every caller bound to read in
  order. A page attaches the button once its panel is drawn.

- A press inside a frame in a closed shadow root never counts. Nothing reaches its document, it is
  not in `window.frames`, and its load stays inside the root. Entering it from the page only clears
  the press. The only spec work near it, whatwg/dom#1287, would report a root being attached, not
  open it.
- A press inside a closed shadow root the kit has not read focus in reaches the page as a press on
  its host, which is no control, so the view it brings takes no focus. In a widget whose first node
  the kit reads through is in the view a press brings, that is the first press.
- A form a script submits inside an open shadow root that focus has not entered since the kit
  loaded, that no key or click has passed through and that holds no node the kit reads focus
  through never counts, since nothing tells the page the root is there before the submit, and a
  submit stays inside the root. So does a form inside an open root within a closed root the kit has
  not read focus in, whose inputs the page sees only as made on the closed root's host.
- A toast on the page that had focus inside a closed shadow root hands it back to the host, which
  takes none, so it goes on to the main content.
- In Firefox alone, a page script that moves focus to an element of the page just after focus enters
  a frame clears the press, since the read a task later ends on that element, which cannot be told
  from a closed shadow root's host.
- Nothing inside a frame of another origin is heard, as the HTML standard intends, and no proposal
  stands against it. A frame sandboxed without `allow-same-origin` counts as one. Entering it clears
  the press, so a press inside it never brings focus, and a `moveFocus` the page makes from it can
  still take focus from a field the visitor moved to inside it.
- A frame of the page's origin held inside a frame of another origin is neither read nor heard, as
  the platform keeps the page out of the outer frame, so focus there reads as the outer frame,
  entering it clears the press, and a toast or a dialog hands focus back to the outer frame rather
  than to the control inside.
- A press inside a frame of the page's origin that holds no piece, by the visitor or by a page
  script's `click()`, counts for nothing, and focus entering such a frame clears a standing press,
  so a view the press brings leaves focus where it is.
- A frame's next page is heard once a piece is attached in it, since the pieces of the page before
  it went with that page.
- A mousedown on the scrollbar of a frame that shows no document, where the scrollbar is drawn over
  the content, as Firefox draws it in a run with no screen, lands in the frame and focuses it, which
  clears the press, since a scroll there cannot be told from a click.
- A page script, or the frame itself, focusing a frame that shows no document clears the press.
- A screen reader's virtual cursor moving anywhere, on the page or in a frame, fires nothing, so a
  press stands while the visitor reads on, as on the page.
- A file chosen through a button that opens a hidden file field brings no focus, since the field
  stays, so the page says the result on the status line or calls `moveFocus` once it is drawn.
- A loading view that stays on the page keeps focus as the results arrive beside it, as a panel's
  heading does as a section loads into the panel, since nothing tells the two apart.
- Focus leaving the browser window cannot be shown in a run with no screen, so it rests on the
  standard.

## How it is tested

The path is in `packages/design-kit`.

- `e2e/focus-grid.spec.tsx`, in Chromium, WebKit and Firefox, runs each place focus can be against
  each piece that reads it, with each square's answer, the places a page cannot draw in, and each
  square that fails with the wrong answer its cause gives.
- `e2e/panel.spec.ts`, in Chromium, WebKit and Firefox, holds each case of the rule: the Close by
  key and pointer, a Done of the page's own that closes at once, waits, turns itself off or is drawn
  away, a link or a router that moves focus before or after the close, a link to a place outside the
  panel, focus the keyboard took out of the panel, a press in one panel that closes another, an
  outer and an inner panel closed by one press, Escape in a panel, on its button, in a field, after
  the page's own handler and in a dialog, the tabindexes the kit writes and those a page set, and,
  in WebKit, the Close tapped on a touch screen and a press on a button of the page's own outside
  any panel leaving it unfocused, so the tests above test Safari's way. Firefox sends Shift and Tab
  from a panel a press focused to the page's body, so in the case where the visitor goes back into
  the panel after a press outside, the test focuses the link itself there, and still finds focus
  handed to the button as the panel closes. It finds a close walks the page for what follows the
  panel where every button is off, stopping at the first stop that takes focus, and not where the
  button takes focus, and finds a key that is not Escape having its path read no more often with
  panels attached than with none.
- `e2e/teardown.spec.tsx`, in Chromium, WebKit and Firefox, closes a panel by Escape and by its
  Close alike once the button that opened it is let go, with focus on the first attached button and
  the button let go marked collapsed, by Escape once its button is drawn again, the only one among
  them too, hands it to a button in a shadow root, and closes it by neither once no attached button
  names it.
- For a dialog and a panel the page attaches inside a frame of its own origin, `e2e/dialog.spec.ts`
  finds focus handed back to the button in the frame that opened the dialog, pressed, by Enter or by
  Space, as an answer, Escape or the Close in its corner closes it, to a button the page made and
  moved into the frame too, and to the page's own button that opened it, handed the event, the
  button or nothing, and focus left on the page where a visitor moved it as the page closes the
  dialog. `e2e/panel.spec.ts` finds focus handed back to the button in the frame as the Close,
  Escape, a key on the button or the page's code closes the panel, to a button the page made and
  moved into the frame too, the panel in the frame and the page's panel of the same id kept apart,
  and focus sent to the place a link in the panel jumps to in a frame with an address of its own.
  `e2e/teardown.spec.tsx` finds focus left on the page where a visitor moved it as the page closes
  or takes down a dialog or a panel in the frame, a takedown handing focus back to the dialog's
  opener in the frame, and the listeners coming off the frame's document, and `e2e/leaks.spec.tsx`
  finds both listening in the frame and adding nothing to the page's document or window, the page
  and the frame back where they started, and the panels' listeners off a frame that left the page
  with no takedown.
- For focus a visitor put in another frame, `e2e/focus.spec.tsx` finds a focus request leaving an
  editor's body in a frame, editable or in design mode, and `e2e/dialog.spec.ts` finds a dialog of
  the page handing focus back to that editor, a dialog in a frame leaving focus on the page's body
  where a visitor clicked, a dialog of the page taken down with focus on a control in a frame it
  holds handing focus to its opener, and a dialog in a frame inside a frame handing focus to its
  button. `e2e/panel.spec.ts` finds a panel of the page leaving focus in a frame whose blank space a
  visitor clicked, handing focus to its button from a control in a frame it holds, and a panel in a
  frame inside a frame handing focus to its button.
- `e2e/shadow.spec.ts`, in Chromium, WebKit and Firefox, opens a widget's own panel beside its
  button inside an open shadow root and closes it by its corner Close and by Escape with focus back
  on its button, the page's panel with the same id untouched, hands focus on past the widget to the
  page's next control where its button is off, and starts a panel open as a button drawn again says
  once the one before it left the widget, and the focus grid opens and closes by Escape a panel
  inside a closed shadow root. It submits a form inside an open shadow root by Enter in its field,
  by Enter or Space once focus is on its submit button, by a pointer on that button, by a script
  after a click in the root, by a script after focus entered an open root inside a closed one, by
  its own field once a code is filled in with no key or click, by a script where its field had focus
  before the kit loaded on the page, and by a script beside a heading the kit reads focus through,
  and finds the view the submit draws for the first time taking focus each time, and focus left on
  the field of a frame holding no piece whose open root it had before the kit loaded, and the view
  taking focus where a heading outside that root holds the frame. A
  form a script submits in a root focus never entered brings its view with no focus, and the next
  submit after a click there brings focus. It also brings a view by a press inside a closed shadow
  root and finds its `useArrivalFocus` heading taking focus as the view first draws, focus left
  where the visitor moved first, a field the view focuses above or below its heading keeping focus,
  no focus taken once a Tab or a click on nothing follows the press, and, in a widget the kit was
  never handed a node of, no focus for the first press and focus from the next.
- `e2e/seen.spec.ts`, in Chromium, WebKit and Firefox, reads `seen` as a pure function over a page
  with a frame, a frame inside it, a frame beside it and a frame taken from the page, for an asker
  in each, and finds a kept place reading the same as the element, and the walk going on past a
  place in a frame whose own listener drops focus to the page's body. `e2e/focus.spec.tsx` finds a
  request asked with focus in a frame finding its id on the page and landing after the frame leaves
  the page, `e2e/toast.spec.tsx` a request landing as a toast hands focus back to a frame whose
  control has gone, and `e2e/dialog.spec.ts` a dialog of the page handing focus back to its opener
  in a frame where focus is handed to that frame with nothing in it. `scripts/controls.test.ts`
  finds that outside the focus module only the dialog, the toast and a focus request call the deep
  reader or the place it gives by name, beside the focus module and the shared one it sits in, so
  every other module reaches the deep read only through `seen`, as `seenNow`, `isFocused` and
  `mayHandBack` give it.
- For a stepper, a form, a group of cells and a focus request inside a frame,
  `e2e/stepper-takedown.spec.tsx`, in Chromium, WebKit and Firefox, finds a stepper's focused button
  kept shown as its value turns read only and focus handed to its value or its box in the frame as
  it is taken down. `e2e/form.spec.tsx`, in the three engines, finds a refused submit in the frame
  moving focus to the field in error, the kit's error drawn in the frame and describing the field,
  and the page's status line saying the refusal. `e2e/roving.spec.tsx`, in Chromium and WebKit,
  finds a grid in the frame taking its one stop and moving by its arrows, and focus handed on to the
  next cell where the one with focus is taken out, in a frame whose body can be typed in too.
  `e2e/table.spec.ts`, in the three engines, finds a link in a table inside the frame brought out
  from under its pinned column as the keyboard reaches it.
- `e2e/focus.spec.tsx`, in the three engines, finds a heading on the page that a widget's button in
  an open shadow root asks for by id taking focus as its view arrives, a widget's own id found in
  its shadow root before the same id on the page, a button in a nested shadow root finding the id in
  the root around it before the page's and an id only the page holds on the page, a request from a
  closed shadow root read as its host finding the page's element of an id the closed root shares and
  none of the closed root's own, a request asked with focus in a frame inside a shadow root finding
  its id on the page, a late request from `useFocusAfterDraw` by a component in a shadow root since
  gone finding an id only the page holds, and a page holding a form or a frame named host finding
  its id past one it lacks, with no hang and no page error. The open, the nested, the frame and the
  late request failed before the walk reached them, the own id and the nested failed against a walk
  that looks in the page's document first, and the named host held the page or threw.
  `scripts/controls.test.ts` finds no module of the controls asking `'host' in` a root.
- `e2e/focus.spec.tsx`, in the three engines, finds a request asked from one control of a frame
  leaving focus on another of that frame that the visitor moved to, asked through `moveFocus`,
  through `useFocusAfterDraw` and as a view's arrival through `useArrivalFocus`, a request given a
  control in a frame as `from` finding its id on the page, a request asked from inside a frame that
  loads another page before the request lands still landing, and a request asked from inside a
  frame the page hides landing where Chromium drops focus to the page's body.
- `e2e/focus.spec.tsx`, in the three engines, finds focus left in a frame where the visitor tabbed,
  or clicked a field and typed, after a press on the page that brought a view, focus left in a frame
  holding no piece that the page moved focus into after a press, which failed in each engine while
  every frame was heard, and the view taking focus where the frame holds a piece. It finds the press
  cleared, each failing before its rule, as focus goes on from a frame holding a piece into a frame
  of another origin inside it, and as such a frame's form goes on to a page of another origin with
  focus inside, and a frame of the page's origin inside one of another origin adding no listener and
  counting no press where a piece is attached in it. It finds the press cleared too where the
  frame's button pressed by pointer leaves the body with focus, which fails in WebKit without the
  window's blur, and once the frame's last piece is taken down after a press on it, and a view's
  heading taking focus for a press in a frame holding a piece that the press takes from the page. It
  finds focus left on a control pressed inside a frame holding no piece, a frame that loaded another
  page, a frame the page added inside a frame, a frame of the page whose page is still loading, a
  frame the page wrote with `open()` and an object showing a page of the page's origin, served by a
  server of the test's own, since Firefox loads an object's page past a test's routes. It finds a
  keydown with no key, sent on the page and in a frame, throwing nothing and counting for no input,
  and a frame's document heard once however many pieces are attached in it, until the last is taken
  down, with nothing added to the page's.
- `e2e/focus.spec.tsx`, in the three engines, finds focus left in a field of a frame inside an open
  shadow root that the visitor clicked and typed in after a press on the page, and never taken from
  that field where it was pressed with no pause between down and up, so the read in a microtask
  clears the press. It finds focus left where it is for a press on a button in such a frame holding
  no piece, first entered by that press or after a click there and on the page. It finds focus left
  in a frame inside a closed shadow root and in a frame of another origin the visitor clicked into
  after a press on the page, and in a frame whose form went on to a page of another origin with
  focus inside, and focus left where it is for a press in a frame holding no piece that the page
  added after its load whose page is still loading, and in a frame's next page before its load. It
  finds no page error as the page is left and gone back to. No engine puts the page in the back and
  forward cache under the test runner, where `pageshow` never reads `persisted`, so a page brought
  back from it rests on the standard.
- `e2e/frame-scrollbar.spec.ts`, in Chromium and WebKit, finds a press on the page standing through
  a mousedown on the scrollbar of a frame of another origin, with Playwright's flag that hides
  Chromium's scrollbars left off, and the frame unfocused. It does not run in Firefox, which draws
  no scrollbar beside the content in a run with no screen.
- `src/words.test.ts` finds a field's language read past a shadow root of a frame's, which the
  page's own class does not name, a document whose named properties hold a host taken for no shadow
  root, and a frame with no language of its own read in the page's.
- `scripts/controls.test.ts` finds the shallow reader, `activeOf`, called by no module but the one
  that defines it.
- `scripts/controls.test.ts` holds the controls to their budget.
- `e2e/focus.spec.tsx` moves focus to a target, an id or a fallback once a change is drawn, by the
  walk a closing panel hands focus back by.
- `e2e/focus.spec.tsx`, in the three engines, finds focus left where the visitor moved it by click
  or by key, or a script moved it, while the view a press asked for loaded, and the view's heading
  focused with no move and where the load removed the control pressed. It finds no focus moved for a
  key that changes past five seconds after a press, from the body after a press on a control that
  stays, or from a timer with no press standing. The view a file brings takes focus only where it
  removes the field, past five seconds too, files dropped focus the view they bring, and a select
  and a set of radios bring none. Results take focus in place of a loading view a second and six
  seconds after the press and drawn anew, and leave focus where the visitor moved it after the
  loading view took it, on a panel's heading as a section loads, on a loading view that stays, and
  on the body long after an error replaced the loading view. A place kept in the address takes focus
  as Back and Forward change it, while a view Back draws for the first time takes none. A heading
  Back changes in a transition that commits after a frame takes focus, and so does a data router's
  place drawn past five seconds after Back, whose drawing removes the link focus was on. What Back
  fetches takes none once the heading Back changed took focus or after a view Back drew for the
  first time, and where Back drew no view that asks, a key what Back fetches changes takes focus a
  second after and none six seconds after. Where Back's view was called off before it landed, a view
  asked a second later takes focus and one asked six seconds later none. Without the Navigation API,
  Back takes no focus and raises no error. A button slow to set the fragment keeps its press, a
  fragment a page script sets with no input takes no focus, and a press stands through a fragment a
  script sets as its view loads. A view a page's own Back control draws for the first time takes
  focus where the control goes back by `history.back()` or `navigation.back()` as it is pressed, and
  none where it goes back 300 milliseconds later, and a view Back draws for the first time a second
  after a press that drew nothing takes none. A form sent by Enter from its text field and a press
  on the icon inside a button bring focus past five seconds to the view that replaces them, and
  files dropped on the words of a drop zone that is off, or a picture dropped into an editable area,
  bring none. A picture dropped into an editable area while the view a press asked for loads counts
  as an input, so neither the view the drop draws nor the one the press asked for takes focus, and a
  form a file chosen in its field sends brings focus to the summary drawn beside it.
  `e2e/leaks.spec.tsx`, in Chromium, whose tools alone can collect what nothing holds, finds a frame
  the page removes once the last piece in it is let go after a press there collected. A view a poll
  draws long after a press by key or by click removed its control takes no focus from the body, and
  the view a press brings after its control left for a status line takes focus a second later and
  none six seconds later. The view a file chosen in a frame brings as it removes the field takes
  focus from the frame's body. Results take focus in place of a loading view that a Continue in an
  overlay frame drew as it removed the frame, since a view that takes a press lets go of its
  control, so the frame let go of after clears nothing. A file chosen in a field that is off, or
  files dropped on a drop zone that is off, bring no focus. `e2e/shadow.spec.ts` finds a file field
  and a drop zone inside an open shadow root doing the same, and focus left in an editable area
  inside a closed shadow root as a picture dropped into it, or on a drop zone that is off there,
  changes a view.
- `e2e/focus.spec.tsx`, in the three engines, finds a fallback and the main content focused far
  above the target without scrolling the page where asked, and the same fallback scrolled into view
  where not, read after the same wait, a target below the fold focused in place with `true` and
  scrolled into view with `'fallbacks'`, a row removed through `useFocusAfterDraw` handing focus to
  its list's heading in place, and an app frame's body focused without scrolling it or the page,
  asked or not.
- `e2e/panel.spec.ts`, in Chromium, WebKit and Firefox, finds a panel closing with the page
  scrolled past it scrolling its button into view, on a page that scrolls smoothly too.
  `e2e/toast.spec.tsx`, in the same engines, finds a toast leaving a page scrolled to its end
  scrolling the control focus goes back to into view. Each reads again two frames later, so a
  scroll dropped after it lands would show, and each fails in WebKit without the read.
  `e2e/dialog.spec.ts`, in the same engines, finds a dialog opened far down the page scrolling its
  opener into view as it closes, where the page styles its scrollbar so WebKit draws it beside the
  content.

## Amendments

- 0.9.0: for `moveFocus`, which falls back by the same walk.
- 0.9.3: for a button let go while its panel is open, and by record 23, under which the toast and a
  dialog taken down by its signal hand focus back by this rule.
- 0.9.4: for a search of the page made only once every button refuses focus, by record 29, under
  which F8 moves focus to a shown toast's action and back, and for a dialog, a panel, a stepper, a
  form and a group of cells the page attaches inside a frame, a focus request asked with focus
  inside one, the presses and keys inside one that a focus request hears, a press cleared as focus
  enters a frame nothing can hear, and an id a focus request looks for in each root outward from
  where focus was.
- 0.9.5: for the presses and keys inside a closed shadow root the kit has read focus in, heard on
  the root with the control pressed, so a view a press there draws for the first time reads where
  focus was through that control, and for a submit inside an open shadow root, heard on the root
  once focus has entered it, as the kit loads where focus already sits in it on the page, once a key
  or a click has passed through it, or once the kit reads focus through a node in it, an open root
  inside a closed one the kit hears among them, since a submit never leaves the root its form is in.
- 0.9.6: for a frame of the page's origin heard only while a piece is attached in it, with focus in
  such a frame inside a frame of another origin read as that outer frame, as the page reads it.
- 0.9.9: for the presses heard only once a page loads what asks for focus on arrival, for a focus
  request a page asks to land without scrolling, for a scroll to the place focus goes that WebKit no
  longer drops, and for a view that loads after a press, which compares focus with where it was at
  the press, with Back and Forward, a file chosen and files dropped heard as presses, and a press
  handed on to the place focus landed.
- 0.9.17: a panel under its button, by record 53, hands focus back by the browser's own rule for a
  popover, not by this one.
- 0.9.18: for a refused form's field, which the form scrolls into view itself and focuses without
  the browser's scroll, by record 21, so the default scroll and the read before it no longer apply
  to it.
- 0.10.0: for a panel whose button sits in an open popover, as a tool's does in a toolbar's sheet,
  by records 53 and 66, which `attachPopover` hands back to its button itself where focus was in
  it, since the browser hands focus back only from the first popover open in a stack. A press
  outside hands nothing back, since the browser leaves focus where the press lands.
