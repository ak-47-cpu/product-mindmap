export function comparisonErrors(comparison) {
  if (comparison == null) return []
  const { criteria, products, target } = comparison
  const errors = []
  const hasText = (value) => typeof value === "string" && Boolean(value.trim())
  if (!hasText(comparison.title)) errors.push("Comparison needs a title.")
  if (!Array.isArray(criteria) || !criteria.length) errors.push("Comparison needs at least one criterion.")
  if (!Array.isArray(products) || !products.length) errors.push("Comparison needs at least one released product.")
  if (errors.length) return errors

  for (const [index, criterion] of criteria.entries()) {
    const label = criterion?.title || `Criterion ${index + 1}`
    if (!hasText(criterion?.title)) errors.push(`${label} needs a title.`)
    if (!Number.isSafeInteger(criterion?.weight) || criterion.weight < 1 || criterion.weight > 5) {
      errors.push(`${label}: weight must be an integer from 1 to 5.`)
    }
    if (!Array.isArray(criterion?.levels) || criterion.levels.length !== 3 || !criterion.levels.every(hasText)) {
      errors.push(`${label}: describe all three scoring levels.`)
    }
  }

  function checkCells(name, cells) {
    if (!Array.isArray(cells) || cells.length !== criteria.length) {
      errors.push(`${name}: give one cell per criterion.`)
      return
    }
    for (const [index, cell] of cells.entries()) {
      const label = `${name} / ${criteria[index]?.title ?? index + 1}`
      if (cell?.points !== null && ![0, 1, 2].includes(cell?.points)) errors.push(`${label}: score must be 0, 1, 2 or null.`)
      if (!hasText(cell?.text)) errors.push(`${label}: explain what the source documents.`)
    }
  }
  const names = new Set()
  for (const [index, row] of products.entries()) {
    const name = row?.name || `Product ${index + 1}`
    if (!hasText(row?.name)) errors.push(`${name}: missing name.`)
    if (names.has(name)) errors.push(`Duplicate comparison product "${name}".`)
    names.add(name)
    checkCells(name, row?.cells)
    if (row?.sources !== undefined && (!Array.isArray(row.sources) ||
      !row.sources.every((source) => Array.isArray(source) && source.length === 2 && source.every(hasText)))) {
      errors.push(`${name}: write each source as a label and URL pair.`)
    }
  }
  if (target !== undefined) checkCells("Planned target", target)
  return errors
}

export function renderCompetition(product, comparison, advantageHtml, escape, safeUrl) {
  if (!comparison) return ""
  const errors = comparisonErrors(comparison)
  if (errors.length) throw new Error(errors.join("\n"))
  const { criteria, products, target } = comparison
  const emphasized = criteria.filter((criterion) => criterion.weight > 1)
    .map(({ title, weight }) => `${escape(title)} ×${weight}`)
  const max = criteria.reduce((total, criterion) => total + 2 * criterion.weight, 0)
  const score = ({ cells }) => cells.reduce((total, { points }, index) => total + (points ?? 0) * criteria[index].weight, 0)
  const ranked = products.map((row) => ({ ...row, score: score(row) }))
    .sort((a, b) => b.score - a.score)
  const proposal = target ? { name: product, cells: target } : null
  const barRow = (name, value, rank, note) => `<div class="ov-rank-row${rank === null ? " ov-target" : ""}">
    ${rank === null ? "" : `<span class="ov-rank-number">#${rank}</span>`}
    <div><strong>${escape(name)}</strong>${note ? `<small>${escape(note)}</small>` : ""}</div>
    <span class="ov-meter" aria-hidden="true"><span style="--fit:${100 * value / max}%"></span></span>
    <strong class="ov-score">${value}/${max}</strong>
  </div>`
  const reference = ([label, href]) => {
    const url = safeUrl(href)
    return url && /^https?:/i.test(url)
      ? `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>` : ""
  }
  const tableRow = (row, planned = false) => `<tr>
    <th scope="row">${escape(row.name)}${planned ? "<small>Planned target</small>" : ""}
      ${row.sources?.length ? `<div class="ov-sources">${row.sources.map(reference).join("")}</div>` : ""}
    </th>
    ${row.cells.map(({ points, text }) => `<td><strong>${points === null ? "Unscored" : `${points}/2`}</strong><br>${escape(text)}</td>`).join("")}
  </tr>`
  return `<section id="overview-comparison" class="ov-competition" tabindex="-1" aria-labelledby="competition-title">
    <h2 id="competition-title">${escape(comparison.title)}</h2>
    ${comparison.scenario ? `<p class="ov-competition-lead">${escape(comparison.scenario)}</p>` : ""}
    <div class="ov-competition-grid">
      <div class="ov-rank-panel">
        <h3>Fit for this scenario</h3>
        ${proposal ? barRow(product, score(proposal), null, "Planned target") : ""}
        <ol class="ov-rank-list" role="list" aria-label="Released products ranked by documented fit">
          ${ranked.map((row) => `<li>${barRow(row.name, row.score, ranked.findIndex((item) => item.score === row.score) + 1, row.bestFor)}</li>`).join("")}
        </ol>
      </div>
      ${advantageHtml ? `<div class="ov-win-panel"><h3>Where we could win</h3>${advantageHtml}</div>` : ""}
    </div>
    ${emphasized.length ? `<p class="ov-rank-note">Extra weight · ${emphasized.join(" · ")}</p>` : ""}
    <details class="ov-score-details">
      <summary>Score breakdown and sources</summary>
      <p>Each criterion is scored from 0 to 2. An unscored feature adds zero to documented fit. The weights reflect this scenario.</p>
      <ul class="ov-scale">
        ${criteria.map(({ title, weight, levels }) =>
          `<li><strong>${escape(title)} ×${weight}</strong><p>${levels.map((label, index) => `${index} ${escape(label)}`).join(" · ")}</p></li>`).join("")}
      </ul>
      <div class="ov-score-table" role="region" aria-label="Comparison scores and sources" tabindex="0">
        <table>
          <thead><tr><th scope="col">Product</th>${criteria.map((criterion) => `<th scope="col">${escape(criterion.title)}</th>`).join("")}</tr></thead>
          <tbody>${proposal ? tableRow(proposal, true) : ""}${ranked.map((row) => tableRow(row)).join("")}</tbody>
        </table>
      </div>
      ${comparison.notes ? `<p>${escape(comparison.notes)}</p>` : ""}
    </details>
  </section>`
}
