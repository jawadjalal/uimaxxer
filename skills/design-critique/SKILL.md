---
name: design-critique
description: "Ranked, evidence-based critique of a screenshot, mockup, page or URL, with 0 to 4 severity ratings and taste kept apart from defects. Use when asked to critique, review, audit, roast or rate a design, UI, screen or landing page, and before a design ships."
license: MIT
metadata:
  author: uimaxxer
  version: "1.1.0"
---

# Design critique

## Output contract

One document, at most 450 words, in this order:

1. **Verdict line.** "Hold" or "Ship", plus the one reason. A single severity 4 means Hold.
2. **Findings table**, worst first, at most 10 rows. Columns: `#`, `Sev`, `Where`, `Evidence`, `Fix`.
3. **Taste calls**, at most 3, each labelled "Taste", never ranked above a defect.
4. **Not assessed.** Viewports, states or flows you could not see.

Run `node scripts/critique-lint.mjs critique.md` before handing over.

## Procedure

1. **Think aloud first.** Five lines as a first-time visitor with a task: what is this, where did the eye land, what do I try, where did I hesitate. These problems outrank anything found later. Script: [references/think-aloud.md](references/think-aloud.md).
2. **Measure.** With a browser run `node scripts/measure.mjs <url> --shots shots` (1440 and 390). Without one, estimate and write "about" before the number. Never print a figure you did not measure.
3. **Sweep in this order:** primary action usable; unreadable text (contrast, size, clipping); breakage at 390; untrue, contradictory or placeholder content (prices, counts, dates); hierarchy; consistency; polish.
4. **Rate severity** with [references/severity.md](references/severity.md). Rate twice, the second time blind to the first, and reconcile.
5. **Swap test.** If a competent designer with a different style would still fix it, it is a defect, stated against a measurable standard or task. Otherwise it is taste. Serif type, warm backgrounds, pill inputs and dark themes are taste.
6. **Each finding has Where, Evidence (number, quote or count), Why it matters, Fix (a value, wording or structure).** "Set the price to 32px semibold" is a fix; "make it larger" is not.
7. **Precision gate.** Delete any finding you cannot point at in the image.
8. **Cut.** At most one line of what works. Findings past ten go in one "Also" line.

## Failure modes

- Flat severity, every row Sev 3.
- Hedging ("might", "perhaps consider").
- Critiquing strategy instead of what is visible.
- Calling a deliberate style a bug and missing the real bug beside it.

Example that passes the linter: [references/example.md](references/example.md).
