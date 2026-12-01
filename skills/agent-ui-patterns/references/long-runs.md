# Long-running runs

A run that takes minutes needs a different surface than a chat reply.

## Checklist

- A step list with five states: pending, running, done, failed, skipped. Current step highlighted. Stable order.
- Progress is steps done out of steps known. If the total is unknown, show elapsed time and the current step, not a percentage.
- Elapsed time ticks once a second while running.
- The current step shows its latest output line, and its full log on demand.
- Cancel is always reachable and says what it keeps: "Stop here. Finished steps stay on the branch."
- On failure: the failed step is marked, the error is attached to it, finished steps stay visible, and the options are specific. Retry this step, skip it and say what is not verified, or cancel.
- A run can be left and returned to. On return, the page shows current state from the server, not a stale view.
- Completion is stated with the outcome and a link to the result (the pull request, the diff).

## Failure modes

A spinner for twelve minutes. A fake percentage. The plan disappearing when a step fails. Retry that restarts the whole run. A "done" banner that appears before the last step finishes. A page that forgets the run on refresh.

## Tests

Run the `long-run` scenario. Reload at step 5. Fail step 9 and check each option's label against what it does. Cancel at step 3.
