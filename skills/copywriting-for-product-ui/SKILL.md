---
name: copywriting-for-product-ui
description: "Writes and fixes product UI copy (buttons, errors, empty states, toasts, onboarding, landing text) with no invented statistics, features or promises. Use for any user-facing string, microcopy, UX writing, or copy that sounds like marketing or a chatbot."
license: MIT
metadata:
  author: uimaxxer
  version: "1.1.0"
---

## Ledger rule

Every claim must trace to the brief, the code, or something the UI guarantees. List the facts first, then mark every string that asserts behaviour.

- Brief says "free, beta": "fast" is not usable.
- A promise ("Your changes are saved", "We'll email you") needs a source. Otherwise drop the claim from the copy. Open questions live only in the ledger, never inline in the copy.
- Never invent a product name, competitor, customer, number, date, limit or price. Use a neutral noun ("the agent").
- Output a ledger table with the copy: `string key | claim | source`. No source is a defect. `node scripts/copy-lint.mjs <file>` flags invented-proof shapes (counts, "trusted by", percentages, testimonials).

## Per string type

- **Buttons.** Verb plus object: "Delete run", "Approve command". Never bare Submit, OK, Yes, No, Continue, Done. Destructive buttons name what is destroyed; cancel says what is kept ("Keep run").
- **Errors.** What happened, what state things are in, what to do now: "Could not push to main. Your commit is saved locally. Pull the latest changes, then push again." Unknown cause: say what you know, not "Something went wrong". No blame, no "Oops", no bare codes. Validation errors sit by the field ([references/errors.md](references/errors.md)).
- **Empty states.** What the place is for plus one action: "No runs yet. Start a run to see its progress and changes here."
- **Toasts.** The result, not the process: "Run stopped." One sentence, no "successfully". Offer Undo if reversible.
- **Onboarding.** One idea per screen: what they can do, then the one step now.
- **Marketing.** First line says what it does and for whom. Be specific inside the facts you have: name the concrete action and result the brief gives ("fixes failing tests, opens a PR"), not abstract benefits. Cut any line that restates another. State what it will not do. No superlatives or three-adjective strings.

## Voice

Sentence case, plain words, active voice naming the actor. No exclamation marks, no "please" unless it costs the user effort. Straight quotes, no em dashes, under 28 words a sentence. No negative parallelisms, forced triples or filler openers.

## Procedure

List facts and limits, draft errors and empty states first, run the lint (fix every FAIL, defend or fix every WARN), then build the ledger and resolve or mark every unsourced claim.

## Failure modes

- Fluent invention about a feature nobody said exists.
- "Friendly" filler: "Oops", "Sorry about that", "Great news!".
- One error message for every failure.
- Copy silent about the limit, cost or risk.
