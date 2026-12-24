// npm test (node --test tests/*.test.mjs): issues and markdown become a map; bad input is repaired and listed, never fatal.
import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import { allCaps, check } from "../scripts/build.mjs"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const SKILL = path.join(HERE, "..")
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "mindmap-test-"))
const fromIssues = (...args) => {
  const out = path.join(tmp(), "nested/dir/map.json")
  const r = spawnSync("node", [path.join(SKILL, "scripts/from-issues.mjs"), ...args, "--out", out], { encoding: "utf8" })
  return { status: r.status, log: r.stdout + r.stderr, map: fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : null }
}
const md = (o) => Object.entries(o).map(([k, v]) => `### ${k}\n\n${v || "_No response_"}`).join("\n\n")
const L = (...n) => n.map((name) => ({ name }))

test("the sample issues become a map with statuses read from the tracker", () => {
  const { status, map, log } = fromIssues("--file", path.join(SKILL, "examples/intake/issues.json"))
  assert.equal(status, 0, log)
  const caps = Object.fromEntries(allCaps(map).map((c) => [c.id, c]))
  assert.equal(caps["photo-id"].status, "built")
  assert.deepEqual(caps["photo-id"].tickets.map((t) => [t.status, t.tested]), [["built", true], ["built", true]])
  assert.equal(caps["photo-id"].tickets[0].release, "R1")
  assert.equal(caps["one-plant"].status, "next")
  assert.equal(caps["holiday"].status, "idea")
  assert.equal(map.areas[0].groups[0].groups[0].name, "One plant")
  assert.deepEqual(caps["photo-id"].platforms, ["iPhone", "Android", "Web upload"])
  const maya = map.personas.find((p) => p.id === "maya")
  assert.equal(maya.tech.viewport, "390×844, touch, one-handed")
  assert.equal(maya.uiLens.length, 3)
  assert.equal(maya.confidence, "research")
  assert.deepEqual(check(map).errors, [])
})

test("markdown intake reads the same, and resolves #tickets through a tracker dump", () => {
  const { status, map } = fromIssues("--dir", path.join(SKILL, "examples/intake/markdown"), "--file", path.join(SKILL, "examples/intake/issues.json"))
  assert.equal(status, 0)
  assert.equal(allCaps(map).find((c) => c.id === "photo-id").status, "built")
})

test("bad issues are repaired and listed with their links; hostile text stays text", () => {
  const issues = [
    { number: 1, title: "Mind map · Product brief", labels: L("mindmap:product"), state: "OPEN", url: "https://gh/1", body: md({ "Product name": "Evil", "Areas": "a | A | purpose | notacolour", "Connections between areas": "a -> mars | x | y" }) },
    { number: 2, title: "Capability: <img src=x onerror=alert(1)>", labels: L("mindmap:capability"), state: "OPEN", url: "https://gh/2", body: md({ "Capability id": "c1", "Area id": "mars", "Group": "G › H", "Description": "<script>x</script>", "Tickets": "#999", "Designs": "bad | javascript:alert(1)", "Screenshot URL": "javascript:alert(2)", "Depends on": "nope" }) },
    { number: 3, title: "Capability: Dup", labels: L("mindmap:capability"), state: "OPEN", url: "https://gh/3", body: md({ "Capability id": "c1", "Area id": "a", "Group": "G", "Description": "d" }) },
    { number: 4, title: "Capability: No id", labels: L("mindmap:capability"), state: "OPEN", url: "https://gh/4", body: md({ "Area id": "a", "Group": "G", "Description": "d" }) },
    { number: 5, title: "Journey: J", labels: L("mindmap:journey"), state: "OPEN", url: "https://gh/5", body: md({ "Steps": "S | story | c1, ghost" }) },
    { number: 6, title: "Persona: P", labels: L("mindmap:persona"), state: "OPEN", url: "https://gh/6", body: md({ "Persona id": "p", "Who they are": "x", "Jobs": "j | ghost2", "Colours": "pink | #000000 | #ffffff" }) },
    { number: 7, title: "Review: R", labels: L("mindmap:review"), state: "OPEN", url: "https://gh/7", body: md({ "Kind": "persona", "Persona id (for persona tests)": "nobody", "Capabilities it covered": "c1, ghost3" }) },
  ]
  const dir = tmp(), f = path.join(dir, "issues.json")
  fs.writeFileSync(f, JSON.stringify(issues))
  const { status, map, log } = fromIssues("--file", f)
  assert.equal(status, 0, log)
  const texts = map.intakeProblems.map((p) => p.text).join("\n")
  for (const needle of ["#999", "isn't in the product brief's Areas", "repeats the capability id", "has no capability id", "names capability \"ghost\"", "names capability \"ghost2\"", "names capability \"ghost3\"", "persona \"nobody\"", "notacolour", "mars", "skin colour \"pink\""])
    assert.ok(texts.includes(needle), `missing: ${needle}\n${texts}`)
  assert.ok(map.intakeProblems.every((p) => p.url === null || p.url.startsWith("https://gh/")))
  assert.deepEqual(check(map).errors, [])
  // The page builds, and no unsafe link or script survives into it.
  const out = path.join(dir, "page.html")
  execFileSync("node", [path.join(SKILL, "scripts/build.mjs"), writeMap(dir, map), out])
  const html = fs.readFileSync(out, "utf8")
  assert.ok(!/javascript:/i.test(html))
  assert.ok(!html.includes("<script>x</script>"))
})
function writeMap(dir, map) { const p = path.join(dir, "map.json"); fs.writeFileSync(p, JSON.stringify(map)); return p }

