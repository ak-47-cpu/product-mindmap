# Changelog

## 1.5.1 (2026-12-25)

- The people above the product wrap into rows that fit between the left and right area columns, so they never cover an area (five personas used to spill over Capture and the left side).
- The counts on the product bubble stay on one line.

## 1.5.0 (2026-12-25)

- **Tested is stricter.** A capability is tested only when every built feature ticket passed testing, not when one did. `"tested": true/false` decides it by hand; a number still counts tested tickets. Bug tickets count neither way.

## 1.4.2 (2026-12-24)

- When a map lists its `milestones`, only those are versions; a ticket's other release (such as "cut") still shows on the ticket.
- Ticket rows show their issue number (#123) when they link an issue or pull request.

## 1.4.1 (2026-12-24)

- A detail card's Design check agrees with the progress bar: `"designed": true` counts, not only a design link.

## 1.4.0 (2026-12-24)

- **Drawn illustrations.** A product can supply its own drawing script and styles (`illustrator`); a capability's `illustration` data is drawn under **How it looks**. MonkeyDo uses it for its Soft Clay screens.
- A persona's `character` list shows on their card.

## 1.3.1 (2026-12-24)

- The progress panel says "milestone" and explains how capabilities are placed when the versions come from milestones.

## 1.3.0 (2026-12-24)

- **Milestones are the versions.** When a project's tickets have milestones, the map's versions are those milestones, by due date, and a capability sits in the milestone where its last ticket lands. Capabilities with no milestone go in "No milestone". Without milestones, the default stays MVP and v1; a `versions` list still overrides both.
- from-issues reads each issue's milestone (a `release:` label still wins) and writes the tracker's milestone order as `milestones`.
- New `scripts/milestones.mjs` writes that order into a map for projects that fill tickets with their own script (`--check` reports a stale list).
- Long version names are cut with an ellipsis in the toolbar.

## 1.2.1 (2026-12-24)

- `"options": { "overview": false }` opens the page straight on the map, for products whose own site already gives the overview.

## 1.2.0 (2026-12-24)

Merges the strategy work that was built in a separate copy of the skill (`~/.agents/skills`) on 20 Dec, on top of 1.1.1.
- The page opens on a visual overview built from the existing map data: walkthrough, people and Why need no new configuration or images. Steps and profiles open the matching place in the map, and Back returns to the same reading position.
- A SWOT and competitive advantages render when the source has strategy findings, with a scored comparison that ranks sourced workflows against one scenario, keeps planned targets apart from released products, and handles ties and unscored evidence ([strategy.md](references/strategy.md), `examples/fernly-strategy.json`).
- The build recognises its command when the skill is installed under a symlinked folder.
- One install for Claude Code and Codex: README shows both folders and how to update.

## 1.1.1 (2026-12-24)

Filters say what they filter (after a UX and a visual review, three rounds).
- The match bar lists every active filter as a removable chip, joined by "or" and "and": ladder steps, checks, search, persona and version. "Show the N" fits the results into view; "Clear all" removes everything.
- The Filter button turns solid with a count while any filter is on.
- Everything with no match fades back at every level: areas, groups, journey steps, links, under the hood, the why card and personas (except the one lighting up the map). Matching groups get a ring and a count badge.
- The panel is calmer: "Ladder step · any of", "Has · all of" (Designed, Reviewed) and "Missing · all of" (No journey, No ticket). No static counts, no emoji, no second "Tested", no "Built, never tested" (it was the Built step). Unpicked chips are flat outlines; picked ones are solid with a ✓.
- Fixed: the accent colours at the page root pointed at themselves, so themes without their own values lost every ring and active state. Dark-theme buttons and chips now keep their picked state.
- On phones the panel is opaque and sits above the match bar.

## 1.1.0 (2026-12-24)

- **Progress per version.** A toolbar bar shows how much of the chosen version is done. Done means designed, built, tested and validated, all four. Its panel switches version (remembered per viewer), counts each stage, and can show only that version or light up what's left. The build prints each version's progress.
- **Versions.** A map has `versions` (default `MVP` and `v1`); a capability's `version` places it, and without one it's in the first. The check rejects unknown or repeated versions.
- **Designed** counts from a design link, or `"designed": true` when the design has no link.
- Intake: the Product brief has a Versions field, and the Capability form has Version and "Designed without a link?". An unknown version is listed as an intake problem.
- Detail cards show the version and a ✓ Done tag.
- A persona marked `"confidence": "assumed"` now says "An invented persona, not a real person." under its source and in its exported profile, instead of calling every persona a research persona.
- Exported persona profiles end with exactly one newline, so end-of-file checks pass.
- `publish.sh` can publish big maps: the headless run may split a file whose data line is too long to read in one go.

## 1.0.1 (2026-12-20)

- Published the skill on GitHub under the MIT license.
- Added a live Fernly demo that GitHub Pages rebuilds from the sample map.
- Added a quick start for installing the skill and building your first map.

## 1.0.0 (2026-12-19)

First mature release.

- A two-sided, pannable, zoomable mind map in one self-contained HTML page. The product sits in the middle, with areas running clockwise, nested groups, capabilities and detail cards, all joined by soft curved links. Levels 1–4, a "By journey" view, search and filters.
- A six-step ladder (idea → planned → partly built → built → tested → validated), worked out from tickets, tests and reviews.
- Persona characters with cartoon portraits and full profiles for UI reviews, exported as playable markdown files with `--personas-dir`.
- A "why" card: description, vision, mission, promises, and a never line.
- Six themes: marshmallow, sorbet, meadow, lagoon, lavender and night (dark). Three depths, custom colours, fonts, labels and ladder names.
- GitHub issue-form intake (five forms) and `from-issues.mjs`, which reads statuses live from the tracker. Markdown intake for other trackers.
- Gaps that show themselves: a Setup readiness score with "Create it" links, dashed placeholders for missing sections, and intake problems listed with links to their issues.
- Dev flow: `mindmap.config.json`, `refresh.mjs`, and a GitHub workflow that rebuilds on every release and issue change. It commits the result, publishes to Pages where the plan allows, and updates the claude.ai artifact with a token.
- Hardening: only http, https and mailto links reach the page; issue text is always escaped; bad references are repaired and listed, never fatal; maps of 1,000+ capabilities stay fast.
- Tested end to end against a real GitHub repo: live intake, labels, workflow runs on issues, releases and manual runs, commit-back, and claude.ai publishing from CI.
