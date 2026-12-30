# Fingerprints

Every site you build with **scroll-craft** gets one row here, appended after it
ships. The registry exists so your next build can prove it is a different page
rather than a re-skin of one you already made.

This file is **yours**. It starts empty on purpose: the gate is about not
repeating *yourself*, so it has nothing to say until you have built something.

The rules and the gate live in the skill's
`references/uniqueness.md`. Short version:

**A new build must differ from EVERY row below on at least 4 of the 6
dimensions.** Four against each row individually, not four on average across the
table. If a planned build fails, change the plan. Never edit a row to make room
for it.

The six dimensions are: **grammar**, **nav treatment**, **hero device**,
**act-sequence shape**, **close pattern**, **signature move**.

Dimension 6 is free, because a signature move is unique by definition. So the
gate really asks for three more out of the remaining five, and a build that
changes only grammar and world will fail it.

---

## The registry

| Build | Grammar | Nav treatment | Hero device | Act-sequence shape | Close pattern | Signature move | World | Port |
|---|---|---|---|---|---|---|---|---|
| savannafx | Guided lesson (new) | Right-edge lesson rail with named stops and choice marks | Layered parallax push-in, contours rise behind horizon | parallax > flow > pin > reveal > flow > pan > flow > kinetic; 8 acts, 11.8vh | Personal learning path from visitor choices, carried into signup | Scroll pace unsettles or settles the shield contours | Dusk savanna photography with vector contours | 5173 |
| savannafx-v2 | Open house (new) | Fixed audience bar that takes each act's ground | Full-height layered scene held while the next act covers it | parallax > flow > stage > signature > reveal > pin > flow > reveal > spotlight > flow > kinetic; 11 acts, 11.9vh | Return to the visitor's starting point, with a side door for brokers | Product screens gather into an arch and thread into the shield | Dusk savanna photography with vector contours | 5173 |

---

## What is taken

Add a bullet here whenever a build claims something a later build should avoid
reusing: a grammar, a nav treatment, a close pattern, a signature move, an
act-count-and-length band. The shared columns are what the next build inherits
as a constraint, so writing them down is the whole point.

- **savannafx** claims the guided lesson grammar, a right-edge lesson rail that marks the visitor's choices, a personal learning path as the close, and scroll pace that unsettles or settles a contour field. It is the first row, so it shares nothing with earlier builds.
- **savannafx-v2** claims the open house grammar, a hero held under the following act, and scattered products that gather and thread into one mark. It shares its world and its pinned peak with savannafx.

---

## Appending a row

After shipping, add one line to the table and one bullet to **What is taken** if
the build claimed something new. Fill every column. Say what the build shares
with existing rows.

Rows are append-only. A build that has been superseded stays in the table,
because the space it occupies is still occupied.

---

## Worked example

The skill's author kept a registry of twelve builds across eight page grammars.
If you want to see what a filled-in table looks like, and which shapes tend to
collide, read `EXAMPLES.md` in the scroll-craft repository. Treat it as
illustration only: those rows are somebody else's builds and they do **not**
constrain yours.
