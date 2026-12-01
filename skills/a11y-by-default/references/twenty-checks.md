# The twenty checks

Each check has a test and a fix. Run them in this order.

## Machine-checkable top failures (1 to 6)

**1. Contrast.** Test with `contrast.mjs` or axe. Normal text 4.5:1, large text and UI components (borders of inputs, icons that carry meaning, focus rings) 3:1. Placeholder and disabled text are exempt from the rule but still need to be readable. Compute text on its real background, including translucent layers. Fix by darkening the text token or lightening the surface, in every theme.

**2. Images.** Informative image: alt says what it conveys in context ("Chart: runs per day, rising from 12 to 40"). Decorative: `alt=""`. Icon in a button with text: `alt=""` or `aria-hidden="true"`. Never a filename or "image". Complex charts need a text summary or a data table nearby.

**3. Labels.** Every input, select and textarea has a visible `label` with `for` matching its `id`, or wraps it. Group related controls in `fieldset` with a `legend`. Placeholder text disappears and is often low contrast, so it never replaces a label. `aria-label` is for the rare case there is no room for visible text.

**4. Links.** The link text names the destination. "Pricing details", not "click here" or "read more". Two links with the same text go to the same place. Links that open a new tab or download say so.

**5. Buttons.** Text or `aria-label` that says the action: "Close dialog", "Copy API key". Icon-only buttons need the name. Toggle buttons expose state with `aria-pressed`.

**6. Language and title.** `<html lang="en">` (the page's language). Switches of language inside the page get `lang` on the element. Every page has a unique, descriptive `title`. After a failed submit, prefix it with "Error:".

## Structure (7, 8)

**7. Headings and landmarks.** One `h1`. Levels go down by one. Headings describe the section, they are not for size. Use `header`, `nav`, `main`, `footer` and label repeated landmarks (`aria-label="Primary"`). A "Skip to content" link is the first focusable element.

**8. Native elements.** `button` for actions, `a href` for navigation, `input type` for data, `dialog`, `details`, `select`. Native elements bring focus, keys, roles and states for free. A `div onclick` gives none of them. If you must build one, you owe role, tabindex, key handlers and state attributes.

## Keyboard (9 to 12)

**9. Reach.** Tab through the page. Everything you can click, you can focus and activate with Enter or Space. Pointer-only controls (hover menus, drag handles with no alternative) need a keyboard equivalent.

**10. Focus visible.** Every focused element shows a ring, at least 2 px thick and 3:1 against adjacent colours. Use `:focus-visible`. Never `outline: none` without a replacement. WCAG 2.2 adds that a focused element must not be entirely hidden by sticky headers or banners (2.4.11), so add `scroll-padding-top` equal to the sticky header height.

**11. Order.** Tab order follows reading order. Do not reorder visually with CSS `order` or absolute positioning in a way that breaks it. Never use `tabindex` above 0. Use `tabindex="-1"` only for programmatic focus targets.

**12. Traps and escapes.** Nothing captures Tab so that you cannot leave, except a modal, which traps on purpose and gives Escape. Escape closes popovers, menus and dialogs and returns focus to the trigger.

## Widgets (13, 14, 15, 16)

**13. Dialogs.** `role="dialog"` (or `alertdialog`) with `aria-modal="true"` and a name from `aria-labelledby` pointing at the title. On open, move focus to the first control or the title. Trap Tab. On close, return focus to the opener. Make the page behind `inert`. The native `dialog.showModal()` does most of this.

**14. Key models.** Match users' expectations. See [widget-patterns.md](widget-patterns.md).

**15. Form errors.** Validate on submit and on blur after first touch. Per field: message text beside the control, `aria-invalid="true"`, `aria-describedby` pointing to the message. At the top of a failing form: a summary with links to each field, focus moved to it. Say what is wrong and how to fix it, and keep the user's input. Do not rely on red alone.

**16. Status messages.** Results the user did not directly cause by moving focus (toast, "3 results", "Saved", streamed answers) go in a live region. `role="status"` is polite, `role="alert"` is assertive and for errors. The region must exist in the DOM before the text changes. Do not announce every token of a stream, announce start and end.

## Adaptation (17 to 20)

**17. Not colour alone.** Status needs a word, shape or icon too. Links inside text need an underline or another non-colour cue. Charts use patterns or direct labels, not only hues.

**18. Target size.** WCAG 2.2 minimum is 24 by 24 CSS px (with spacing exceptions). Aim for 44 by 44 on touch. Increase the hit area with padding, not only the icon.

**19. Zoom and reflow.** Browser zoom to 200 percent and a 320 px wide viewport: content reflows to one column with no horizontal scroll (except data tables and maps). Do not set `user-scalable=no` or `maximum-scale=1`. Use relative units for text. Check text spacing overrides do not clip.

**20. Motion and media.** Honour `prefers-reduced-motion`. No autoplaying audio. Video has captions, audio has transcripts. Anything that auto-updates or times out can be paused or extended. Also test `forced-colors: active` (Windows High Contrast) so borders and focus survive: do not rely on `box-shadow` alone for focus rings, add `outline: 2px solid transparent` as a fallback that the system recolours.
