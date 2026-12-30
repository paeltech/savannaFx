# SavannaFX landing page brief

> **Superseded in part.** The live homepage follows the December 2026 conversion-focused copy. Sections were reordered, the hero and product carousel no longer pin, and the lesson rail, learning-path choices and pace notes were removed. `src/components/landing/content.ts` and `src/pages/Index.tsx` hold the current copy and order. This document records the original build. The current build is described in `../savannafx-v2/`.

**Self-authored under explicit creative delegation.**

No scroll-craft interview took place. The journey, peak and signature interaction come from the approved brand refresh plan, which a planning agent wrote. The instruction for this build was to write a self-authored brief and proceed without waiting for approval. Each answer below is labelled:

- **User**: the user's own words.
- **Plan**: decided in the approved plan.
- **Evidence**: taken from `shared/brand/guidelines.md` or the repository.
- **Authored**: decided while writing this brief.

Companion documents in this folder:

- [LAYERS.md](LAYERS.md): hero layer contract, asset inventory and generation prompts.
- [SCORE.md](SCORE.md): grammar, fingerprint gate, scroll score, signature spec, copy and build notes.
- [VERIFY.md](VERIFY.md): capture checks and feel check.

## What this is

- **What and for whom (Evidence).** "Trading education for people who want to understand the market and make informed, disciplined decisions." SavannaFX is a forex education business based in Dar es Salaam, Tanzania, offering courses, trade analysis, signals, one-on-one mentorship and events on the web and in a mobile app.
- **What the visitor must believe (Authored).** "SavannaFX will teach me to read the market and respond with discipline."
- **Next action (Plan).** Create an account. The only label is **Start learning**. "Log in" is a secondary text link for existing members.
- **Art direction (Plan, Evidence).** Photographic savanna at dusk, graded to the brand's obsidian and warm copper, combined with the exact nested shield contours drawn as vector lines.

## The eight topics

### 1. Vibe and references

**User:** "Follow the brand guideline and use the attached logos and patterns to refresh and elevate the savanna app and web. Make it 10x better with oomph. Make it look and feel like a trustworthy global brand"

**Authored:** grounded, composed, exact, expansive.

**Authored references** (principles to adapt, none of them websites):

| Reference | Observed behaviour | Why it works | Principle to adapt |
|---|---|---|---|
| A surveyor's contour map | Fine, evenly spaced lines describe height without shading | Density alone carries depth and precision | Contours are the only graphic device. No glows or fills on them. |
| A private bank's printed annual letter | One idea per spread, plain statements, risk stated in the same typeface as the promise | Candour reads as competence | Risk copy sits in the lesson itself, at readable size. |
| Dusk telephoto wildlife photography | Compressed planes, one low light, a still animal | Stillness implies attention | One light direction from the upper right in every plate. The kudu is calm and watchful. |

### 2. The scroll journey

**Plan**, eight acts over about 11 viewport heights:

1. "Read the market." A layered savanna at dusk. Scrolling moves the camera forward as the contours rise from behind the horizon.
2. "The market is a savanna." A short, quiet passage on Soft White about opportunity without certainty.
3. "Read the terrain. Master your response." The longest act. A volatile sample price line unfolds into terrain and settles into the shield contours.
4. Four principles, with the kudu story revealed by a wipe on a copper field. The visitor picks one.
5. A working position-size calculator.
6. A sideways rail of courses, analysis, signals, mentorship and events. The visitor picks where to begin.
7. A compact FAQ and the supplied smartphone mockup.
8. "Knowledge changes everything." The visitor's learning path.

**Authored:** each act pairs one reality of the market with one response. The pairs are in [SCORE.md](SCORE.md).

### 3. The energy curve

**Plan:** act 2 is short and quiet, act 3 is the longest and the peak, act 7 is compact.

**Authored** (1 is still, 5 is full):

```
1  3  measured forward movement
2  1  stillness
3  5  turbulence that resolves into order
4  3  a full change of ground and one large wipe
5  2  a working instrument
6  3  lateral breadth
7  1  plain answers
8  3  arrival that holds
```

### 4. Feeling, stage by stage, and the one moment

**Plan** names the eight feelings and places the peak in act 3. The curve and the peak sentence are below.

### 5. The thing no other site does

