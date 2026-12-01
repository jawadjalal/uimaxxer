---
name: design-tokens
description: "Sets up, extends and audits CSS custom property design tokens with primitive and semantic layers, themes, density and contrast checks, including uimaxxer's --captain-* variables. Use when adding a theme, dark or high-contrast mode, colour or spacing scale, replacing hardcoded hex values and magic numbers, or customizing a component library's look."
license: MIT
metadata:
  author: uimaxxer
  version: "1.1.0"
---

# Design tokens
## Layers

1. **Primitives**: raw values named by value (`--gray-900`, `--space-4`). Only the token file reads them.
2. **Semantic tokens**: roles (`--color-text`, `--color-surface`, `--color-border`, `--color-accent`, `--color-on-accent`, `--color-danger`) pointing at primitives. Components read only these.
3. **Component tokens** (optional): `--button-radius: var(--radius-md)`.

Themes redefine semantic tokens only. If a theme needs a component rule, add a semantic role.
## Rules the audit enforces

- No colour literals in component CSS. No `!important` to win a theme.
- Every `var(--x)` resolves to a token in `:root`. A theme overrides only keys `:root` defines.
- Pair every filled surface with an `on-` token and redefine the pair per theme (lighter dark-mode accents often need dark text). Contrast 4.5:1 for text, 3:1 for UI parts, per theme.
- Spacing, radius, type size, duration and easing come from scales. Raw `13px` or `0.35s` is a WARN.

Name semantic tokens by role then state (`--color-text-muted`, `--color-accent-hover`), never by appearance. Aim for about 20 colour roles.
## Scales

| Scale | Start with |
|---|---|
| Space | 4, 8, 12, 16, 24, 32, 48, 64 px, named by step (`--space-3`) |
| Radius | 4, 8, 999 (sm, md, full); two or three |
| Type | one base and one ratio, see [references/type-scale.md](references/type-scale.md); line height 1.2 to 1.45 |
| Duration | 100, 160, 240 ms; reduced-motion sets all near zero |
| Easing | `cubic-bezier(0.23, 1, 0.32, 1)` out, `ease-in-out` move |
| Density | `[data-density]` swaps space and control-height tokens only |

## Procedure
**Build.** List roles (text, muted, surface, raised surface, border, accent and on-colour, danger, success, warning, info, focus ring). Write primitives, then semantic tokens in `:root`, then each theme as semantic overrides, then components. Run the audit to zero FAIL. Screenshot every theme.

**Extend.** New role: add to `:root`, then every theme. New theme: copy the full key list from `:root` and give each a value. Rerun the audit.

**Refactor.** Extract every distinct colour and size, merge near-duplicates (#fff, #fffffe), name by role, write `tokens.css`, replace mechanically, then diff the light theme against the original at 1440 (must not change). Add dark and check each pair.

## Audit

```sh
node scripts/token-audit.mjs --tokens tokens.css --components app.css [more.css ...]
```

`--json` for machine output; exits 1 on FAIL.

## uimaxxer

Theme ships as `--captain-*` variables in `registry/captain/theme/captain.css`. Light is default; dark under `.dark` or `[data-theme="dark"]`. A Tailwind v4 `@theme inline` block maps them to utilities. Customize by overriding variables after the import, never editing components. See [references/uimaxxer-worked-example.md](references/uimaxxer-worked-example.md).

## Failure modes
- Dark theme redefining half the roles.
- White text on every accent in every theme.
- A token used once, or two tokens with one value.
