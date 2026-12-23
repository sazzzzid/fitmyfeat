#!/usr/bin/env bash
# PostToolUse hook (Bash). When a commit, merge, pull, cherry-pick or revert
# has just landed on main, tell Claude to bring docs/arch.md up to date.
# Silent on every other branch and every other command.
set -euo pipefail

cmd=$(jq -r '.tool_input.command // empty')
printf '%s' "$cmd" | grep -Eq '(^|[^[:alnum:]_-])git[[:space:]].*(commit|merge|pull|cherry-pick|revert)' || exit 0

cd "${CLAUDE_PROJECT_DIR:-.}"

[ "$(git rev-parse --abbrev-ref HEAD 2>/dev/null)" = "main" ] || exit 0

# The last HEAD move must be a commit/merge/pull and must have just happened,
# so a failed "nothing to commit" or an unrelated git command does not fire.
git reflog -1 --format=%gs 2>/dev/null | grep -Eq '^(commit|merge|pull|cherry-pick|revert)' || exit 0
moved_at=$(git log -g -1 --date=unix --format=%gd 2>/dev/null | tr -cd '0-9')
[ -n "$moved_at" ] && [ $(( $(date +%s) - moved_at )) -le 120 ] || exit 0

changed=$(git diff --name-only 'HEAD@{1}' HEAD 2>/dev/null || git show --name-only --format= HEAD)
# Skip when the only change is arch.md itself (stops the update commit re-triggering).
code_changes=$(printf '%s\n' "$changed" | grep -vx 'docs/arch.md' | grep -v '^$' || true)
[ -n "$code_changes" ] || exit 0

head=$(git log -1 --format='%h %s')
context="A commit or merge just landed on main (HEAD: ${head}). Per this project's rule, docs/arch.md must match the code on main. Files changed:
${code_changes}

Now: read the changed files and update every affected part of docs/arch.md (folder tree, pages and routes, API endpoints and payloads, query keys, config, known gaps). Change only what the code changed; do not rewrite unrelated sections. If nothing in the doc is affected, say so and change nothing. Then commit only docs/arch.md on main as a separate commit (message: \"Update docs/arch.md for <short summary>.\"), following the repo's commit rules. Do not push."

jq -n --arg ctx "$context" '{
  systemMessage: "main changed: updating docs/arch.md",
  hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: $ctx }
}'
