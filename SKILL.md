---
name: product-mindmap
description: Build a soft, pastel, pannable mind map of a product as one self-contained HTML page. It shows areas, nested groups, capabilities and detail cards, user journeys, persona characters with full UI-review profiles, a "why" card (vision, mission, promises), a six-step ladder from idea to validated, and a progress bar per version (MVP, v1, …) that counts a feature done only once it's designed, built, tested and validated, with themes and options. It can be fed from GitHub issue forms, and it exports persona profiles for UI reviews. It shows its own gaps, and it refreshes itself on every release. Use when asked for a product, capability, feature or user-journey mind map, for personas to use in a UI review, to set up its intake, prerequisites or release refresh, or to update, restyle or republish one.
---

# Product mind map

**The more branches and detail, the better:** map everything the product does and might do, with groups nested as deep as they go. The page is built to be huge. One JSON file describes the product. `scripts/build.mjs` checks it and turns it into one HTML page: a huge two-sided mind map with the product in the middle. Areas run clockwise around it, then groups, capabilities and detail cards. The page has curved links, levels 1–4 you can open and close, search and filters, and a "By journey" view. The people it's for sit above the middle as cartoon characters, and a friendly "why" card hangs below. Every surface is a pastel 3D pillow.

The JSON comes from one of two routes:
- **Intake (best):** structured GitHub issues that `scripts/from-issues.mjs` converts, with statuses read live from the tracker.
- **Gathering:** you read the product's docs and tickets and write the JSON yourself.

The skill folder holds:
- `assets/template.html`: the page
- `assets/github/ISSUE_TEMPLATE/`: the five intake forms
- `scripts/`: build, from-issues, refresh, setup-github, shoot and publish
- `assets/github/workflows/mindmap.yml`: the refresh workflow
- `examples/`: Fernly, as a finished map and as intake issues

## Steps

1. **Check the prerequisites.** Read [references/prerequisites.md](references/prerequisites.md) and see which of the eleven exist for this product: tracker, scope, brief, personas, journeys, evidence and the rest. Tell the owner what's missing in a few lines. You're done when each is marked present, partial or missing.
2. **Choose the route.**
   - **The product is on GitHub, or the owner will fill forms:** use the intake ([references/intake.md](references/intake.md)). With the owner's OK, run `scripts/setup-github.sh <checkout> [owner/name]`. The owner (or you, from their docs, with their review) then files one Product brief plus Capability, Persona, Journey and Review issues. Convert with `node <skill>/scripts/from-issues.mjs --repo owner/name --out <product>.map.json`.
   - **Otherwise:** gather by hand ([references/gathering.md](references/gathering.md)), starting from `examples/fernly.map.json` and following [references/schema.md](references/schema.md).

   Either way, write the personas to [references/personas.md](references/personas.md), with full profiles a UI reviewer can play. They're reused in UI reviews.

   You're done when the map JSON exists in the product's repo (for example under `docs/`) and from-issues reports no intake problems.
3. **Choose the look and options** ([references/customize.md](references/customize.md)): presets, depth, colours, fonts, labels, levels, sections. Ask only about choices the owner cares about, take the defaults otherwise, and say which you used.
4. **Build and score.** Run `node <skill>/scripts/build.mjs <product>.map.json <out>.html --personas-dir <repo>/docs/personas`, then `--readiness`. The `--personas-dir` flag writes one profile per persona, ready for UI reviews. You're done when the build prints `Wrote …` with zero errors and you've read every warning. At 85% and up, go on. Below that, show the map along with the one or two gaps most worth closing.
5. **Look at it.** Run `node <skill>/scripts/shoot.mjs <out>.html` and view the PNGs; it also reports script errors. If Playwright is missing, open the page in a browser. Check that:
   - the product sits in the middle, with areas on both sides
   - a character card opens
   - level 4 shows detail cards
   - "By journey" works
6. **Show what's missing.** The page does this by itself: a Setup score in the toolbar opens the readiness checklist with "Create it" links, and dashed placeholders stand where personas, the brief or journeys don't exist yet. Point the owner at them, and rebuild once they're filled.
7. **Publish when asked.** Use the `Artifact` tool if you have it; otherwise run `<skill>/scripts/publish.sh <out>.html [<existing artifact URL>]`, which works from terminal or T3 sessions. Then give the owner the link and two or three screenshots, in a few short lines.

8. **Tie it to the dev flow** ([references/devflow.md](references/devflow.md)). `setup-github.sh` also installs `mindmap.config.json`, a copy of the tools in `.mindmap/`, and a workflow that reruns `refresh.mjs` on every release and every issue change. It commits the result, publishes to GitHub Pages, and updates the claude.ai artifact when a `CLAUDE_CODE_OAUTH_TOKEN` secret is set. Without CI, add `node .mindmap/scripts/refresh.mjs --publish` as the last, best-effort step of the release script. You're done when a release, or a filed form, updates the map with nobody touching it.

When the product changes, update the source (close tickets, add `tested`, file a Review issue, or edit the JSON). The refresh does the rest. The built HTML is never edited by hand.

## Notes

- **The voice everywhere is true, real, casual and friendly.** Use the owner's approved wording word for word.
- **Versions:** progress is always shown against one version. Default `MVP` (everything on the map) and `v1`. Add more under `versions`, and give capabilities a `version` (references/schema.md, "Versions and progress").
- **`options.comments: true`** adds a comments panel that only works on claude.ai artifacts.
- **The page is self-contained** apart from Google Fonts, so any static host works too.
- **Changing the skill itself?** Run `npm test` and `bash scripts/selftest.sh` (from a folder where Playwright resolves, for screenshots) before sharing it. The version is in `VERSION`; note changes in `CHANGELOG.md`.
