# Customizing the look and behaviour

Everything here lives in the map JSON and is optional. `node scripts/build.mjs --presets` lists the presets with their key colours.

## Theme

```jsonc
"theme": {
  "preset": "marshmallow",     // marshmallow | sorbet | meadow | lagoon | lavender
  "intensity": "medium",       // soft | medium | bold: how deep the pastels go
  "colors": { ... },           // override any preset colour (below)
  "fonts": { "display": "Fredoka", "body": "Quicksand",
             "url": "https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Quicksand:wght@500;600;700&display=swap" }
}
```

| Preset | Feel |
| --- | --- |
| `marshmallow` (default) | Pink, lilac and sky on cream. Zephyr and soft toys |
| `sorbet` | Peach, coral and butter. Warm and sweet |
| `meadow` | Mint, lime and sun. Fresh and calm |
| `lagoon` | Sky, teal and periwinkle. Cool and clear |
| `lavender` | Lilac, orchid and powder blue. Dreamy |

`intensity` decides how far each area colour is mixed toward white for its card, tint and links. `soft` is the palest. `medium` is one notch deeper and was chosen as the default after the owner asked for "just a bit deeper". `bold` is the richest that still reads as pastel.

`colors` keys (6-digit hex):
- `bg`, `ink`, `muted`: the canvas, the text and the quiet text
- `glow`: 4 colours for the soft blobs in the background
- `root`: 3 colours for the gradient of the middle bubble
- `accent`, `accent2`, `accentInk`, `accentSoft`, `accentLine`: buttons, focus rings, highlights and the root link
- `areas`: the palette for areas that set no `color` of their own, used in order
- `journeys`: 8 colours for journey cards
- `promises`: 5 colours for the promise cards on the why card
- `ladder`: `{ "surface": [6], "ink": [6], "bead": [6] }`, the six ladder colours from idea to validated. Keep them distinct, since they carry meaning.

Fonts: any Google Fonts pair. A rounded display face keeps the pillow feel (Baloo 2, Fredoka, Nunito, Quicksand, M PLUS Rounded 1c). Set `url` to the matching Google Fonts CSS link.

The template is light-only. A dark theme would mean making its near-white surfaces themeable first, in `assets/template.html`.

## Options

```jsonc
"options": {
  "startLevel": 2,             // 1 areas · 2 groups · 3 capabilities · 4 details, on first open
  "openWhy": true,             // the why card opens under the middle bubble on first load
  "connections": true,         // show the dotted links between areas (the "Links" button toggles them)
  "comments": false,           // a comments panel; works only on claude.ai artifacts
  "levelLabels": { "area": ["Areas", "Groups", "Capabilities", "Details"], "journey": ["Journeys", "Steps", "Capabilities", "Details"] },
  "whyHeadings": { "vision": "Where we're going", "mission": "What we do every day", "promises": "What we promise", "never": "What we'll never do" },
  "hoodLabel": "Under the hood"
}
```

## The ladder

There are always six steps, in this order: idea, planned, partly built, built, tested, validated. You can rename them and change what they mean, but keep the order, because the build places capabilities by position:

```jsonc
"ladder": [
  { "label": "Seed", "meaning": "an idea" }, { "label": "Sprout", "meaning": "planned" }, { "label": "Growing", "meaning": "partly built" },
  { "label": "Bloom", "meaning": "works today" }, { "label": "Hardy", "meaning": "tested" }, { "label": "Prize", "meaning": "tested and reviewed" }
]
```

## Sections that switch themselves off

- No `personas`: no characters above the middle.
- No `journeys`: the "By journey" switch hides.
- No `connections`: the "Links" button hides.
- No `why`: the middle bubble is just a label.
- No `underTheHood`: no ⚙ branch.

## Changing the page itself

Layout, motion and node styles live in `assets/template.html`. That includes column widths (`WID`, `COLS`), the gaps between rows (`GAPY`), the pillow shadows (`--puff*`), and how the sides are split (`sides()`, which balances capabilities clockwise). Edit the template for changes every product should get. Put changes for one product in its JSON.

## Drawn illustrations

A product can draw its own screens instead of linking screenshots. Write a script that defines `function illustrate(data, { esc })` and returns HTML, plus a stylesheet, and name them in the map:

```jsonc
"illustrator": { "js": "map-illustrations.js", "css": "map-illustrations.css", "caption": "Drawn with made-up tasks." }   // paths relative to the map file
```

Each capability's `illustration` is passed to it as is, in any shape the script understands. The detail card shows **How it looks** when a capability has an `image` or an `illustration` (and an illustrator is set). Always escape text with `esc`. Callers of `renderPage` pass `{ illustrator: { js, css, caption } }` as code instead of paths.

A persona's optional `character` list shows as **Character** on their card.
