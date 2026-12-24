#!/usr/bin/env node
// Turn mind map intake issues into a map JSON (references/intake.md), then report readiness.
//
//   node from-issues.mjs --repo owner/name [--base base.json] [--out map.json]   read GitHub through `gh`
//   node from-issues.mjs --file issues.json ...                                  a saved `gh issue list --json …` dump
//   node from-issues.mjs --dir intake/ [--repo owner/name] ...                   markdown files (product-*.md, capability-*.md, …);
//                                                                                 --repo or --file then only resolves #tickets
//
// The intake issues carry the "mindmap:<kind>" labels the issue forms add. A capability's tickets (#123 or issue URLs) are
// read from the same repo: closed as completed = built, closed as not planned = dropped, open = planned (or partial with a
// "partial" or "in progress" label), label "tested" = tested, "bug" = a bug, "release:<x>" = its release.
// Any issue labelled "mindmap:hood" goes under the hood. --base merges a JSON of extras over the result (theme, options, ladder…).
import fs from "node:fs"
import path from "node:path"
import { execFileSync } from "node:child_process"
import { check, NO_MILESTONE, readiness, versionsOf } from "./build.mjs"

const args = process.argv.slice(2)
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined }
const repo = opt("--repo"), file = opt("--file"), dir = opt("--dir"), base = opt("--base"), out = opt("--out")
if (!repo && !file && !dir) { console.error("usage: node from-issues.mjs --repo owner/name | --file issues.json | --dir intake/  [--base base.json] [--out map.json]"); process.exit(2) }

// ---------- read issues ----------
const FIELDS = "number,title,body,labels,state,stateReason,url,milestone"
// The tracker gives ticket status; the intake is the mind map issues. With --dir, the intake is markdown files and the tracker
// is --repo or --file when given (so "#123" tickets still resolve), else nothing.
function readTracker() {
  if (file) return JSON.parse(fs.readFileSync(file, "utf8"))
  if (!repo) return []
  try {
    return JSON.parse(execFileSync("gh", ["issue", "list", "-R", repo, "--state", "all", "--limit", "5000", "--json", FIELDS], { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] }))
  } catch (e) {
    const why = e.code === "ENOENT" ? "the GitHub CLI (gh) isn't installed: https://cli.github.com" : String(e.stderr || e.message).trim().split("\n")[0]
    console.error(`Couldn't read the issues of ${repo}: ${why}. Is gh logged in (gh auth login), with access to the repo?`)
    process.exit(2)
  }
}
const tracker = readTracker()
const issues = dir ? fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort().map((f, i) => {
  const text = fs.readFileSync(path.join(dir, f), "utf8")
  return { number: -(i + 1), file: f, title: text.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? f, body: text, labels: [{ name: "mindmap" }, { name: `mindmap:${f.split("-")[0]}` }], state: "OPEN", url: null }
}) : tracker
const byNumber = new Map(tracker.map((i) => [i.number, i]))
const whereOf = (i, kind) => `${kind} ${i.file ?? "#" + i.number}`
const labelsOf = (i) => (i.labels ?? []).map((l) => (typeof l === "string" ? l : l.name).toLowerCase())
const kindOf = (i) => labelsOf(i).find((l) => l.startsWith("mindmap:"))?.slice(8)

