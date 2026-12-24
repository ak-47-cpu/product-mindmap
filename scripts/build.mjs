#!/usr/bin/env node
// Build a product mind map page from a map JSON (references/schema.md). No dependencies.
//
//   node build.mjs <map.json> [out.html] [--personas-dir dir]   check, write the page (default: <map>.html next to the JSON)
//                                          and, with --personas-dir, one markdown profile per persona for UI reviews
//   node build.mjs <map.json> --check      check only; exit 1 on errors
//   node build.mjs <map.json> --readiness  score the inputs against references/prerequisites.md
//   node build.mjs --presets               list the theme presets
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { renderOverview, startOverview } from "./overview.mjs"
import { comparisonErrors } from "./competition.mjs"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const TEMPLATE = path.join(HERE, "../assets/template.html")
const OVERVIEW_CSS = path.join(HERE, "../assets/overview.css")
export const VERSION = (() => { try { return fs.readFileSync(path.join(HERE, "../VERSION"), "utf8").trim() } catch { return "dev" } })()

// ---------- defaults ----------
export const PRESETS = {
  marshmallow: { // pink, lilac and sky on cream: the default
    bg: "#fbf6f2", ink: "#3e3552", muted: "#857b98", glow: ["#ffd4e4", "#d0ecff", "#d3f3e1", "#e4d9ff"], root: ["#ffdcec", "#e6ccff", "#c9defc"],
    accent: "#7c62e6", accent2: "#a78bfa", accentInk: "#5b44c7", accentSoft: "#ece4ff", accentLine: "#b39dfb",
    areas: ["#ffcf5c", "#ff8a65", "#b98cff", "#4cc9f0", "#7c9cff", "#ff6fa8", "#3ddbb0", "#a3e05f", "#e9c46a"],
  },
  sorbet: { // peach, coral and butter
    bg: "#fff6f0", ink: "#4a2f3a", muted: "#9a7b86", glow: ["#ffd3c4", "#ffe7a8", "#ffc9de", "#ffe0cc"], root: ["#ffe0d1", "#ffc8dc", "#ffe9b5"],
    accent: "#e85d75", accent2: "#ff9a8b", accentInk: "#b83d57", accentSoft: "#ffe1e4", accentLine: "#ff9fa8",
    areas: ["#ff9a76", "#ffc75f", "#ff6f91", "#f9a8d4", "#fcd34d", "#fb923c", "#f472b6", "#fda4af", "#facc15"],
  },
  meadow: { // mint, lime and sun
    bg: "#f6faf3", ink: "#2f3d33", muted: "#6f8574", glow: ["#d4f5dc", "#e9f7c6", "#c8eee6", "#f1f0c0"], root: ["#dff7e3", "#c9f0dd", "#eaf6c8"],
    accent: "#3f9d6b", accent2: "#6fcf97", accentInk: "#2c7a51", accentSoft: "#dcf3e5", accentLine: "#8fd6ad",
    areas: ["#7bd389", "#a3e05f", "#3ddbb0", "#ffd166", "#5ec8c0", "#b5e48c", "#80ed99", "#f4d35e", "#68d8d6"],
  },
  lagoon: { // sky, teal and periwinkle
    bg: "#f3f8fc", ink: "#22364a", muted: "#6a8094", glow: ["#cfe8ff", "#c8f2ef", "#dcd9ff", "#d4eefc"], root: ["#d6ebff", "#cdf3f0", "#dcd8ff"],
    accent: "#3b82c4", accent2: "#6cb4ee", accentInk: "#2a5f94", accentSoft: "#dbeafb", accentLine: "#8cc2f2",
    areas: ["#4cc9f0", "#7c9cff", "#3ddbb0", "#90e0ef", "#a29bfe", "#48cae4", "#74c0fc", "#63e6be", "#b197fc"],
  },
  night: { // a deep plum night with glowing pastels: the dark theme
    mode: "dark", base: "#29243f",
    bg: "#1b1830", ink: "#ece8f7", muted: "#a59dc2", glow: ["#3a2a55", "#1f3550", "#1d4238", "#3b2350"], root: ["#4c3b72", "#3b4078", "#2a4f6e"],
    accent: "#9d83f0", accent2: "#c2adff", accentInk: "#d8ccff", accentSoft: "#3a3163", accentLine: "#8f7ad6",
    areas: ["#ffcf5c", "#ff8a65", "#b98cff", "#4cc9f0", "#7c9cff", "#ff6fa8", "#3ddbb0", "#a3e05f", "#e9c46a"],
    journeys: ["#ff8fb8", "#ffb56b", "#6fb8ff", "#a993ff", "#ff8ad0", "#5fd9a4", "#ffd166", "#9fb0cc"],
    promises: ["#5a2c48", "#5a4426", "#25406a", "#3a2f6a", "#1f5040"],
    ladder: { surface: ["#3a3358", "#24385a", "#4a3d1f", "#1f4535", "#1e4249", "#4a2338"], ink: ["#cfc3f5", "#9cc8ff", "#ffd27a", "#8fe3b5", "#8fe0e8", "#ffa8c8"] },
  },
  lavender: { // lilac, orchid and powder blue
    bg: "#f8f5fd", ink: "#3a3150", muted: "#82789a", glow: ["#e6dcff", "#f3d9ff", "#dce6ff", "#efe2ff"], root: ["#eee2ff", "#e2d5ff", "#d9e4ff"],
    accent: "#8a63d2", accent2: "#b294f0", accentInk: "#6646ad", accentSoft: "#ece3fd", accentLine: "#bfa6f5",
    areas: ["#b98cff", "#a29bfe", "#f0abfc", "#93c5fd", "#c4b5fd", "#f9a8d4", "#a5b4fc", "#d8b4fe", "#99e9f2"],
  },
}
const INTENSITY = { // how far each area colour is mixed toward white for its card, tint and link
  soft: { soft: 0.8, tint: 0.55, ink: 0.55, line: 0.25 },
  medium: { soft: 0.7, tint: 0.42, ink: 0.6, line: 0.1 },
  bold: { soft: 0.55, tint: 0.28, ink: 0.66, line: 0 },
}
const LADDER = [ // six steps; labels and meanings are yours to rename, the order is fixed
  { id: "idea", label: "Idea", meaning: "not specified yet" },
  { id: "planned", label: "Planned", meaning: "in tickets, nothing built yet" },
  { id: "partial", label: "Partly built", meaning: "some of it works, more is coming" },
  { id: "built", label: "Built", meaning: "works today" },
  { id: "tested", label: "Tested", meaning: "built, and tested" },
  { id: "validated", label: "Validated", meaning: "built, tested, and seen by a UX or persona review" },
]
const LADDER_COLORS = { // surface, ink and bead for each step
  surface: ["#dcd2f3", "#c0dcfc", "#ffdb8f", "#b2e8cb", "#ade6ec", "#ffbfd8"],
  ink: ["#7a6ca6", "#3d6dad", "#9a630a", "#2a8659", "#1f7b84", "#b33d6c"],
  bead: ["#b9a8ea", "#82b6f0", "#f5c04f", "#62c993", "#55c3ce", "#ef82ac"],
}
const JOURNEY_COLORS = ["#ffc9dc", "#ffdcae", "#c4e2ff", "#d7ccff", "#ffc8e8", "#bfeed6", "#ffeaa0", "#d8e0ec"]
const PROMISE_COLORS = ["#ffd6e6", "#ffe6c2", "#d6e9ff", "#e2d9ff", "#cff2df"]
const FONTS = {
  display: "Baloo 2", body: "Nunito",
  url: "https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Nunito:wght@400;600;700;800&display=swap",
}
const OPTIONS = {
  startLevel: 2, openWhy: true, comments: false, connections: true,
  levelLabels: { area: ["Areas", "Groups", "Capabilities", "Details"], journey: ["Journeys", "Steps", "Capabilities", "Details"] },
  whyHeadings: { vision: "Where we're going", mission: "What we do every day", promises: "What we promise", never: "What we'll never do" },
  hoodLabel: "Under the hood",
}
const STATUSES = ["built", "next", "idea"]
const TICKET_STATUSES = ["built", "planned", "partial", "idea", "question", "parked", "dropped"]
const HAIR = ["bob", "long", "wavy", "short", "receding", "none"]

