# product-mindmap

A [Claude Code](https://claude.com/claude-code) skill that turns a product into **one huge, soft, pastel mind map**: what it does, what's next, what it might do, who it's for, and how far each piece has got. It's built from your GitHub issues, and it refreshes itself on every release.

[Open the interactive Fernly demo](https://ak-47-cpu.github.io/product-mindmap/)

![A product mind map in the meadow theme](docs/screenshots/meadow.jpg)

## What you get

- **An overview from your existing material.** It shows a documented journey, the people and purpose, and a SWOT when the map data includes research. It reuses the same colours and profiles as the detail map, with no images or layout work required.
- **One self-contained HTML page.** Pan, zoom and pinch. Open the map level by level (areas › groups › capabilities › details), or switch to **By journey**.
- **The product in the middle**, with areas running clockwise around it, groups nested as deep as you like, and detail cards. Each card holds the story, done when, edge cases, metrics, risks, tickets, reviews and screenshots.
- **A six-step ladder** on every capability: idea → planned → partly built → built → tested → validated, worked out from your tickets, tests and reviews.
- **A progress bar per version.** The toolbar shows how much of the chosen version (the project's milestones, or MVP when it has none) is done, where done means designed, built, tested and validated, all four. Switch versions, see each stage's count, and light up what's left.
- **Your personas as characters.** Each has a full profile (device and screen, accessibility, context, patience, jobs, and a UI-review lens) and exports as a file a UI reviewer can play.
- **A why card**: what it is, vision, mission, promises.
- **Gaps that show themselves.** A Setup score lists what's missing, with links to fix it, and empty sections show "Create it" placeholders.
- **Six themes, light and dark**, plus your own colours, fonts and words.

| Sorbet | Night |
| --- | --- |
| ![Sorbet theme](docs/screenshots/sorbet.jpg) | ![Night theme](docs/screenshots/night.jpg) |

| A persona, ready for UI review | Setup checklist and intake problems |
| --- | --- |
| ![Persona profile](docs/screenshots/persona.jpg) | ![Setup panel](docs/screenshots/setup.jpg) |

## Install

Install it from GitHub into your agent's skills folder, then build the Fernly sample:

```bash
mkdir -p .claude/skills
git clone --branch v1.5.1 --depth 1 https://github.com/ak-47-cpu/product-mindmap.git .claude/skills/product-mindmap
skill_dir=.claude/skills/product-mindmap
node "$skill_dir/scripts/build.mjs" "$skill_dir/examples/fernly.map.json" fernly.html --personas-dir fernly-personas
```

Open `fernly.html` in your browser. The same folder works in any of these places:

- **Claude Code:** `~/.claude/skills/product-mindmap/` (every project) or `<repo>/.claude/skills/product-mindmap/`
- **Codex:** `~/.agents/skills/product-mindmap/` or `<repo>/.agents/skills/product-mindmap/`

To update, run `git -C <that folder> pull` (or clone the newer tag).

Requirements:
- **Node 18+.**
- **For the GitHub intake:** the [GitHub CLI](https://cli.github.com) (`gh`), logged in.
- **For screenshots (optional):** Playwright with Chromium.
- **For claude.ai publishing (optional):** Claude Code with a claude.ai account.

## Use it

Invoke `$product-mindmap` with a project folder or existing brief, map, or research files. Example requests:

- "Make an overview and mind map from these product files." The skill reads the files, builds the overview and map together, and shows the result.
- "Add a SWOT and rank the strongest alternatives for the main user journey." The skill uses the project's current research, explains the criteria and weights, and labels any planned target separately.
- "Set up the mind map intake for owner/repo." This installs five GitHub issue forms (product brief, capability, persona, journey, review), labels, and a workflow, then turns your issues into the map.
- "Give me Maya's profile for a UI review." You get the persona's file, ready for a reviewer to play.

Or run the scripts yourself:

```bash
node scripts/build.mjs my.map.json my-map.html --personas-dir personas   # build the page and persona profiles
node scripts/build.mjs my.map.json --readiness                           # how complete is it?
node scripts/from-issues.mjs --repo owner/name --out my.map.json         # GitHub issues → map
bash scripts/setup-github.sh <repo checkout> owner/name                  # install the intake and the dev flow
node .mindmap/scripts/refresh.mjs --publish                              # in a set-up repo: rebuild and republish
bash scripts/publish.sh my-map.html [artifact URL]                       # publish to claude.ai
```

`examples/fernly.map.json` is a complete sample product (an invented plant-care app), and `examples/intake/` holds the same product as GitHub issues and as markdown.
Run the self-test to build that sample with and without the fictional strategy fixture.

## Docs

| | |
| --- | --- |
| [SKILL.md](SKILL.md) | The steps Claude follows |
| [references/prerequisites.md](references/prerequisites.md) | What has to exist for a great map, and how readiness is scored |
| [references/intake.md](references/intake.md) | The GitHub issue forms, line formats, and how statuses are read |
| [references/schema.md](references/schema.md) | The map JSON |
| [references/personas.md](references/personas.md) | Writing personas a UI reviewer can play |
| [references/customize.md](references/customize.md) | Themes, colours, fonts, labels and options |
| [references/devflow.md](references/devflow.md) | Refreshing on every release and issue change |
| [references/gathering.md](references/gathering.md) | Building the map by hand from docs and tickets |

## Good to know

- **Safety.** Only `http`, `https` and `mailto` links reach the page, and all text is escaped. A bad reference in an issue is skipped and listed on the page, so it never breaks the build.
- **GitHub Pages** works on public repos, and on private repos only with a paid plan. Setup detects which applies.
- **Publishing to claude.ai** runs Claude Code headless with `CLAUDE_CODE_ARTIFACT=1`, the switch that turns its Artifact tool on outside VS Code and Desktop. It's undocumented and may change; the page always builds locally either way.
- **Tests.** Run `npm test` (no dependencies) and `bash scripts/selftest.sh`.
- **License:** [MIT](LICENSE).
