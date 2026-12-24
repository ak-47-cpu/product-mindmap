#!/usr/bin/env node
// Screenshot a built mind map page and report script errors.
//   node shoot.mjs <page.html> [outDir]
// Writes <outDir>/<name>-{overview,open,level4,persona,journeys,phone}.png (default outDir: next to the page).
// Needs playwright or playwright-core somewhere Node can resolve it (the current project, or a global install), and a Chromium
// (npx playwright install chromium). Set CHROMIUM_PATH to use a specific browser binary.
import fs from "node:fs"
import path from "node:path"
import { createRequire } from "node:module"
import { pathToFileURL } from "node:url"

const [page, outArg] = process.argv.slice(2)
if (!page || !fs.existsSync(page)) { console.error("usage: node shoot.mjs <page.html> [outDir]"); process.exit(2) }
const req = createRequire(path.join(process.cwd(), "noop.js"))
let pw
for (const name of ["playwright", "playwright-core"]) { try { pw = await import(pathToFileURL(req.resolve(name)).href); break } catch {} }
if (!pw) { console.error("Playwright isn't installed here. Open the page in a browser instead, or run: npm i -D playwright-core && npx playwright install chromium"); process.exit(3) }
const chromium = pw.chromium ?? pw.default?.chromium
const outDir = path.resolve(outArg ?? path.dirname(page)), base = path.basename(page, ".html")
const shot = (p, n) => p.screenshot({ path: path.join(outDir, `${base}-${n}.png`) })
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {})
const errors = []
const watch = (p, tag) => { p.on("pageerror", (e) => errors.push(`${tag}: ${e.message}`)); p.on("console", (m) => m.type() === "error" && errors.push(`${tag} console: ${m.text()}`)) }
const url = pathToFileURL(path.resolve(page)).href
const p = await browser.newPage({ viewport: { width: 1440, height: 900 } }); watch(p, "desktop")
await p.goto(url); await p.waitForTimeout(1500)
const openMap = p.locator("#overview-open-map")
if (await openMap.isVisible()) {
  await shot(p, "overview")
  await openMap.click()
  await p.locator('.node.root').waitFor()
}
await shot(p, "open")
const click = async (sel) => { const l = p.locator(sel).first(); if (await l.count()) { await l.dispatchEvent("click"); await p.waitForTimeout(900); return true } return false }
if (await click('[data-lvl="4"]')) { await click('[data-act="fit"]'); await shot(p, "level4") }
if (await click(".node.persona [data-tog]")) await shot(p, "persona")
if (await p.locator('[data-mode="journey"]').isVisible()) { await click('[data-mode="journey"]'); await click('[data-lvl="3"]'); await shot(p, "journeys") }
const ph = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); watch(ph, "phone")
await ph.goto(url); await ph.waitForTimeout(1500); await ph.screenshot({ path: path.join(outDir, `${base}-phone.png`) })
await browser.close()
console.log(`Screenshots in ${outDir} (${base}-overview, -open, -level4, -persona, -journeys, -phone).`)
console.log(errors.length ? `Errors:\n${errors.join("\n")}` : "No script errors.")
process.exit(errors.length ? 1 : 0)
