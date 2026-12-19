# Tying the map to the dev flow

A map is only useful while it's true. These pieces keep it current without anyone remembering to update it:
- **One command** rebuilds it from its source.
- **CI** runs that command whenever the truth changes (a release, a filed form, a closed ticket).
- **The page shows its own gaps**, so missing pieces get noticed and filled.

## The config: `mindmap.config.json`

`setup-github.sh` writes this at the repo root:

```json
{
  "source": "issues",                  // "issues": rebuild from the intake forms; "json": build the hand-kept map as it is
  "repo": "owner/name",                // the tracker, and where the page's "Create it" links point
  "map": "docs/product.map.json",      // the map JSON (rewritten each time when source is "issues")
  "base": "docs/mindmap.base.json",    // optional: theme, options, ladder and other extras layered over the intake
  "out": "docs/product-map.html",      // the page
  "personasDir": "docs/personas",      // optional: persona profiles for UI reviews
  "artifact": "https://claude.ai/artifact/…"   // optional: the claude.ai page to keep updated
}
```

## One command

```bash
node .mindmap/scripts/refresh.mjs [mindmap.config.json] [--publish]
```

It reads the intake (when the source is `issues`), builds the page and the persona profiles, and with `--publish` updates the claude.ai artifact through `publish.sh`. It exits 1 on intake or build errors. A failed publish is reported but never fails the run. `.mindmap/` is a copy of the skill's tools; run `setup-github.sh` again to update it.

## Every release, and every change, through CI

`.github/workflows/mindmap.yml` runs `refresh.mjs` on four triggers:
- **A published release:** the map matches what shipped, and the claude.ai artifact is updated.
- **Any issue change:** a filed intake form, a closed ticket, a `tested` label added. Placeholders turn into the real thing within a minute of the issue being created.
- **A manual run** (`workflow_dispatch`).

Each run commits the refreshed map JSON, page and persona profiles back to the repo (best effort; protected branches can block it), and publishes the page to GitHub Pages.

Setup for the owner:
- GitHub Pages: setup switches it on when the repo's plan allows it, and records `"pages": true` or `false` in the config. Public repos always can; private repos need a paid plan. With `false`, the workflow skips Pages and still updates the claude.ai page.
- For claude.ai updates, run `claude setup-token`, save the token as the repo secret `CLAUDE_CODE_OAUTH_TOKEN`, and set `"artifact"` in the config. The publish step then runs on releases and manual runs. It's best effort, so a failed publish never fails the run. Each run ends with a `RESULT <url> published <version>` line in the log.

## Releases run locally (no CI)

Call the same command as the last step of your release script, after the deploy and the tag, for example in `package.json`:

```json
"scripts": { "release:map": "node .mindmap/scripts/refresh.mjs --publish" }
```

Make it best effort, so a release never fails because the map couldn't publish: report the problem, and leave the publish to be rerun.

## Gaps that show themselves

The page carries its own readiness check:
- **The toolbar's Setup button** shows the score and opens the checklist (prerequisites.md). Each open item links straight to the GitHub form that fixes it.
- **A section that doesn't exist yet** shows a dashed placeholder where it would sit: no personas above the middle, no product brief below it, no journeys in the journey view. Each placeholder has a "Create it" button.

Fill the form, and the next refresh replaces the placeholder with the real thing. Set `options.showSetup: false` to hide the Setup button on a finished public page.
