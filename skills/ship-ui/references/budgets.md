# Budgets

Starting targets for a typical product page. Tighten them for your product. Do not loosen them without writing down why.

| Check | Target | If it misses |
|---|---|---|
| ship-check exit code | 0 | Fix in report order. |
| Console errors and failed requests | 0 | Never ship with a known one. Fix or remove the source. |
| Horizontal overflow at 390 and 320 | 0 px | The report names the widest element. Let it wrap or scroll inside its own box. |
| Lighthouse accessibility | 95 or more | Open each failing audit and fix it. See the a11y-by-default skill. |
| Lighthouse best practices | 95 or more | Usually mixed content, deprecated APIs or console errors. |
| Largest Contentful Paint | under 2.5 s on a throttled run | Size the hero image, preload the font, avoid blocking script. |
| Cumulative Layout Shift | under 0.1 | Reserve space with width and height or aspect-ratio. |
| JS on first load | under 200 KB compressed for a content page | Split routes, delete a dependency. |

Lighthouse varies by about 5 points between runs on the same page. Run it twice and trust the lower one. The performance targets are rules of thumb, not measurements of your product.
