# Feature map and decision log

This file is the single place to see what the canvas does, where each feature lives, and why it was built that way. Update the feature table when a feature lands, and add a row to the decision log for every product or technical decision, in the same commit that implements it.

## Features

| Feature | Status | Where | Commit |
|---|---|---|---|
| 33A worksheet frame with 11 zones, yellow step badges and the before, how and after columns | Done | `index.html` `#frame`, `app.css` | 1 |
| Card deck with 13 AI capability, 18 ethics, role, friction, resource and value/output cards | Done | `index.html` `#decks`, `app.js` `renderDeck` | 1 |
| Tap a card to place it in the selected zone, enforcing one AI card and at most three friction cards | Done | `app.js` `place` | 1 |
| Editable process lines (steps 1, 5, 7 and 11) that grow with their text | Done | `app.js` `renderZone` | 1 |
| Custom cards with a live word count | Done | `app.js` `#custom` handlers | 1 |
| Case library loaded from `case_examples/*.json`, plus a blank board | Done | `app.js` `loadCase` | 1 |
| Autosave to the browser, JSON save/open, Markdown report copied to the clipboard | Done | `app.js` `ACT` | 1 |
| Miro chrome: board bar, creation bar, collaboration bar, zoom bar and a collapsible card deck | Done | `index.html` `.bar`, `app.css` | 3 |
| Step navigator for steps 1–11 that marks filled steps, with previous/next and zoom to the step | Done | `app.js` `renderSteps` | 3 |
| Phone layout: the deck becomes a horizontal bottom sheet and the camera opens on the active step | Done | `app.css` media query, `app.js` `home` | 3 |
| Drag and drop with mouse, pen or touch: deck to zone, zone to zone, and zone back to the deck to remove | Done | `app.js` `drop` and drag handlers | 4 |
| Placement rules: AI capability cards only in step 4, ethics cards only in step 10, other cards anywhere; process zones accept any card as a text line | Done | `app.js` `drop` | 4 |
| Sticky notes on the canvas: add, type, recolour by rotation, move by the grip, delete, and drop into a zone to turn into a card or process line | Done | `app.js` `renderStickies`, `dropSticky` | 5 |
| Undo and redo (100 steps) from the creation bar, Ctrl/⌘+Z and Ctrl/⌘+Shift+Z or Ctrl+Y | Done | `app.js` `record`, `undo` | 6 |
| Keyboard shortcuts: N sticky, C cards, F focus, 0 fit, + and − zoom, ← and → steps, ? help | Done | `app.js` `KEYS` | 6 |
| Live readability score in the board bar (LIX band, Flesch–Kincaid grade on hover), lines over 15 words marked, and the score included in the Markdown report | Done | `app.js` `readability`, `renderScore` | 7 |
| Focus and caret survive re-renders, so edits by a teammate or an undo do not interrupt typing | Done | `app.js` `renderAll` | 7 |
| Export the worksheet as a 2× PNG (3000 px wide) or a scalable SVG, without × and "+ Add line" controls or the selection outline | Done | `app.js` `exportImage` | 8 |
| Infinite canvas: drag to pan, two-finger and trackpad pinch, ctrl/⌘-wheel zoom, Safari gesture zoom, fit to screen | Done | `app.js` camera section, `.zoom-bar` | 2 |

## Decision log

