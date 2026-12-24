# Changelog

## 1.2.0 (2026-12-20)

- Package the overview, map, SWOT, and scored comparison together for reuse across products.
- Document how to select competitors, score the same workflow for each one, and distinguish released capabilities from proposed advantages.
- Validate the comparison before building and include a fictional strategy example with ties and unscored evidence.
- Recognize the build command when the skill is installed under a symlinked directory.

## 1.1.0 (2026-12-20)

- Build a visual overview from the existing map data. The walkthrough, people, and Why section need no new configuration or images.
- Open the corresponding journey step or profile in the map and resume reading on return.
- Render a SWOT and competitive advantages when the source contains strategy findings.
- Rank sourced workflows against scenario-specific criteria, with planned targets separate from released products.

## 1.0.1 (2026-12-20)

- A persona marked `"confidence": "assumed"` now says "An invented persona, not a real person." under its source and in its exported profile, instead of calling every persona a research persona.
- Exported persona profiles end with exactly one newline, so end-of-file checks pass.
- The personas README mentions Persona issues only as an intake option.
- `publish.sh` can publish big maps: the headless run may split a file whose data line is too long to read in one go.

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
