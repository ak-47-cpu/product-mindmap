// npm test (node --test tests/*.test.mjs): the build's checks, ladder, readiness, safety and outputs.
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import { check, ladderLevel, pageData, personaMarkdown, profileGaps, progress, readiness, renderPage, safeUrl, stagesOf, VERSION } from "../scripts/build.mjs"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const FERNLY = JSON.parse(fs.readFileSync(path.join(HERE, "../examples/fernly.map.json"), "utf8"))
const clone = (x) => JSON.parse(JSON.stringify(x))
const tiny = (extra = {}) => ({ product: { name: "Tiny" }, areas: [{ id: "a", name: "A", purpose: "p", groups: [{ name: "G", capabilities: [{ id: "c1", title: "One", status: "built", description: "d" }] }] }], ...extra })

test("the example map passes the check with no errors or warnings", () => {
  const { errors, warnings } = check(FERNLY)
  assert.deepEqual(errors, [])
  assert.deepEqual(warnings, [])
})

test("the check names every broken reference, duplicate and bad value", () => {
  const m = tiny({
    connections: [{ from: "a", to: "zz", label: "x" }],
    journeys: [{ title: "J", steps: [{ title: "S", capabilities: ["nope"] }] }],
    personas: [{ id: "p", name: "P", look: { style: "mohawk" }, jobs: [{ job: "j", capabilities: ["nope2"] }] }],
    reviews: [{ kind: "survey", title: "R", persona: "ghost", capabilities: ["c1"] }],
    ladder: [{ label: "x" }],
    options: { startLevel: 7 },
    theme: { preset: "neon", colors: { bg: "#abc" } },
  })
  m.areas[0].color = "pink"
  m.areas[0].groups[0].capabilities.push({ id: "c1", title: "Dup", status: "maybe", description: "d", dependsOn: ["nope3"] })
  const text = check(m).errors.join("\n")
  for (const needle of ["Two capabilities have the id \"c1\"", "status must be built, next or idea", "names an area that doesn't exist", "names capability \"nope\"", "names capability \"nope2\"", "names capability \"nope3\"", "look.style", "kind must be ux or persona", "persona \"ghost\"", "exactly six steps", "startLevel", "theme.preset", "6-digit hex"])
    assert.ok(text.includes(needle), `missing: ${needle}\n${text}`)
})

test("groups nest, and the check walks every level", () => {
  const m = tiny()
  m.areas[0].groups[0].groups = [{ name: "Deep", groups: [{ name: "Deeper", capabilities: [{ id: "c1", title: "Dup", status: "idea", description: "d" }] }] }]
  assert.match(check(m).errors.join("\n"), /Two capabilities have the id "c1"/)
})

test("the ladder: status and tickets set the base, tests and reviews lift a built capability", () => {
  assert.equal(ladderLevel({ status: "idea" }), 0)
  assert.equal(ladderLevel({ status: "next" }), 1)
  assert.equal(ladderLevel({ status: "idea", tickets: [{ status: "planned" }] }), 1)
  assert.equal(ladderLevel({ status: "next", tickets: [{ status: "built" }, { status: "planned" }] }), 2)
  assert.equal(ladderLevel({ status: "built", tickets: [{ status: "built" }] }), 3)
  assert.equal(ladderLevel({ status: "built", tickets: [{ status: "built", tested: true }] }), 4)
  assert.equal(ladderLevel({ status: "built", tickets: [{ status: "built", tested: true }], hasReviews: true }), 5)
  assert.equal(ladderLevel({ status: "built", tickets: [{ status: "built" }, { status: "planned", bug: true }] }), 3)
  assert.equal(ladderLevel({ level: "validated" }), 5)
})

test("readiness scores the example honestly and flags an empty map", () => {
  const r = readiness(FERNLY)
  assert.ok(r.score >= 75 && r.score < 100, String(r.score))
  const empty = readiness(tiny())
  assert.ok(empty.score < 40, String(empty.score))
  assert.equal(empty.items.find((x) => x.item === "Personas").ok, "no")
})

test("a persona's profile gaps name what a UI reviewer would miss", () => {
  assert.deepEqual(profileGaps(FERNLY.personas.find((p) => p.id === "maya")), [])
  assert.ok(profileGaps({ id: "x", name: "X" }).includes("UI review lens"))
})

test("only web and mail links survive", () => {
  assert.equal(safeUrl("https://a.b/c"), "https://a.b/c")
  assert.equal(safeUrl("mailto:x@y.z"), "mailto:x@y.z")
  for (const bad of ["javascript:alert(1)", " JAVASCRIPT:x", "data:text/html,<b>", "vbscript:x", "//evil", null, 42]) assert.equal(safeUrl(bad), null)
  const m = tiny()
  m.areas[0].groups[0].capabilities[0].tickets = [{ title: "t", status: "built", url: "javascript:evil()" }]
  m.areas[0].groups[0].capabilities[0].designs = [{ label: "d", url: "data:x" }]
  m.areas[0].groups[0].capabilities[0].image = "javascript:x"
  const item = pageData(m).areas[0].groups[0].items[0]
  assert.equal(item.refs[0].url, null)
  assert.deepEqual(item.designs, [])
  assert.equal(item.image, null)
})