| # | Decision | Why | Alternatives considered |
|---|---|---|---|
| 1 | Split the 2,150-line single file into `index.html`, `app.css` and `app.js`, each capped at 300 lines. | The owner asked for 2–3 files with a 300-line cap. Separating markup, style and logic keeps each concern reviewable. | One file (too large); a bundler (adds a build step that teachers cannot run). |
| 2 | Drop the Tailwind Play CDN and Google Fonts in favour of hand-written CSS with design tokens and the system font stack. | The Play CDN is not meant for production and compiles in the browser. The system fonts render instantly, work offline in class and avoid sending student IP addresses to Google. | Keep Tailwind (bloats markup and breaks the line budget). |
| 3 | Keep the deck data as JSON inside `index.html`, and move the two inline-only templates into `case_examples/`. | Content is data, not logic, so this frees `app.js` lines for behaviour. Every case now uses one format and one loader. | A `decks.json` file (would be a fourth app file). |
| 4 | Compute card text colour from the background luminance (WCAG relative luminance, threshold 0.179). | White text on the light 33A cards (#1 gold, #13 lime) fails 4.5:1 contrast. This keeps the official colours and stays readable. | Darken the card colours (would break fidelity to the physical 33A deck). |
| 5 | Use event delegation with `data-act` attributes, not inline `onclick` handlers. | Fewer lines, no globals, and markup stays declarative. | Inline handlers (the old approach, which mixed concerns). |
| 6 | Allow comments only at the top of a file, enforced by `.claude/hooks/line-limit.sh` locally and in CI. | The owner's codebase rule: names should explain the code, and the header explains the file. | Convention only (drifts without enforcement). |
| 7 | Pin CDN libraries to exact versions on jsDelivr. | The old `lucide@latest` could break the classroom tool without any change in this repository. | Vendoring the libraries (would add files beyond the agreed three). |
| 8 | Use auto-growing text areas for process lines, not single-line inputs. | Long steps were clipped. Readers need to see the whole line to judge it. | Fixed-height inputs with tooltips (hides content). |
| 9 | Render the worksheet as a DOM frame inside a CSS-transformed world, not as an SVG or canvas element. | Text stays selectable, editable, accessible and crisp at every zoom level, and the layout stays in CSS grid. One `transform` per frame keeps panning under the Doherty threshold. | `<canvas>` (would need custom text editing and hit-testing); SVG `foreignObject` (Safari quirks). |
| 10 | Pan with plain wheel or trackpad scroll, and zoom with ctrl/⌘-wheel, a pinch or the zoom bar. | Trackpads send pinch as ctrl-wheel, so this matches Miro's trackpad behaviour without guessing the device. | Wheel always zooms (makes panning on a trackpad frustrating). |
| 11 | Track pointer events in a map, so one finger pans and two fingers pinch and pan at the same time. | One code path for mouse, pen and touch, with no gesture library. | Hammer.js (an extra dependency); separate touch handlers (duplicated logic). |
| 12 | Fit the camera to the area the deck leaves free, read from the deck's actual position. | The same function works when the deck is a side panel and when it is a bottom sheet. | Hard-coded offsets per breakpoint. |
| 13 | Lay out the chrome as Miro does: board bar top-left, creation bar on the left, collaboration bar top-right, and zoom with the step navigator along the bottom. | Jakob's law says students already know Miro, so the tool should feel familiar on first use. | A classic app header (the old design, which used vertical space that the board needs). |
| 14 | Add a step navigator that shows filled steps in yellow and counts progress ("6 of 11 steps"). | Goal-gradient and Zeigarnik effects: visible progress pulls teams through the open steps. It also gives phones one-tap navigation between zones. | A minimap (shows location but not progress, and costs more lines). |
| 15 | On phones, open on the active step instead of fitting the whole board. | A 1,500-px frame fitted to a 390-px screen gives unreadable text at about 17 % zoom. | Reflowing the frame into one column (would break the spatial before, how, after model of the worksheet). |
| 16 | Make the deck a horizontal, snap-scrolling bottom sheet on phones with `touch-action: pan-x`. | Vertical swipes on a card are free to become drags towards the board in commit 4, and horizontal swipes browse the deck. | A vertical list (scrolling and dragging would fight over the same gesture). |
| 17 | Build drag and drop on Pointer Events with a floating ghost, not the HTML5 drag-and-drop API. | HTML5 `dragstart` does not fire on iOS or Android touch, and the old app could not place cards by drag on tablets. A single pointer path covers mouse, pen and touch. | A touch polyfill (an extra dependency for a partial fix). |
| 18 | Start a drag only after 6 px of movement, and otherwise treat the gesture as a tap that places the card in the selected zone. | Fitts's law: tap-to-place needs no precise travel on small screens. The threshold stops jittery taps from becoming drags. | Long-press to drag (slow, and hard to discover). |
| 19 | Remove a placed card by dragging it back onto the deck, in addition to its × button. | It mirrors the physical 33A deck (put the card back) and gives a large drop target. | × only (a small target on touch screens). |
| 20 | Validate a move before taking the card out of its source zone, and restore it if the target rejects it. | No card is lost when a zone is full (friction max 3) or of the wrong type. | Move first, then report the error (loses data). |
| 21 | Make sticky notes free-floating on the board (outside the 33A structure) and let teams promote them by dropping them into a zone. | This mirrors how 33A sprints use real sticky notes: brainstorm first, then commit ideas to the worksheet. It is the core Miro gesture. | Stickies only inside zones (no room to brainstorm); a separate brainstorm panel (adds chrome). |
| 22 | Move stickies by a 28-px grip strip, not by dragging the whole note. | The text area fills the note, so tapping it must edit rather than drag. The grip is a clear, Fitts-friendly handle that also works on touch screens. | Double-click or tap to edit, as in Miro (hard to discover on touch). |
| 23 | Refuse stickies in steps 4 and 10. | Those steps must use the official 33A AI capability and ethics cards. A custom card with a clear label is still available from the deck. | Allow anything (weakens the method). |
| 24 | Implement undo as whole-board JSON snapshots, keeping 100. | A board is a few kilobytes, so snapshots are cheap and impossible to get wrong, unlike per-operation inverse commands. The same snapshot string later tells sync what changed. | A command pattern (more code, and every new action needs an inverse). |
| 25 | Batch typing into one undo step after 600 ms of rest, while still saving every keystroke to the browser. | Undo then removes a whole edit instead of single letters, and nothing is lost if the tab closes. | A snapshot per keystroke (floods the history); no typing undo (surprising). |
| 26 | Use single-key shortcuts without modifiers, and ignore them while a field has focus. | This follows Miro's conventions (N for a sticky note) and does not collide with typing. Every shortcut also has a visible button, so touch users lose nothing. | Modifier-only shortcuts (clash with browser shortcuts). |
| 27 | Hide the keyboard-help button on phones and touch screens. | It is useless without a keyboard, and it frees space for the step navigator (Hick's law). | Always show it. |
| 28 | Score readability with LIX as the headline and Flesch–Kincaid grade as the secondary number. | LIX (Björnsson, 1968) counts words per sentence and the share of words over six letters, so it works in both Danish and English, which matters for Aarhus University students. Flesch–Kincaid needs English syllable counts, so it is shown only as a secondary hint. | Flesch Reading Ease only (English only); no formula (the old pill was an empty placeholder). |
| 29 | Score only the text the team wrote (process lines and custom cards), not the official 33A deck text. | The score should coach the team's own writing. Deck text is fixed and would dilute the signal. | Score everything on the board. |
| 30 | Use the standard five-band LIX scale (under 25 very easy, 25–34 easy, 35–44 medium, 45–54 hard, 55+ very hard), and warn at 55+ or when any line is over 15 words. | Concise English business phrases score in the high 40s because of long technical words. Warning there would teach teams to ignore the chip. | Warn from 40 (constant warnings in English). |
| 31 | Mark long lines with an orange outline and a "> 15 words" label, not with a blocking validation. | Von Restorff effect: one salient outlier draws attention without stopping the team's flow. | Prevent saving (hostile in a workshop). |
| 32 | Export images with html-to-image (pinned 1.11.11), loaded lazily on the first export. | The old 330-line hand-written SVG generator duplicated the whole layout and was the code path that crashed. Rendering the real DOM keeps exports identical to the screen. Lazy loading keeps the first paint fast. | Keep the custom SVG generator (does not fit the line budget, and drifts from the UI); html2canvas (no SVG output). |
| 33 | Export only the 33A frame, not stickies or toolbars. | The exported image goes into reports and slides, where the worksheet is the deliverable. Stickies are working material. | Export the whole viewport (includes chrome and clutter). |
| 34 | Hide editing affordances during export with a filter and an `exporting` body class, not by re-rendering. | It is instant, cannot lose state, and avoids the CSS transition that still showed the outline in the first attempt. | Re-render without selection (slower, and the transition still shows). |