// ---------- helpers ----------
/** Only web and mail links reach the page: text from an issue can't smuggle in javascript: or data: URLs. */
export const safeUrl = (u) => (typeof u === "string" && /^(https?:\/\/|mailto:)/i.test(u.trim()) ? u.trim() : null)
const HEX = /^#[0-9a-fA-F]{6}$/
const hexv = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255] }
const mix = (a, b, t) => "#" + hexv(a).map((v, i) => Math.round(v + (hexv(b)[i] - v) * t).toString(16).padStart(2, "0")).join("")
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v)
const deepMerge = (base, over) => {
  if (!isObj(over)) return over === undefined ? base : over
  const out = { ...base }
  for (const [k, v] of Object.entries(over)) out[k] = isObj(v) && isObj(base?.[k]) ? deepMerge(base[k], v) : v
  return out
}

/** Where a capability stands on the ladder (0-5): its own `level` if given, else its status, its tickets and its evidence. */
export function ladderLevel(cap) {
  if (cap.level) return LADDER.findIndex((s) => s.id === cap.level)
  const st = (cap.tickets ?? []).filter((t) => !t.bug).map((t) => t.status)
  const built = st.filter((s) => s === "built").length
  const open = st.filter((s) => s === "planned" || s === "partial").length
  let base
  if (built && (open || cap.status !== "built")) base = 2
  else if (cap.status === "built") base = 3
  else base = open || cap.status === "next" ? 1 : 0
  if (base === 3 && isTested(cap)) return cap.hasReviews ? 5 : 4
  return base
}
// ---------- versions and progress ----------
// Every map is planned in versions, so progress has an end. In order of precedence:
// 1. `versions` listed in the map.
// 2. The project's milestones: each ticket's `release` (from-issues reads it from the issue's milestone), in the order of
//    `milestones` (the tracker's order, by due date), else in the order the tickets first name them. A capability belongs to the
//    milestone where its last ticket lands, since it is done only when all of them are. One with no milestone goes in "No milestone".
// 3. Neither: "MVP" (everything on the map) and "v1" to move things into.
export const DEFAULT_VERSIONS = ["MVP", "v1"]
export const NO_MILESTONE = "No milestone"
// When the map lists its milestones, only those count; any other release (a "cut" label, say) still shows on its ticket.
const ticketMilestones = (cap, map) => {
  const listed = map.milestones?.length ? new Set(map.milestones.map(String)) : null
  return [...new Set((cap.tickets ?? []).filter((t) => !t.bug && t.status !== "dropped" && t.release && (!listed || listed.has(String(t.release)))).map((t) => String(t.release)))]
}
const explicitVersions = (map) => Array.isArray(map.versions) && map.versions.length > 0
/** The milestones a map is planned in, in order, or null when it has none (or lists its own versions). */
export function milestonesOf(map) {
  if (explicitVersions(map)) return null
  const caps = allCaps(map)
  const listed = new Set((map.milestones ?? []).map(String)), named = new Set(caps.flatMap((c) => ticketMilestones(c, map)))
  const used = new Set([...named, ...caps.map((c) => c.version).filter((v) => v && (listed.has(v) || named.has(v)))])
  if (!caps.some((c) => ticketMilestones(c, map).length)) return null
  return [...new Set([...(map.milestones ?? []).map(String), ...used])].filter((m) => used.has(m) && m !== NO_MILESTONE)
}
export function versionsOf(map) {
  if (explicitVersions(map)) return map.versions.map((v) => (typeof v === "string" ? { name: v } : { name: v?.name, note: v?.note }))
  const ms = milestonesOf(map)
  if (!ms) return DEFAULT_VERSIONS.map((name) => ({ name }))
  const rest = allCaps(map).some((c) => !c.version && !ticketMilestones(c, map).length)
  return [...ms.map((name) => ({ name })), ...(rest ? [{ name: NO_MILESTONE, note: "Capabilities whose tickets have no milestone yet" }] : [])]
}
export function versionOf(cap, map) {
  if (cap.version) return cap.version
  const ms = milestonesOf(map)
  if (!ms) return versionsOf(map)[0].name
  const mine = ticketMilestones(cap, map).map((m) => ms.indexOf(m)).filter((i) => i >= 0)
  return mine.length ? ms[Math.max(...mine)] : NO_MILESTONE
}
/** Designed: a design file is linked, or `designed: true` says the design was done somewhere without a link. */
export const isDesigned = (cap) => cap.designed === true || (cap.designs ?? []).some((d) => safeUrl(d.url))
const hasReviews = (cap, map) => (map.reviews ?? []).some((r) => (r.capabilities ?? []).includes(cap.id))
/** A capability is done only when it is designed, built, tested and validated, all four. */
export function stagesOf(cap, map) {
  const lvl = ladderLevel({ ...cap, hasReviews: hasReviews(cap, map) })
  const s = { designed: isDesigned(cap), built: lvl >= 3, tested: lvl >= 4, validated: lvl >= 5 }
  return { ...s, done: s.designed && s.built && s.tested && s.validated }
}
/** Progress per version: how many capabilities pass each stage, and how many are done. */
export function progress(map) {
  const caps = allCaps(map)
  return versionsOf(map).map(({ name }) => {
    const st = caps.filter((c) => versionOf(c, map) === name).map((c) => stagesOf(c, map))
    const n = (k) => st.filter((x) => x[k]).length
    return { name, total: st.length, designed: n("designed"), built: n("built"), tested: n("tested"), validated: n("validated"), done: n("done"), pct: st.length ? Math.round((100 * n("done")) / st.length) : 0 }
  })
}
const testedCount = (cap) => (typeof cap.tested === "number" ? cap.tested : (cap.tickets ?? []).filter((t) => !t.bug && t.tested).length)
/** Tested: every built feature ticket passed testing, not just one (a capability with a failing part isn't tested).
 * `"tested": true | false` decides it by hand; a number is how many of its built feature tickets were tested. */
