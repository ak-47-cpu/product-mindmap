# Changelog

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