// ---------- parse issue form bodies ("### Label" then the answer) ----------
function sections(body = "") {
  const out = {}, heads = [...body.matchAll(/^###\s+(.+?)\s*$/gm)]
  heads.forEach((m, i) => {
    let v = body.slice(m.index + m[0].length, i + 1 < heads.length ? heads[i + 1].index : body.length).trim()
    if (v === "_No response_" || v === "None") v = ""
    out[m[1].trim()] = v
  })
  return out
}
const lines = (v = "") => v.split(/\r?\n/).map((s) => s.replace(/^[-*]\s+/, "").trim()).filter(Boolean)
const pipes = (l) => l.split("|").map((s) => s.trim())
const ids = (v = "") => v.split(/[,\s]+/).map((s) => s.trim()).filter(Boolean)
const listFields = (S, names) => Object.fromEntries(Object.entries(names).filter(([h]) => lines(S[h]).length).map(([h, k]) => [k, lines(S[h])]))
const stripPrefix = (title, word) => title.replace(new RegExp(`^${word}\\s*:\\s*`, "i"), "").trim()

// ---------- tickets: status from the tracker ----------
function ticketFromIssue(i) {
  const L = labelsOf(i)
  const closed = String(i.state).toUpperCase() === "CLOSED"
  const status = closed ? (String(i.stateReason).toUpperCase() === "NOT_PLANNED" ? "dropped" : "built") : L.some((l) => l === "partial" || l === "in progress") ? "partial" : "planned"
  const rel = (i.labels ?? []).map((l) => (typeof l === "string" ? l : l.name)).find((l) => /^release:/i.test(l))  // keep its case: R1, not r1
  const release = rel ? rel.slice(8) : i.milestone?.title  // a release: label wins; else the issue's milestone
  return { title: i.title, status, tested: L.includes("tested"), bug: L.includes("bug"), url: i.url ?? undefined, ...(release ? { release } : {}) }
}
const problems = []   // { text, url }: shown in the build log and on the page's Setup panel
const problem = (text, url) => problems.push({ text, url: url ?? null })
function ticket(line, where) {
  const num = line.match(/^#(\d+)$/)?.[1] ?? line.match(/\/issues\/(\d+)\b/)?.[1]
  if (num) {
    const i = byNumber.get(Number(num))
    if (i) return ticketFromIssue(i)
    problem(`${where}: ticket ${line} isn't in ${repo ?? file ?? "the tracker (pass --repo to resolve #numbers)"}, so it's left out.`, current?.url)
    return null
  }
  const [title, status = "planned", tested = ""] = pipes(line)
  return { title, status, tested: /tested/i.test(tested) }
}

// ---------- build the map ----------
const map = { product: {}, areas: [], connections: [], journeys: [], personas: [], reviews: [], underTheHood: [] }
const of = (kind) => issues.filter((i) => kindOf(i) === kind).sort((a, b) => a.number - b.number)
const products = of("product")
if (products.length > 1) problem(`There are ${products.length} product brief issues; using the oldest (#${products[0].number}).`, products[1].url)
if (!products.length) problem("No product brief issue yet, so the map has no why card and no areas list.")
const P = sections(products[0]?.body)
map.product = { name: P["Product name"] || (repo ? repo.split("/")[1] : "Untitled product"), ...(P["Emoji"] ? { emoji: P["Emoji"] } : {}), ...(repo ? { repo } : {}) }
map.why = !products.length ? undefined : {
  description: P["Two-sentence description"] ?? "",
  vision: [P["Vision (lead line)"], ...lines(P["Vision (up to two supporting lines)"])].filter(Boolean),
  mission: P["Mission"] ?? "",
  promises: lines(P["Promises"]).map((l) => { const [title, text = ""] = pipes(l); return { title, text } }),
  never: P["What we'll never do"] ?? "", honest: P["Honest note"] ?? "",
}
map.theme = { preset: P["Colour theme"] || "marshmallow", intensity: P["Pastel depth"] || "medium" }
if (P["Fonts (optional)"]) { const [display, body, url] = pipes(P["Fonts (optional)"]); map.theme.fonts = { display, body, url } }
for (const l of lines(P["Areas"])) {
  const [id, name, purpose = "", color] = pipes(l)
  map.areas.push({ id, name, purpose, ...(color ? { color } : {}), groups: [] })
}
const versions = lines(P["Versions"]).map((l) => { const [name, note] = pipes(l); return note ? { name, note } : name }).filter((v) => (typeof v === "string" ? v : v.name))
if (versions.length) map.versions = versions
// The tracker's milestones, by due date (then number): the map's versions when the brief lists none (build.mjs, versionsOf).
{
  const seen = new Map()
  for (const i of tracker) if (i.milestone?.title && !seen.has(i.milestone.title)) seen.set(i.milestone.title, i.milestone)
  const ms = [...seen.values()].sort((a, b) => (a.dueOn ? Date.parse(a.dueOn) : Infinity) - (b.dueOn ? Date.parse(b.dueOn) : Infinity) || (a.number ?? 0) - (b.number ?? 0))
  if (ms.length) map.milestones = ms.map((m) => m.title)
}
for (const l of lines(P["Connections between areas"])) {
  const [pair, label = "", why = ""] = pipes(l)
  const [from, to] = pair.split(/\s*->\s*/)
  map.connections.push({ from, to, label, why })
}

let current = null
const seenCaps = new Set()
for (const i of of("capability")) {
  const S = sections(i.body), where = whereOf(i, "Capability")
  current = i
  if (!S["Capability id"]) { problem(`${where} has no capability id, so it's left out.`, i.url); continue }
  if (seenCaps.has(S["Capability id"])) { problem(`${where} repeats the capability id "${S["Capability id"]}", so it's left out.`, i.url); continue }
  seenCaps.add(S["Capability id"])
  let area = map.areas.find((a) => a.id === S["Area id"])
  if (!area) {
    // An area that the brief doesn't list yet still shows, named by its id, until the brief catches up.
    problem(`${where}: area "${S["Area id"] || "(none)"}" isn't in the product brief's Areas; it shows under its id until it is.`, i.url)
    map.areas.push((area = { id: S["Area id"] || "unsorted", name: S["Area id"] || "Unsorted", purpose: "", groups: [] }))
  }
  // "Snap it › One plant" nests a group inside a group, as deep as the path goes.
  let holder = area, group
  for (const name of (S["Group"] || "Other").split(/\s*[›>]\s*/).filter(Boolean)) {
    holder.groups ??= []
    group = holder.groups.find((g) => g.name === name)
    if (!group) holder.groups.push((group = { name, capabilities: [] }))
    holder = group
  }
  const tickets = lines(S["Tickets"]).map((l) => ticket(l, where)).filter(Boolean)
  let status = S["Status"]
  if (!status || status.startsWith("auto")) {
    const real = tickets.filter((t) => !t.bug && t.status !== "dropped")
    status = real.length && real.every((t) => t.status === "built") ? "built" : real.length ? "next" : "idea"
  }
  group.capabilities.push({
    id: S["Capability id"], title: stripPrefix(i.title, "Capability"), status, description: S["Description"] ?? "",
    ...(S["Story (in the user's words)"] ? { story: S["Story (in the user's words)"] } : {}),
    tickets, designs: lines(S["Designs"]).map((l) => { const [label, url] = pipes(l); return { label, url } }),
    ...(S["Version"] ? { version: S["Version"] } : {}), ...(/^yes/i.test(S["Designed without a link?"] ?? "") ? { designed: true } : {}),
    ...(S["Screenshot URL"] ? { image: S["Screenshot URL"] } : {}),
    ...listFields(S, { "Done when": "acceptance", "Edge cases": "edgeCases", "How we'll know it works": "metrics", "Risks": "risks", "Open questions": "questions" }),
    ...(S["Platforms"] ? { platforms: S["Platforms"].split(",").map((x) => x.trim()).filter(Boolean) } : {}),
    ...(S["Depends on"] ? { dependsOn: ids(S["Depends on"]) } : {}),
    ...(S["Notes"] ? { notes: S["Notes"] } : {}), ...(S["Owner"] ? { owner: S["Owner"] } : {}),
  })
}

const STYLE = ["short", "bob", "long", "wavy", "receding", "none"]
for (const i of of("persona")) {
  const S = sections(i.body)
  const [skin, hair, bg] = pipes(S["Colours"] ?? "")
  const ex = S["Extras"] ?? "", look = { style: STYLE.includes(S["Hair"]) ? S["Hair"] : "short" }
  if (skin) look.skin = skin; if (hair) look.hair = hair; if (bg) look.bg = bg
  const g = ex.match(/glasses\s+(#[0-9a-f]{6})/i); if (g) look.glasses = g[1]
  const b = ex.match(/beard\s+(full|short)/i); if (b) look.beard = b[1].toLowerCase()
  if (/freckles/i.test(ex)) look.freckles = true
  const st = ex.match(/stripes\s+(#[0-9a-f]{6})\s+(#[0-9a-f]{6})/i); if (st) Object.assign(look, { top: "stripes", topA: st[1], topB: st[2] })
  const tp = ex.match(/\btop\s+(#[0-9a-f]{6})/i); if (tp && !st) Object.assign(look, { top: "plain", topA: tp[1] })
  const [source, sourceUrl] = pipes(S["Source"] ?? "")
  const tag = S["Who they are to us"] || "Who we build for"
  const [age, location, occupation, household] = pipes(S["Facts"] ?? "")
  const [primaryDevice, viewport] = pipes(S["Main device and screen"] ?? "")
  const profile = Object.fromEntries(Object.entries({ age, location, occupation, household }).filter(([, v]) => v))
  const tech = Object.fromEntries(Object.entries({ primaryDevice, viewport, comfort: S["Tech comfort"], devices: lines(S["Devices"]), apps: lines(S["Apps they live in"]), graveyard: lines(S["Apps they gave up on"]) })
    .filter(([, v]) => (Array.isArray(v) ? v.length : v)))
  map.personas.push({
    id: S["Persona id"], name: stripPrefix(i.title, "Persona"), archetype: S["Archetype"] ?? "", tag, anti: tag === "Who we're not for",
    role: S["Who they are"] ?? "", quote: S["In their words"] ?? "", isFor: S["What the product is to them"] ?? "",
    ...(Object.keys(profile).length ? { profile } : {}), ...(Object.keys(tech).length ? { tech } : {}),
    needs: lines(S["What they need"]), frustrations: lines(S["What gets in the way"]),
    ...listFields(S, { "Accessibility": "accessibility", "When and where they use it": "context", "Goals": "goals", "Fears and objections": "fears", "Habits": "habits", "What drives them": "motivations", "UI review lens": "uiLens" }),
    ...(lines(S["Personality"]).length ? { personality: lines(S["Personality"]).map((l) => { const [scale, value = ""] = pipes(l); return { scale, value } }) } : {}),
    ...(S["A good day"] ? { goodDay: S["A good day"] } : {}), ...(S["Patience"] ? { patience: S["Patience"] } : {}),
    ...(S["Based on"] ? { confidence: S["Based on"].startsWith("research") ? "research" : "assumed" } : {}),
    jobs: lines(S["Jobs"]).map((l) => { const [job, caps = ""] = pipes(l); return { job, capabilities: ids(caps) } }),
    look, ...(source ? { source } : {}), ...(sourceUrl ? { sourceUrl } : {}),
  })
}
for (const i of of("journey")) {
  const S = sections(i.body)
  map.journeys.push({ title: stripPrefix(i.title, "Journey"), summary: S["Summary"] ?? "",
    steps: lines(S["Steps"]).map((l) => { const [title, story = "", caps = ""] = pipes(l); return { title, story, capabilities: ids(caps) } }) })
}
for (const i of of("review")) {
  const S = sections(i.body)
  map.reviews.push({ kind: S["Kind"] || "ux", ...(S["Persona id (for persona tests)"] ? { persona: S["Persona id (for persona tests)"] } : {}),
    title: stripPrefix(i.title, "Review"), date: S["Date"] ?? "", url: S["Report URL"] || i.url || undefined, capabilities: ids(S["Capabilities it covered"]) })
}
for (const i of of("hood")) map.underTheHood.push(ticketFromIssue(i))

// ---------- repair: one bad issue never stops the map ----------
const capIds = new Set(map.areas.flatMap((a) => (function caps(gs = []) { return gs.flatMap((g) => [...(g.capabilities ?? []).map((c) => c.id), ...caps(g.groups)]) })(a.groups)))
const areaIds = new Set(map.areas.map((a) => a.id))
const keepCaps = (list, where, url) => (list ?? []).filter((id) => capIds.has(id) || (problem(`${where} names capability "${id}", which doesn't exist; left out.`, url), false))
const HEXRE = /^#[0-9a-fA-F]{6}$/
for (const a of map.areas) if (!a.groups.length) problem(`Area "${a.id}" has no capabilities yet; it shows empty until one is filed.`, products[0]?.url)
for (const a of map.areas) if (a.color && !HEXRE.test(a.color)) { problem(`Area "${a.id}": colour "${a.color}" isn't a 6-digit hex; using the theme's.`, products[0]?.url); delete a.color }
{ // a capability naming a version the brief doesn't list goes in the first version, and says so
  const names = versionsOf(map).map((v) => v.name).filter((n) => n !== NO_MILESTONE)
  for (const a of map.areas) (function walk(gs = []) { for (const g of gs) { for (const c of g.capabilities ?? []) if (c.version && !names.includes(c.version)) { problem(`Capability "${c.id}": version "${c.version}" isn't in the product brief's Versions (${names.join(", ")}); it counts in ${names[0]} until it is.`, products[0]?.url); delete c.version } walk(g.groups) } })(a.groups)
}
map.connections = map.connections.filter((c) => (areaIds.has(c.from) && areaIds.has(c.to)) || (problem(`Connection "${c.from} -> ${c.to}" names an area that isn't listed; left out.`, products[0]?.url), false))
const journeyIssues = of("journey"), personaIssues = of("persona"), reviewIssues = of("review")
map.journeys.forEach((j, n) => j.steps.forEach((s) => { s.capabilities = keepCaps(s.capabilities, `Journey "${j.title}", step "${s.title}"`, journeyIssues[n]?.url) }))
const seenPersonas = new Set()
map.personas = map.personas.filter((p, n) => {
  if (!p.id || seenPersonas.has(p.id)) { problem(`Persona "${p.name}" has ${p.id ? "a repeated" : "no"} id; left out.`, personaIssues[n]?.url); return false }
  seenPersonas.add(p.id)
  p.jobs.forEach((j) => { j.capabilities = keepCaps(j.capabilities, `Persona ${p.id}, job "${j.job}"`, personaIssues[n]?.url) })
  for (const k of ["skin", "hair", "bg", "glasses", "topA", "topB"]) if (p.look[k] && !HEXRE.test(p.look[k])) { problem(`Persona ${p.id}: ${k} colour "${p.look[k]}" isn't a 6-digit hex; using the default.`, personaIssues[n]?.url); delete p.look[k] }
  return true
})
map.reviews = map.reviews.filter((r, n) => {
  if (r.persona && !seenPersonas.has(r.persona)) { problem(`Review "${r.title}" names persona "${r.persona}", which doesn't exist; kept as a UX review.`, reviewIssues[n]?.url); delete r.persona; r.kind = "ux" }
  if (!["ux", "persona"].includes(r.kind)) r.kind = "ux"
  r.capabilities = keepCaps(r.capabilities, `Review "${r.title}"`, reviewIssues[n]?.url)
  return true
})
for (const a of map.areas) (function walk(gs = []) { for (const g of gs) { for (const c of g.capabilities) if (c.dependsOn) c.dependsOn = keepCaps(c.dependsOn, `${c.id}: depends on`); walk(g.groups) } })(a.groups)
if (problems.length) map.intakeProblems = problems
for (const k of ["connections", "journeys", "personas", "reviews", "underTheHood"]) if (!map[k].length) delete map[k]
const merged = base ? deepMerge(map, JSON.parse(fs.readFileSync(base, "utf8"))) : map
function deepMerge(a, b) {
  if (Array.isArray(b) || typeof b !== "object" || b === null) return b
  const o = { ...a }
  for (const [k, v] of Object.entries(b)) o[k] = typeof v === "object" && v && !Array.isArray(v) && typeof a?.[k] === "object" ? deepMerge(a[k], v) : v
  return o
}

// ---------- write and report ----------
const json = JSON.stringify(merged, null, 2) + "\n"
if (out) { fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, json) } else process.stdout.write(json)
const log = out ? console.log : console.error
for (const p of problems) log(`intake: ${p.text}${p.url ? ` (${p.url})` : ""}`)
const { errors, warnings } = check(merged)
for (const e of errors) log(`error: ${e}`)
log(`${warnings.length} warning(s) (run build.mjs --check to list them).`)
const r = readiness(merged)
log(`\nReadiness ${r.score}%`)
for (const x of r.items) log(`${x.ok === "yes" ? "✓" : x.ok === "part" ? "½" : "✗"} ${x.item}: ${x.detail}`)
if (out) console.log(`\nWrote ${out}.`)
// Exit 1 only when the map can't be built; intake problems are repaired, listed, and shown on the page.
process.exit(errors.length ? 1 : 0)
