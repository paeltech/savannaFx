# SavannaFX verification

> **Superseded in part.** The live homepage follows the December 2026 conversion-focused copy. Sections were reordered, the hero and product carousel no longer pin, and the lesson rail, learning-path choices and pace notes were removed. `src/components/landing/content.ts` and `src/pages/Index.tsx` hold the current copy and order. This document records the original build. The current build is described in `../savannafx-v2/`.

## Capture checks

`scrollcraft/vendor/scripts/shoot.mjs`, six samples per act, in headless Chrome.

| Run | Acts | Dead scroll | Weak cues | Contrast |
|---|---|---|---|---|
| 1440 × 900 | pin > flow > pin > flow > flow > pan > flow > flow | none | none | all cues above 4.5:1 |
| 390 × 844 | pin > flow > pin > flow × 5 | none | none | all cues above 4.5:1 |
| 360 × 640 | pin > flow > pin > flow × 5 | none | none | all cues above 4.5:1 |
| 1440 × 900, reduced motion | flow × 8 | none | no cues used | no cues used |

No console errors or failed requests. The eight acts measure 11.7 viewport heights at 1440 × 900.

## Feel check

The same agent wrote the brief and the page, so this check was not truly cold.

| Act | Intended | Felt | Change |
|---|---|---|---|
| 1 | Curiosity | Curiosity | None |
| 2 | Unease | Candour | None. The guidelines ask for risk without fear. |
| 3 | Clarity | Clarity | Lowered the speed threshold so a brisk scroll disturbs the field. Separated the two overlapping cues. |
| 4 | Recognition | Recognition | Let the kudu fill its column. |
| 5 | Control | Control | None |
| 6 | Appetite | Appetite | Added the real product screenshots, widened the panels and moved the toggle beside the title. |
| 7 | Reassurance | Reassurance | None |
| 8 | Resolve | Resolve | Tightened the panel to one viewport. |

Act 3 has the most scroll room and the largest visual change, act 2 is quiet before it, and act 8 holds.

## Integration pass

Repeated on the combined build with the redesigned dashboard and new icons. All four capture runs above gave the same results.

A second agent, who did not build the page but had read the brief, scrolled it again:

| Act | Intended | Felt |
|---|---|---|
| 1 | Curiosity | Curiosity |
| 2 | Unease | Candour |
| 3 | Clarity | Clarity |
| 4 | Recognition | Warmth |
| 5 | Control | Control |
| 6 | Appetite | Interest |
| 7 | Reassurance | Reassurance |
| 8 | Resolve | Resolve |

- Act 3 is the longest act on desktop (3.0 viewport heights, against 2.4 for act 6) and on a 390 × 844 phone (3.0 against 2.1 for act 4). Act 2 stays quiet before it and act 8 holds.
- The copper field in act 4 is the strongest colour change on the contact sheet. The pace response keeps act 3 the memorable moment.
- In act 6 the dark product screens sit on a dark ground, so the rail reads calmer than "appetite" suggests. Nothing was changed.

## Not covered

A real phone, including touch momentum and the feel of the pace thresholds under a thumb.
