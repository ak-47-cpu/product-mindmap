---
name: product-mindmap
description: Turn existing product files into a visual overview and an interactive mind map. Use for product briefs, journeys, personas, capabilities, a six-step ladder from idea to validated, a progress bar per version (MVP, v1, …) that counts a feature done only once it is designed, built, tested and validated, SWOT, and scored comparisons that show where a product could win. Fed from existing files or GitHub issue forms, it exports persona profiles for UI reviews, shows its own gaps and refreshes on every release. Reuse the source material and the same HTML template across projects.
---

# Product mind map

The page opens on a short overview. Read it from top to bottom, open the map for detail, and return to the same place. The overview explains the product and shows one documented journey as a connected sequence. The canvas holds the full feature inventory, journeys, persona profiles, evidence, and tickets. Both views use the same theme and source data.

## Build from existing material

1. **Find the product source.** Read user-supplied files first, then the existing map, brief, personas, journeys, tickets, releases, and research relevant to the request. Use [gathering.md](references/gathering.md) and [prerequisites.md](references/prerequisites.md) to find what is available. If the user asks for one section, start from the existing map and update the relevant data.
2. **Reuse it.** Build an existing map JSON directly. Convert existing GitHub or Markdown intake with `scripts/from-issues.mjs` ([intake.md](references/intake.md)). If the source is prose, extract the data yourself using [schema.md](references/schema.md). Put the main documented journey first and keep approved outcome wording verbatim. Use existing persona material for playable profiles ([personas.md](references/personas.md)). The user can hand over their current files. The builder supplies the layout, step diagrams, and standard persona portraits.
3. **Add strategy when supported.** For a SWOT or competitive map, follow [strategy.md](references/strategy.md). Use one defined comparison scenario, sourced criteria, real alternatives, and separate planned claims from released behavior. If the material has no support for a quadrant, score, or advantage, show the parts that it does support.
4. **Generate one artifact.** Use the project’s existing theme or the defaults ([customize.md](references/customize.md)). Run the builder, including persona exports when useful.

   ```sh
   node <skill>/scripts/build.mjs <product>.map.json <out>.html --personas-dir <personas-folder>
   node <skill>/scripts/build.mjs <product>.map.json --readiness
   ```

5. **Inspect the result.** Use `scripts/shoot.mjs <out>.html` or open the generated local HTML. Inspect the actual desktop overview and canvas together. Verify that a step or persona opens the right detail and that Back restores the reading position. Inspect deep detail and **By journey**, and check smaller widths for overflow. If there is a comparison, check the sorted ranks, ties, separate planned row, and source links. Report any material source gaps or uncertainties with the artifact. The readiness score describes coverage of the inputs.

## Overview and map standard

- Make the first screen understandable to a new reader. Use a short description, one connected journey, the documented outcome, and the people it serves. A real example in the source is enough. Screenshots and illustrations are optional.
- Keep one clear way to open the map and one way back. Link step titles and persona names to the corresponding detail. Share names and approved outcome text. Put full promises, long narratives, status, and evidence in the canvas so the overview can be scanned.
- Reuse the palette, typography, and card style across views. Build the desktop overview first and let the same layout reflow on smaller screens. Use the shared template and project theme.
- Preserve the map’s hierarchy and its six implementation levels. Make built, planned, tested, and validated claims from the actual project evidence. Mark assumptions and gaps honestly.
- Keep the ranking, what each leading rival is best for, and the product’s supported advantages visible together. Keep cell-level explanations and sources available on demand.

## Other modes

- **Persona profiles:** use `--personas-dir` and [personas.md](references/personas.md).
- **Intake and release refresh:** use [intake.md](references/intake.md) and [devflow.md](references/devflow.md) when the user asks to wire up the tracker or release workflow.
- **Publishing:** when requested, use an available artifact tool or `scripts/publish.sh <out>.html [<existing artifact URL>]`. The generated file can also be opened locally or shared as HTML.
- **Skill maintenance:** update `VERSION` and `CHANGELOG.md`. Run `npm test` and `bash scripts/selftest.sh` from a directory that can resolve Playwright for browser checks.
- **Versions and progress:** progress is always shown against one version. The project's milestones when it has them (in due-date order; a capability sits in its last ticket's milestone); else `MVP` (everything on the map) and `v1`. A `versions` list overrides both; a capability's `version` pins it ([schema.md](references/schema.md), "Versions and progress"). A feature is done only when designed, built, tested and validated.
- **Voice:** true, real, casual and friendly. Use the owner's approved wording word for word.
- When the product changes, update the source (close tickets, add `tested`, file a Review issue, or edit the JSON). The built HTML is never edited by hand.
