# Tool calls

A tool call is a receipt for something the agent did. People read it to decide whether to trust the answer.

## Show

1. **Name in plain words.** "Run tests", with the raw `run_tests` as detail.
2. **Arguments, short.** The path or command, not a JSON dump. Full arguments collapse under a toggle.
3. **State.** Queued, running, done, failed, cancelled. Distinguish by word and shape, not colour alone.
4. **Time.** Elapsed while running, duration when done.
5. **Result.** One line ("142 passed") with the detail collapsed. For a failure, the cause first, the log under it.
6. **Streamed arguments.** If arguments arrive in pieces, render what is known and mark the rest as pending.

## Rules

- A call that produced no output says so ("No matches"), it does not show an empty box.
- Many calls in a row collapse into a group with a count and the latest line ("Read 6 files").
- Failure is never shown as success. A tool that "completed" but returned an error code is failed.
- Keep long output scrollable inside the receipt with a fixed height. It must not push the thread around.
- Each call has a stable id so it keeps its place when the list re-renders.

## Failure modes

Spinner with no name. A wall of JSON. Success with no result. Calls reordered when state changes. A failed tool and a successful one drawn alike.
