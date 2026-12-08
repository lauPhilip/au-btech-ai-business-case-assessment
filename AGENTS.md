# AGENTS.md

This repository holds the AU BTECH AI Business Case Canvas, a browser tool in which student teams assess an AI business case on the 33A AI Design Sprint worksheet using the 33A AI Cards. It is used on projectors, laptops, tablets and phones in class, so every change must work with mouse, trackpad, touch and keyboard. These instructions apply to every human and AI contributor; Claude Code loads them through `.claude/CLAUDE.md`.

## Codebase rules

Three rules shape the codebase, and two of them are enforced automatically by `.claude/hooks/line-limit.sh`, which runs as a Claude Code hook after every edit and as the `line-limit` GitHub Action on every push and pull request.

| Rule | What it means | Enforced by |
|---|---|---|
| 300 lines per file is a split signal | No tracked file may exceed 300 lines. When a file approaches the limit, look for the seam where it naturally divides and split it into two files with one clear purpose each. Never compress code (stacked statements, clever default parameters, long one-liners) just to stay under the limit; readable code that is split is always preferred. | Hook + CI (the limit); review (the split) |
| Comments only at the top of a file | Each file opens with one header comment that says what the file is for and how it relates to its sibling files. There are no function comments, inline comments or commented-out code anywhere else. Names should explain the code. | Hook + CI |
| Few, purposeful files with no build step | The app is plain HTML, CSS and JavaScript served as-is. Add a file only when the split rule above calls for it, and record the new seam in the file map below and in `FEATURE_MAP.md`. | Review |

The current files and their seams are listed below. Scripts are classic (non-module) scripts loaded with `defer` in this order, so later files may use the helpers and state of earlier ones, and start-up work runs on `DOMContentLoaded`.

| File | Purpose |
|---|---|
| `index.html` | The landing page: a one-line pitch, the ways in (continue, start, example, join a room) and screenshots of the canvas |
| `landing.css` | Landing page styles |
| `examples.html`, `examples.js` | The example-case gallery, kept apart from the canvas: lists the cases from `case_examples/index.json` and opens one on the canvas |
| `canvas.html` | The canvas page: markup, the 33A worksheet frame and the dialogs. Accepts `?case=<name>`, `?join` and `?room=<code>` |
| `app.css` | Canvas page styles and design tokens |
| `favicon.svg` | The mark, used as favicon and logo |
| `cards.js` | The card library (data only): the 33A AI and ethics cards, and role, friction, resource, value and output cards for many sectors. Each card's `s` field lists its sectors for the deck search. Keep one card per line |
| `state.js` | The data model: shared helpers, board state, validation of anything loaded or received, persistence, undo history and the readability formulas |
| `app.js` | The board interface: rendering, 33A placement rules, cases and files, actions and start-up |
| `input.js` | Keyboard and form input: shortcuts, typing into lines, notes, cards and fields, line reordering, the custom-card form, board files and joining a room |
| `coach.js` | Coaching: the case health check rules and the Case check chip and panel, including the readability score |
| `canvas.js` | The canvas surface: camera, pan and zoom gestures, drag and drop, and image export |
| `facilitate.js` | Teacher tools: the step timer shared with the room, present mode and dot-voting on sticky notes |
| `live.js` | Live rooms: peer-to-peer sync with PeerJS, the optional room password, patches, cursors and announcements |
| `sw.js` | Offline support: precaches the app, cases and pinned libraries, and serves them stale-while-revalidate. Add new app files and cases to its lists |
| `case_examples/*.json` | Teaching cases, plus `index.json`, the manifest the gallery reads. A new case needs a manifest entry and a line in `sw.js` |
| `docs/` | Images of the real canvas: `canvas.gif` for the README, and `canvas-desktop.webp` and `canvas-phone.webp` for the landing page. Re-capture them when the canvas changes visibly |
| `tests/`, `playwright.config.ts`, `package.json` | Browser tests only. The app never depends on them. |

## Running and testing

There is no build. Serve the folder over http, because the cases are loaded with `fetch`: run `python3 -m http.server 8000` and open `http://localhost:8000` (the landing page) or `http://localhost:8000/canvas.html` (the canvas). Before opening a pull request, run `npm install` once, then `npm test` (Playwright tests on desktop and phone sizes: landing flows, board interactions, validation, export, a two-device live room on a local broker, and an axe-core WCAG 2.2 AA scan), and `bash .claude/hooks/line-limit.sh`. CI runs both. Locally you can point the tests at an installed Chrome with `CHROME_PATH=/path/to/chrome npm test`. Every bug fix comes with a test that would have caught it. The service worker serves cached files first, so during development use a hard reload or DevTools' "Bypass for network" to see your changes immediately. Third-party libraries come from jsDelivr with a pinned version (Lucide icons, html-to-image for exports and PeerJS for live rooms) and must never be referenced as `@latest`.

