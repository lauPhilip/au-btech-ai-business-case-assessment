# Claude Code project memory

@../AGENTS.md

When you work in this repository, read `FEATURE_MAP.md` before you change behaviour, and add a row to its decision log for every decision you make. The `PostToolUse` hook in `.claude/settings.json` runs `.claude/hooks/line-limit.sh` after each edit. If it reports a file over 300 lines, or a comment below a file's header, fix that before you continue.
