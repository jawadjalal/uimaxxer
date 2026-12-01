# Widget patterns

Minimal markup and keys. Follow the WAI-ARIA Authoring Practices patterns for anything more complex.

## Dialog (native)

```html
<button id="open">Rename workspace</button>
<dialog id="dlg" aria-labelledby="dlg-title">
  <h2 id="dlg-title">Rename workspace</h2>
  <form method="dialog"> ... <button value="cancel">Cancel</button> <button value="ok">Save</button> </form>
</dialog>
<script>
  open.onclick = () => dlg.showModal();      // traps focus, inerts the page, closes on Escape
  dlg.onclose = () => open.focus();          // return focus
</script>
```

If you cannot use `dialog`: `role="dialog" aria-modal="true" aria-labelledby`, move focus in, trap Tab, close on Escape, return focus, set `inert` on the rest of the page.

## Tabs

```html
<div role="tablist" aria-label="Settings">
  <button role="tab" id="t1" aria-selected="true"  aria-controls="p1" tabindex="0">General</button>
  <button role="tab" id="t2" aria-selected="false" aria-controls="p2" tabindex="-1">Billing</button>
</div>
<div role="tabpanel" id="p1" aria-labelledby="t1" tabindex="0">...</div>
<div role="tabpanel" id="p2" aria-labelledby="t2" hidden>...</div>
```

Keys: Left and Right move focus and select, Home and End jump to the ends, Tab leaves the list into the panel. Only the selected tab has `tabindex="0"` (roving).

## Menu button

`aria-haspopup="menu"` and `aria-expanded` on the button. Items `role="menuitem"`. Keys: Enter, Space or Down opens and focuses the first item. Up and Down move, Home and End jump, Escape closes and returns focus, Tab closes. Use `role="menu"` only for application menus. A site navigation list is just a list of links, or a disclosure.

## Select

Prefer the native `select`. A custom one is a combobox. `role="combobox"`, `aria-expanded`, `aria-controls` to a `role="listbox"`, options `role="option"` with `aria-selected`, and `aria-activedescendant` on the combobox. Keys: Down or Enter opens, Up and Down move, Enter selects and closes, Escape closes, type-ahead jumps.

## Disclosure and accordion

`<button aria-expanded="false" aria-controls="panel">Details</button>` and a region. Enter or Space toggles. Do not hide content with `display:none` and animate it away from a screen reader's view mid-transition.

## Form with errors

```html
<label for="name">Workspace name</label>
<input id="name" aria-invalid="true" aria-describedby="name-hint name-err" required>
<p id="name-hint">Letters, numbers and dashes.</p>
<p id="name-err">Enter a name. It cannot be empty.</p>
<div role="alert" id="summary"></div>   <!-- present in the DOM before it is filled -->
```

## Live region

`<div role="status" aria-live="polite" aria-atomic="true"></div>` exists on load. Set its text when something changes. Clear it later so a repeat announces again.