**Plan:** "The shield contours react to how fast the visitor scrolls. Rushing makes them jagged and unsettled. Slowing down lets them settle into the ordered shield, and pausing reveals a short note on what to look for."

### 6. Distance from premium-minimal

**Authored:** premium-minimal, with editorial restraint in the quiet acts. The guidelines ask for it: four colours, one geometric family, "Calm confidence", and pattern and photography as supporting elements. Impact comes from scale, depth and the full copper field in act 4.

### 7. One world or distinct scenes

**Plan, Evidence:** distinct scenes. The plan alternates Soft White and copper sections into the dark base, as the guideline pages do. Only the hero is a place the camera moves through.

### 8. Existing assets

**Evidence**, all in `shared/brand/`:

- Master SVGs: horizontal, stacked and standalone logos, nested shield contours, crest repeat in two colourways.
- `savanna-landscape.jpg`, the art reference for every generated plate.
- `mobile-entry-mockup.jpg`, used in act 7.
- `smartphone-campaign.jpg`, not used because its headline is baked in.
- The kudu photographs exist only inside the source PDF, so a kudu portrait is generated.
- Product screenshots for act 6 come from the dashboard and mobile redesigns and show sample content.

## Feeling curve

```
1  Curiosity    a vast dusk landscape, with fine copper contours lifting from behind the horizon as you move in
2  Unease       the landscape is gone, and one plain sentence on a pale page admits there is no certainty
3  Clarity      a volatile price line spreads into terrain, and as you slow down it settles into an ordered shield
4  Recognition  a warm copper field, a watchful kudu, and four habits you can name as your own
5  Control      you set the risk yourself and the position size answers at once
6  Appetite     the real product passes sideways and you choose where to begin
7  Reassurance  short, direct answers beside the app you would carry
8  Resolve      the choices you made are laid out as your path, with one way forward
```

## The peak

Act 3. "There was this jagged price chart that turned into a landscape, and when I rushed it got shakier, but when I slowed down it calmed into their shield logo."

It gets the largest span on the page, the only bespoke interaction, and the quiet of act 2 before it. The hero is deliberately shorter and calmer so it does not compete.

## Tell-someone sentence

"It's the site where rushing through a shaky market chart makes it worse, and slowing down turns it into a calm shield."

## Authored silence

- **Act 2** is the silence before the peak. It is a short flow section on Soft White with no imagery and no motion beyond a single entry fade. Its last stretch, about a quarter of a viewport, is empty ground before the Obsidian stage of act 3 arrives.
- **Act 3, the settle hold.** For a short stretch after the contours close, only the visitor's own pace changes the picture. The build declares this with `data-sc-verify-hold`.

## Product facts and open questions

| Fact | Status |
|---|---|
| Real destinations: `/dashboard/course`, `/dashboard/trade-analysis`, `/dashboard/signals`, `/dashboard/one-on-one`, `/dashboard/events`, `/dashboard/lot-size`, `/dashboard/enquiry` | Evidence, `src/App.tsx`. All require sign-in. |
| Courses: "Comprehensive Beginner" and "The GOAT Strategy" | Evidence, hardcoded in `src/pages/Course.tsx`. Lesson counts and durations look like placeholders, so they are not quoted. |
| Signals carry entry, stop loss and up to three targets, and need paid access | Evidence, `src/pages/Signals.tsx` |
| Trade analysis is bought per pair and date, with technical and fundamental views | Evidence, `src/pages/TradeAnalysis.tsx` |
| Mentorship is one-on-one coaching with chart reviews | Evidence, `src/pages/OneOnOne.tsx` |
| Events can be physical, virtual or hybrid | Evidence, `src/pages/Events.tsx`. Whether any are scheduled is unknown. |
| Contact: info@savannafx.co, +255716885996, Dar es Salaam | Evidence, `src/components/PageFooter.tsx` |
| App store listings | Unknown. No listing URL exists in the repository, so no badges. |
| Member counts, results, testimonials, regulatory status | Unknown. None are shown. |
| Audience is mostly beginners and developing traders, many on phones | Assumption. |

## Trust rules for this page

- No prices, statistics, counters, testimonials, urgency or return claims.
- The price line in act 3 is labelled "Illustrative sample" and shows no instrument, price or date. It does not end in a triumphant climb.
- Risk is stated plainly in acts 2, 5 and 6 and in the footer disclaimer, which stays verbatim.
- Every link goes somewhere real.