export function isTested(cap) {
  if (typeof cap.tested === "boolean") return cap.tested
  const built = (cap.tickets ?? []).filter((t) => !t.bug && t.status === "built").length
  return built ? testedCount(cap) >= built : testedCount(cap) > 0
}
/** Groups nest: every group may hold capabilities and further groups. */
export const groupsDeep = (groups = []) => groups.flatMap((g) => [g, ...groupsDeep(g.groups)])
export const allCaps = (map) => (map.areas ?? []).flatMap((a) => groupsDeep(a.groups).flatMap((g) => g.capabilities ?? []))
// The profile fields a persona needs before a UI reviewer can play them (references/personas.md).
export const PROFILE_FIELDS = [
  ["who they are", (p) => p.role && p.profile?.age && p.profile?.occupation],
  ["devices and screen size", (p) => p.tech?.primaryDevice && p.tech?.viewport],
  ["tech comfort", (p) => p.tech?.comfort],
  ["accessibility", (p) => (p.accessibility ?? []).length],
  ["context of use", (p) => (p.context ?? []).length],
  ["goals", (p) => (p.goals ?? []).length],
  ["needs", (p) => (p.needs ?? []).length],
  ["frustrations", (p) => (p.frustrations ?? []).length],
  ["fears", (p) => (p.fears ?? []).length],
  ["patience", (p) => p.patience],
  ["jobs", (p) => (p.jobs ?? []).length],
  ["UI review lens", (p) => (p.uiLens ?? []).length >= 3],
  ["source", (p) => p.source || p.confidence],
]
export const profileGaps = (p) => PROFILE_FIELDS.filter(([, ok]) => !ok(p)).map(([name]) => name)