test("the page carries the data safely and fills every placeholder", () => {
  const m = tiny()
  m.product.name = "</script><script>x()</script> �"
  const html = renderPage(m)
  for (const ph of ["/*TITLE*/", "/*FONTS_URL*/", "/*THEME*/", "/*DATA*/"]) assert.ok(!html.includes(ph), ph)
  assert.ok(!html.includes("</script><script>x()"))
  assert.ok(!html.includes("�"))
  assert.match(html, new RegExp(`<meta name="generator" content="product-mindmap ${VERSION.replace(/\./g, "\\.")}">`))
})

test("page data: nested groups, journeys, persona reviews, intake problems and the night theme", () => {
  const m = clone(FERNLY)
  m.intakeProblems = [{ text: "x", url: "javascript:y" }]
  m.theme = { preset: "night" }
  const d = pageData(m)
  assert.ok(d.areas[0].groups[0].groups.length > 0)
  assert.equal(d.journeys.length, m.journeys.length)
  assert.deepEqual(d.personas.find((p) => p.id === "maya").reviews.length, 1)
  assert.equal(d.intakeProblems[0].url, null)
  assert.equal(d.theme.mode, "dark")
  assert.equal(d.readiness.items.find((x) => x.item === "Personas").template, "mindmap-3-persona.yml")
})

test("a persona exports as a profile a UI reviewer can play", () => {
  const md = personaMarkdown(FERNLY.personas.find((p) => p.id === "maya"), FERNLY)
  for (const s of ["# Maya, The Busy Plant Parent", "## How to play Maya in a UI review", "390×844", "## Accessibility", "## Jobs to do", "## UI review lens", "- [ ] Can Maya see today's plant"]) assert.ok(md.includes(s), s)
  assert.match(personaMarkdown(FERNLY.personas.find((p) => p.id === "greta"), FERNLY), /is \*\*not\*\* for/)
})

test("a capability is done only when designed, built, tested and validated", () => {
  const cap = { id: "c1", title: "One", status: "built", tickets: [{ title: "t", status: "built", tested: true }] }
  const m = tiny({ reviews: [{ kind: "ux", title: "R", capabilities: ["c1"] }] })
  m.areas[0].groups[0].capabilities = [cap]
  assert.deepEqual(stagesOf(cap, m), { designed: false, built: true, tested: true, validated: true, done: false })
  assert.equal(stagesOf({ ...cap, designs: [{ label: "x", url: "javascript:alert(1)" }] }, m).done, false, "an unsafe link isn't a design")
  assert.equal(stagesOf({ ...cap, designs: [{ label: "x", url: "https://example.com/d" }] }, m).done, true)
  assert.equal(stagesOf({ ...cap, designed: true }, m).done, true)
  assert.equal(stagesOf({ ...cap, designed: true }, tiny()).done, false, "no review, not validated")
})

test("versions default to MVP and v1, everything unversioned is MVP, and progress counts per version", () => {
  const m = tiny()
  m.areas[0].groups[0].capabilities.push({ id: "c2", title: "Two", status: "idea", description: "d", version: "v1" })
  assert.deepEqual(progress(m).map((p) => [p.name, p.total, p.done]), [["MVP", 1, 0], ["v1", 1, 0]])
  m.versions = ["MVP", { name: "v1", note: "later" }, "v2"]
  m.areas[0].groups[0].capabilities[0] = { id: "c1", title: "One", status: "built", description: "d", designed: true, tickets: [{ title: "t", status: "built", tested: true }] }
  m.reviews = [{ kind: "persona", title: "R", capabilities: ["c1"] }]
  assert.deepEqual(progress(m).map((p) => [p.name, p.total, p.done, p.pct]), [["MVP", 1, 1, 100], ["v1", 1, 0, 0], ["v2", 0, 0, 0]])
  const d = pageData(m)
  assert.deepEqual(d.versions, [{ name: "MVP", note: "" }, { name: "v1", note: "later" }, { name: "v2", note: "" }])
  assert.deepEqual(d.areas[0].groups[0].items.map((i) => [i.v, i.dz]), [["MVP", true], ["v1", false]])
})

test("the check rejects unknown, repeated and empty versions", () => {
  const m = tiny({ versions: ["MVP", "MVP", ""] })
  m.areas[0].groups[0].capabilities[0].version = "v9"
  m.areas[0].groups[0].capabilities[0].designed = "yes"
  const text = check(m).errors.join("\n")
  for (const needle of ['Two versions are called "MVP"', "versions[2] needs a name", 'version "v9" isn\'t in versions', "designed must be true or false"]) assert.ok(text.includes(needle), `missing: ${needle}\n${text}`)
  assert.match(check(tiny({ versions: [] })).errors.join("\n"), /versions must be a non-empty list/)
})
