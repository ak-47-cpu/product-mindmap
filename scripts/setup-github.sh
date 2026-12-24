#!/usr/bin/env bash
# Set a repo up for the mind map: intake forms, labels, the build tools, a config, and the workflow that keeps it current.
#   setup-github.sh <repo checkout> [owner/name] [--no-labels]
# Writes into the checkout (commit and push the result):
#   .github/ISSUE_TEMPLATE/mindmap-*.yml   the five intake forms
#   .github/workflows/mindmap.yml          rebuild on every release and issue change, publish to Pages (and claude.ai with a token)
#   .mindmap/                              a copy of build.mjs, from-issues.mjs, refresh.mjs, publish.sh and the page template
#   mindmap.config.json                    only if missing: source, repo, paths
# Creates the labels with `gh` (--force updates existing ones). Run it only with the repo owner's OK: it changes their repo.
set -euo pipefail
[[ $# -ge 1 && -d "$1" ]] || { echo "usage: $0 <repo checkout> [owner/name] [--no-labels]" >&2; exit 2; }
here="$(cd "$(dirname "$0")/.." && pwd)"
repo_dir="$(cd "$1" && pwd)"; shift
slug=""; labels=1
for a in "$@"; do case "$a" in --no-labels) labels=0 ;; *) slug="$a" ;; esac; done
[[ -z "$slug" ]] && slug="$(cd "$repo_dir" && gh repo view --json nameWithOwner -q .nameWithOwner 2>/dev/null || true)"

mkdir -p "$repo_dir/.github/ISSUE_TEMPLATE" "$repo_dir/.github/workflows" "$repo_dir/.mindmap/scripts" "$repo_dir/.mindmap/assets"
cp "$here"/assets/github/ISSUE_TEMPLATE/mindmap-*.yml "$repo_dir/.github/ISSUE_TEMPLATE/"
cp "$here/assets/github/workflows/mindmap.yml" "$repo_dir/.github/workflows/mindmap.yml"
cp "$here"/scripts/{build.mjs,overview.mjs,competition.mjs,from-issues.mjs,milestones.mjs,refresh.mjs,publish.sh} "$repo_dir/.mindmap/scripts/"
cp "$here"/assets/{template.html,overview.css} "$repo_dir/.mindmap/assets/"
cp "$here/VERSION" "$repo_dir/.mindmap/VERSION"
printf '# Mind map tools\n\nA copy of the product-mindmap skill'"'"'s build tools, so CI can rebuild the map. Refresh it by running setup-github.sh again.\nSettings: ../mindmap.config.json. Run: node .mindmap/scripts/refresh.mjs [--publish]\n' > "$repo_dir/.mindmap/README.md"
echo "Installed the forms, the workflow and the tools (.mindmap/, version $(cat "$here/VERSION"))."

if [[ ! -f "$repo_dir/mindmap.config.json" ]]; then
  cat > "$repo_dir/mindmap.config.json" <<JSON
{
  "source": "issues",
  "repo": "${slug:-owner/name}",
  "map": "docs/product.map.json",
  "out": "docs/product-map.html",
  "personasDir": "docs/personas",
  "artifact": ""
}
JSON
  echo "Wrote mindmap.config.json (set \"artifact\" once the page is published to claude.ai)."
fi

# GitHub Pages: switch it on for Actions if the plan allows (public repos, or paid plans for private ones).
if [[ -n "$slug" ]] && (( labels )); then
  if gh api -X POST "repos/$slug/pages" -f build_type=workflow >/dev/null 2>&1 || gh api "repos/$slug/pages" >/dev/null 2>&1; then pages=true; echo "GitHub Pages: on (built by Actions)."
  else pages=false; echo "GitHub Pages: not available for this repo on its plan (private repos need a paid plan). The map still builds and publishes to claude.ai."; fi
  node -e 'const f=process.argv[1],c=JSON.parse(require("fs").readFileSync(f));c.pages=process.argv[2]==="true";require("fs").writeFileSync(f,JSON.stringify(c,null,2)+"\n")' "$repo_dir/mindmap.config.json" "$pages"
fi

if (( labels )); then
  repo_flag=(); [[ -n "$slug" ]] && repo_flag=(-R "$slug")
  label() { if gh label create "$1" --color "$2" --description "$3" --force "${repo_flag[@]}" >/dev/null 2>&1; then echo "label: $1"; else echo "couldn't create label $1 (is gh logged in, and the repo on GitHub?)"; fi; }
  label "mindmap"            "c9b8ff" "Feeds the product mind map"
  label "mindmap:product"    "ffd4e4" "Mind map: the product brief (one per product)"
  label "mindmap:capability" "d0ecff" "Mind map: one capability"
  label "mindmap:persona"    "d3f3e1" "Mind map: one persona"
  label "mindmap:journey"    "ffe6b0" "Mind map: one journey"
  label "mindmap:review"     "ffbfd8" "Mind map: a UX review or persona test"
  label "mindmap:hood"       "e3e1ea" "Mind map: under the hood (not user-facing)"
  label "tested"             "55c3ce" "Passed testing; moves a capability up the ladder"
  label "in progress"        "f5c04f" "Started, not finished; a capability shows as partly built"
fi
echo "Next: commit and push, then open a 'Mind map · Product brief' issue."
echo "For claude.ai updates from CI, add a CLAUDE_CODE_OAUTH_TOKEN secret (from 'claude setup-token') and set \"artifact\" in mindmap.config.json."
