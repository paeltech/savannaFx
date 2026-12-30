# SavannaFX brand assets

Source material for the SavannaFX identity. See [guidelines.md](guidelines.md) for the brand rules.

## Master SVGs

Unmodified master files. Measurements below are taken from the files themselves.

| File | Artboard | Contents |
|---|---|---|
| `svg/SavannaFX-Primary-Horizontal.svg` | 837 × 195 | Solid `#shield` (`#C49F8C`), `#animal` kudu on top (`#161616`), `#wordmark` (`#161616`). Shield height is about 192. |
| `svg/SavannaFX-Stacked-Vertical.svg` | 586 × 344, viewBox `-33 0 586 344` | `#shield` with the kudu cut out (evenodd) and `#wordmark`, both `#161616`. Shield height is about 253. |
| `svg/SavannaFX-Standalone-Symbol.svg` | 280 × 303 | `#shield` with the kudu cut out (evenodd), `#161616`. The first subpath is the outer shield outline and the second is the kudu. |
| `svg/SavannaFX-Nested-Shield-Contour-Warm-Copper.svg` | 1280 × 720 | 15 rings of the outer shield outline on a transparent background. |
| `svg/SavannaFX-Crest-Repeat-Warm-Copper.svg` | 1280 × 720 | Staggered outlined crests on a transparent background, for use on Obsidian. |
| `svg/SavannaFX-Crest-Repeat-Obsidian.svg` | 1280 × 720 | The same pattern in Obsidian, for use on Warm Copper. |

The artboards hug the artwork, so clear space has to be added around them. Only one colourway of each lockup exists as a file. Derive the others by changing fills: for the reversed horizontal lockup, set `#wordmark` to `#EFEFEF`.

### Nested contours

For ring `i` from 0 to 14, with the outline in the 280 × 303 symbol space:

- `scale = 0.8 + 0.3 × i`
- `translate(640 − 140 × scale, 355 − 151 × scale)`
- `stroke-width = 1.65 / scale`, so every ring renders at 1.65 px
- `opacity = 0.22 + 0.037 × i`

### Crest repeat

Each crest is the shield outline plus the kudu outline, drawn with `scale(0.43)`, `stroke-width="3"` and `opacity="0.75"`. Crests are 170 px apart horizontally and rows are 140 px apart, with alternate rows offset by 85 px. A seamless tile is therefore 170 × 280.

## Runtime code

Both apps render the artwork from these modules:

- `paths.ts`: path data extracted from the master SVGs.
- `logo.ts`: colourways, clear space and minimum widths.
- `patterns.ts`: contour ring generation and the crest repeat tile.

## Images

| File | Size | Use |
|---|---|---|
| `images/savanna-landscape.jpg` | 1672 × 941 | Art reference for the savanna landscape. No text or logo. |
| `images/mobile-entry-mockup.jpg` | 1536 × 1024 | Reference for the mobile entry screens. The left phone is the splash: the reversed horizontal logo centred inside full-screen contours. The right phone is the welcome screen: small logo at top left, "Read the market." headline, a Warm Copper "Start learning" button, and contours filling the lower half. |
| `images/smartphone-campaign.jpg` | 1536 × 1024 | Secondary campaign image with two phones and the baked-in headline "Learn with perspective." |

## Typography

The guidelines specify Codec Pro. Its font files are not included here. Use Outfit in the same four weights (Light 300, Regular 400, Bold 700, ExtraBold 800) until a web and app license for Codec Pro is in place.