// ---------- check ----------
export function check(map) {
  const errors = [], warnings = []
  const need = (cond, msg) => { if (!cond) errors.push(msg) }
  need(map.product?.name, "product.name is required.")
  need(Array.isArray(map.areas) && map.areas.length, "areas must be a non-empty list.")
  const theme = map.theme ?? {}
  if (theme.preset && !PRESETS[theme.preset]) errors.push(`theme.preset "${theme.preset}" isn't one of ${Object.keys(PRESETS).join(", ")}.`)
  if (theme.intensity && !INTENSITY[theme.intensity]) errors.push(`theme.intensity must be soft, medium or bold.`)
  const walkColors = (o, where) => { for (const [k, v] of Object.entries(o ?? {})) { if (typeof v === "string" && v.startsWith("#") && !HEX.test(v)) errors.push(`${where}.${k}: "${v}" must be a 6-digit hex colour.`); else if (Array.isArray(v)) v.forEach((c, i) => typeof c === "string" && c.startsWith("#") && !HEX.test(c) && errors.push(`${where}.${k}[${i}]: "${c}" must be a 6-digit hex colour.`)); else if (isObj(v)) walkColors(v, `${where}.${k}`) } }
  walkColors(theme.colors, "theme.colors")
  if (map.ladder && (!Array.isArray(map.ladder) || map.ladder.length !== 6)) errors.push("ladder must list exactly six steps (rename them; keep the order).")
  if (map.versions !== undefined && (!Array.isArray(map.versions) || !map.versions.length)) errors.push("versions must be a non-empty list, such as [\"MVP\", \"v1\", \"v2\"].")
  const versionNames = versionsOf(map).map((v) => v.name)
  versionNames.forEach((v, i) => {
    if (typeof v !== "string" || !v.trim()) errors.push(`versions[${i}] needs a name.`)
    else if (versionNames.indexOf(v) !== i) errors.push(`Two versions are called "${v}".`)
  })
  const areaIds = new Set(), capIds = new Set()
  for (const a of map.areas ?? []) {
    need(a.id && a.name, `Every area needs an id and a name (${JSON.stringify(a).slice(0, 60)}).`)
    if (areaIds.has(a.id)) errors.push(`Two areas have the id "${a.id}".`)
    areaIds.add(a.id)
    if (a.color && !HEX.test(a.color)) errors.push(`Area ${a.id}: color "${a.color}" must be a 6-digit hex colour.`)
    if (!Array.isArray(a.groups)) a.groups = []
    if (!a.groups.length) warnings.push(`Area ${a.id} has no capabilities yet.`)
    for (const g of groupsDeep(a.groups)) {
      need(g.name, `A group in area ${a.id} has no name.`)
      if (!(g.capabilities ?? []).length && !(g.groups ?? []).length) warnings.push(`Group "${g.name}" in ${a.id} has no capabilities.`)
      for (const c of g.capabilities ?? []) {
        need(c.id && c.title, `A capability in ${a.id} › ${g.name} needs an id and a title.`)
        if (capIds.has(c.id)) errors.push(`Two capabilities have the id "${c.id}".`)
        capIds.add(c.id)
        if (!c.level && !STATUSES.includes(c.status)) errors.push(`${c.id}: status must be built, next or idea (or give a ladder "level").`)
        if (c.level && !LADDER.some((s) => s.id === c.level)) errors.push(`${c.id}: level "${c.level}" isn't a ladder id (${LADDER.map((s) => s.id).join(", ")}).`)
        for (const t of c.tickets ?? []) if (!TICKET_STATUSES.includes(t.status)) errors.push(`${c.id}: ticket "${t.title}" has status "${t.status}"; use ${TICKET_STATUSES.join(", ")}.`)
        if (c.version !== undefined && !versionNames.includes(c.version)) errors.push(`${c.id}: version "${c.version}" isn't in versions (${versionNames.join(", ")}). Add it there first.`)
        if (c.designed !== undefined && typeof c.designed !== "boolean") errors.push(`${c.id}: designed must be true or false.`)
        if (!c.description) warnings.push(`${c.id}: no description.`)
        if (!(c.tickets ?? []).length && c.status !== "idea" && !c.level) warnings.push(`${c.id}: no tickets, so its step on the ladder rests on its status alone.`)
      }
    }
  }
  for (const x of map.connections ?? []) if (!areaIds.has(x.from) || !areaIds.has(x.to)) errors.push(`Connection "${x.label}" names an area that doesn't exist.`)
  const capRef = (id, where) => { if (!capIds.has(id)) errors.push(`${where} names capability "${id}", which doesn't exist.`) }
  for (const c of allCaps(map)) for (const id of c.dependsOn ?? []) capRef(id, `${c.id}: dependsOn`)
  for (const j of map.journeys ?? []) for (const s of j.steps ?? []) for (const id of s.capabilities ?? []) capRef(id, `Journey "${j.title}" › "${s.title}"`)
  const personaIds = new Set((map.personas ?? []).map((p) => p.id))
  for (const p of map.personas ?? []) {
    need(p.id && p.name, "Every persona needs an id and a name.")
    if (p.look?.style && !HAIR.includes(p.look.style)) errors.push(`Persona ${p.id}: look.style must be one of ${HAIR.join(", ")}.`)
    for (const j of p.jobs ?? []) for (const id of j.capabilities ?? []) capRef(id, `Persona ${p.id}, job "${j.job}"`)
    const gaps = p.anti ? [] : profileGaps(p)
    if (gaps.length) warnings.push(`Persona ${p.id}: profile is missing ${gaps.join(", ")} (references/personas.md).`)
  }
  for (const r of map.reviews ?? []) {
    if (!["ux", "persona"].includes(r.kind)) errors.push(`Review "${r.title}": kind must be ux or persona.`)
    if (r.persona && !personaIds.has(r.persona)) errors.push(`Review "${r.title}" names persona "${r.persona}", which doesn't exist.`)
    for (const id of r.capabilities ?? []) capRef(id, `Review "${r.title}"`)
  }
  if (map.why && map.why.vision !== undefined && !Array.isArray(map.why.vision)) errors.push("why.vision must be a list of one to three lines.")
  if (map.why && !(map.why.vision ?? []).length) warnings.push("why has no vision line yet.")
  if (map.options?.startLevel && ![1, 2, 3, 4].includes(map.options.startLevel)) errors.push("options.startLevel must be 1, 2, 3 or 4.")
  errors.push(...comparisonErrors((map.strategy ?? map.overview?.strategy)?.comparison))
  return { errors, warnings }
}

