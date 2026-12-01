# Recipes

Copy, change the tokens, keep the structure. All use transform and opacity only, and each carries its reduced-motion version.

```css
:root { --dur-fast: 120ms; --dur-base: 180ms; --dur-slow: 260ms; --ease-out: cubic-bezier(0.23, 1, 0.32, 1); --ease-in: cubic-bezier(0.4, 0, 1, 1); }
```

## Dialog

Scrim fades. Panel scales from 0.96 and fades, origin at the trigger when known. Exit is shorter.

```css
.scrim { opacity: 0; transition: opacity var(--dur-base) var(--ease-out); }
.scrim.open { opacity: 1; }
.dialog { transform: scale(.96); opacity: 0; transition: transform var(--dur-slow) var(--ease-out), opacity var(--dur-base) var(--ease-out); }
.open .dialog { transform: none; opacity: 1; }
.scrim:not(.open) { visibility: hidden; transition: opacity 120ms var(--ease-in), visibility 0s 120ms; }
@media (prefers-reduced-motion: reduce) { .dialog { transform: none; transition: opacity 80ms linear; } }
```

Keep the element in the DOM and toggle a class, so a reversal mid-way is smooth. The visibility delay lets the exit play.

## Popover or menu

Grows from its trigger. Origin is the edge nearest the trigger.

```css
.menu { transform-origin: top left; transform: scale(.97) translateY(-4px); opacity: 0; transition: transform var(--dur-fast) var(--ease-out), opacity var(--dur-fast) var(--ease-out); pointer-events: none; }
.menu.open { transform: none; opacity: 1; pointer-events: auto; }
```

## Toast

Enters from the edge it leaves to. Auto-dismiss pauses on hover and focus. Announce with `role="status"`.

```css
.toast { transform: translateY(8px); opacity: 0; transition: transform var(--dur-base) var(--ease-out), opacity var(--dur-base) var(--ease-out); }
.toast.show { transform: none; opacity: 1; }
@media (prefers-reduced-motion: reduce) { .toast { transform: none; } }
```

## Accordion

For one small panel the grid-rows technique is fine.

```css
.panel { display: grid; grid-template-rows: 0fr; transition: grid-template-rows var(--dur-base) var(--ease-out); }
.panel.open { grid-template-rows: 1fr; }
.panel > div { overflow: hidden; }
@media (prefers-reduced-motion: reduce) { .panel { transition: none; } }
```

## List insert and remove

New item at the top: fade in over 160 ms and let the rest move by a FLIP transform (measure, apply an inverse translate, release). Removed item: fade and collapse over 120 ms. Never animate an item the user is about to click. If items arrive faster than one per second, skip the animation and highlight briefly instead.

## Toggle and checkbox

Thumb translates with `transform` over 140 ms. Track colour changes over the same time. State must read without motion (check mark, position).

## Press feedback

```css
button { transition: transform 160ms var(--ease-out), background-color 120ms var(--ease-out); }
button:active { transform: scale(.97); }
```

## Loading to content

Skeleton at the real layout. Content fades in over 160 ms. Do not slide it. Stop the skeleton pulse when an error is shown.

## Entrance on load

One considered entrance for the hero or the first panel only. Total under 400 ms. Never repeat when the user returns to the page in the same session. Wrap in `@media (prefers-reduced-motion: no-preference)`.
