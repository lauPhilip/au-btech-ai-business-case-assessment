# AI Business Case Canvas

<img src="favicon.svg" alt="" width="48" height="48">

The AI Business Case Canvas is a browser tool in which student teams build and assess an AI business case in eleven steps on the 33A AI Design Sprint worksheet, using the 33A AI Cards. It was made at AU BTECH, the Department of Business Development and Technology at Aarhus University. It runs on laptops, tablets, phones and classroom projectors, needs no account, and works offline after the first visit.

A team moves from **before** (today's manual process, its friction and the people involved), through **how** (one of the 13 AI capability cards, the human–AI handoff and the data it needs), to **after** (the new process, the value and the output), and closes with the ethics cards and concrete guardrails. The canvas coaches the team along the way: the Case check flags the classic mistakes, such as an AI without data or without human control, and scores the team's writing for readability.

## What it offers

| For | What they get |
|---|---|
| Students | A Miro-like board where cards are tapped or dragged into the 11 steps, sticky notes for brainstorming, their own cards they can edit in place, process lines they can reorder by dragging the number, undo, a step bar that shows progress, and a Case check with tips and a LIX readability score |
| Teams | Live rooms by code or invite link, so several devices edit one board in real time with named cursors, teammates' initials on the Live button, and an optional room password |
| Teachers | Nine example cases on their own gallery page (including an anti-pattern for discussion), a facilitator panel with a shared step timer, present mode and dot-voting, and exports as PNG, SVG and a Markdown report with an executive summary |
| Managers | An optional business-numbers frame (today, with AI, investment, running cost, feasibility, risk and recommendation) that opens the report |
| Everyone | An English or Danish interface, keyboard support and screen-reader announcements, WCAG 2.2 AA contrast, and offline use after the first visit |

## Running it

The app is plain HTML, CSS and JavaScript with no build step and no dependencies. Serve the folder over http and open it:

```
python3 -m http.server 8000
```

Then visit `http://localhost:8000` for the landing page, `http://localhost:8000/examples.html` for the example cases, or `http://localhost:8000/canvas.html` for the canvas. Any static host works, including GitHub Pages: enable Pages for the default branch in the repository settings and the site is live at `https://<owner>.github.io/<repository>/`.

Live rooms use the free public PeerJS broker to introduce browsers to each other; the board itself travels directly between them over encrypted WebRTC. A university that prefers its own broker can run `npx peerjs --port 9000` on a server and add `?broker=host:port` to the canvas URL.

## Tests

The browser tests use Playwright and cover the landing page, placing and dragging cards, the 33A rules, sticky notes, undo, the Case check, validation of malformed files, reload, export, a two-device live room with and without a password, facilitator mode, the Danish interface, offline mode and an axe-core WCAG 2.2 AA scan, on desktop and phone sizes.

```
npm install
npx playwright install chromium
npm test
```

CI runs the tests on every push and pull request, together with the repository rules below.

## How the repository works

| Document | What it holds |
|---|---|
| [`AGENTS.md`](AGENTS.md) | The rules for every contributor, human or AI: at most 300 lines per file (split rather than squeeze), comments only at the top of a file, tagged commit messages such as `(add):`, the product principle of simplicity, the visual identity and the UX laws the design follows |
| [`FEATURE_MAP.md`](FEATURE_MAP.md) | Every feature with where it lives, and a numbered log of every product and technical decision with its reason and the alternatives considered |
| [`.claude/`](.claude) | Claude Code's project memory and a hook that enforces the line and comment rules after every edit |

## Credits

The worksheet, the 11 steps and the AI Cards come from the 33A AI Design Sprint method. The canvas was built at AU BTECH, Aarhus University, for teaching AI business case assessment.