// ---------- readiness: how close the inputs are to a map of the highest quality (references/prerequisites.md) ----------
export function readiness(map) {
  const caps = allCaps(map)
  const groups = (map.areas ?? []).flatMap((a) => groupsDeep(a.groups))
  const detailed = caps.filter((c) => c.story || ["acceptance", "edgeCases", "metrics", "risks", "questions", "notes"].some((k) => (c[k] ?? []).length)).length
  const forUs = (map.personas ?? []).filter((p) => !p.anti)
  const wellDefined = forUs.filter((p) => !profileGaps(p).length).length
  const pct = (n, d) => (d ? Math.round((100 * n) / d) : 0)
  const grade = (yes, part) => (yes ? "yes" : part ? "part" : "no")
  const W = map.why ?? {}, P = map.personas ?? [], J = map.journeys ?? [], R = map.reviews ?? []
  const tracked = caps.filter((c) => (c.tickets ?? []).length).length
  const built = caps.filter((c) => c.status === "built" || ["built", "tested", "validated"].includes(c.level))
  const tested = built.filter(isTested).length
  const onJourney = new Set(J.flatMap((j) => (j.steps ?? []).flatMap((s) => s.capabilities ?? [])))
  const items = [
    { item: "Product brief", ok: grade(W.description && W.vision?.length && W.mission, W.description || W.vision?.length), detail: W.description && W.vision?.length && W.mission ? "description, vision and mission" : "add the two-sentence description, the vision and the mission" },
    { item: "Promises and limits", ok: grade((W.promises ?? []).length >= 3 && W.never, (W.promises ?? []).length || W.never), detail: `${(W.promises ?? []).length} promises${W.never ? ", a never line" : ", no never line"}` },
    { item: "Areas", ok: grade(map.areas?.length >= 5 && map.areas.every((a) => a.purpose), map.areas?.length), detail: `${map.areas?.length ?? 0} areas (5 or more, each with a purpose)` },
    { item: "Scope", ok: grade(caps.length >= 4 * (map.areas?.length ?? 1) && caps.every((c) => c.description), caps.length), detail: `${caps.length} capabilities in ${groups.length} groups (aim for 4+ per area), ${caps.filter((c) => !c.description).length} without a description` },
    { item: "Detail", ok: grade(pct(detailed, caps.length) >= 50, detailed), detail: `${pct(detailed, caps.length)}% of capabilities have a story or done-when, edge cases, metrics, risks or questions` },
    { item: "Tracked in tickets", ok: grade(pct(tracked, caps.length) >= 80, tracked), detail: `${pct(tracked, caps.length)}% of capabilities link a ticket` },
    { item: "Tested", ok: grade(pct(tested, built.length) >= 50, tested), detail: `${tested} of ${built.length} built capabilities have a tested ticket` },
    { item: "Reviewed", ok: grade(R.some((r) => r.kind === "ux") && R.some((r) => r.kind === "persona"), R.length), detail: `${R.filter((r) => r.kind === "ux").length} UX, ${R.filter((r) => r.kind === "persona").length} persona reviews` },
    { item: "Personas", ok: grade(P.length >= 2 && P.some((p) => p.anti) && forUs.length && wellDefined === forUs.length, P.length), detail: `${P.length} personas${P.some((p) => p.anti) ? ", one we're not for" : ", none we're not for"}; ${wellDefined} of ${forUs.length} have a full profile for UI review` },
    { item: "Journeys", ok: grade(J.length >= 3 && pct(onJourney.size, caps.length) >= 60, J.length), detail: `${J.length} journeys covering ${pct(onJourney.size, caps.length)}% of capabilities` },
    { item: "Connections", ok: grade((map.connections ?? []).length >= 3, (map.connections ?? []).length), detail: `${(map.connections ?? []).length} links between areas` },
    { item: "Look", ok: grade(map.theme?.preset, true), detail: map.theme?.preset ? `${map.theme.preset}, ${map.theme.intensity ?? "medium"}` : "defaults (marshmallow, medium)" },
  ]
  const score = Math.round((100 * items.reduce((n, x) => n + (x.ok === "yes" ? 1 : x.ok === "part" ? 0.5 : 0), 0)) / items.length)
  return { score, items }
}

// How to close each readiness gap: the intake form to open, and what to put in it.
const FIX = {
  "Product brief": ["mindmap-1-product.yml", "Fill in the Product brief: the two-sentence description, the vision and the mission."],
  "Promises and limits": ["mindmap-1-product.yml", "Add 3 to 5 promises and a never line to the Product brief."],
  "Areas": ["mindmap-1-product.yml", "List every area in the Product brief, in the order a user meets them, each with a purpose."],
  "Scope": ["mindmap-2-capability.yml", "Add a Capability for every user-visible ability and idea, with a description."],
  "Detail": ["mindmap-2-capability.yml", "Give capabilities a story, done when, edge cases, metrics, risks or open questions."],
  "Tracked in tickets": ["mindmap-2-capability.yml", "Link each capability's tickets (#123) so its status comes from the tracker."],
  "Tested": [null, "Add the tested label to tickets that passed testing."],
  "Reviewed": ["mindmap-5-review.yml", "Add a Review for each UX review and persona test, listing what it covered."],
  "Personas": ["mindmap-3-persona.yml", "Add personas with full profiles (device, accessibility, context, patience, jobs, lens), plus one you're not for."],
  "Journeys": ["mindmap-4-journey.yml", "Add every everyday path as a Journey, each step naming its capabilities."],
  "Connections": ["mindmap-1-product.yml", "List which areas feed each other in the Product brief's Connections."],
  "Look": ["mindmap-1-product.yml", "Pick a colour theme and depth in the Product brief."],
}

