# SavannaFX hero layer contract

The hero is one camera move: a slow push forward along a copper grass path toward the horizon, while the shield contours rise from behind it. Exact placement and motion values are in [`src/components/landing/hero-scene.json`](../../../src/components/landing/hero-scene.json), which `HeroAct.tsx` renders. `tools/preview.mjs` reads the same file to produce posters and inspection frames.

## What the visitor sees

- **Opening (p = 0).** "Read the market." and "Start learning" sit on the dark left side. On the right, the upper arcs of the contours already show above the saddle in the mid ridge, and the grass path leads into them.
- **Midpoint (p = 0.5).** The near ground slides down and outward faster than the far mountain. The inner shield clears the horizon.
- **Exit (p = 1).** The inner shield stands whole above the saddle and the foreground has passed below the frame. The copy stays in place, and the Soft White ground of act 2 then arrives on a hard edge.

## Planes, back to front

Travel is vertical movement as a percentage of stage height. Scale runs from p = 0 to p = 1 around one shared origin on the horizon, where the path meets the saddle.

| # | Plane | Asset and depth | Independent movement (desktop) | Contact and occlusion rule |
|---|---|---|---|---|
| 1 | Sky | `hero-sky.webp`, opaque clean plate with no land in it | +1.5%, scale 1.00 to 1.04 | Oversized 4% on every side. Highlights are rolled off so copper lines stay legible. |
| 2 | Far ridge | `hero-far.webp`, alpha cutout, softened and hazed | +0.5%, scale 1.00 to 1.07 | Solid below its crest. Its lower half is always hidden by the mid ridge. |
| 3 | Contour field (focal subject) | Shared `ShieldContour`, 13 rings of the master shield outline | +10% to −3%, scale 0.96 to 1.06, opacity 0.9 to 1 | Rises in front of the far ridge and behind the mid ridge. Never rotated, never behind the copy. |
| 4 | Haze | `hero-mist-800.webp`, soft alpha band | −2%, scale 1.00 to 1.10, opacity 0.6 to 0.4 | Sits on the horizon only, to seat the contours in the air. |
| 5 | Mid ridge | `hero-mid.webp`, alpha cutout | +3%, scale 1.00 to 1.16 | Occludes the base of the contours. The acacia is part of this plate, so it cannot float. |
| 6 | Foreground | `hero-fore.webp`, alpha cutout, darkened and defocused | +8%, scale 1.00 to 1.30 | Frames the lower right and passes below the viewer. Stays clear of the copy. |
| 7 | Floor and scrim | CSS gradients | Fixed | The floor fades the last 14% to Obsidian. The scrim covers only the copy column and is a sibling of the copy. |
| 8 | Type and controls | Semantic HTML | Fixed | Headline, subline and button are visible at p = 0 and stay usable throughout. |

No plane shares a contact point with another. Every ridge overlaps the one behind it freely, so differential movement cannot detach anything.

## Reading hero-scene.json

- `stage` is the design frame. Scale it uniformly to cover the viewport, centre it horizontally and place it vertically by `anchorY` (0 top, 1 bottom).
- `x`, `w` are percentages of stage width. `y`, `h` are percentages of stage height. Without `h`, height follows the image. With `h`, use `object-fit: cover`.
- `from` and `to` are `[translateY, scale, opacity]`, interpolated linearly by hero progress. `translateY` is a percentage of stage height.
- `origin` is the shared transform origin in stage percentages.
- `floor` is the height of the bottom fade in percent of the viewport. `scrim` is the CSS background of the scrim.
- `compact` (portrait only): when viewport height divided by width is below `below`, add `shiftY` to the `y` of every plane except the sky.

Planes need `position: absolute; max-width: none` and no `transition` on `transform`. Drive them from one rAF loop that stops when the hero is off screen, and publish the rounded camera value in `data-sc-verify-state`.

The page draws the contour plane with the shared `ShieldContour`, using `rings`, `stroke`, `falloff` and `artboard`. The matching SVGs in `source/` are used only by `tools/preview.mjs` to render the posters.

## Phone composition

Used at 860 px and below in portrait. Landscape tablets and short landscape phones keep the desktop set.

- Copy moves to the top, left aligned, with the scene in the lower half, following the brand's portrait layouts.
- Separate sky and mid ridge plates, a nine-ring contour field centred on the path, and tighter crops of the far ridge and foreground.
- Travel is about half the desktop amount. The contour field rises 5% of stage height.
- Headline 64 px at 390 × 844 and 52 px at 360 × 640. On compact screens the scene drops 6% to clear the button.

## Loading and fallbacks

- The planes start downloading from `index.html` (`vite.preload.ts`) and appear together once all of them decode. `hero-poster.webp` or `hero-poster-portrait.webp`, the exact p = 0 composite, loads only if the planes take longer than 1.2 s or one fails. If one fails, keep the poster.
- Reduced motion: no pin and no transforms. Show the composite at p = 0.5, or the poster.
- All planes are decorative: `alt=""` and `aria-hidden` on the scene.
- Pointer parallax is left out on purpose. The page's one responsive behaviour belongs to act 3.

## Asset inventory

All delivery files are in `public/scenes/`, about 730 KB in total. The desktop hero set is about 200 KB and the portrait set about 150 KB.

