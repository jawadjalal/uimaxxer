---
name: motion-craft
description: "Decides whether and how to animate a UI: durations, easings, properties, reduced-motion handling, a static motion audit and recipes for modals, popovers, toasts, accordions, lists and press feedback. Use when adding or reviewing animation, transitions, micro-interactions, entrances, loading states, or when motion feels slow, janky or inaccessible."
license: MIT
metadata:
  author: uimaxxer
  version: "1.1.0"
---

## Decide whether to animate

Walk in order, stop at the first match.
1. **Seen many times a day** (keyboard actions, filtering, typing, command-palette results): no animation, or under 100 ms.
2. **Change needs explaining** (appeared, moved, removed, changed state): animate, short.
3. **Feedback** (press, toggle, copy, save): immediate, under 160 ms.
4. **Relates two things** (dialog grows from its button, toast from the edge it leaves to): animate from the origin.
5. **Only decoration**: do not; at most once, first-time, skippable.

## Numbers

| Thing | Duration | Easing |
|---|---|---|
| Hover tint, press, toggle, checkbox | 80 to 160 ms | ease-out |
| Tooltip, popover, menu, toast in | 140 to 200 ms | ease-out, fast start |
| Dialog, sheet, drawer | 200 to 300 ms | ease-out in, ease-in out |
| Page or large panel move | 250 to 400 ms | ease-in-out |
| Exit | 60 to 70% of the entrance | ease-in |
| Over 500 ms | needs a reason written down | |

Default curve `cubic-bezier(0.23, 1, 0.32, 1)`. Never `linear` for movement. `ease-in` only for things leaving.

## Properties

- Animate only `transform` and `opacity`. Never `width`, `height`, `top`, `left`, `margin`, `padding`, `font-size` or `box-shadow`; for size use scale, or `grid-template-rows: 0fr to 1fr` on one small panel.
- Never `transition: all`; list properties. `transform-origin` at the source (a popover grows from its trigger).
- `will-change` only on the element animating now, removed after.

## Rules

- Transitions for state changes (they reverse mid-way); keyframes restart.
- Total stagger under 400 ms however many items; once on arrival, never on re-render.
- No infinite loops except a loader that stops when work ends. Reserve space before content arrives. Text being read does not move.
- Press feedback: scale 0.97 for about 160 ms.

## Reduced motion

Default to `prefers-reduced-motion: reduce`, then add motion for `no-preference`. Replace movement with a short fade or instant change so the state change stays visible; do not freeze the interface. Give each recipe an opacity-only version ([references/recipes.md](references/recipes.md)). In JavaScript, read `matchMedia('(prefers-reduced-motion: reduce)')` and skip spring and parallax.
## Procedure

1. List every state change; apply the walk above. Most lose their animation. Pick the recipe for the rest.
2. Write durations and easings as tokens (`--dur-fast`, `--dur-base`, `--ease-out`).
3. Run `node scripts/motion-audit.mjs <files>`. Fix every FAIL.
4. Toggle each thing rapidly ten times; test with reduced motion on; watch a 4x slow-motion recording for jumps.

## Failure modes

- Fade and slide on every section load; spring physics on a form.
- Animating the thing the user is trying to click; a skeleton pulsing forever on an error.
- Disabling all motion for reduced-motion users.
