# Errors

Anatomy of a good error, with a fix per failure type. The shape follows the guidance in the GOV.UK Design System error message and validation patterns (see CREDITS.md): say what went wrong and how to fix it.

## The three parts

1. **What happened.** The specific failure, in the user's terms.
2. **State.** What was kept or lost. This is the part most errors skip, and it is the part people care about most.
3. **Next step.** One action, ideally a button that does it.

| Failure | Weak | Better |
|---|---|---|
| Rate limit | "Error 429" | "You have sent too many requests. Try again in 40 seconds, or switch to a smaller model." |
| Access denied | "Authentication failed" | "The app cannot read acme/api. Ask an owner to install it on that repository, then retry." |
| Timeout | "Something went wrong" | "The run stopped after 20 minutes without finishing. Files it edited are kept. Resume, or discard the changes." |
| Out of credit | "Payment required" | "This run is paused because the workspace is out of credit. Add credit to continue." |
| Offline | "Network error" | "You are offline. Your message is saved here and will send when you reconnect." (only write this if the app really does queue.) |
| Unknown | "Oops! Something went wrong." | "We could not complete that and do not know why yet. Nothing was changed. Retry, or copy the details for support." |

## Validation

- Put the message next to the field it belongs to, plus a summary at the top for long forms.
- Say what is wrong and what a valid answer looks like: "Enter an email address like name@company.com", not "Invalid input".
- Do not blame: "Enter your name", not "You did not enter your name".
- Accept reasonable variants (spaces in a phone number) before you reject them.
- Keep what the user typed.
- Prefix the page title with "Error:" on a failed submit so a screen reader announces it early.

## Tone

Calm and exact. People reading an error have often just lost work. Apologise once if the fault is yours and say what you are doing about it. Never joke.