| File | Size | Use |
|---|---|---|
| `hero-sky.webp` / `hero-sky-portrait.webp` | 1920 × 1080 / 900 × 1600 | Hero sky |
| `hero-far.webp` / `hero-far-portrait.webp` | 1920 × 633 / 1000 × 588 | Far ridge, alpha |
| `source/hero-contours*.svg` | 1600 / 1000 square | Contour reference for the poster renderer |
| `hero-mist.webp` | 1600 × 360 | Haze master, alpha |
| `hero-mist-800.webp` | 800 × 180 | Haze used on the site, shared |
| `hero-mid.webp` / `hero-mid-portrait.webp` | 1920 × 856 / 1000 × 919 | Mid ridge, alpha |
| `hero-fore.webp` / `hero-fore-portrait.webp` | 1920 × 728 / 1000 × 676 | Foreground, alpha |
| `hero-poster.webp` / `hero-poster-portrait.webp` | 1600 × 1000 / 900 × 2000 | Fallback composite |
| `terrain.webp` | 1920 × 1080 | Act 3 backdrop under the line work and the auth split screen. |
| `kudu.webp` | 864 × 1152 | Act 4 kudu story. The body runs off the right edge, so anchor that edge to the frame or viewport edge. |
| `app-mockup.webp` / `app-mockup-800.webp` | 1536 × 1024 / 800 × 533 | Act 7, the supplied mockup |
| `product/<id>-wide.webp` | 1200 × 750 | Act 6 on desktop, cropped from the dashboard captures |
| `product/<id>-wide-thumb.webp` | 560 × 350 | Tiles and hover previews |
| `product/<id>-tight.webp` | 780 × 780 | Act 6 on phones and tablets, cropped from the app captures |

Raster files are WebP because `vite.config.ts` precaches every PNG in `public/`. The PWA caches images for 30 days, so changed art needs a new filename.

Product screenshots for act 6 are registered in `src/components/landing/product-screens.ts`. `tools/build_product_screens.py <capture-dir>` cuts them from `web-<id>.png` and `mobile-<id>.png`. The ten files total under 400 KB and load as the visitor nears the act. Run `tools/build_variants.py` after rebuilding any of these to refresh the lighter copies.

## How the assets were made

No kie.ai key is configured. Plates were generated with the built-in image tool at 1280 × 720 (or 720 × 1280, 864 × 1152) and are kept untouched in `source/`. `tools/build_assets.py` keys out the green screen, removes spill, rebuilds edge colour, fills each column solid below its crest, applies one shared grade and upscales with Lanczos. The haze is procedural noise. The contours reuse the master outline and the master's ring spacing, with opacity falling outward so the field dissolves into the sky.

```bash
pip install pillow numpy scipy
python3 scrollcraft/builds/savannafx/tools/build_assets.py
# from a folder where playwright-core resolves:
node <repo>/scrollcraft/builds/savannafx/tools/preview.mjs posters
CONTRAST=1 node <repo>/scrollcraft/builds/savannafx/tools/preview.mjs frames /tmp/frames
```

### Style preamble

Every prompt was this preamble, a blank line, then the scene.

> Fine-art landscape photography of the East African savanna at dusk, shot on a medium-format camera with a 70mm lens, deep focus, natural aerial perspective. One low warm light source from the upper right, just out of frame, with soft cool ambient fill in the shadows. Muted grade of obsidian charcoal shadows, dusty warm copper highlights and desaturated taupe mid-tones, matching the reference photograph. Fine organic film grain, real rock and dry grass texture. Photographic realism. NOT 3D render, NOT CGI, NOT illustration, NOT painting, no digital glow, no lens flare, no saturated orange, no text, no logo, no people, no watermark.

### Scenes

| Source | Reference | Scene, abridged |
|---|---|---|
| `sky.jpg` | brand landscape | Empty dusk sky, no land. Left 45% near-featureless charcoal, copper haze lower right. |
| `sky-portrait.jpg` | `sky.jpg` | Same sky, upper 40% empty charcoal. |
| `far-ridge.jpg` | brand landscape | Distant range with a broad flat-topped volcano on the right, on chroma green. |
| `mid-ridge.jpg` | brand landscape | Rolling obsidian hills, copper grass ribbons and acacias on the right, shadowed left, on chroma green. |
| `mid-ridge-portrait.jpg` | `mid-ridge.jpg` | Same terrain, shallow saddle, one acacia, on chroma green. |
| `foreground.jpg` | `mid-ridge.jpg` | Nearest dark hillside entering from the right, low on the left, on chroma green. |
| `terrain.jpg` | brand landscape | Very dark aerial view of folded ridges, no sky. |
| `kudu.jpg` | none | Low-key portrait of a greater kudu bull with full spiral horns on near-black. |

Rejected: a kudu with short lyre-shaped horns, a symmetrical bowl-shaped foreground, and a boulder foreground that read as a miniature.

## Checks run

- Frames rendered in headless Chrome at p = 0, 0.5 and 1 for 1440 × 900, 390 × 844 and 360 × 640.
- Every ridge cutout has real alpha and a fully opaque bottom row. Edges were inspected over light, dark and magenta.
- No ridge exposes a side or bottom edge at either end of the move.
- Worst-case contrast under the sample copy, across those sizes plus 1280 × 800 and 1920 × 1080: headline at least 11:1, copper subline at least 5:1, header links at least 6:1.

These checks cover the still composite only. Motion in the live page is verified when the page is built.
