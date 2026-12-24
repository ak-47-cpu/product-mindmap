// npm test (node --test tests/*.test.mjs): the build's checks, ladder, readiness, safety and outputs.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import { check, isTested, ladderLevel, milestonesOf, pageData, personaMarkdown, profileGaps, progress, readiness, renderPage, safeUrl, stagesOf, versionOf, versionsOf, VERSION } from "../scripts/build.mjs"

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

test("the existing Fernly file builds an overview without an overview field or artwork", () => {
  assert.equal(FERNLY.overview, undefined)
  const html = renderPage(FERNLY)
  const overview = html.slice(html.indexOf('<main id="product-overview"'), html.indexOf('<div id="mindmap-canvas"'))
  assert.match(overview, /How it works/)
  assert.match(overview, /A new plant comes home/)
  assert.match(overview, /Snap it/)
  assert.match(overview, /href="#journey\//)
  assert.match(overview, /Maya/)
  assert.doesNotMatch(overview, /<img|SWOT/)
})

test("the CLI builds when the installed skill is reached through a directory link", (t) => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "mindmap-cli-"))
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }))
  const alias = path.join(temp, "product-mindmap")
  fs.symlinkSync(path.join(HERE, ".."), alias, process.platform === "win32" ? "junction" : "dir")
  const out = path.join(temp, "fernly.html")
  execFileSync(process.execPath, [path.join(alias, "scripts/build.mjs"), path.join(alias, "examples/fernly.map.json"), out])
  assert.match(fs.readFileSync(out, "utf8"), /<main id="product-overview"/)
})

test("an incomplete map uses areas and only shows SWOT evidence supplied by the project", () => {
  const m = tiny({
    strategy: {
      strengths: [{ title: "A documented strength", sources: ["study", "unknown", "unsafe"] }],
      sources: { study: ["Study", "https://example.com/study"], unsafe: ["Unsafe link", "javascript:bad()"] },
    },
  })
  const html = renderPage(m)
  const overview = html.slice(html.indexOf('<main id="product-overview"'), html.indexOf('<div id="mindmap-canvas"'))
  assert.match(overview, /href="#area\/a"/)
  assert.match(overview, /A documented strength/)
  assert.match(overview, /href="https:\/\/example\.com\/study"/)
  assert.doesNotMatch(overview, /How it works|Who it’s for|Threats|Unsafe link/)
})

