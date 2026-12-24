# Map JSON schema

One file per product. Only `product.name` and `areas` are required. The overview comes from these existing fields. It opens with the first non-empty journey, or shows product areas when no journey is recorded. It reuses the first three target personas and the existing Why text. Set `"options": { "overview": false }` to open straight on the map, for example when another page already gives the overview.

```jsonc
{
  "product": { "name": "Fernly", "emoji": "🌿", "title": "Fernly · Mind map" },   // emoji and title are optional
  "theme":   { ... },     // references/customize.md
  "options": { ... },     // references/customize.md
  "ladder":  [ ... ],     // optional: rename the six steps (references/customize.md)
  "versions": ["MVP", { "name": "v1", "note": "After the first hundred users" }, "v2"],   // optional; default ["MVP", "v1"]

  "areas": [{
    "id": "care", "name": "Care", "purpose": "Know what each plant needs, today",
    "color": "#7bd389",                       // optional; otherwise the preset's palette, in order
    "groups": [{
      "name": "Today",
      "groups": [ ... ],                       // optional: groups nest inside groups, any depth
      "capabilities": [{
        "id": "one-plant",                    // unique, used by journeys, personas and reviews
        "title": "One plant that needs you, with why",
        "status": "built",                    // built | next | idea  (or give "level" instead, below)
        "description": "Today shows the single plant most in need, and the reason.",
        "story": "It says 'Water the monstera…'. I water it. Done.",   // optional, shown as "In their words"
        "tickets": [{ "title": "Pick today's plant", "status": "built", "tested": true, "url": "https://…", "release": "R1" }],
        "tested": 2,                          // optional: how many built feature tickets were tested, or true/false by hand
        "level": "validated",                 // optional: set the ladder step by hand (idea…validated)
        "version": "MVP",                     // optional: one of versions; without it, the first version
        "designed": true,                     // optional: the design is done but has no link in designs
        "designs": [{ "label": "Today, round 2", "url": "https://…" }],
        "image": "https://…/today.png", "imageCaption": "Today on a phone",  // optional "How it looks"
        "illustration": [["in", "Water the fern"]],  // optional: data a product's own illustrator draws (customize.md)
        "acceptance": ["…"], "edgeCases": ["…"], "metrics": ["…"], "platforms": ["iPhone", "Web"],   // optional detail sections
        "dependsOn": ["rooms"], "risks": ["…"], "questions": ["…"], "notes": "…", "owner": "…"
      }]
    }]
  }],

  "connections": [{ "from": "add", "to": "care", "label": "Known on arrival", "why": "A plant added by photo already has a care plan." }],

  "journeys": [{ "title": "A normal Tuesday", "summary": "One plant, one minute.",
    "steps": [{ "title": "See today's plant", "story": "…", "capabilities": ["one-plant"] }] }],

  "personas": [{
    "id": "maya", "name": "Maya", "archetype": "The Busy Plant Parent", "tag": "Who we build for",
    "anti": false,                            // true = who we're NOT for (faded, dotted link)
    "role": "31, nurse on rotating shifts…", "quote": "I love them. I just can't remember…",
    "isFor": "A memory for her plants…", "needs": ["…"], "frustrations": ["…"],
    // the full profile for UI reviews (references/personas.md):
    "profile": { "age": 31, "location": "Leeds, UK", "occupation": "Nurse on rotating shifts", "household": "…" },
    "tech": { "primaryDevice": "iPhone 13", "viewport": "390×844, touch, one-handed", "comfort": "…",
              "devices": ["…"], "apps": ["…"], "graveyard": ["…"] },
    "accessibility": ["…"], "context": ["…"], "goals": ["…"], "fears": ["…"], "habits": ["…"], "motivations": ["…"],
    "personality": [{ "scale": "Planner ↔ improviser", "value": "Improviser" }], "goodDay": "…",
    "patience": "Low: gives up after two confusing screens", "uiLens": ["Can Maya see today's plant within 3 seconds?", "…"],
    "confidence": "research",                  // research | assumed
    "jobs": [{ "job": "Water the right plant before a night shift", "capabilities": ["one-plant", "done-tap"] }],
    "look": { "skin": "#e9b996", "hair": "#2b1d18", "style": "long", "glasses": "#333333", "beard": "full",
              "freckles": true, "top": "stripes", "topA": "#4f9d8a", "topB": "#ffffff", "bg": "#cfeedd" },
    "source": "Research notes, Jan 2027", "sourceUrl": "https://…",
    "triedNote": "Uses it every day, so there's no persona review."   // shown when the persona has no reviews
  }],

  "reviews": [{ "kind": "ux", "title": "UX review: Today's plant", "date": "2027-01-12", "url": "https://…",
    "capabilities": ["one-plant"] },
    { "kind": "persona", "persona": "maya", "title": "Maya, Jan 2027: \"…\"", "capabilities": ["photo-id"] }],

  "why": {
    "description": "Two sentences: what it is, for whom, and how it's different.",
    "vision": ["Lead line.", "Supporting line.", "Supporting line."],
    "mission": "What we do every day.",
    "achievement": "An outcome from the project brief, when one is given.",
    "promises": [{ "title": "Snap and done", "text": "One photo adds a plant." }],
    "never": "No streaks, no guilt…",
    "honest": "Some of this is still being built…"
  },

  "strategy": {
    "strengths": [{ "title": "A documented strength", "text": "What the research found", "sources": ["study"] }],
    "weaknesses": [ ... ],
    "opportunities": [ ... ],
    "threats": [ ... ],
    "advantagesTitle": "Planned competitive advantages",
    "advantages": [{ "title": "A reason to choose this product", "text": "What the evidence supports", "sources": ["study"] }],
    "sources": { "study": ["Research source", "https://…"] },
    "evidence": "What the research covered and what remains unproven."
  },

  "underTheHood": [{ "title": "Nightly photo backup", "status": "built", "url": "https://…" }]
}
```

