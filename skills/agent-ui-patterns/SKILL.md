---
name: agent-ui-patterns
description: "Build or review AI agent interfaces: composer, streaming messages, tool calls, approvals, diffs, long runs, errors, empty states, reconnection, plus a fake agent stream for testing. Use for chat or agent UIs, run or task views, approval flows, streaming responses, tool-call or timeline components, or uimaxxer components."
license: MIT
metadata:
  author: uimaxxer
  version: "1.1.0"
---

# Agent UI patterns

## Rules
1. **Show only what is true.** Partial answers look partial. Progress is steps done of steps known, never an invented percentage. Never say "done" while work runs. Never display a name, count or consequence the data does not contain.
2. **Always stoppable.** Stop is visible the whole time something runs. After it, state what was kept and what was not.
3. **Friction follows risk.** Reads: no prompt. Reversible edits: preview and one click. Irreversible or shared-state actions: a deliberate act. Safe choice is the default and easiest to reach.
4. **Every failure names the cause, the state, and one next action.**
5. **Survive the stream.** Test against the fake stream, not a finished answer. No animation on every token.

## Surfaces

| Surface | Must have | uimaxxer |
|---|---|---|
| Composer | Grows to a cap, Enter sends, Shift+Enter breaks, becomes Stop while running, keeps draft on error | composer |
| Streaming message | Appends without reflow, incremental markdown, bottom-anchored until reader scrolls up, polite live region | streaming-text |
| Tool call | Name, arguments, live state, duration, result or error, detail collapsed | tool-call |
| Approval | Exact command, plain-language effect, blast radius from real data, safe default, Deny as reachable as Approve | approval, hold-to-confirm |
| Diff and artifacts | Per-file summary, hunk-level accept, full-file view | diff-review, artifact |
| Long run | Step states, elapsed time, current step detail, cancel, resume from failure | run-timeline, agent-status |
| Empty and first run | Purpose, one action, an example | transcript |

References: [composer](references/composer.md), [streaming](references/streaming.md), [tool-calls](references/tool-calls.md), [approvals](references/approvals.md), [long-runs](references/long-runs.md), [errors-and-empty](references/errors-and-empty.md).

## Procedure
1. Write the events the UI consumes (message delta, tool start, tool args delta, tool result or error, approval request, step change, connection lost, run end) before markup. [scripts/stream-fixture.mjs](scripts/stream-fixture.mjs) defines a set.
2. List every state per surface (idle, streaming, stopping, stopped, failed, resumed) and what the user can do in each. Delete impossible states.
3. Build against the fixture, which runs in browser or Node. Scenarios: `happy`, `tool-fail`, `slow-tool` (13 s), `disconnect` (mid-sentence), `approval-risky`, `long-run` (fails at step 9).
   ```js
   import { play } from "./scripts/stream-fixture.mjs";
   const stop = play("tool-fail", (e) => reduce(state, e), { speed: 2 });
   ```
4. Walk the matrix below by running it.
5. Verify with the ship-ui skill (screenshots at 1440 and 390, keyboard pass). Also: Stop operable while streaming, approvals operable without a mouse, focus not stolen by incoming tokens.

| Scenario | Must be true |
|---|---|
| Token splits a code fence | No raw backticks, no flash |
| Reader scrolls up mid-stream | View stays put, "jump to latest" appears |
| Stop mid-sentence | Partial text stays, marked stopped, composer returns |
| Tool takes 13 s | Elapsed time moves, latest output line visible |
| Tool errors | Status, cause, workspace state, one retry |
| Connection drops mid-sentence | Partial kept and marked, Resume or Retry |
| Destructive approval | Safe choice has default focus, confirmation deliberate |
| Step 9 of 14 fails | Steps 1 to 8 stay, error attached to step 9, retry, skip or cancel each say what they do |
| 390 wide | No horizontal scroll, Stop and Approve reachable |

## Run view
- Every step and tool call shows its duration (`2.4s`, `1m 12s`); header elapsed keeps moving; a summary strip fixed at top shows status, step X of N, the one action that matters now. Rows are one line; a disclosure button opens arguments, output tail, exit code in mono.
- Current step strongest, finished steps recede, only a failed step is red, risky approvals heavier than routine.
- A failure keeps the plan: finished steps stay, say what is saved, offer Retry step, Skip and Cancel, and Resume from step N after a reload.
- Real content: commands, paths, test names and errors a developer recognises, counts that agree with the rows. State once that the run is simulated.
- Steps left and detail right at 1440, stacked at 390; logs and code scroll inside their own box; visible focus on every control.
