# A critique that passes the linter

Page: pricing page, desktop 1440 and mobile 390 screenshots. No source given.

**Verdict: Hold.** The recommended plan's button is unreadable (Sev 4), and the page scrolls sideways on phones (Sev 3).

| # | Sev | Where | Evidence | Fix |
|---|---|---|---|---|
| 1 | 4 | "Get Pro" button, middle card | White text on pale yellow, about 1.3:1. Reads as disabled. | Dark text (#2b2622 on #f5e6a8 is about 11:1) or a dark fill with white text. |
| 2 | 3 | Page at 390 | Page is about 1056px wide in the capture, so cards are cut off and the footer stops at 390. | Let the grid collapse to one column below 700px and drop the 320px column minimum. |
| 3 | 3 | All three price lines | Price is 14px regular, the same as the bullets under it. | Price 32px semibold. Keep bullets at 14px. |
| 4 | 2 | Pro card | Shows "$49 per month" and "$588 billed monthly". 12 x $49 is $588, so one line is wrong. | Show "$49/month" and, if annual, "billed yearly at $588". |
| 5 | 2 | Footer links | 11px, light grey on white, about 1.7:1. | 13px at 4.5:1 or darker. |
| 6 | 1 | Middle card | Sits 28px lower than its neighbours and has a larger radius. | Align the tops. Mark the recommended plan with a badge or border instead. |

**Taste.** (1) The serif display face suits the tone, keep it unless the brand says otherwise. (2) The warm off-white ground is a choice, it is not a problem. (3) Small uppercase plan labels are a style call.

**Not assessed.** Hover and focus states, the Sign in flow, any state past the first screen.
