# Claude Code project memory

@../AGENTS.md

When you work in this repository, read `FEATURE_MAP.md` before you change behaviour, and add a row to its decision log for every decision you make. The `PostToolUse` hook in `.claude/settings.json` runs `.claude/hooks/line-limit.sh` after each edit. If it reports a file over 300 lines, split that file into two along a clear seam (never squeeze the code), and if it reports a comment below a file's header, move or remove it before you continue.

Start every commit subject with a tag from `AGENTS.md`, for example `(fix): keep stickies when a patch is malformed`.
