# AGENTS.md

This repository holds the AU BTECH AI Business Case Canvas, a browser tool in which student teams assess an AI business case on the 33A AI Design Sprint worksheet using the 33A AI Cards. It is used on projectors, laptops, tablets and phones in class, so every change must work with mouse, trackpad, touch and keyboard. These instructions apply to every human and AI contributor; Claude Code loads them through `.claude/CLAUDE.md`.

## Codebase rules

Three rules are non-negotiable, and two of them are enforced automatically by `.claude/hooks/line-limit.sh`, which runs as a Claude Code hook after every edit and as the `line-limit` GitHub Action on every push and pull request.

| Rule | What it means | Enforced by |
|---|---|---|
| Max 300 lines per file | No tracked file may exceed 300 lines. When a file approaches the limit, simplify before you add. | Hook + CI |
| Comments only at the top of a file | Each file opens with one header comment that says what the file is for. There are no function comments, inline comments or commented-out code anywhere else. Names should explain the code. | Hook + CI |
| The app lives in three files | `index.html` (markup, worksheet frame, deck data), `app.css` (all styles) and `app.js` (all logic). Do not add a fourth source file or a build step. Content such as cases lives in `case_examples/*.json`. | Review |

## Running and testing

There is no build. Serve the folder over http, because the cases are loaded with `fetch`: run `python3 -m http.server 8000` and open `http://localhost:8000`. Before opening a pull request, check the app at a desktop (1440×900), tablet (iPad) and phone (iPhone) viewport with no console errors, and run `bash .claude/hooks/line-limit.sh`. Third-party libraries come from jsDelivr with a pinned version (Lucide icons, html-to-image for exports and PeerJS for live rooms) and must never be referenced as `@latest`.

## Design rules

The tool should feel like Miro: a dotted, infinite canvas with floating white toolbars in fixed corners, where the 33A worksheet is a frame on the board. The table below records the UX laws and standards that the design follows. Use it when you review a change.

| Principle | How the canvas applies it |
|---|---|
| Jakob's law | Miro's layout conventions: board bar top-left, creation bar on the left, collaboration bar top-right, zoom controls bottom-right. |
| Fitts's law and WCAG 2.2 SC 2.5.8 | Interactive targets are at least 24×24 CSS px (AA). Toolbar buttons are 40 px, or 44 px on touch screens. The deck sits next to the board, so drag distances stay short. |
| Hick's law and Miller's law | One deck tab at a time, each with at most 18 cards. The friction zone accepts 1–3 cards and the AI capability zone exactly one. |
| Law of common region and proximity | Each step lives inside a coloured zone with its yellow step badge. The three columns read as before, how and after. |
| Doherty threshold (<400 ms) | All interactions are local and render instantly. Sync messages are sent after rendering, never before. |
| Goal-gradient and Zeigarnik effects | The step navigator shows which of the 11 steps are filled and which are still open. |
| Contrast (WCAG 1.4.3) | Text is at least 4.5:1. Card text colour is computed from the 33A card colour's luminance, so the light cards get dark text. |
| Readability | Card titles aim for 12 words or fewer and process lines for 15 or fewer. The insights panel scores the board with LIX (Björnsson) and the Flesch–Kincaid grade. |

## Commits and pull requests

Keep commits focused and write messages in the imperative mood. Every commit made on Philip Lau's behalf ends with the trailer `Co-authored-by: Philip Lau <philip15@live.dk>`. Record every product or technical decision in `FEATURE_MAP.md` in the same commit that implements it.
