---
name: ship-ui
description: "Proves a UI change works before it is called done: screenshots at 1440 and 390, console and network errors, overflow, keyboard pass, axe, Lighthouse, blind-judge read. Use before reporting UI work finished, committing it, or opening a pull request, and when asked to verify, QA or \"make sure it works\"."
license: MIT
metadata:
  author: uimaxxer
  version: "1.1.0"
---

# Ship UI

Read real values off the running page. A tick you did not measure is not a tick.

## The loop

Run it before you say done, before you commit UI work, and before you open or update a pull request. Not after every edit.

1. **Get a URL.** Start the dev server detached and wait for 200. Use a file URL if there is no server.
2. **Run the checks** on every page the change touches:
   ```sh
   node scripts/ship-check.mjs http://localhost:3000/your-page --out ship-out
   ```
   Needs `npm i -D playwright` (and `axe-core`). Exits 1 on any FAIL. Writes `report.md`, `result.json`, `tab-order.json` and a screenshot per width.
3. **Fix FAILs in report order** (console errors, failed requests, blank page, sideways scroll at 390, keyboard-unreachable controls, dialogs ignoring Escape, then cosmetic). Rerun until exit 0.
4. **Look at `ship-out/1440.png` and `ship-out/390.png`** and answer the six looks in [references/six-looks.md](references/six-looks.md), one line each naming what you saw.
5. **Force the states you touched** (empty, loading, error, long text, 0 / 1 / 1000 items) per [references/forcing-states.md](references/forcing-states.md), and run step 2 on each.
6. **Run Lighthouse once:**
   ```sh
   bash scripts/lighthouse.sh http://localhost:3000/your-page
   ```
   Targets are in [references/budgets.md](references/budgets.md).
7. **Blind read.** Spawn a fresh agent with only the two screenshots and the questions in [references/blind-judge.md](references/blind-judge.md). If it cannot name the primary action in one pass, fix the hierarchy, rerun steps 2 to 4, and use a new agent.
8. **Report** with the template below.

## Report template

```
Verdict: PASS | FAIL | UNVERIFIED
Checked: <urls> at 1440 and 390, <states forced>
Exit code: ship-check 0. Lighthouse a11y <n>, best practices <n>, perf <n>
Blind read: <what the fresh agent said the primary action was>
Fixed on the way: <list>
Not checked: <real devices, Safari, screen reader, slow network, anything you did not run>
Evidence: ship-out/report.md, ship-out/1440.png, ship-out/390.png
```

## No browser

Set the verdict to UNVERIFIED. Still run `node ../a11y-by-default/scripts/a11y-static.mjs <src>`, `node ../motion-craft/scripts/motion-audit.mjs <src>` and the project's typecheck and lint. Never write PASS from reading source.

## Failure modes

- Checking only the happy path at 1440.
- Calling a screenshot fine without opening it.
- `overflow-x: hidden` on body instead of fixing the overflowing element.
- Reusing a blind judge that has seen your explanation.
- Treating the axe score as accessibility; it covers about a third.
