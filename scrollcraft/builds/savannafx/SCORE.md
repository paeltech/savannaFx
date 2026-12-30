# SavannaFX scroll score

> **Superseded in part.** The live homepage follows the December 2026 conversion-focused copy. Sections were reordered, the hero and product carousel no longer pin, and the lesson rail, learning-path choices and pace notes were removed. `src/components/landing/content.ts` and `src/pages/Index.tsx` hold the current copy and order. This document records the original build. The current build is described in `../savannafx-v2/`.

Companion to [BRIEF.md](BRIEF.md) and [LAYERS.md](LAYERS.md).

## Grammar: guided lesson (new)

The page is one short lesson. Each act is a step that states a reality of the market and answers it with a response.

- **Fits:** education and advisory brands whose argument is a way of thinking.
- **The scroll feels like:** being taught by someone patient. Early steps are shown to you, later steps are handed to you.
- **Sequence:** fixed order in three movements. Observe (acts 1 to 3, the page demonstrates), Practise (acts 4 to 6, the visitor operates or chooses), Commit (acts 7 and 8).
- **Nav:** a slim lesson rail on the right edge with one named stop per act. It marks the current stop, jumps to any stop, and keeps a small mark on stops where the visitor made a choice. A plain header carries the logo, three anchors, "Log in" and "Start learning".
- **Hero:** the title of the lesson over a layered scene, with the action available immediately.
- **Close:** the visitor's own learning path, assembled from their choices and editable in place. The call to action carries it into the product.
- **Leans on:** `parallax`, one long `pin`, `reveal`, `flow`, one `pan`.
- **Forbids:** an act without a reality and a response; asking for a choice before the demonstration in act 3; a choice that is not reflected in the close; `scrub` video; `count`; `drift` between grounds (each step owns an opaque ground); `magnet`, `tilt` and `spotlight`; more than two pinned demonstrations; required input (every choice is optional and has a stated default).

### Why the eight defined grammars lost

| Grammar | Why not |
|---|---|
| Filmic one-shot | Forbids visible sequence, jumping and hard changes of ground, all of which the plan asks for. |
| Chaptered editorial | Wants a type-only title page and no media under type. The plan opens on a full-bleed layered landscape. |
| Live surface | Bans marketing chrome, photography and large headlines. Only one act is a working tool. |
| Continuous world | The page is distinct scenes on alternating grounds, with a form and an FAQ. |
| Typographic poster | Forbids photographic ground and the sideways rail. |
| Gallery / catalog | Forbids a single hero claim and persuasion. The range is one act of eight. |
| Split stage | Closest in spirit, but it forbids a full-bleed opening and `pan`, and it ends with one side winning. Here reality and response coexist. |
| Rhythmic cutlist | Speed and no dwell contradict a brand built on patience. |

## Fingerprint gate

`scrollcraft/FINGERPRINTS.md` was seeded by `workspace.mjs --ensure` and had no rows. No earlier registry exists for this user. **Result: passes, with nothing to clear.**

For reference only, against the template pattern described in `uniqueness.md` §1 this build differs on all six dimensions. It shares a layered-landscape opening and a choice-driven ending with some approved-collection examples, which do not gate it.

Row appended after the build:

| Build | Grammar | Nav treatment | Hero device | Act-sequence shape | Close pattern | Signature move | World | Port |
|---|---|---|---|---|---|---|---|---|
| savannafx | Guided lesson (new) | Right-edge lesson rail with named stops and choice marks | Layered parallax push-in, contours rise behind horizon | parallax > flow > pin > reveal > flow > pan > flow > kinetic; 8 acts, 11.8vh | Personal learning path from visitor choices, carried into signup | Scroll pace unsettles or settles the shield contours | Dusk savanna photography with vector contours | 5173 |

## Score

Spans are viewport heights. For pinned acts the engine's `data-sc-span` includes the one viewport of the stage itself.

| # | Feeling | Reality → response | Device | Span | Ground | Why this device |
|---|---|---|---|---|---|---|
| 1 | Curiosity | The market is vast → learn to read it | `parallax` (layered scene on a short pin) | 1.7 | Obsidian, photographic | Moving forward into real depth is the invitation. |
| 2 | Unease | Opportunity has no certainty → prepare | `flow` + `in` | 0.7 | Soft White | Stillness and plain type before the peak. |
| 3 | Clarity (peak) | Prices move sharply → master your response | `pin` + signature | 3.0 | Obsidian over `terrain.webp` | The frame must hold while the visitor's pace does the work. |
| 4 | Recognition | Conditions are harsh → build four habits | `reveal` in a flow act | 1.3 | Warm Copper | A wipe turns the brand mark into a living animal. |
| 5 | Control | Every trade can lose → size it first | `flow` + working form | 0.9 | Obsidian, plain | An instrument should sit still while it is used. |
| 6 | Appetite | There is a lot to learn → choose one start | `pan` | 2.4 | Charcoal | Lateral travel reads as range. |
| 7 | Reassurance | Questions remain → straight answers | `flow` + `in` | 0.8 | Soft White | Administrative content stays compact. |
| 8 | Resolve | Knowledge takes a first step → take yours | `kinetic` in a flow act | 1.0 | Obsidian | The closing line assembles once and holds. |

