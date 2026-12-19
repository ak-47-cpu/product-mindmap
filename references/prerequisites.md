# Prerequisites

What has to exist before a map can be of the highest quality. `node scripts/build.mjs <map.json> --readiness` scores a map against these, and `from-issues.mjs` prints the same score. When something is missing, say so plainly and set it up with the owner through the intake ([intake.md](intake.md)). Never fill a gap by inventing it.

| # | Prerequisite | Minimum | Great | Where it comes from |
| --- | --- | --- | --- | --- |
| 1 | **A tracker with every feature as a ticket** | A GitHub repo with Issues turned on (or Linear, Jira or markdown files). Every user-facing feature is an issue: closed means shipped, open means planned | Labels `tested`, `in progress` and `bug`, plus `release:<x>` for releases. Closed-as-not-planned for dropped work | `setup-github.sh` creates the labels |
| 2 | **Scope: what it does and might do** | Features grouped into at least 5 areas, in the order a user meets them | Every user-visible ability and idea, at 4 or more per area, in groups nested as deep as they naturally go. Each has a description, a story and its tickets, plus done-when, edge cases, metrics, risks and questions where known. The more branches and detail, the better | One "Capability" issue each, plus the Areas list in the brief |
| 3 | **Product brief** | Name, a two-sentence description, a vision line, a mission | Vision with up to two supporting lines, 3–5 promises, a "never" line, an honest note about what isn't built. The owner approves the wording | The "Product brief" issue (one per product) |
| 4 | **Personas** | Two people the product is for, with jobs | A full profile for each that a UI reviewer can play: who they are, device and screen size, tech comfort, accessibility, context of use, goals, needs, frustrations, fears, patience, jobs, a lens of 3+ questions, and a source. Plus one person it's *not* for. See [personas.md](personas.md) | One "Persona" issue each |
| 5 | **Journeys** | Three everyday paths | Every everyday path, each step a small story naming capabilities, together covering at least 60% of capabilities | One "Journey" issue each |
| 6 | **Evidence** | Tickets closed when shipped | A `tested` label on tested tickets, at least one UX review and one persona or usability test, each listing the capabilities it covered | The labels, and one "Review" issue each |
| 7 | **Connections** | None | Every pair of areas that feed each other, each with a label and a reason | The brief's Connections field |
| 8 | **Designs and screenshots** | None | Design links and a screenshot for key capabilities | The capability issue's Designs and Screenshot fields |
| 9 | **Look** | The defaults | A preset, a depth and fonts that fit the brand, and labels in the product's own words | The brief's theme fields, or `theme` and `options` in a `--base` JSON |
| 10 | **Somewhere to publish** | A local HTML file | A claude.ai account (the Artifact tool or `publish.sh`), or a static host | Step 6 of `SKILL.md` |
| 11 | **An owner who checks the words** | One read-through | Approved vision, mission and description, used word for word | The brief |

## How to read the score

- **85% and up:** build and publish.
- **60–84%:** build it, show the owner the map, and list the one or two gaps worth closing first. Journeys and personas are usually the biggest wins.
- **Under 60%:** set up the intake first. A thin map hides the product instead of showing it.

## Why each one matters

- **Without tickets,** every status is a guess. A map that says "built" for something unshipped breaks trust on the first click.
- **Without scope,** there's nothing to branch out from.
- **Without the brief,** the middle of the map is just a name, and the why card is empty.
- **Without personas and journeys,** the map shows features but not people. Capabilities no journey uses, and characters with no jobs, are where products drift.
- **Without evidence,** nothing climbs past "built". Tested and validated are what separate "it exists" from "it works for people".
