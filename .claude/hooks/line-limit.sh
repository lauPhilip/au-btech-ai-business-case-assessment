#!/usr/bin/env bash
# Enforces the AGENTS.md codebase rules: max 300 lines per file, and comments only in a file's header (first 3 lines).
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel)}" || exit 1
limit=300; fail=0
while IFS= read -r f; do
  [ -f "$f" ] || continue
  grep -Iq . "$f" || continue
  n=$(wc -l < "$f")
  if [ "$n" -gt "$limit" ]; then echo "✗ $f has $n lines (max $limit). Split it into two files along a clear seam instead of compressing code; see AGENTS.md." >&2; fail=1; fi
  case "$f" in
    *.js|*.mjs|*.ts|*.css) pat='^\s*(//|/\*)' ;;
    *.html) pat='<!--' ;;
    *) continue ;;
  esac
  hits=$(grep -nE "$pat" "$f" | awk -F: '$1 > 3 {print $1}' | tr '\n' ' ')
  if [ -n "$hits" ]; then echo "✗ $f has comments below its header on line(s) $hits; comments belong only at the top of a file." >&2; fail=1; fi
done < <(git ls-files --cached --others --exclude-standard)
[ "$fail" -eq 0 ] && echo "✓ line-limit and comment rules pass"
exit $(( fail ? 2 : 0 ))
