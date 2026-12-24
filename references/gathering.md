# Gathering the product's truth

The map is only as good as what it claims. Build it from evidence, and mark everything else as an idea.

## Where to look

Read whatever the product has, in this order:
1. The README, vision, PRD or pitch: what it is and who it's for.
2. The app itself: its routes, screens and settings. Each user-facing thing it can do is a capability.
3. Tickets and issues (GitHub, Linear, Jira, markdown under `.scratch/` or `docs/`): what's built, planned or only an idea. Use the status of record (for example GitHub open or closed), not a stale field in a file.
4. Test results, QA notes, UX reviews and persona or usability reports: the "tested" and "validated" evidence.
5. Persona or research docs, and interview notes: the characters and their jobs.
6. Release notes and feature flags: what real users actually get.

Reuse any map JSON or intake the user already has. For a brief, notes or research file, read it and convert its content yourself. Use the project’s documented primary journey first in the list. Preserve the user's Why wording and outcome when present. Move documented SWOT findings and competitive advantages into `strategy`, keeping citations with the relevant findings and labelling planned advantages. If the evidence is thin, the overview will show the available parts. It uses the same material as the map and needs no separate storyboard or artwork.

If the product keeps a capability list in another structured format, keep the conversion as a script so the map can be rebuilt. Use the intake ([intake.md](intake.md)) when the team wants ongoing status from its tracker.

## Shaping it

**The more branches and the more detail, the better.** The map is huge on purpose: it pans, zooms and opens level by level, so nothing has to be cut to fit. Map everything the product does and might do.

- **Areas:** as many as the product really has (at least 5), in the order a user meets them, since they run clockwise around the middle. Each area has a purpose of one line in the user's words, such as "Get anything in, from anywhere".
- **Groups:** things a person would recognise as one place or one job. Nest groups inside groups (`"groups": [...]`) whenever a group holds more than about 6 capabilities, or splits naturally ("Snap it › One plant / Many at once"). There's no depth limit.
- **Capabilities:** every user-visible ability, small ones and ideas included, each titled as the user would say it ("Snap a photo, Fernly names the plant"), never as the code calls it. Each gets a one-sentence description and a story in the user's voice. Where the source has them, also add done-when, edge cases, how you'll know it works, platforms, depends-on, risks, open questions, notes and an owner (schema.md). Aim for 4 or more capabilities per area.
- **Status from evidence**:
  - `built` only if a ticket or the app shows it works
  - `next` if it's specified in tickets
  - `idea` otherwise
  - set `tested` and add reviews only when they exist
- **Connections:** every pair of areas that feed each other (at least 3). Each gets a two-to-four-word label and a one-line reason.
- **Journeys:** every everyday path you can find (at least 3), with as many steps as the path has. Every step tells a small story and names the capabilities it uses. A capability that no journey uses is a finding worth telling the user.
- **Personas:** the main person, a secondary one, the first user if that's the builder, and one person the product is *not* for (`"anti": true`), with more if the research has them. Each needs a full profile that a UI reviewer can play: device and screen size, accessibility, context of use, patience, jobs and a review lens. Follow [personas.md](personas.md), since these profiles are reused in UI reviews.
- **Why**: a two-sentence description, a vision of one lead line plus up to two supporting lines, a mission, five promises, one "never" line, and an honest note about what isn't built yet.

## Voice

Write every word true, real, casual and friendly:
- short sentences and plain words
- "you" for the user
- no hype, and no exclamation marks
- say what works today, and say plainly what's still coming

If the owner has approved wording (a vision, a mission, a tagline), use it word for word.
