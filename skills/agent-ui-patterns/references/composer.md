# Composer

The input is where the user hands over control, so it must never lose what they typed.

## Checklist

- Enter sends, Shift+Enter inserts a newline, and the hint is visible. IME composition (Enter while composing) must not send.
- Grows with content to a cap (about 8 lines), then scrolls inside itself.
- While a run is active, the send button becomes Stop. Typing is still allowed and queued, or the field says it is blocked and why.
- A failed send keeps the draft and shows the error beside the composer, not in a toast that disappears.
- Disabled states say why: "Connect a repository to start", not a grey button.
- Attachments show name, size and a remove control. Rejected files say which rule they broke.
- Model or mode selection is visible next to the field, because it changes cost and behaviour.
- Slash commands and mentions open a keyboard-navigable list. Escape closes it.
- Focus returns to the field after sending and after Stop.
- Double submit is prevented by state, not by a timeout.

## Failure modes

Draft lost on error. Send enabled while an upload runs. Stop hidden behind a menu. Cmd+Enter required with no hint. A field that grows without a cap and pushes the thread off screen.

## Tests

Send, then press Stop immediately. Send a message that fails. Paste 4000 characters. Press Enter during IME composition. Tab from the field and back.
