// npm test (node --test tests/*.test.mjs): setup installs the dev flow into a repo, and refresh rebuilds from its config.
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

const SKILL = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")

test("setup installs forms, workflow, tools and config; refresh builds the page and persona profiles", () => {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), "mindmap-repo-"))
  const setup = spawnSync("bash", [path.join(SKILL, "scripts/setup-github.sh"), repo, "acme/fernly", "--no-labels"], { encoding: "utf8" })
  assert.equal(setup.status, 0, setup.stderr)
  for (const f of [".github/ISSUE_TEMPLATE/mindmap-3-persona.yml", ".github/workflows/mindmap.yml", ".mindmap/scripts/refresh.mjs", ".mindmap/assets/template.html", ".mindmap/VERSION", "mindmap.config.json"])
    assert.ok(fs.existsSync(path.join(repo, f)), f)
  const cfg = JSON.parse(fs.readFileSync(path.join(repo, "mindmap.config.json"), "utf8"))
  assert.equal(cfg.repo, "acme/fernly")
  cfg.source = "json"
  fs.writeFileSync(path.join(repo, "mindmap.config.json"), JSON.stringify(cfg))
  fs.mkdirSync(path.join(repo, "docs"))
  fs.copyFileSync(path.join(SKILL, "examples/fernly.map.json"), path.join(repo, cfg.map))
  const r = spawnSync("node", [path.join(repo, ".mindmap/scripts/refresh.mjs"), path.join(repo, "mindmap.config.json")], { encoding: "utf8" })
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.ok(fs.readFileSync(path.join(repo, cfg.out), "utf8").includes('"repo":"acme/fernly"'))
  assert.ok(fs.existsSync(path.join(repo, cfg.personasDir, "maya.md")))
})

test("refresh explains a missing config instead of crashing", () => {
  const r = spawnSync("node", [path.join(SKILL, "scripts/refresh.mjs"), path.join(os.tmpdir(), "no-such-dir", "mindmap.config.json")], { encoding: "utf8" })
  assert.equal(r.status, 2)
  assert.match(r.stderr, /No .*mindmap\.config\.json/)
})