Total 11.8. Six device families, none twice in a row, no `scrub`, no `count`. The peak is the longest act by 0.6 and has the most pinned travel. The total sits slightly above the plan's "about 11" because three pinned acts each spend one viewport on their stage.

## Acts and copy

Copy is final unless the build finds a factual conflict. No em dashes.

### Chrome

- Header: reversed horizontal `BrandLogo` (at least 140 px wide), anchors "Method" (act 3), "Principles" (act 4), "Inside" (act 6), text link "Log in", button "Start learning". The header button stays hidden while the hero or closing button is on screen.
- The header takes a solid ground once past the hero and switches logo colourway over light and copper acts.
- Lesson rail stops: Begin, Reality, Method, Principles, Risk, Inside, Answers, Your path. Names only, no numbers. Names show on hover and focus. The rail appears once the visitor leaves the hero. On phones a thin progress line runs under the header and the menu button opens the same list.

### 1. Begin

- H1: **Read the market.**
- Subline: Learn the fundamentals. Build a disciplined process.
- Button: Start learning
- Copy is left anchored and uncued, or on `data-sc-cue="0 1 0 0"`. Choreography in LAYERS.md.

### 2. Reality

- H2: **The market is a savanna.**
- Lead, Light weight, large: For those willing to learn the terrain.
- Body: Markets are vast and open. They offer opportunity, with no certainty. Conditions change quickly, and impulse is expensive. What you can control is how well you prepare.
- Asymmetric: heading in the left five columns, body offset right and lower. Empty ground closes the act.

### 3. Method (peak)

See the signature spec below. A permanent label beside the line reads "Illustrative sample. Not real market data."

| p | On screen | Copy |
|---|---|---|
| 0.00 to 0.18 | One jagged sample line, already drawn on entry | "Markets move." (greet cue `0 0.24 0`) |
| 0.18 to 0.45 | The line multiplies into stacked ridgelines that recede in perspective | H2 "Read the terrain." |
| 0.45 to 0.68 | Ridgelines bend and close into the nested shield | H2 completes: "Master your response." |
| 0.68 to 0.86 | Settled shield. Pace still disturbs it. `data-sc-verify-hold` | "SavannaFX teaches traders to navigate market uncertainty with knowledge, preparation and self-control." |
| 0.86 to 1.00 | The field eases back slightly and releases | Copy leaves with the stage |

The heading is one `<h2>` in the DOM. Copy holds the left column on a solid Obsidian panel cut through the field, as in the guidelines. The line work fills the right and bleeds off the edge.

### 4. Principles

- H2: **Four principles for uncertain ground.**
- A single-choice list (radio group) set as large ruled rows, Obsidian on Warm Copper:
  - Discipline. Develop a repeatable process.
  - Adaptability. Respond to changing conditions.
  - Patience. Wait for the right moment.
  - Awareness. Understand context and risk.
- Prompt: Which do you most want to build?
- Beside it, `kudu.webp` wipes in from its right edge (`data-sc-reveal="right"`, which uncovers from the right) over roughly `0.15 0.45` of the flow act. The unrevealed area shows the oversized kudu silhouette from the master mark in Obsidian.
- Under the portrait, H3 "Why the kudu?" and three short pairs:
  - Vigilance. Large ears help the greater kudu detect predators. Read the environment.
  - Restraint. When alarmed, a kudu may freeze and rely on camouflage. Stay patient under pressure.
  - Adaptability. In dry seasons, kudus eat moisture-rich fruit. Adapt to changing conditions.
- Source line, as cited in the guidelines: "Sources: African Wildlife Foundation, San Diego Zoo Safari Park."
- Focus rings on copper are Obsidian. Selection is shown by a filled marker and weight, never colour alone.

### 5. Risk

