import { renderCompetition } from "./competition.mjs"

// The overview uses the same normalized data as the canvas.
const fourQuadrants = [
  ["strengths", "Strengths"],
  ["weaknesses", "Weaknesses"],
  ["opportunities", "Opportunities"],
  ["threats", "Threats"],
]

function journeyStatus(journey, areas) {
  const levels = new Map()
  function collect(groups) {
    for (const group of groups) {
      for (const item of group.items) levels.set(item.id, item.lvl)
      collect(group.groups)
    }
  }
  for (const area of areas) collect(area.groups)
  const referenced = journey.steps.flatMap((step) => step.caps.map((id) => levels.get(id)))
    .filter((level) => typeof level === "number")
  if (!referenced.length || referenced.every((level) => level >= 3)) return ""
  if (referenced.every((level) => level === 0)) return "Journey idea"
  return referenced.every((level) => level < 2) ? "Planned journey" : "Includes work still to build"
}

export function renderOverview(data, strategy, escape, safeUrl) {
  const { product, why, journeys, personas, areas } = data
  const journey = journeys.find((entry) => entry.steps.length)
  const people = personas.filter((person) => !person.anti).slice(0, 3)
  const paragraph = (text) => text ? `<p>${escape(text)}</p>` : ""
  const sentences = new Intl.Segmenter("en", { granularity: "sentence" })
  const firstSentence = (text) => text && sentences.segment(text).containing(0)?.segment.trim()
  const stepOrArea = (entry, href, index, isStep) => `<li>
    ${isStep ? `<span class="ov-step-number" aria-hidden="true">${index + 1}</span>` : ""}
    <h3><a href="${escape(href)}">${escape(entry.title || entry.name)} <span aria-hidden="true">↗</span></a></h3>
    ${paragraph(isStep ? firstSentence(entry.story) : entry.q)}
  </li>`
  const overviewFlow = () => {
    if (!journey) {
      return `<section id="overview-flow" tabindex="-1">
        <h2>Product areas</h2>
        <ul class="ov-cards ov-areas" role="list">
        ${areas.slice(0, 4).map((area, index) => stepOrArea(area, `#area/${encodeURIComponent(area.id)}`, index, false)).join("")}
        </ul>
      </section>`
    }
    const href = `#journey/${encodeURIComponent(journey.id)}`
    const steps = journey.steps.slice(0, 5)
    const status = journeyStatus(journey, areas)
    return `<section id="overview-flow" tabindex="-1">
      <div class="ov-flow-heading"><h2>How it works</h2>${status ? `<span>${status}</span>` : ""}</div>
      <p class="ov-example"><strong>${escape(journey.title)}</strong>${journey.summary ? ` · ${escape(journey.summary)}` : ""}</p>
      <ol class="ov-cards ov-flow" role="list" style="--columns:${steps.length}">
        ${steps.map((step, index) => stepOrArea(step, `${href}/${index + 1}`, index, true)).join("")}
      </ol>
      ${journey.steps.length > steps.length ? `<a class="ov-more" href="${href}">See all ${journey.steps.length} steps in the map</a>` : ""}
    </section>`
  }
  const outcome = why?.achievement || why?.vision[0] || why?.mission
  const showWhy = outcome && outcome !== why?.description
  return `<div id="mindmap-overview-shell">
    <header id="overview-header" class="ov-header">
      <div class="ov-wrap">
        <div class="ov-brand">${product.emoji ? `<span aria-hidden="true">${escape(product.emoji)}</span>` : ""}${escape(product.name)}</div>
        <a id="overview-open-map" class="ov-action" href="#map">Open mind map <span aria-hidden="true">→</span></a>
        <a id="overview-back" class="ov-action ov-back" href="#overview" hidden><span aria-hidden="true">←</span> Back to overview</a>
      </div>
    </header>
    <main id="product-overview" aria-labelledby="overview-title">
      <div class="ov-wrap">
        <div class="ov-intro">
          <h1 id="overview-title" tabindex="-1">${escape(why?.tagline || product.name)}</h1>
          ${paragraph(firstSentence(why?.description))}
        </div>
        ${overviewFlow()}
        ${showWhy ? `<section id="overview-outcome" class="ov-outcome" tabindex="-1">
          <h2>${why?.achievement ? "What we achieve" : "Why it exists"}</h2>
          ${paragraph(outcome)}
        </section>` : ""}
        ${people.length ? `<section id="overview-people" tabindex="-1">
          <h2>Who it’s for</h2>
          <div class="ov-people">
            ${people.map((person) => `<article>
              <div class="ov-person"><span data-ov-person="${escape(person.id)}"></span><div>
                <h3><a href="#profile/${encodeURIComponent(person.id)}">${escape(person.name)}</a></h3>
                ${paragraph(person.archetype)}
              </div></div>
            </article>`).join("")}
          </div>
        </section>` : ""}
        ${renderStrategy(product.name, strategy, escape, safeUrl)}
        ${why?.honest ? `<footer>${paragraph(why.honest)}</footer>` : ""}
      </div>
    </main>
  </div>`
}

function renderStrategy(productName, strategy, escape, safeUrl) {
  if (!strategy) return ""
  const items = (key) => Array.isArray(strategy[key])
    ? strategy[key].filter((item) => typeof item?.title === "string" && item.title.trim())
    : []
  const list = (key) => items(key).map(({ title, text, sources }) => {
    const links = (Array.isArray(sources) ? sources : []).flatMap((id) => {
      const source = Object.hasOwn(strategy.sources ?? {}, id) ? strategy.sources[id] : null
      if (!Array.isArray(source) || !source[0]) return []
      const url = safeUrl(source[1])
      if (!url || !/^https?:/i.test(url)) return []
      return `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(source[0])} <span aria-hidden="true">↗</span></a>`
    })
    return `<li><strong>${escape(title)}</strong>${text ? `<p>${escape(text)}</p>` : ""}${links.length ? `<div class="ov-sources">${links.join("")}</div>` : ""}</li>`
  }).join("")
  const present = fourQuadrants.filter(([key]) => items(key).length)
  const advantages = list("advantages")
  const comparison = renderCompetition(productName, strategy.comparison, advantages ? `<ul>${advantages}</ul>` : "", escape, safeUrl)
  if (!present.length && !advantages) return comparison
  if (!present.length && comparison) return comparison
  return `${comparison}<section id="overview-strategy" tabindex="-1">
    ${present.length ? `<h2>SWOT</h2><div class="ov-quadrants">${present.map(([key, title]) =>
      `<div class="ov-quadrant ov-${key}"><h3>${title}</h3><ul>${list(key)}</ul></div>`).join("")}</div>` : ""}
    ${advantages && !comparison ? `<div class="ov-advantages">
      <${present.length ? "h3" : "h2"}>${escape(strategy.advantagesTitle || "Competitive advantages")}</${present.length ? "h3" : "h2"}>
      <ul>${advantages}</ul>
    </div>` : ""}
    ${strategy.evidence ? `<p class="ov-evidence">${escape(strategy.evidence)}</p>` : ""}
  </section>`
}

// Inlined into the canvas script. Use its existing map navigation and profile renderer.
export function startOverview() {
  const page = document.getElementById("product-overview")
  const canvas = document.getElementById("mindmap-canvas")
  const openMap = document.getElementById("overview-open-map")
  const back = document.getElementById("overview-back")
  const header = document.getElementById("overview-header")
  let origin = openMap
  let scroll = 0

  for (const slot of page.querySelectorAll("[data-ov-person]")) {
    const person = PBYID.get(slot.dataset.ovPerson)
    if (person) slot.innerHTML = avatar(person, 56)
  }
  const placeHeader = () => {
    document.documentElement.style.setProperty("--ov-height", header.offsetHeight + "px")
  }
  window.addEventListener("resize", placeHeader)
  const route = () => {
    const hash = location.hash.slice(1)
    const [kind, id, number] = hash.split("/")
    if (hash.startsWith("capability-")) {
      const capability = BYID.get(hash.slice("capability-".length))
      return capability ? { mode: "area", key: capability.pk + "/c:" + capability.id } : null
    }
    if (hash.startsWith("profile-")) {
      const person = PERS.find((entry) => "profile-" + entry.id === hash)
      return person ? { person } : null
    }
    if (kind === "map" || kind === "journeys") return { mode: kind === "map" ? "area" : "journey" }
    if (!id) return null
    if (kind === "profile") {
      const person = PERS.find((entry) => encodeURIComponent(entry.id) === id)
      return person ? { person } : null
    }
    if (kind === "area") {
      const area = AREAS.find((entry) => encodeURIComponent(entry.id) === id)
      return area ? { mode: "area", key: "a" + area.ai } : null
    }
    if (kind === "journey") {
      const journey = JOURN.find((entry) => encodeURIComponent(entry.id) === id)
      if (!journey) return null
      const step = Number(number) - 1
      const stepKey = Number.isInteger(step) && journey.steps[step] ? "/s" + step : ""
      return { mode: "journey", key: "j" + journey.ji + stepKey }
    }
    return null
  }
  function show(focus) {
    const destination = route()
    const wasInMap = page.hidden
    if (destination && !wasInMap) scroll = page.scrollTop
    page.hidden = Boolean(destination)
    canvas.hidden = !destination
    back.hidden = !destination
    openMap.hidden = Boolean(destination)
    placeHeader()

    if (!destination) {
      const section = document.getElementById(location.hash.slice(1))
      if (section?.matches("#product-overview section[tabindex]")) {
        section.scrollIntoView({ block: "start" })
        if (focus) section.focus({ preventScroll: true })
      } else {
        page.scrollTop = scroll
        if (focus && wasInMap) origin.focus({ preventScroll: true })
      }
      return
    }
    if (focus) back.focus({ preventScroll: true })
    OPEN.clear()
    if (destination.person) {
      MODE = "area"
      openPersona(destination.person.id)
    } else {
      MODE = destination.mode
      if (destination.key) {
        goto(destination.key)
      } else {
        openTo(LEVEL)
        if (OPT.openWhy && MODE === "area") OPEN.add("why")
        render({ start: true, instant: true })
      }
    }
  }

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href^='#']")
    if (link && (link === openMap || page.contains(link))) origin = link
  })
  // The canvas arrow and zoom shortcuts should not act on the overview.
  page.addEventListener("keydown", (event) => event.stopPropagation())
  window.addEventListener("hashchange", () => show(true))
  show(false)
  document.fonts?.ready.then(() => {
    if (!canvas.hidden) show(false)
  })
}
