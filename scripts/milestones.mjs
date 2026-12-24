#!/usr/bin/env node
// Write a GitHub repo's milestones, in order (by due date, then number), into a map JSON as `milestones`.
// The build then uses them as the map's versions when the map lists no `versions` of its own (references/schema.md).
// For projects that fill tickets' `release` from milestones with their own script; from-issues.mjs does this by itself.
//
//   node milestones.mjs --repo owner/name --map docs/product.map.json [--check]
//   --check: change nothing; exit 1 if the map's list is out of date.
import fs from "node:fs"
import { execFileSync } from "node:child_process"

const args = process.argv.slice(2), opt = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined }
const repo = opt("--repo"), file = opt("--map")
if (!repo || !file) { console.error("usage: node milestones.mjs --repo owner/name --map map.json [--check]"); process.exit(2) }
let ms
try {
  ms = JSON.parse(execFileSync("gh", ["api", "--paginate", `repos/${repo}/milestones?state=all&per_page=100`], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }))
} catch (e) {
  console.error(`Couldn't read the milestones of ${repo}: ${String(e.stderr || e.message).trim().split("\n")[0]}. Is gh logged in?`)
  process.exit(2)
}
const titles = ms.sort((a, b) => (a.due_on ? Date.parse(a.due_on) : Infinity) - (b.due_on ? Date.parse(b.due_on) : Infinity) || a.number - b.number).map((m) => m.title)
const text = fs.readFileSync(file, "utf8"), map = JSON.parse(text)
const same = JSON.stringify(map.milestones ?? []) === JSON.stringify(titles)
if (args.includes("--check")) { console.log(same ? "milestones up to date" : "milestones out of date: run without --check"); process.exit(same ? 0 : 1) }
if (!titles.length) { delete map.milestones } else map.milestones = titles
fs.writeFileSync(file, JSON.stringify(map, null, 2) + "\n")
console.log(titles.length ? `Wrote ${titles.length} milestones to ${file}: ${titles.join(" · ")}.` : `${repo} has no milestones; the map uses MVP and v1.`)
