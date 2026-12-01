# Errors and empty states

## Errors

Three parts: cause, state, next action. Full guidance and wording are in the copywriting-for-product-ui skill. Layout rules for agent products:

- Attach the error to the thing that failed (the step, the tool call, the message), not only a global toast.
- Say what state the work is in. "No files were changed." "3 files are edited and not committed."
- One primary recovery action, as a button. Secondary actions are plain.
- Keep technical detail (code, log) collapsed under the message and copyable.
- A connection loss keeps the partial output and marks it interrupted.
- Never auto-retry silently forever. Show attempts and let the user stop.

## Empty and first-run states

- Say what the place is for in one line.
- One action, the one that gets the user to a first result.
- An example of a good first input, one click to use it.
- Do not use illustration as the whole message.
- Distinguish empty from loading from failed. A blank panel that is really a failed request is the worst version.

## Failure modes

Generic error text. Red walls of log. An empty list that looks the same as a list still loading. A first-run screen that explains features instead of starting something.
