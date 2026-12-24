#!/usr/bin/env bash
# Self-test: unit tests, every example built, the intake samples converted, and (when Playwright is around) screenshots
# with a check for script errors. Run it after changing the skill, before sharing it.
#   bash scripts/selftest.sh [outDir]     (default: a temp folder)
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"; out="${1:-$(mktemp -d)}"; mkdir -p "$out"
echo "product-mindmap $(cat "$here/VERSION") self-test → $out"
node --test "$here"/tests/*.test.mjs
node "$here/scripts/build.mjs" "$here/examples/fernly.map.json" "$out/fernly.html" --personas-dir "$out/personas"
node "$here/scripts/build.mjs" "$here/examples/fernly.map.json" --readiness
for p in marshmallow sorbet meadow lagoon lavender night; do
  node -e 'const m=require(process.argv[1]);m.theme={preset:process.argv[2]};require("fs").writeFileSync(process.argv[3],JSON.stringify(m))' "$here/examples/fernly.map.json" "$p" "$out/$p.map.json"
  node "$here/scripts/build.mjs" "$out/$p.map.json" "$out/$p.html" >/dev/null && echo "theme $p: built"
done
node "$here/scripts/from-issues.mjs" --file "$here/examples/intake/issues.json" --out "$out/intake.map.json" >/dev/null && node "$here/scripts/build.mjs" "$out/intake.map.json" "$out/intake.html" >/dev/null && echo "intake (issues): built"
node "$here/scripts/from-issues.mjs" --file "$here/examples/intake/issues.json" --base "$here/examples/fernly-strategy.json" --out "$out/fernly-strategy.map.json" >/dev/null
node "$here/scripts/build.mjs" "$out/fernly-strategy.map.json" "$out/fernly-strategy.html" >/dev/null && echo "intake with strategy: built"
node "$here/scripts/from-issues.mjs" --dir "$here/examples/intake/markdown" --file "$here/examples/intake/issues.json" --out "$out/md.map.json" >/dev/null && echo "intake (markdown): converted"
if node "$here/scripts/shoot.mjs" "$out/fernly.html" "$out" && node "$here/scripts/shoot.mjs" "$out/night.html" "$out"; then echo "browser: no script errors"
else code=$?; [[ $code == 3 ]] && echo "browser: skipped (Playwright isn't installed here)" || { echo "browser: errors (see above)"; exit 1; }; fi
echo "Self-test passed."