// ---------- page data ----------
export function pageData(map) {
  const t = map.theme ?? {}
  const P = deepMerge(PRESETS[t.preset ?? "marshmallow"], t.colors ?? {})
  const ladder = (map.ladder ?? LADDER).map((s, i) => ({ ...LADDER[i], ...s }))
  const reviews = (map.reviews ?? []).map((r) => ({ kind: r.kind, title: r.title, date: r.date ?? "", url: safeUrl(r.url), persona: r.persona ?? null, caps: r.capabilities ?? [] }))
  const reviewsOf = (id) => reviews.flatMap((r, i) => (r.caps.includes(id) ? [i] : []))
  const ref = (x) => ({ t: x.title, url: safeUrl(x.url), s: x.status ?? "built", x: !!x.tested, r: x.release ?? null })
  return {
    product: { name: map.product.name, emoji: map.product.emoji ?? "", repo: map.product.repo ?? null },
    intakeProblems: (map.intakeProblems ?? []).map((x) => ({ text: x.text, url: safeUrl(x.url) })),
    readiness: (() => { const r = readiness(map); return { score: r.score, items: r.items.map((x) => ({ ...x, template: FIX[x.item]?.[0] ?? null, fix: FIX[x.item]?.[1] ?? "" })) } })(),
    theme: {
      mix: INTENSITY[t.intensity ?? "medium"], ink: P.ink, accentLine: P.accentLine, mode: P.mode ?? "light", base: P.base ?? "#ffffff",
      journeyColors: P.journeys ?? JOURNEY_COLORS, promiseColors: P.promises ?? PROMISE_COLORS,
    },
    options: deepMerge(OPTIONS, map.options ?? {}),
    ladder: ladder.map((s) => [s.label, s.meaning]),
    versions: versionsOf(map).map((v) => ({ name: v.name, note: v.note ?? "" })),
    versionSource: explicitVersions(map) ? "versions" : milestonesOf(map) ? "milestones" : "default",
    areas: map.areas.map((a, ai) => ({
      id: a.id, name: a.name, q: a.purpose ?? "", color: a.color ?? P.areas[ai % P.areas.length],
      groups: a.groups.map(function group(g) { return {
        name: g.name, groups: (g.groups ?? []).map(group),
        items: (g.capabilities ?? []).map((c) => {
          const rv = reviewsOf(c.id)
          return {
            id: c.id, v: versionOf(c, map), dz: isDesigned(c), s: c.status ?? "built", t: c.title, d: c.description ?? "", refs: (c.tickets ?? []).map(ref),
            lvl: ladderLevel({ ...c, hasReviews: rv.length > 0 }), tested: testedCount(c), reviews: rv,
            story: c.story ?? null, image: safeUrl(c.image), imageCaption: c.imageCaption ?? null, ill: c.illustration ?? null,
            designs: (c.designs ?? []).map((d) => [d.label, safeUrl(d.url)]).filter(([, u]) => u),
            ...Object.fromEntries(["acceptance", "edgeCases", "metrics", "platforms", "risks", "questions", "notes", "dependsOn", "owner"].filter((k) => c[k] !== undefined).map((k) => [k, c[k]])),
          }
        }),
      } }),
    })),
    rel: (map.connections ?? []).map((x) => [map.areas.findIndex((a) => a.id === x.from), map.areas.findIndex((a) => a.id === x.to), x.label, x.why ?? ""]),
    rest: (map.underTheHood ?? []).map(ref),
    journeys: (map.journeys ?? []).map((j) => ({ id: j.id ?? j.title, title: j.title, summary: j.summary ?? "", steps: (j.steps ?? []).map((s) => ({ title: s.title, story: s.story ?? "", caps: s.capabilities ?? [] })) })),
    reviews: reviews.map(({ kind, title, date, url }) => ({ kind, title, date, url })),
    personas: (map.personas ?? []).map((p) => ({
      ...p, sourceUrl: safeUrl(p.sourceUrl), look: { style: "short", skin: "#f3d0b5", hair: "#4a3226", top: "plain", topA: "#6b7bb5", topB: "#ffffff", bg: "#e3e1ea", ...(p.look ?? {}) },
      needs: p.needs ?? [], frustrations: p.frustrations ?? [], quote: p.quote ?? "", role: p.role ?? "", isFor: p.isFor ?? "", tag: p.tag ?? "",
      archetype: p.archetype ?? "", jobs: (p.jobs ?? []).map((j) => ({ job: j.job, caps: j.capabilities ?? [] })),
      reviews: reviews.flatMap((r, i) => (r.kind === "persona" && r.persona === p.id ? [i] : [])),
    })),
    why: map.why ? { description: "", promises: [], never: "", honest: "", mission: "", tagline: map.overview?.title ?? "", ...map.why, vision: map.why.vision ?? [] } : null,
  }
}