## Product principle

Students and teachers must find the canvas simple. Every task has one obvious way to do it. New capabilities are opt-in and stay out of sight until someone needs them, and nothing is added to the default screen without merging or removing something else. When a feature and simplicity conflict, simplicity wins, and the trade-off is logged in `FEATURE_MAP.md`.

## Design rules

The tool works like Miro (a dotted, infinite canvas with floating white toolbars in fixed corners, where the 33A worksheet is a frame on the board), but it looks like itself. Its identity comes from the 33A worksheet, not from Miro or from sibling AU BTECH tools such as TraceableAI.

| Identity element | Value |
|---|---|
| Mark | `favicon.svg`: three columns (before, how, after) with the middle one highlighted, the ethics bar under them, and a yellow step badge |
| Brand slate (buttons, focus, selection) | `#1f5a80`, hover `#174564`, soft `#e5eef5` |
| Ink and page | Ink `#102a3c`, secondary `#3a5163`, page `#f3f5f7`, lines `#dfe5ea` |
| Signature accent | Step-badge yellow `#ffe500`, used for steps and progress only |
| Worksheet colours | Header `#235272`, rows `#d2d7dd` `#e7eaee` `#d5dade`, ethics `#3788c7` and `#d0e0f0`, and the 13 official AI-card colours, never restyled |
| Type | The system font stack, so pages render instantly and offline |

The table below records the UX laws and standards that the design follows. Use it when you review a change.

| Principle | How the canvas applies it |
|---|---|
| Jakob's law | Miro's layout conventions: board bar top-left, creation bar on the left, collaboration bar top-right, zoom controls bottom-right. |
| Fitts's law and WCAG 2.2 SC 2.5.8 | Interactive targets are at least 24×24 CSS px (AA). Toolbar buttons are 40 px, or 44 px on touch screens. The deck sits next to the board, so drag distances stay short. |
| Hick's law and Miller's law | The deck shows only the cards for the current step, and a search box narrows a large deck to a few cards (by title, description or sector). The friction zone accepts 1–3 cards and the AI capability zone exactly one. |
| Law of common region and proximity | Each step lives inside a coloured zone with its yellow step badge. The three columns read as before, how and after. |
| Doherty threshold (<400 ms) | All interactions are local and render instantly. Sync messages are sent after rendering, never before. |
| Goal-gradient and Zeigarnik effects | The step track in the deck panel groups the 11 steps as before, how, after and ethics, and shows which are filled and which are still open. |
| Contrast (WCAG 1.4.3) | Text is at least 4.5:1. Card text colour is computed from the 33A card colour's luminance, so the light cards get dark text. |
| Semantic zoom | Below 85 % zoom the board switches to an overview: titles and process lines are drawn larger, and descriptions and edit buttons are hidden, so text stays readable and nothing tiny can be mis-tapped. |
| Readability | Card titles aim for 12 words or fewer and process lines for 15 or fewer. The Case check panel scores the team's text with LIX (Björnsson) and the Flesch–Kincaid grade, next to the health-check tips. |

## Commits and pull requests

Every commit subject starts with a tag in parentheses, a colon and a space, followed by an imperative summary, for example `(add): sticky notes that drop into zones`. CI checks the subjects of every commit in a pull request. Keep commits focused.

| Tag | Use it for |
|---|---|
| `(add)` | A new feature, file or case |
| `(fix)` | A bug fix |
| `(update)` | A change to existing behaviour, content or design |
| `(refactor)` | Restructuring with no change in behaviour, such as a file split |
| `(remove)` | Deleting a feature, file or content |
| `(docs)` | Documentation only, such as `AGENTS.md` or `FEATURE_MAP.md` |
| `(test)` | Tests only |
| `(chore)` | Tooling, CI and configuration |

Every commit made on Philip Lau's behalf ends with the trailer `Co-authored-by: Philip Lau <philip15@live.dk>`. Record every product or technical decision in `FEATURE_MAP.md` in the same commit that implements it.
