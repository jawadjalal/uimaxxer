# Streaming messages

## Checklist

- Append to the same DOM node. Do not replace the whole message on each token.
- Render markdown incrementally. Hold back an unclosed code fence, link or table until it resolves, or render the open fence as a code block that is still filling.
- Reserve space so the composer and header do not move.
- Auto-scroll only while the reader is within about 80 px of the bottom. When they scroll up, stop, and show a "Jump to latest" control.
- A polite live region announces the finished message, not every token. Announce "Responding" at the start, and the full text once at the end.
- Show a quiet state before the first token: "Reading 3 files", not a spinner alone.
- On Stop, keep the partial text and mark it "Stopped". On a drop, keep it and mark it "Interrupted" with Resume or Retry.
- Copy and select must work mid-stream.

## Failure modes

Raw backticks flash while a fence is split across tokens. The page jumps each time a long line wraps. Scroll pinned to the bottom while the reader is reading. A screen reader reading every token. Animations on each token, which fight the stream's own motion.

## Test

Run the `markdown-split` behaviour of the `happy` scenario in `scripts/stream-fixture.mjs` at 1x and 4x. Scroll up mid-stream. Resize mid-stream.
