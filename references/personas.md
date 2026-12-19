# Writing personas a UI reviewer can play

The personas do two jobs. On the map, they're the characters above the middle, with what they need and what they use. Later, in a **UI review**, a reviewer (a person or an agent) *becomes* one of them: they use that person's device and screen size and their patience, open the app where that person would, do that person's jobs, and judge each screen as that person would. A vague persona produces a vague review, so every field below is something a reviewer acts on.

`node scripts/build.mjs <map.json> <out.html> --personas-dir <dir>` writes each persona as `<dir>/<id>.md`. Each file holds the full profile, the jobs with the capabilities they touch, the lens as a checklist, and instructions for playing that person. Hand one file to the reviewer, along with the screens to judge.

## The profile

These are required for a full profile. The build warns about each gap, and readiness only counts a persona when nothing is missing.

| Field | What to write | Why the reviewer needs it |
| --- | --- | --- |
| `role` + `profile.age`, `profile.occupation` (and `location`, `household`) | One concrete paragraph: age, work, home, the shape of their days | To speak and decide as them, not as a generic user |
| `tech.primaryDevice`, `tech.viewport` | The device and the **screen size and input** to review at, e.g. `390×844, touch, one-handed` | The reviewer sets their window to it. Many layout bugs only show at the persona's size |
| `tech.comfort` | How they handle technology, e.g. "confident user, not a tinkerer" | Decides whether they find hidden gestures and settings, or never look |
| `accessibility` | Vision, hearing, motor, attention, language, situational limits (one hand, glare, tiredness) | Turns into concrete checks: contrast, target size, motion, reading load |
| `context` | Where and when they open it, for how long, and what's around them | "2 minutes in a dim kitchen before a shift" changes what a good screen is |
| `goals`, `needs`, `frustrations`, `fears` | Short lines in their words | What they're trying to get done, and what would make them quit |
| `patience` | How fast they give up, e.g. "low: gives up after two confusing screens" | The reviewer stops a job where this person would |
| `jobs` | What they actually do, each naming capability ids | The tasks the reviewer performs, in order |
| `uiLens` | 3 or more yes/no questions to check as this person | The review's checklist, e.g. "Can Maya see today's plant within 3 seconds of opening?" |
| `source` or `confidence` | `research` (with the source) or `assumed` | How much weight to put on what they find |

Make it richer with any of these:
- `tech.devices`, `tech.apps` and `tech.graveyard` (the apps they quit, and why)
- `habits` and `motivations`
- `personality`, as scale and value pairs
- `goodDay`: one sentence on what success feels like
- `quote`
- `isFor`: what the product is to them

The anti-persona (`"anti": true`) needs less, since nobody designs for them. Give them a role, a device, patience, what they want that you won't build, and jobs. Their review checks that the product stays simple.

## Writing it well

- **Specific beats average.** "31, nurse on rotating shifts, fourteen plants" is someone a reviewer can play; "busy professional, 25–45" is no one.
- **Use evidence.** Base the profile on interviews, reviews, support tickets and analytics, and say so in `source`. Mark anything guessed as `"confidence": "assumed"`, so it gets tested.
- **Write lens questions you can answer by looking.** Each should be checkable on a screen, with a yes or no answer and a number where possible (3 seconds, one thumb, no colour alone). Tie each one to something in the profile: tired eyes become a contrast check, one hand becomes a thumb-reach check.
- **Make the jobs real tasks with real words.** "Water the right plant before a night shift", not "use the care feature".
- **Keep the voice human.** Quotes and good days in their own words make the reviewer's report sound like that person.
- **Draw the look from the research photos or notes** (hair, glasses, clothes, as in schema.md), so the character on the map is recognisably them.

## Using the profiles in a UI review

1. Pick the persona whose jobs touch the screens under review. For a big change, use every persona that isn't the anti-persona, plus the anti-persona to check simplicity.
2. Give the reviewer the persona file and the build or screenshots. Ask them to stay in the persona's voice, count taps per job, stop where the persona would give up, and answer every lens question.
3. File what they find against the capabilities named in the jobs. When a review is done, add it to the map as a `persona` review listing those capabilities, so they climb to "validated".
