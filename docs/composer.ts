import type { Meta } from "@/lib/types";

const meta: Meta = {
  slug: "composer",
  title: "Composer",
  line: "The input box for agent apps. One chip beside the send key sets how many agents go (1, 4, 12 or 40); sending posts your message into the key and the agents leave with it. Mentions, skills, files and a model picker, and Send becomes Stop while it works.",
  aka: ["prompt input", "chat input", "message box", "agent composer", "swarm", "crew"],
  category: "Agent",
  tier: "free",
  files: [
    "registry/captain/ui/composer.tsx",
    "registry/captain/ui/composer-core.ts",
    "registry/captain/ui/composer-types.ts",
    "registry/captain/ui/composer-marks.ts",
    "registry/captain/ui/composer-brands.ts",
    "registry/captain/ui/composer-ai-sdk.ts",
  ],
  deps: ["motion"],
  registryDeps: [],
  props: [
    { name: "onSubmit", type: "(message: ComposerMessage) => void | Promise<void>", note: "Text, mentions, attachments, the model and the crew settings. A rejected promise puts the message back." },
    { name: "status", type: '"ready" | "submitted" | "streaming" | "error"', default: '"ready"', note: "The same four states as useChat().status. Busy turns Send into Stop and shimmers the crew; error shows errorText." },
    { name: "onStop", type: "() => void", note: "Stop, or Escape while it works." },
    { name: "models", type: "{ id; label; brand?; description? }[]", note: "The model picker, with real provider marks." },
    { name: "captain / defaultCaptain", type: "{ enabled; size; autonomy; budget; types }", default: "one agent", note: "The crew the chip sets. size is the chosen count; enabled is false at one agent. Pair captain with onCaptainChange." },
    { name: "crewSizes", type: "number[]", default: "[4, 12, 40]", note: "The counts after one agent." },
    { name: "triggers", type: "{ char; items; startOnly?; limit? }[]", note: "@ mentions and / skills. items is a list or a (query) => items function, sync or async." },
    { name: "value / defaultValue", type: "string", note: "Controlled or starting text. Mentions in a starting text are marked." },
    { name: "defaultAttachments", type: "Attachment[]", note: "Files already attached, such as a restored draft." },
    { name: "upload", type: "(file: File) => Promise<{ url }>", note: "Upload as files are added. Without it, files stay local." },
    { name: "queue", type: "boolean", default: "true", note: "Messages sent while it works wait and go out in order." },
    { name: "placeholder", type: "string", default: "Brief the crew / Ask <model>", note: "While it works the field reads Add to the task." },
    { name: "noCaptain", type: "boolean", default: "false", note: "Hide the crew chip." },
    { name: "errorText", type: "string", default: "Not sent. Your message is still here.", note: "Shown under the field when status is error." },
  ],
  keys: [
    ["↑ ↓ in the agents list", "Step through 1, 4, 12, 40 (Home and End jump)"],
    ["Enter", "Send"],
    ["Shift+Enter", "New line"],
    ["@ and /", "Open mentions or skills"],
    ["↑ ↓ then Enter or Tab", "Pick a mention"],
    ["Backspace after a mention", "Remove it whole"],
    ["Escape", "Close the menu, or stop the turn"],
    ["↑ in an empty field", "Bring back the last message"],
  ],
  a11y: [
    "A labelled textarea with a listbox for mentions (aria-activedescendant), so IME, spellcheck and screen readers behave natively.",
    "The agents chip is a listbox button named Agents, such as Agents: 12 agents; arrows, Home and End move through the sizes and Escape returns focus to the chip.",
    "The model picker is a listbox with arrow keys, Escape and focus returned to its button; every control keeps a 44px touch target.",
    "Sends, stops, queued messages, crew changes and errors are announced in a polite live region.",
    "Reduced motion drops the post-and-dispatch flight.",
  ],
  usage: `import { CaptainComposer, fromChat } from "@/components/ui/composer"
import { useChat } from "@ai-sdk/react"

const chat = useChat()

<CaptainComposer
  {...fromChat(chat)}
  models={[
    { id: "opus", label: "Opus 5.5" },
    { id: "sonnet", label: "Sonnet 5.5" },
  ]}
  triggers={[
    { char: "@", items: agents },
    { char: "/", items: skills, startOnly: true },
  ]}
/>`,
  ref: { name: "affectUI Prompt Input", url: "https://www.affectui.com" },
  stage: { height: 420 },
};

export default meta;
