# Claims ledger

A ledger turns "does this copy lie?" into something a person can check in two minutes. Keep it next to the copy.

| key | string | claim it makes | source | status |
|---|---|---|---|---|
| hero.title | Fix failing tests, open the pull request | The product opens PRs | Brief, line 2 | ok |
| hero.sub | Free while in public beta | Free now, beta | Brief, line 4 | ok |
| faq.privacy | Your code is sent only to the model provider you configure | Data flow | none | CONFIRM with the maintainer |
| onboarding.3 | The agent asks before running any command | Approval gate | none | removed |

Statuses are ok, CONFIRM (a person resolves it before launch) and removed. A ledger with no CONFIRM rows on a page of any size is suspicious.

## Claims people invent without noticing

- Product behaviour: autosave, undo, approval gates, notifications, retries, resumption.
- Security and privacy: encryption, retention, training on data, where data goes.
- Numbers: speed, accuracy, users, uptime, savings, time to set up.
- Social proof: customers, logos, ratings, testimonials.
- Names: the product name inside error messages, integrations, plan names, model names.
- Compatibility: "works with any repo", "all languages".

For each of these, ask for a source or leave it out.
