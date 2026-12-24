#!/usr/bin/env bash
# Publish a built mind map page as a claude.ai artifact, from any session or CI.
# Sessions without the Artifact tool (terminal, T3 Code, CI) get it through a headless Claude Code run with CLAUDE_CODE_ARTIFACT=1.
# In CI, set CLAUDE_CODE_OAUTH_TOKEN (from `claude setup-token`).
#   publish.sh <page.html>                      create a new artifact
#   publish.sh <page.html> <artifact URL>       update that artifact in place
# Prints the run, then one line "RESULT <url> published|failed <version>", and exits 0 only when it published.
set -euo pipefail
[[ $# -ge 1 && -f "$1" ]] || { echo "usage: $0 <page.html> [<artifact URL>]" >&2; exit 2; }
command -v claude >/dev/null || { echo "RESULT ${2:-new} failed claude-not-installed"; echo "Install Claude Code (npm i -g @anthropic-ai/claude-code) to publish." >&2; exit 3; }
file="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
if [[ $# -ge 2 ]]; then job="Republish $2 from the file $file. Update that same URL; never create a new artifact. Keep its database collections and comments; delete nothing."
else job="Publish the file $file as a new HTML artifact, with the page's <title> as its title."; fi
out="$(CLAUDE_CODE_ARTIFACT=1 claude -p "Use the claude.ai Artifact tool (not any Glean tool). $job The user asked for this; don't ask first. Edit no files. A big map keeps its data on one very long line: if you must read the file and a line is too long, split it first with split -b 60000 into a new folder under /tmp and read the parts. Your reply's LAST line must be exactly: RESULT <artifact URL> published <version> — or, if it did not publish: RESULT <artifact URL or new> failed <one-word reason>." \
  --allowedTools "Artifact,ToolSearch,Read,Bash(split:*),Bash(mkdir:*)" --output-format text 2>&1)" || true
echo "$out"
line="$(printf '%s\n' "$out" | grep -E '^RESULT ' | tail -1)"
[[ -n "$line" ]] || { echo "RESULT ${2:-new} failed no-result-line"; exit 1; }
[[ "$line" == *" published "* ]] || exit 1