function themeCss(map) {
  const t = map.theme ?? {}
  const P = deepMerge(PRESETS[t.preset ?? "marshmallow"], t.colors ?? {})
  const L = deepMerge(deepMerge(LADDER_COLORS, P.ladder ?? {}), t.colors?.ladder ?? {})
  const F = { ...FONTS, ...(t.fonts ?? {}) }
  const v = {
    "--bg": P.bg, "--ink": P.ink, "--mut": P.muted,
    "--g1": P.glow[0], "--g2": P.glow[1], "--g3": P.glow[2], "--g4": P.glow[3], "--r1": P.root[0], "--r2": P.root[1], "--r3": P.root[2],
    "--acc": P.accent, "--acc2": P.accent2, "--acc-ink": P.accentInk, "--acc-soft": P.accentSoft, "--acc-line": P.accentLine,
    "--disp": `"${F.display}",ui-rounded,system-ui,sans-serif`, "--font": `"${F.body}",ui-rounded,system-ui,-apple-system,sans-serif`,
  }
  L.surface.forEach((c, i) => { v[`--lv${i}`] = c })
  L.ink.forEach((c, i) => { v[`--lv${i}i`] = c })
  L.bead.forEach((c, i) => { v[`--lb${i}`] = c; v[`--lb${i}d`] = mix(c, "#000000", 0.18) })
  return { css: `:root{${Object.entries(v).map(([k, x]) => `${k}:${x}`).join(";")}}`, fontsUrl: F.url }
}

// ---------- persona profiles for UI reviews ----------
/** One persona as a markdown profile a UI reviewer (a person or an agent) can play. */
export function personaMarkdown(p, map) {
  const caps = new Map(allCaps(map).map((c) => [c.id, c]))
  const name = p.name, pr = p.profile ?? {}, t = p.tech ?? {}
  const list = (h, a) => (a?.length ? `## ${h}\n\n${a.map((x) => `- ${x}`).join("\n")}\n\n` : "")
  const facts = [["Age", pr.age], ["Lives", pr.location], ["Work", pr.occupation], ["Home", pr.household], ["Income", pr.income],
    ["Main device", [t.primaryDevice, t.viewport].filter(Boolean).join(", ")], ["Tech comfort", t.comfort], ["Patience", p.patience]].filter(([, v]) => v !== undefined && v !== "")
  const play = p.anti
    ? `${name} is who ${map.product.name} is **not** for. Play ${name} to check the product stays simple: what ${name} misses is a list of things we chose to leave out, not a backlog.`
    : `Become ${name} for the whole review. Use ${name}'s device and screen${t.viewport ? ` (${t.viewport}${t.primaryDevice ? `, ${t.primaryDevice}` : ""})` : ""}, ${name}'s patience${p.patience ? ` (${p.patience})` : ""} and the context below. Do each job in ${name}'s own words, tapping what looks right, without hunting for hidden controls. Count the taps per job. When something would make ${name} give up, stop that job and say where and why. Check every item in the lens. Report in ${name}'s voice.`
  return `# ${name}${p.archetype ? `, ${p.archetype}` : ""}\n\n${p.quote ? `> "${p.quote}"\n\n` : ""}**${map.product.name} · ${p.tag || "Persona"}.**${p.confidence ? ` Based on ${p.confidence === "research" ? "research" : "assumptions still to test"}.` : ""}${p.source ? ` Source: ${p.sourceUrl ? `[${p.source}](${p.sourceUrl})` : p.source}.` : ""} ${p.confidence === "assumed" ? "An invented persona" : "A research persona"}, not a real person.\n\n`
    + `## How to play ${name} in a UI review\n\n${play}\n\n`
    + `## Who ${name} is\n\n${p.role ?? ""}\n\n${facts.length ? `| | |\n| --- | --- |\n${facts.map(([k, v]) => `| ${k} | ${v} |`).join("\n")}\n\n` : ""}`
    + (p.isFor ? `## What ${map.product.name} is to ${name}\n\n${p.isFor}\n\n` : "")
    + list("Goals", p.goals) + list(p.anti ? "What they want, and we won't build" : "Needs", p.needs) + list("Frustrations", p.frustrations) + list("Fears and objections", p.fears)
    + list("When and where they use it", p.context) + list("Devices", t.devices) + list("Apps they live in", t.apps) + list("Apps they gave up on", t.graveyard)
    + list("Accessibility", p.accessibility) + list("Habits", p.habits) + list("What drives them", p.motivations)
    + ((p.personality ?? []).length ? `## Personality\n\n| Scale | Where ${name} sits |\n| --- | --- |\n${p.personality.map((x) => `| ${x.scale} | ${x.value} |`).join("\n")}\n\n` : "")
    + (p.goodDay ? `## A good day\n\n${p.goodDay}\n\n` : "")
    + ((p.jobs ?? []).length ? `## Jobs to do\n\n${p.jobs.map((j, i) => `${i + 1}. **${j.job}**${(j.capabilities ?? []).length ? ` (uses: ${j.capabilities.map((id) => caps.get(id)?.title ?? id).join("; ")})` : ""}`).join("\n")}\n\n` : "")
    + ((p.uiLens ?? []).length ? `## UI review lens\n\n${p.uiLens.map((x) => `- [ ] ${x}`).join("\n")}\n\n` : "")
}
export function writePersonas(map, dir) {
  fs.mkdirSync(dir, { recursive: true })
  const P = map.personas ?? []
  for (const p of P) fs.writeFileSync(path.join(dir, `${p.id}.md`), personaMarkdown(p, map).trimEnd() + "\n")
  fs.writeFileSync(path.join(dir, "README.md"), `# ${map.product.name} personas\n\nGenerated from the mind map's JSON by product-mindmap ${VERSION}. Edit the map JSON (or its Persona intake issues, if you use the intake), not these files.\n\nFor a UI review, give the reviewer one profile and the screens to judge. They play that person, do the jobs, check the lens, and report in that voice.\n\n${P.map((p) => `- [${p.name}](${p.id}.md): ${p.archetype ?? ""}${p.tag ? ` (${p.tag})` : ""}`).join("\n")}\n`)
  return P.length
}

