# Forcing states

A page needs to be seen in the states users meet, not the one the demo data allows. Force each state you touched and run `ship-check.mjs` again with a different `--out`.

| State | How to force it |
|---|---|
| Empty | Seed zero rows, or handle `?empty=1` in the data layer for dev only. |
| Loading | Delay the route in Playwright by 4 seconds so the skeleton is on screen long enough to photograph. |
| Error | `page.route('**/api/**', r => r.fulfill({ status: 500 }))`. The page must say what failed and offer one action. |
| Long text | A 90 character name with no spaces, and a 400 character description. Truncation and wrapping show up here. |
| Many | 1, 2, 50 and 1000 items. One item exposes "1 results" and orphaned layouts. 1000 exposes missing virtualisation. |
| Offline | `context.setOffline(true)` after load, then act. |
| Narrow | 320 wide as well as 390. Some phones are still that narrow. |
| Slow stream | For agent UIs, run the `slow-tool` and `disconnect` scenarios in `../agent-ui-patterns/scripts/stream-fixture.mjs`. |

Keep the forcing code next to the page as a test, so the next change reruns it.
