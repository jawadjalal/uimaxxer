# Credits and sources

Everything in this folder is written by uimaxxer and licensed MIT (see LICENSE). No text was copied from another skill, rules file or product. The sources below shaped the procedures. Each was read in full or in part as stated. Where only a summary or excerpt was read, that is said.

## Format and tooling

- **Agent Skills specification**, agentskills.io/specification. Read in full. Gave the frontmatter limits (name 1 to 64 lowercase characters equal to the folder name, description up to 1024 characters), the `references/` and `scripts/` layout, and the guidance to keep SKILL.md body short. Licence not stated on the page, so nothing was copied.
- **Skill authoring best practices**, platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices. Read, truncated partway. Gave the third-person description rule and "only add context the model does not already have". Not copied.
- **anthropics/skills** (skill-creator and frontend-design SKILL.md, Apache-2.0). Read. Ideas used: a pushy description listing the phrases people type, testing each skill with and without it, two-pass plan then build. No text copied, so no NOTICE is carried.
- **vercel-labs/skills CLI** (MIT), github.com/vercel-labs/skills. README, docs/commands.md and the published package's well-known discovery code were read. The install story depends on its `npx skills add` command and its `.well-known/skills/index.json` discovery. No code was copied.
- **vercel-labs/agent-skills** (MIT) web-design-guidelines and react-best-practices SKILL.md. Read as models of terse, prioritised rule lists. Nothing copied.
- **AGENTS.md convention**, agents.md (MIT). Read.
- **Cursor rules** (.cursor/rules .mdc frontmatter). Read only as a search excerpt, because the docs page did not load. Not relied on.
- **4hands.dev**. Public pages read for structure only. Its skills page shows no inventory or install line without signing in. No text taken. The claim that its skills cannot be audited before purchase is an observation of the public pages on 1 December 2026.
- **design-taste-frontend** (a local skill with no licence file). Read for structure, study only, nothing copied. The ideas of a scripted banned-pattern linter, a real-browser inspector and a with/without eval were rebuilt independently.

## Methods borrowed from other fields

- **Usability testing.** Nielsen Norman Group: how to rate the severity of usability problems (frequency, impact, persistence, 0 to 4 scale, single raters unreliable, mean of three satisfactory), thinking-aloud testing, and usability testing 101 (five participants). nngroup.com articles, read. The think-aloud article was readable only in part. Used in design-critique and ship-ui.
- **Editorial typesetting.** Matthew Butterick, Practical Typography (point size, line spacing 120 to 145 percent, line length 45 to 90 characters), read. Tim Brown, More Meaningful Typography, A List Apart 327 (modular scale), read in part. Used in design-tokens (and in ui-taste, which was cut).
- **Aviation checklists.** Degani and Wiener, Human Factors of Flight-Deck Checklists, NASA CR-177549 (1990), front matter and table of contents read, procedure details read from secondary summaries (Flight Safety Australia, a quality-engineering summary, a Gawande and Boorman summary). Used in ship-ui. Not read in full.
- **Flightcrew alerting tiers.** FAA Advisory Circular 25.1322-1 and 14 CFR 25.1322, read as search excerpts only (warning, caution and advisory alerts are distinct and use red, amber and a non-red/green colour). Used in agent-ui-patterns for the approval tiers.
- **Film editing.** Walter Murch's Rule of Six from In the Blink of an Eye, read as a reprint on the UC Berkeley iSchool course blog (emotion 51, story 23, rhythm 10, eye-trace 7, two-dimensional plane 5, three-dimensional space 4). Used in motion-craft.
- **Animation principles.** Disney's twelve principles, read as a list on animationworld. Used lightly in motion-craft (slow in and slow out).
- **Motion tokens.** Material Design 3 motion easing and duration tokens (short 50 to 200 ms, medium 250 to 400 ms), m3.material.io. Read. Used in motion-craft.
- **Government content design.** GOV.UK Design System, Error message component and Validation pattern, read. Used for error anatomy in copywriting-for-product-ui and agent-ui-patterns.

## Statistics and standards quoted

- **WebAIM Million 2026** report (webaim.org/projects/million): low contrast text 83.9 percent of home pages, missing alt text 53.1, missing form labels 51, empty links 46.3, empty buttons 30.6, missing document language 13.5, and 96 percent of detected errors in these six categories. Fetched and checked on 1 December 2026.
- **WCAG 2.2** Understanding documents for 1.4.3 (contrast minimum 4.5:1, large text 3:1), 2.5.8 (target size minimum 24 by 24 CSS px) and 2.4.11 (focus not obscured). Read.

## Tools used by the scripts

- Playwright (Apache-2.0) for the browser scripts, installed by the user.
- axe-core (MPL-2.0) for accessibility rules, installed by the user. Not bundled.

## What is not claimed

No statistic, benchmark, testimonial or customer in these skills is invented. Performance budgets in ship-ui are labelled rules of thumb. The results of our own tests are in eval/results and are reported with their losses.
