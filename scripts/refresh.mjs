#!/usr/bin/env node
// Rebuild the mind map from its source, and optionally republish it: the one command a release (or CI, or a person) runs.
//
//   node refresh.mjs [mindmap.config.json] [--publish]
//
// mindmap.config.json (in the product repo; references/devflow.md):
//   { "source": "issues" | "json",       issues: read the intake from GitHub; json: build from "map" as it is
//     "repo": "owner/name",               for "issues" (and for "Create it" links on the page)
//     "map": "docs/product.map.json",     the map JSON (written when source is "issues")
//     "base": "docs/mindmap.base.json",   optional extras layered over the intake (theme, options, ladder…)
//     "out": "docs/product-map.html",     the page
//     "personasDir": "docs/personas",     optional: persona profiles for UI reviews
//     "artifact": "https://claude.ai/artifact/…" }   optional: the claude.ai page --publish updates
// Exit code 1 when the intake or the build has errors; publishing problems are reported, never fatal.
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
const publish = args.includes("--publish")
const configPath = path.resolve(args.find((a) => !a.startsWith("--")) ?? "mindmap.config.json")
if (!fs.existsSync(configPath)) { console.error(`No ${configPath}. Create one (references/devflow.md), or run setup-github.sh.`); process.exit(2) }
const cfg = JSON.parse(fs.readFileSync(configPath, "utf8"))
const root = path.dirname(configPath)
const at = (p) => (p ? path.resolve(root, p) : undefined)
const run = (cmd, argv) => { const r = spawnSync(cmd, argv, { stdio: "inherit", cwd: root }); if (r.error) console.error(`Couldn't run ${cmd}: ${r.error.message}`); return r.status === 0 }
for (const k of ["map", "out"]) if (!cfg[k]) { console.error(`mindmap.config.json needs "${k}".`); process.exit(2) }

if (cfg.source === "issues") {
  if (!cfg.repo) { console.error('source "issues" needs "repo": "owner/name".'); process.exit(2) }
  const a = [path.join(HERE, "from-issues.mjs"), "--repo", cfg.repo, "--out", at(cfg.map)]
  if (cfg.base) a.push("--base", at(cfg.base))
  if (!run("node", a)) { console.error("Reading the intake failed (see above); the map wasn't rebuilt."); process.exit(1) }
} else if (cfg.repo) {
  // A hand-written map still gets "Create it" links that point at the repo's intake forms.
  const map = JSON.parse(fs.readFileSync(at(cfg.map), "utf8"))
  if (!map.product.repo) { map.product.repo = cfg.repo; fs.writeFileSync(at(cfg.map), JSON.stringify(map, null, 2) + "\n") }
}

const b = [path.join(HERE, "build.mjs"), at(cfg.map), at(cfg.out)]
if (cfg.personasDir) b.push("--personas-dir", at(cfg.personasDir))
if (!run("node", b)) process.exit(1)

if (publish) {
  if (!cfg.artifact) console.log('No "artifact" in the config: nothing to publish to claude.ai (the page is at ' + cfg.out + ").")
  else if (!run("bash", [path.join(HERE, "publish.sh"), at(cfg.out), cfg.artifact])) console.log(`Publishing to ${cfg.artifact} failed; the page is built at ${cfg.out}. Run publish.sh by hand.`)
}