const inlineJson = (value) => JSON.stringify(value).replace(/\uFFFD/g, "\\ufffd").replace(/</g, "\\u003c")
const escHtml = (s) => String(s).replace(/[&<>"\uFFFD]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "\uFFFD": "&#xFFFD;" })[c])

/** A product's own drawing of how a capability looks: `illustrate(data, { esc })` in `js` returns HTML for a capability's
 * `illustration` data, styled by `css` (references/customize.md, "Drawn illustrations"). */
const illustratorScript = (il) => !il?.js ? "const ILLUSTRATE=null;"
  : `const ILLUSTRATE=(()=>{${il.js.replace(/<\/script/gi, "<\\/script")}\nreturn typeof illustrate==="function"?illustrate:null})();const ILL_CAPTION=${inlineJson(il.caption ?? "")};`
export function renderPage(map, { overview = map.options?.overview !== false, illustrator = null } = {}) {
  const tpl = fs.readFileSync(TEMPLATE, "utf8")
  const { css, fontsUrl } = themeCss(map)
  const title = map.product.title ?? `${map.product.name} · Mind map`
  const data = pageData(map)
  const startMap = 'openTo(LEVEL);if(OPT.openWhy)OPEN.add("why");render({start:true,instant:true});\ndocument.fonts?.ready.then(()=>render({start:true,instant:true}));'
  const overviewHtml = overview
    ? `<style>${fs.readFileSync(OVERVIEW_CSS, "utf8")}</style>\n${renderOverview(data, map.strategy ?? map.overview?.strategy, escHtml, safeUrl)}`
    : ""
  const slots = {
    TITLE: `<title>${escHtml(title)}</title>\n<meta name="generator" content="product-mindmap ${VERSION}">`,
    FONTS_URL: escHtml(fontsUrl),
    THEME: css.replace(/</g, ""),
    DATA: inlineJson(data),
    OVERVIEW: overviewHtml,
    MAP_OPEN: overview ? '<div id="mindmap-canvas" role="region" aria-label="Product mind map" hidden>' : "",
    MAP_CLOSE: overview ? "</div>" : "",
    START_VIEW: overview ? `(${startOverview})();` : startMap,
    ILLUSTRATOR: illustratorScript(illustrator),
    ILLUSTRATOR_CSS: (illustrator?.css ?? "").replace(/<\/style[^>]*>?/gi, ""),
  }
  const page = tpl.replace(/\/\*(FONTS_URL|THEME|DATA|START_VIEW|ILLUSTRATOR|ILLUSTRATOR_CSS)\*\/|<!--(TITLE|OVERVIEW|MAP_OPEN|MAP_CLOSE)-->/g,
    (_, code, markup) => slots[code ?? markup])
  return overview
    ? `<!doctype html>\n<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">\n${page}</html>\n`
    : page
}

// ---------- cli ----------
if (process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  if (args[0] === "--presets") {
    for (const [k, p] of Object.entries(PRESETS)) console.log(`${k.padEnd(12)} bg ${p.bg} · accent ${p.accent} · areas ${p.areas.slice(0, 4).join(" ")}`)
    process.exit(0)
  }
  const flagValue = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined }
  const personasDir = flagValue("--personas-dir")
  const pos = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--personas-dir")
  if (!pos[0]) { console.error("usage: node build.mjs <map.json> [out.html] [--personas-dir dir] | --check | --readiness | --presets"); process.exit(2) }
  const file = path.resolve(pos[0])
  let map
  try { map = JSON.parse(fs.readFileSync(file, "utf8")) } catch (e) { console.error(`Can't read ${file}: ${e.message}`); process.exit(1) }
  const { errors, warnings } = check(map)
  for (const w of warnings) console.log(`warning: ${w}`)
  for (const e of errors) console.log(`error: ${e}`)
  if (errors.length) { console.log(`${errors.length} error(s); nothing written.`); process.exit(1) }
  if (args.includes("--readiness")) {
    const r = readiness(map)
    console.log(`Readiness ${r.score}%`)
    for (const x of r.items) console.log(`${x.ok === "yes" ? "✓" : x.ok === "part" ? "½" : "✗"} ${x.item}: ${x.detail}`)
    process.exit(0)
  }
  if (args.includes("--check")) { console.log(`OK (${warnings.length} warning(s)).`); process.exit(0) }
  const out = path.resolve(pos[1] ?? file.replace(/\.json$/i, "") + ".html")
  fs.mkdirSync(path.dirname(out), { recursive: true })
  // `illustrator: { js, css, caption }` names a drawing script and its styles, relative to the map file.
  const il = map.illustrator, rel = (p) => fs.readFileSync(path.resolve(path.dirname(file), p), "utf8")
  fs.writeFileSync(out, renderPage(map, { illustrator: il?.js ? { js: rel(il.js), css: il.css ? rel(il.css) : "", caption: il.caption } : null }))
  const caps = allCaps(map).length
  console.log(`Wrote ${out}: ${map.areas.length} areas, ${caps} capabilities, ${(map.journeys ?? []).length} journeys, ${(map.personas ?? []).length} personas (${warnings.length} warning(s)).`)
  console.log(`Progress (done = designed, built, tested and validated): ${progress(map).map((p) => `${p.name} ${p.done} of ${p.total} (${p.pct}%)`).join(" · ")}.`)
  if (personasDir) console.log(`Wrote ${writePersonas(map, path.resolve(personasDir))} persona profiles to ${path.resolve(personasDir)} for UI reviews.`)
}