Record `strategy` only when the project has strategy or market research. List the findings that exist. Omit missing quadrants or advantages. The builder skips missing or non-web source links.

When existing research supports a ranking, `strategy.comparison` accepts a `title`, a `scenario`, and `criteria`. Each criterion has a `title`, an integer `weight` from 1 to 5, and three short `levels` descriptions for scores 0, 1 and 2. Each entry in `products` has a `name`, short `bestFor` label, `sources` as pairs of label and URL, and `cells` in criterion order. Each cell has `text` and `points` of 0, 1, 2 or `null` for unscored. Optional `target` cells show the planned product separately from released ranks. Base criteria on the documented scenario and explain material limits in `notes`. The builder calculates the weighted ranking and ties. With no scored evidence, the ranking panel is omitted.

## How the ladder step is worked out

Unless a capability sets `level`, the build places it on the six steps from its `status`, its tickets and its reviews:

| Step | When |
| --- | --- |
| Idea | status `idea`, and no ticket is planned or built |
| Planned | tickets are planned (or status `next`), and none is built |
| Partly built | some tickets are built while others are still open, or status isn't `built` yet |
| Built | status `built`, and no ticket is still open |
| Tested | built, and **every** built feature ticket has `"tested": true` (a capability with one untested part isn't tested). `"tested": true/false` on the capability decides it by hand |
| Validated | tested, and at least one review lists the capability |

Ticket statuses: `built`, `planned`, `partial`, `idea`, `question`, `parked`, `dropped`. Tickets with `"bug": true` don't count toward the step.

## Versions and progress

Every map is planned in versions, so progress has an end. The versions come from the first of these that the map has:

1. **A `versions` list.** Add as many as you like, in order. A capability without `version` is in the first one.
2. **The project's milestones.** When tickets carry a `release` (from-issues fills it from each issue's milestone), the milestones are the versions, in the order of `milestones` (the tracker's order, by due date). from-issues writes that list; a project with its own ticket script runs `node <skill>/scripts/milestones.mjs --repo owner/name --map <map.json>`. With the list, only the milestones it names are versions; another release on a ticket (a "cut" label, say) still shows on that ticket. Without the list, every release counts, in the order the tickets first name them. A capability is in the milestone where its **last** ticket lands, since it's done only when all its tickets are. A capability whose tickets have no milestone goes in a trailing "No milestone" version. Its own `version` can pin it to another milestone.
3. **Neither:** two versions, `MVP` and `v1`. Everything on the map is the MVP until you give it another version, and `v1` is there to move things into.

A capability counts as **done** only when it passes all four stages:

| Stage | When |
| --- | --- |
| Designed | `designs` has a web link, or `"designed": true` |
| Built | the ladder says built or higher |
| Tested | the ladder says tested or higher |
| Validated | the ladder says validated (a UX or persona review lists it) |

The toolbar shows the chosen version's progress: done ÷ capabilities in that version. Its panel switches version (the choice is remembered per viewer), shows each stage's count, and can show only that version or light up what's not done. The build prints every version's progress too.

## Persona looks

- `style` (hair): `bob`, `long`, `wavy`, `short`, `receding` or `none`
- `beard`: `full` or `short`
- `glasses`: the frame colour
- `top`: `plain` (colour `topA`) or `stripes` (`topA` with `topB` stripes)
- `bg`: the bubble colour, which also tints that persona's card and link

A persona's reviews are the reviews with `"kind": "persona"` and its `persona` id. The capabilities it uses are the ones its jobs name, plus the ones its reviews list. "Light up" fades everything else.

## Checks the build enforces

It reports as errors:
- duplicate ids
- an unknown status, level or ticket status
- a connection, journey step, persona job or review that names something that doesn't exist
- a colour that isn't 6-digit hex
- a ladder without exactly six steps
- a start level outside 1–4
- a capability `version` that isn't in `versions`, or two versions with the same name

Its warnings cover:
- missing descriptions
- capabilities whose step rests on a status with no tickets behind it
- personas (other than the one you're not for) whose profile is missing a field a UI reviewer needs (references/personas.md)

`dependsOn` ids are checked like every other reference.