- H2: **Decide your risk before you enter.**
- Body: Set what you are willing to lose on one trade. The position size follows from that.
- Inputs: account balance (USD), risk per trade (%), stop loss (pips). Defaults 10,000, 1 and 50, labelled as example values.
- Outputs: amount at risk, position size in standard lots and in units. `aria-live="polite"`, tabular figures.
- Formula from `src/pages/LotSize.tsx`: `risk = balance × pct / 100`, `lots = risk / (pips × 10)`, `units = lots × 100000`. The page calls `calculateLotSize` from `shared/utils/lot-size.ts`.
- That source applies $10 per pip to every pair and currency. It is exact only for USD-quoted pairs in a USD account, so this version fixes both and says so: "Example for a USD account trading a pair quoted in USD, such as EUR/USD, where one pip is worth $10 per standard lot."
- Note: "A stop loss does not guarantee your exit price. Gaps and slippage can make a loss larger."
- Invalid or empty input shows a plain inline message and clears the result. Above 2% show: "A common guideline is 1 to 2% per trade." This follows the existing calculator's guidance.
- The chosen risk percentage appears in the learning path only after the visitor has touched the form.

### 6. Inside

Rail: the heading sits above five product panels and a closing panel, which keeps travel short. Each product panel has a real screenshot, a one or two word title with a "Begin here" toggle beside it, one sentence and an access note.

Heading panel: **Where will you begin?** Choose one place to start. You can reach the rest later. Caption: "Screens show sample content."

| Title | Sentence | Access note | Destination |
|---|---|---|---|
| Courses | Structured lessons, from the basics of forex to a complete strategy. | Beginner and advanced courses | `/dashboard/course` |
| Analysis | Technical and fundamental reads on a currency pair for a given day. | Purchased per analysis | `/dashboard/trade-analysis` |
| Signals | Trade ideas with an entry, a stop loss and targets, to study alongside your own plan. | Paid access | `/dashboard/signals` |
| Mentorship | One-on-one coaching and chart reviews built around your trading. | Paid programme | `/dashboard/one-on-one` |
| Events | Workshops, webinars and gatherings where traders learn together. | In person, online or both | `/dashboard/events` |

Closing panel: "Signals and analysis are for education. No outcome is guaranteed."

- Measure overflow at 1280, 1440 and 1920. Panels are about 40vw wide so the screenshots can be read, which gives 1.2 to 1.4 viewports of overflow.
- Keyboard focus on an off-screen panel scrolls the page to the matching progress.
- Screenshots must not show prices. Crop or mask them. Desktop shows dashboard captures. Phones and tablets show square crops of the app captures, so the text stays legible. An empty slot shows a plain contour panel. Never draw a fake interface.
- On phones and under reduced motion the rail is a native horizontal scroller with snap points and no pin.

### 7. Answers

- H2: **Before you begin.**
- `app-mockup.webp` on one side with the caption "SavannaFX on the web and on mobile." Store badges only when real listing URLs are configured.
- Accordion, native `details` or the existing Radix accordion:
  - **What is SavannaFX?** Trading education for people who want to understand the forex market and make informed, disciplined decisions. We are based in Dar es Salaam, Tanzania.
  - **Is this for beginners?** Yes. You can start with the fundamentals and move at your own pace. More experienced traders use the analysis, mentorship and advanced course.
  - **Do I have to pay?** Creating an account is free. Some content, including signals, trade analysis and mentorship, is paid. You see the price inside your account before you buy.
  - **Can you guarantee results?** No. Trading carries a substantial risk of loss, and past performance does not predict future results. Everything here is education, not financial advice.
  - **What happens after I sign up?** We email you a link to confirm your address. Open it in the same browser and your account starts on the place you chose.
- "Another question? Send us an enquiry from your account, or email info@savannafx.co." The enquiry link follows the cross-workstream prefill agreement and carries `/dashboard/enquiry?subject=...` through login. After the visitor picks Courses, Signals or Mentorship, the link reads "Ask about …" and adds `type=course`, `type=signals` or `type=mentorship`. The email link serves visitors without an account.

### 8. Your path

- H2: **Knowledge changes everything.** `data-sc-kinetic="lines"` on a one-value cue near `0.12`, so it holds. Keep enough footer below that the act passes p = 0.3.
- A short vertical path drawn with one copper line and three stops, each with a "Change" control that returns to its act:
  - Focus: {principle}. Default "Start with the fundamentals".
  - Risk per trade: {pct}%. Default "Set it when you are ready".
  - Begin with: {choice}. Default "Courses".
