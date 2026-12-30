# SavannaFX second build: score and verification

Companion to [BRIEF.md](BRIEF.md). The page lives in `src/pages/Index.tsx` and `src/components/landing/`.

## Journey

1. Arrival: this place is for becoming a better trader.
2. Choice: one of two starting points is mine.
3. Range: here is what I can use.
4. Cohesion: these pieces belong together.
5. Outlook: the market is read like terrain.
6. Practice: I can size a position now.
7. Trust: principles and plain answers.
8. Commitment: find my starting point.

## Grammar: open house (new)

The visitor is shown the goods first and the story second. Every act offers a way out into the product.

- **Fits:** multi-product services with more than one audience.
- **Sequence:** doors, then products, then meaning, then one working tool, then reassurance.
- **Nav:** a fixed top bar organised by audience. It takes the ground of the act beneath it and marks the audience in view.
- **Hero:** a full-height layered scene that plays in place for about one viewport (0.7 on smaller screens), then stays while the first act slides over it.
- **Close:** a return to the visitor's starting point, with a side door for the second audience.
- **Leans on:** `parallax`, `flow` + `in`, `reveal`, `kinetic`, pointer devices, one `pin`.
- **Forbids:** any `pin` before the products apart from the hero's held opening, which the user asked for; more than one `pin`; `scrub`; `count`; `drift` between grounds; `pan` driven by vertical scroll; invented proof.

| Defined grammar | Why not |
|---|---|
| Filmic one-shot | Forbids jumping and more than one entry point. |
| Chaptered editorial | Forbids a fixed bar, media in the hero and type over media. |
| Live surface | Bans marketing chrome and photography. |
| Continuous world | The copy is a set of distinct scenes. |
| Typographic poster | Forbids photographic ground. |
| Gallery / catalog | Forbids a single hero claim. |
| Split stage | Forbids a full-bleed opening and ends with one side winning. |
| Rhythmic cutlist | Bans the pinned market-to-terrain story the user asked to keep. |

## Signature move

Six product screens drift in from the edges as the visitor scrolls, settle into an arch over the SavannaFX shield and draw threads into it. Pointing at a product lights its thread. On phones the same move runs along a central spine. Code: `WhyAct` in `src/components/landing/ApproachActs.tsx`.

## Fingerprint gate

Against `savannafx` this build differs on all six dimensions. It shares the world and keeps the market-to-terrain act as its peak.

## Score

| Act | Feeling | Device | Span | Why |
|---|---|---|---|---|
| Hero | Arrival | `parallax`, held before and while covered, pointer depth | 2.0 | Depth on arrival, with room for the scene to move before the first choice. |
| Start | Recognition | `flow` + `in` | 0.45 | A plain choice. |
| Offering | Appetite | Stage with `tilt` | 1.1 | One product at a time gives a clear order of reading. |
| Why | Cohesion | Signature | 1.0 | The motion performs the argument. |
| Savanna | Expanse | `reveal` (opening window) | 1.0 | Opening outward is what vastness feels like. |
| Method | Clarity (peak) | `pin` | 2.6 | The frame holds while price becomes terrain. |
| Risk | Control | `flow` + working form | 0.7 | A tool sits still. |
| Principles | Respect | `reveal` | 1.0 | The mark becomes the animal. |
| Brokers | Invitation | `spotlight` | 0.55 | The ground answers the pointer. |
| FAQ | Reassurance | `flow`, sticky heading | 1.0 | Authored silence. |
| Close | Resolve | `kinetic` + `magnet` | 0.9 | The last line assembles and holds. |

Eleven acts, 11.9 viewport heights at 1440 × 900. The user's em dashes are kept.

## Supporting pages

The About, broker and product pages mount the same engine and motion through `SitePage`. About reuses the layered hero, the signature move and the savanna window. Brokers adds a sentence that inks in word by word and a trail drawn through the three stages. Product pages tilt their preview and show a glimpse of each related product on hover.

## Motion system

`src/components/landing/motion.ts` runs beside the unmodified engine. `data-track` publishes damped progress as `--t`, and `enter()` and `Headline` handle entrances. With reduced motion, or below 560 px of height, none of it runs and every act shows its settled state.

## Verification

`scrollcraft/vendor/scripts/shoot.mjs` in headless Chrome:

| Run | Dead scroll | Contrast |
|---|---|---|
| Home 1440 × 900 | none | all cues above 4.5:1 |
| Home 390 × 844 | none | all cues above 4.5:1 |
| Home 1440 × 900, reduced motion | none | no cues used |
| About 1440 × 900 | none | all cues above 4.5:1 |

Interaction checks covered navigation, the product stage and swipe rail, the calculator, FAQ, the partnership form, signup routing and signed-in chrome. An overflow sweep ran at eight viewport sizes.

Feel check, by the same agent that built the page: the gathering finished too early to register and its threads crossed the copy, so the products moved into an arch and the move now plays later. The savanna reads as calmer and wider than the peak that follows it.

Not covered: a real phone.
