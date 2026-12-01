# uimaxxer

free react components for agent apps. the thread, the run, the approvals. each one follows your finger, answers your keyboard, and installs with one line from your agent.

![uimaxxer: hold to delete, a model race and the captain swarm switch](media/hero.gif)

**every component, live inside a working agent app:** https://uimaxxer.com

## install

let your agent do it (Claude Code, Cursor, Codex):

```sh
claude mcp add --transport http uimaxxer https://uimaxxer.com/api/mcp
```

or one at a time with the shadcn CLI:

```sh
npx shadcn@latest add https://uimaxxer.com/r/composer.json
```

## free components (MIT)

| Component | What it does |
|---|---|
| [Agent status](https://uimaxxer.com/components/agent-status) | One glyph for what an agent is doing. |
| [Captain sidebar](https://uimaxxer.com/components/captain-sidebar) | A sidebar for one Captain that runs swarms. |
| [Composer](https://uimaxxer.com/components/composer) | The input box for agent apps. |
| [Loaders](https://uimaxxer.com/components/loaders) | Thirty-five loading states on one shared clock, so a page full of them never drifts. |
| [Material button](https://uimaxxer.com/components/material-button) | One button, four materials, each with its own press: aqua squashes, a keycap travels, rubber squeezes, ink sinks. |
| [Model picker](https://uimaxxer.com/components/model-picker) | Every model streams the same answer at once, at its own real speed. |
| [Thinking](https://uimaxxer.com/components/thinking) | The agent's reasoning condenses into its label. |
| [Transcript](https://uimaxxer.com/components/transcript) | A chat thread where the agent's work is drawn. |
| [Hold to confirm](https://uimaxxer.com/components/hold-to-confirm) | Press and hold to confirm something you cannot undo. |
| [Slider](https://uimaxxer.com/components/slider) | Grab anywhere on the track and it follows your finger 1:1. |
| [Switch](https://uimaxxer.com/components/switch) | Tap it, or grab the thumb and drag. |
| [Tabs](https://uimaxxer.com/components/tabs) | An ink block slides under the labels and swaps their colour exactly at its edge, stretching the way it travels. |
| [Toast](https://uimaxxer.com/components/toast) | A promise toast turns from loading into done in place. |
| [Scrub number](https://uimaxxer.com/components/scrub-number) | A number field you scrub by dragging its label. |

## pro

18 more live at [uimaxxer.com/pricing](https://uimaxxer.com/pricing): Pull to run, Approval, Artifact, Diff review, Hero live, Run timeline, Streaming text, Tool call, File drop, Line chart, Reorder list, Command palette, Sheet, Card stack, Image compare, Pricing, Tilt card, Number flow. $99 once, every update included. Pro installs through the same MCP and CLI with a license key, so you never need access to a repo.

## what's here

| Path | What |
|---|---|
| `registry/captain/ui/` | the free components, the shared core and the icons |
| `registry/captain/theme/captain.css` | the tokens and the `well`, `raised`, `lifted` and `pressable` materials (Tailwind v4) |
| `demos/` | the live demo for each component, as it runs on the site (the transcript demo plugs in three Pro renderers, so it needs Pro to run as is) |
| `docs/` | each component's props, keyboard map and notes |

The components are made to be installed with the CLI or the MCP, which also bring the theme. This repo is a read-only snapshot of them.

## how they're built

- React, Tailwind v4 and Motion.
- Gestures track 1:1 and settle on a spring seeded by your release velocity. Motion is tuned by hand and respects reduced motion.
- Every component has a keyboard path and correct roles, checked with axe (WCAG 2.1 AA).

## license

MIT ([LICENSE](LICENSE)). Pro components are not in this repo and are licensed separately.
