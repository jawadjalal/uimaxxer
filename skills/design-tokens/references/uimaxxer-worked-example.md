# Worked example: re-skinning uimaxxer with tokens

uimaxxer's theme is a three-layer system in one file, `registry/captain/theme/captain.css`.

## What is in the file

- **Roles** as `--captain-*` variables on `:root`: `ground`, `surface`, `band`, `ink`, `ink-2`, `ink-3`, `rim` (borders), `accent`, `accent-ink`, `accent-tint`, `primary`, `primary-ink`, `danger`, `success`, `warning`, plus shadows (`raise`, `lift`, `shadow`), radius and font.
- **Dark** as an override block under `.dark, [data-theme="dark"]` that redefines the same keys.
- **A Tailwind bridge**: `@theme inline { --color-ink: var(--captain-ink); ... }` exposes the roles as utilities such as `text-ink` and `bg-surface`.
- **Materials** as `@utility` blocks (`well`, `raised`, `lifted`) built only from role tokens.

Components use the Tailwind names, so they only ever see roles.

## Change the accent

Override the accent family after the theme import, in your own stylesheet. Do not edit the components.

```css
:root {
  --captain-accent: #d9480f;
  --captain-accent-ink: #b23a0a;
  --captain-accent-tint: rgba(217, 72, 15, .12);
}
.dark, [data-theme="dark"] {
  --captain-accent: #ff7a3d;
  --captain-accent-ink: #ffc9ad;
  --captain-accent-tint: rgba(255, 122, 61, .22);
}
```

Then check the pairs. Does text on the accent still reach 4.5:1 in both themes? Is accent-ink readable on the ground in both themes? Run the audit on the theme file plus your override:

```sh
node scripts/token-audit.mjs --tokens captain.css overrides.css --components your-app.css
```

## Add a high-contrast theme

Add a block that redefines only existing roles. Raise text to full black on white, make borders solid, and drop translucent tints.

```css
[data-theme="high-contrast"] {
  --captain-ground: #fff; --captain-surface: #fff;
  --captain-ink: #000; --captain-ink-2: #000; --captain-ink-3: #1a1a1a;
  --captain-rim: #000; --captain-rim-strong: #000; --captain-rim-soft: #595959;
  --captain-accent: #0033cc; --captain-primary: #000; --captain-primary-ink: #fff;
}
```

No component changes, no `!important`. If a component looks wrong in the new theme, a role is missing. Add the role to `:root` and to every theme.

## What to avoid

Do not copy the hex values of uimaxxer's accent into your design as if they were fixed. They are values for one theme. The roles are what you keep.
