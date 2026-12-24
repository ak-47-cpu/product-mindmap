# The intake: supplying a product as issues

The highest-quality map comes from structured input that a machine reads the same way every time. The intake is five GitHub issue forms. People fill them in, and `scripts/from-issues.mjs` turns them into the map JSON with no guessing. Status comes from the tracker itself: a ticket closed as completed is built. The same map rebuilds from the same issues, every time.

## Set up a repo (once, with the owner's OK)

```bash
<skill>/scripts/setup-github.sh <repo checkout> [owner/name]
```

This copies five forms into `.github/ISSUE_TEMPLATE/`; commit and push them. It also creates these labels:
- `mindmap` and the five kinds: `mindmap:product`, `mindmap:capability`, `mindmap:persona`, `mindmap:journey`, `mindmap:review`
- `mindmap:hood`
- `tested` and `in progress`

From then on, "New issue" offers the forms.

| Form | How many | It fills |
| --- | --- | --- |
| **Mind map · Product brief** | exactly one | name, emoji, description, vision, mission, promises, never line, honest note, the Areas list (id, name, purpose, colour), connections, theme, depth, fonts |
| **Mind map · Capability** | one per capability, as many as the product has | id, area, group (nest with `›`), status (auto by default), description, story, tickets, designs, screenshot, done when, edge cases, how we'll know, platforms, depends on, risks, open questions, notes, owner. The issue title is the capability's name |
| **Mind map · Persona** | 2 or more, plus one you're not for | the full UI-review profile: who they are, facts (age, place, work, home), main device and screen, tech comfort, patience, devices, apps, apps they gave up on, accessibility, context of use, goals, needs, frustrations, fears, habits, motivations, personality, a good day, jobs, a UI review lens. Then the portrait (hair, colours, extras), what it's based on, and the source ([personas.md](personas.md)) |
| **Mind map · Journey** | 3 or more | summary, then steps as `title \| story \| capability-ids` |
| **Mind map · Review** | one per review | kind (ux or persona), persona id, date, URL, the capabilities it covered |

## Line formats inside the forms

These need to match exactly, since the converter reads them.

| Field | One line per item |
| --- | --- |
| Areas | `id \| Name \| purpose \| #colour (optional)` |
| Connections | `from-id -> to-id \| label \| why` |
| Promises | `Title \| text` |
| Tickets | `#123`, an issue URL, or `title \| status \| tested` for work tracked elsewhere |
| Designs | `label \| URL` |
| Versions (brief) | `name \| note (optional)`, in order. Empty means MVP and v1 |
| Version (capability) | one name from the brief's Versions. Empty means the first. An unknown name is listed as an intake problem and counts in the first |
| Jobs | `job \| capability-id, capability-id` |
| Steps | `step title \| story \| capability-id, capability-id` |
| Colours | `skin \| hair \| bubble` (hex) |
| Extras | any of `glasses #hex`, `beard full`/`beard short`, `freckles`, `stripes #hex #hex`, `top #hex` |
| Group | `Parent › Child › Grandchild`: nests groups |
| Facts | `age \| where they live \| work \| home` |
| Main device and screen | `device \| screen size and input` |
| Personality | `scale \| where they sit` |
| Platforms, Depends on | comma-separated |
| Done when, Edge cases, How we'll know, Risks, Open questions, the persona lists | one item per line |

## How ticket status is read

| On the ticket | Becomes |
| --- | --- |
| Closed as completed | built |
| Closed as not planned | dropped (doesn't count) |
| Open with the `in progress` (or `partial`) label | partial |
| Open | planned |
| The `tested` label | tested |
| The `bug` label | a bug (doesn't count toward the ladder) |
| The issue's milestone | its release, unless a `release:` label says otherwise. The milestones, by due date, become the map's versions (schema.md, "Versions and progress") |
| A `release:R1` label | its release, shown next to the ticket. Create these labels yourself (`gh label create release:R1`): setup can't know your release names |

A capability set to "auto" is:
- **built** when all its real tickets are built
- **next** when it has any real ticket that isn't
- **idea** when it has none

The build then places it on the six-step ladder, using `tested` labels and Review issues to move it up (see [schema.md](schema.md)). Any ordinary issue labelled `mindmap:hood` goes under the hood.

## Convert and build

```bash
node <skill>/scripts/from-issues.mjs --repo owner/name --out docs/product.map.json   # reads GitHub through gh
node <skill>/scripts/build.mjs docs/product.map.json docs/product-map.html
```

`from-issues.mjs` prints any intake problem (a missing area, a ticket that isn't in the repo), the build check, and the readiness score. Don't publish until it shows no problems and no errors.

- **`--base extras.json`** layers anything the forms don't cover (options, a renamed ladder, colour overrides) over the result. Keep that file in the repo next to the map.
- **`--file issues.json`** reads a saved `gh issue list --json number,title,body,labels,state,stateReason,url` dump. That's useful offline, and in tests.
- **`--dir intake/`** reads markdown files instead of issues, for teams not on GitHub. Each file is named `<kind>-<anything>.md`, starts with `# <title>`, and uses the same `### Field` headings as the forms (see `examples/intake/markdown/`). Add `--repo` so `#123` tickets still resolve.

## Keeping it current

With the workflow from `setup-github.sh` installed, every issue change and every release reruns the refresh, so the steps below happen on their own ([devflow.md](devflow.md)). Without it:

The issues are the source of truth. When work ships, close its ticket. When a test passes, add `tested`. When a review happens, open a Review issue. Then re-run the two commands and republish. The map follows the tracker, and nobody edits the JSON by hand.

`examples/intake/issues.json` is a complete sample of what `gh` returns for a small product (Fernly). Run `from-issues.mjs --file` on it to see the whole path.