- One sentence tailored to the principle, for example Patience: "Your path puts waiting for the right moment first."
- Button: Start learning. Beneath it: "Already a member? Log in".
- The close is centred inside a field of settled contours, on a solid Obsidian panel. It is the only centred act.
- The footer follows in normal flow with the verbatim risk disclaimer, `/privacy`, contact details and only working links. No "Terms" link until that page exists.

## Signature move: pace

Bespoke canvas code in `src/components/landing/MethodAct.tsx` and `pace-geometry.ts`, using the shared contour geometry and turbulence. The engine is untouched.

**Geometry.** Sample the master shield outline into N = 160 points evenly spaced by arc length. Use R = 15 rings on desktop and 10 on phones, with the master's spacing (`scale = 0.8 + 0.3i`). Each ring has the same N points in three states, and every frame interpolates between them:

1. *Line*: all rings collapsed onto one seeded sample series. The series trends sideways with sharp swings and ends near where it began.
2. *Terrain*: ring i is the same series, smoothed and shifted, laid out as a receding ridgeline.
3. *Shield*: the nested contours.

To keep the morph clean, order shield points starting at the bottom tip so the open ridgeline wraps around without crossing itself. Stagger rings slightly.

**Inputs.** `p` from the act sets the state. `v`, scroll speed in viewport heights per second from `scrollY` deltas, sets disturbance. Reading `scrollY` covers wheel, trackpad, touch, scrollbar and keyboard alike.

**Disturbance** `d` in 0..1:

- Target = smoothstep from 0.4 to 1.8 vh/s (phones 0.6 to 2.4). The planned 0.6 to 3.0 needed more speed than an ordinary brisk scroll.
- Attack about 120 ms, release time constant 450 ms, frame-rate independent.
- Displacement per point along its normal = `d × amplitude × seeded noise`, with amplitude up to about 4% of the field size and a different phase per ring. At `d = 0` the shield is exact.
- Ignore jumps from the lesson rail and resizes: reset `v` when a single frame moves more than 1.5 vh.

**Notes.** One line under the field, chosen by state. It is supplementary, so `aria-hidden` is acceptable if the same guidance exists in the act's static text.

| State | Note |
|---|---|
| `d > 0.5` | Speed makes everything look urgent. |
| Resting 700 ms, line | Look at the whole range before any single move. |
| Resting 700 ms, terrain | Step back and the swings become a landscape. |
| Resting 700 ms, shield | This is the pace to decide at. |

The resting notes are the one place the page speaks directly to the visitor's behaviour.

**Rendering.** 2D canvas, device pixel ratio capped at 2, 1.25 px Warm Copper strokes. The loop runs only while the act is visible and something is changing. `terrain.webp` sits behind at low opacity and is strongest in the terrain state. Publish `data-sc-verify-state` as the rounded morph phase.

**Reduced motion.** No pin. Show a small static sample line beside the settled shield, the full heading and body, and the shield note.

## Carrying the choice through signup

- Store choices in `localStorage` under one key, for example `savannafx.learningPath`, validated against the allow-list of destinations above.
- "Start learning" writes the destination to `sessionStorage.redirectAfterLogin` and opens signup.
- `SignupForm` sends email confirmation to `/dashboard`, and that link often opens in a new tab where `sessionStorage` is empty. The pending destination is kept in `localStorage` for seven days and re-seeded when the landing, login or signup screen mounts, and when a signup confirmation link opens. It is cleared once used. A confirmation opened on another device lands on `/dashboard`.

## Build notes

- Copy the engine unchanged to `src/vendor/scrollcraft/`. Mount after the auth check resolves and the DOM exists, and call `destroy()` on unmount.
- `scrollcraft.css` styles `:root`, `html`, `body` and bare elements. Load it only while the landing route is mounted.
- The engine reads `prefers-reduced-motion` and act types once. Under reduced motion render pinned acts as `flow` without cues. Call `api.layout()` when the accordion or fonts change page height.
- `data-sc-verify-state` anywhere on the page turns on dead-scroll checks for flow acts too. Attach it only while its act is on screen.
- Kinetic splitting rewrites DOM children. Keep that heading's text static in React.
- No ancestor of a sticky stage may set `overflow: hidden`.
- Tokens: map `--sc-canvas` #161616, `--sc-surface` #373737 or the foundation's raised tone, `--sc-ink` #EFEFEF, `--sc-ink-soft` from the foundation, `--sc-accent` #C49F8C, `--sc-accent-ink` #161616. On Soft White sections redefine the ink tokens and restate `color`.
- One eyebrow on the page: "Your learning path" above the close. The sample-data label in act 3 is a caption.
- `shoot.mjs` resolves `playwright-core` from the working directory. Install it outside the repo and run from there to leave `package.json` alone.
