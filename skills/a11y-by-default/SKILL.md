---
name: a11y-by-default
description: "Twenty-check accessibility procedure with a static scanner, contrast checker and axe plus keyboard browser run. Use when building or reviewing any interface, making something accessible, auditing WCAG, fixing keyboard or screen reader problems, or before shipping UI."
license: MIT
metadata:
  author: uimaxxer
  version: "1.1.0"
---

Work the checks in order. Test and fix text for each: [references/twenty-checks.md](references/twenty-checks.md).

| # | Check | Threshold |
|---|---|---|
| 1 | Text contrast | 4.5:1 body, 3:1 large text (24 px, or 18.66 px bold) and UI parts |
| 2 | Image alt | Every `img` has alt. Meaning, or `alt=""` when decorative. Never a filename |
| 3 | Form labels | Visible `label for` tied to the control. Placeholder is not a label |
| 4 | Link names | Text that makes sense alone. No "click here" |
| 5 | Button names | Text or `aria-label`. Icon-only buttons are named |
| 6 | Document language and title | `lang` on `html`, a unique `title` |
| 7 | Headings and landmarks | One `h1`, no skipped levels, `main`, `nav`, a skip link |
| 8 | Native first | Use `button`, `a`, `input`, `select`, `dialog`. A `div` with a click handler is a bug |
| 9 | Keyboard reach | Everything interactive is reachable and operable with keys |
| 10 | Focus visible | 2 px ring, 3:1 against its neighbours, never removed without replacement, not hidden behind sticky bars |
| 11 | Tab order | Matches visual order. No positive `tabindex` |
| 12 | No traps | Overlays close on Escape. Nothing swallows Tab outside a modal |
| 13 | Dialogs | `role="dialog"` and a name, focus moves in, stays in, returns to the trigger, page behind is inert |
| 14 | Widget key models | Native `dialog` with `showModal()` and native `select` first. Custom tabs, menus, comboboxes follow [references/widget-patterns.md](references/widget-patterns.md). Toasts: `role="status"`, `alert` for errors only. To keep a look, restyle the native control (`appearance: none`) before rebuilding with ARIA |
| 15 | Form errors | Next to the field, `aria-invalid`, `aria-describedby`, focus the first error |
| 16 | Status messages | Live regions for results the user did not trigger by focusing |
| 17 | Not colour alone | State and meaning also by text, shape or icon |
| 18 | Target size | 24 by 24 CSS px minimum (WCAG 2.2), 44 by 44 for touch |
| 19 | Zoom and reflow | 200 percent zoom and a 320 px viewport with no two-way scroll. Zoom never disabled |
| 20 | Motion and media | `prefers-reduced-motion` honoured, no autoplay with sound, captions for speech |

## Run it

1. Static scan: `node scripts/a11y-static.mjs <files or folder>`. Covers checks 2 to 8, 11, 13. Fix every FAIL.
2. Contrast for every colour pair you chose: `node scripts/contrast.mjs "#767676" "#ffffff"`, or `--css file.css`.
3. Browser (needs `npm i -D playwright axe-core`): `node scripts/axe-run.mjs <url>` runs axe initially and after opening each dialog or menu, and prints Tab order and focus visibility. Serious and critical violations are FAIL.
4. By hand: Tab through the whole page and operate every control with focus always visible; 200 percent zoom and 320 px wide; a screen reader spot check (VoiceOver, NVDA) when it matters.

## Evidence

Always write `a11y-notes.md` next to the deliverable, even when told not to explain:

```
Tested: <exact commands and results, each contrast pair with its ratio>
Walked by hand: <keyboard path per widget, key by key>
Not tested / left open: <axe, screen reader, zoom, touch; anything left on purpose, and why>
```

For an audit, each finding says how it was established (source, computed, script) and which users it blocks. With no browser, still run the scanner and contrast checker.

## Failure modes

- `aria-label` on elements that already have text, or ARIA roles on native elements.
- Error text visible but not announced, or not tied to its field.
- Fixing the axe report and calling the page accessible.