test("competitive fit ranks released products and keeps a planned target out of that ranking", () => {
  const comparison = {
    title: "Compare a documented workflow",
    criteria: [{ title: "Currency", weight: 2, levels: ["None", "Group", "Personal"] }],
    target: [{ points: 2, text: "Proposed personal currency" }],
    products: [
      { name: "Partial example", cells: [{ points: 1, text: "Group currency" }] },
      { name: "Full example", cells: [{ points: 2, text: "Personal currency" }] },
      { name: "Tied example", cells: [{ points: 2, text: "Personal currency" }] },
    ],
  }
  const html = renderPage(tiny({ strategy: { comparison } }))
  const comparisonHtml = html.slice(html.indexOf('id="overview-comparison"'), html.indexOf('<div id="mindmap-canvas"'))
  assert.match(comparisonHtml, /Planned target/)
  assert.match(comparisonHtml, /Full example[\s\S]*?Tied example[\s\S]*?Partial example/)
  assert.equal((comparisonHtml.match(/#1<\/span>/g) ?? []).length, 2)
  assert.match(comparisonHtml, /#3<\/span>/)
  assert.match(comparisonHtml, /4\/4/)
})

test("the preflight catches inconsistent scoring before publishing an overview", () => {
  const comparison = {
    title: "Compare a documented workflow",
    criteria: [{title: "Currency", weight: 0, levels: ["None", "Group", "Personal"]}],
    products: [{name: "Example", cells: [{points: 3, text: "Out of scale"}]}],
  }
  const {errors} = check(tiny({strategy: {comparison}}))
  assert.match(errors.join("\n"), /Currency.*weight/)
  assert.match(errors.join("\n"), /Example.*score.*0, 1, 2 or null/)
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

test("options.overview false opens straight on the map", () => {
  assert.match(renderPage(tiny()), /mindmap-canvas/)
  assert.doesNotMatch(renderPage(tiny({ options: { overview: false } })), /id="mindmap-canvas"/)
})

test("milestones become the versions: tracker order, a capability in its last ticket's milestone, the rest in No milestone", () => {
  const cap = (id, ...rels) => ({ id, title: id, status: "next", description: "d", tickets: rels.map((r, i) => ({ title: `${id}${i}`, status: "planned", ...(r ? { release: r } : {}) })) })
  const m = tiny({ milestones: ["Alpha", "Beta", "Unused", "Gamma"] })
  m.areas[0].groups[0].capabilities = [cap("a", "Alpha"), cap("ab", "Beta", "Alpha"), cap("g", "Gamma"), cap("none", null), { ...cap("pinned", "Gamma"), version: "Alpha" }]
  assert.deepEqual(milestonesOf(m), ["Alpha", "Beta", "Gamma"])
  assert.deepEqual(versionsOf(m).map((v) => v.name), ["Alpha", "Beta", "Gamma", "No milestone"])
  assert.deepEqual(["a", "ab", "g", "none", "pinned"].map((id) => versionOf(m.areas[0].groups[0].capabilities.find((c) => c.id === id), m)), ["Alpha", "Beta", "Gamma", "No milestone", "Alpha"])
  assert.deepEqual(progress(m).map((p) => [p.name, p.total]), [["Alpha", 2], ["Beta", 1], ["Gamma", 1], ["No milestone", 1]])
  assert.deepEqual(check(m).errors, [])
  // Without a milestones list, the order is the order tickets first name them; a bug or dropped ticket doesn't count.
  const n = tiny()
  n.areas[0].groups[0].capabilities = [cap("x", "Two"), cap("y", "One"), { ...cap("z", "Three"), tickets: [{ title: "b", status: "planned", release: "Three", bug: true }] }]
  assert.deepEqual(versionsOf(n).map((v) => v.name), ["Two", "One", "No milestone"])
  // Listed versions win over milestones; no milestones at all means MVP and v1.
  assert.deepEqual(versionsOf({ ...m, versions: ["MVP"] }).map((v) => v.name), ["MVP"])
  assert.deepEqual(versionsOf(tiny()).map((v) => v.name), ["MVP", "v1"])
  // A capability can't invent a milestone through its own version.
  m.areas[0].groups[0].capabilities.push({ ...cap("odd", "Alpha"), version: "Zeta" })
  assert.match(check(m).errors.join("\n"), /version "Zeta" isn't in versions/)
})

test("a product's own illustrator draws a capability's illustration; without one, there's no How it looks button", () => {
  const m = tiny()
  m.areas[0].groups[0].capabilities[0].illustration = [["in", "Book the car service"]]
  assert.deepEqual(pageData(m).areas[0].groups[0].items[0].ill, [["in", "Book the car service"]])
  const with_ = renderPage(m, { overview: false, illustrator: { js: "function illustrate(d,{esc}){return '<i class=\"q\">'+esc(d[0][1])+'</i>'}</script>", css: ".q{color:red}</style>", caption: "Made-up tasks" } })
  assert.match(with_, /const ILLUSTRATE=\(\(\)=>\{function illustrate/)
  assert.match(with_, /<style id="illustrator">\.q\{color:red\}<\/style>/, "a stray </style> can't close the block early")
  assert.doesNotMatch(with_.split("const ILLUSTRATE")[1].split("})();")[0], /<\/script/i)
  assert.match(renderPage(m, { overview: false }), /const ILLUSTRATE=null;/)
})

test("a listed milestones list is the whole list: another release (a cut label) shows on its ticket but isn't a version", () => {
  const m = tiny({ milestones: ["R1"] })
  m.areas[0].groups[0].capabilities = [
    { id: "a", title: "a", status: "next", description: "d", tickets: [{ title: "t", status: "planned", release: "R1" }] },
    { id: "b", title: "b", status: "next", description: "d", tickets: [{ title: "u", status: "planned", release: "cut" }] },
  ]
  assert.deepEqual(versionsOf(m).map((v) => v.name), ["R1", "No milestone"])
  assert.equal(pageData(m).areas[0].groups[0].items[1].refs[0].r, "cut")
})

test("tested means every built feature ticket passed testing; bugs don't count either way", () => {
  const t = (status, tested, bug = false) => ({ title: "x", status, tested, bug })
  assert.equal(isTested({ tickets: [t("built", true), t("built", false)] }), false, "one untested part")
  assert.equal(isTested({ tickets: [t("built", true), t("built", true), t("planned", false), t("built", false, true)] }), true)
  assert.equal(isTested({ tickets: [], tested: true }), true)
  assert.equal(isTested({ tickets: [t("built", true)], tested: false }), false, "by hand wins")
  assert.equal(isTested({ tickets: [t("built", false), t("built", false)], tested: 2 }), true, "a count of tested tickets")
  assert.equal(ladderLevel({ status: "built", tickets: [t("built", true), t("built", false)] }), 3, "built, not yet tested")
})