test("a missing product brief still builds, named after the repo, with the why left to a placeholder", () => {
  const dir = tmp(), f = path.join(dir, "issues.json")
  fs.writeFileSync(f, JSON.stringify([{ number: 1, title: "Capability: X", labels: L("mindmap:capability"), state: "OPEN", url: "u", body: md({ "Capability id": "x", "Area id": "a", "Group": "G", "Description": "d" }) }]))
  const { status, map } = fromIssues("--file", f)
  assert.equal(status, 0)
  assert.equal(map.why, undefined)
  assert.match(map.intakeProblems.map((p) => p.text).join(), /No product brief issue yet/)
  assert.deepEqual(check(map).errors, [])
})

test("the brief's Versions and a capability's Version and Designed fields reach the map; an unknown version is repaired", () => {
  const dir = tmp(), f = path.join(dir, "issues.json")
  fs.writeFileSync(f, JSON.stringify([
    { number: 1, title: "Mind map · Product brief", labels: L("mindmap:product"), state: "OPEN", url: "https://gh/1", body: md({ "Product name": "V", "Areas": "a | A | p", "Versions": "MVP | launch\nv1\nv2" }) },
    { number: 2, title: "Capability: X", labels: L("mindmap:capability"), state: "OPEN", url: "https://gh/2", body: md({ "Capability id": "x", "Area id": "a", "Group": "G", "Description": "d", "Version": "v2", "Designed without a link?": "yes, designed" }) },
    { number: 3, title: "Capability: Y", labels: L("mindmap:capability"), state: "OPEN", url: "https://gh/3", body: md({ "Capability id": "y", "Area id": "a", "Group": "G", "Description": "d", "Version": "v7", "Designed without a link?": "no (a design link counts)" }) },
  ]))
  const { status, map, log } = fromIssues("--file", f)
  assert.equal(status, 0, log)
  assert.deepEqual(map.versions, [{ name: "MVP", note: "launch" }, "v1", "v2"])
  const caps = Object.fromEntries(allCaps(map).map((c) => [c.id, c]))
  assert.equal(caps.x.version, "v2"); assert.equal(caps.x.designed, true)
  assert.equal(caps.y.version, undefined); assert.equal(caps.y.designed, undefined)
  assert.match(map.intakeProblems.map((p) => p.text).join("\n"), /version "v7" isn't in the product brief's Versions/)
  assert.deepEqual(check(map).errors, [])
})

test("issue milestones become ticket releases and the map's milestones, by due date", () => {
  const dir = tmp(), f = path.join(dir, "issues.json")
  fs.writeFileSync(f, JSON.stringify([
    { number: 1, title: "Mind map · Product brief", labels: L("mindmap:product"), state: "OPEN", url: "https://gh/1", body: md({ "Product name": "M", "Areas": "a | A | p" }) },
    { number: 2, title: "Capability: X", labels: L("mindmap:capability"), state: "OPEN", url: "https://gh/2", body: md({ "Capability id": "x", "Area id": "a", "Group": "G", "Description": "d", "Tickets": "#10\n#11" }) },
    { number: 10, title: "Later bit", labels: [], state: "OPEN", url: "https://gh/10", milestone: { number: 2, title: "Launch", dueOn: "2027-03-01T00:00:00Z" } },
    { number: 11, title: "Early bit", labels: L("release:Beta"), state: "CLOSED", url: "https://gh/11", milestone: { number: 1, title: "Preview", dueOn: "2027-01-01T00:00:00Z" } },
  ]))
  const { status, map, log } = fromIssues("--file", f)
  assert.equal(status, 0, log)
  assert.deepEqual(map.milestones, ["Preview", "Launch"])
  assert.deepEqual(allCaps(map)[0].tickets.map((t) => t.release), ["Launch", "Beta"], "a release: label wins over the milestone")
  assert.deepEqual(check(map).errors, [])
})
