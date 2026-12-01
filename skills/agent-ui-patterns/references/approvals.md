# Approvals and risk

An approval is the one moment a person can stop an agent from doing something they will regret. Design it so people read it, and design the routine ones so they do not train people to stop reading.

## Tier by consequence

Aviation separates flight-deck alerts into three tiers. A warning needs immediate awareness and immediate action, a caution needs immediate awareness with action to follow, and an advisory is for awareness only. Regulators require the tiers to be visually and behaviourally distinct (FAA AC 25.1322-1, see CREDITS.md). The same split fits agent actions.

| Tier | Examples | Treatment |
|---|---|---|
| Advisory | Read a file, list a directory, search | No prompt. Log it in the thread. |
| Caution | Edit local files, install a dependency, delete a build folder | Preview of the change, one click to approve, one to deny. |
| Warning | Force push, delete a branch or database, send an email, spend money, anything that changes shared state or cannot be undone | A deliberate act (hold to confirm, or type the target name), deny focused by default, the consequence stated in numbers. |

Use two levels of visual weight, not three shades of the same card. If every prompt looks like a warning, people click through all of them. Alert fatigue is the failure that makes the rest irrelevant.

## What a good prompt contains

1. **The exact command**, monospace, copyable, with nothing paraphrased.
2. **What it will do, in plain words.** "Overwrites origin/main."
3. **The blast radius from real data.** Commits that will be lost, files that will be deleted, rows affected, people notified. Compute it, or say "not known". Never invent names or numbers.
4. **Whether it can be undone**, and how.
5. **Three actions**: deny, change, approve. Deny and change are as easy to reach as approve. For a warning tier, approve is the secondary style and deny is focused.
6. **What happens next**: "Approve runs it now. Deny tells the agent no and it will propose something else."

## Failure modes

The same black Approve button for a read and for a force push. Consequences that are generic ("this may be risky"), invented, or hidden behind a link. Approve focused by default. A timeout that auto-approves. Approving a summary the agent wrote, while the actual command differs from it. No way to edit the command.

## Tests

Tab through the prompt: the first focus lands on the safe choice for the warning tier. Read it aloud: could someone approve it without knowing what it does? Compare the displayed command with the one that will run, character by character.

## uimaxxer

The approval and hold-to-confirm components implement the warning tier's deliberate act. Use them for the top tier and plain buttons for the rest.
