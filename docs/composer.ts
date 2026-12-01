import type { Meta } from "@/lib/types";

const meta: Meta = {
  slug: "composer",
  title: "Composer",
  line: "The input box for agent apps. One Captain switch turns one agent into a swarm: the agents deal out of the switch into a tray, with the count and the model they run on. Sending posts the message into the send key: it folds into a strip and drops in, and the key goes down under it. Mentions, skills, files and a model picker, and Send becomes Stop while it works.",
  aka: ["prompt input", "chat input", "message box", "agent composer", "swarm"],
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
  registryDeps: ["switch"],
  props: [
    { name: "onSubmit", type: "(message: ComposerMessage) => void | Promise<void>", note: "Text, mentions, attachments, the model and the Captain settings. A rejected promise puts the message back." },
    { name: "status", type: '"ready" | "submitted" | "streaming" | "error"', default: '"ready"', note: "The same four states as useChat().status. Busy turns Send into Stop." },
    { name: "onStop", type: "() => void", note: "Stop, or Escape while it works." },
    { name: "models", type: "{ id; label; brand?; description?; usd? }[]", note: "The model picker, with real provider marks. usd is kept as data for your thread (planSwarm returns the estimate); the composer shows no money." },
    { name: "captain", type: "{ enabled; size; autonomy; budget; types; crew? }", note: "Controlled Captain settings; pair with onCaptainChange. crew is the model id the agents run on." },
    { name: "defaultCaptain", type: "CaptainSettings", default: "on, 12 agents, $2", note: "Uncontrolled starting settings." },
    { name: "triggers", type: "{ char; items; startOnly?; limit? }[]", note: "@ mentions and / skills. items is a list or a (query) => items function, sync or async." },
    { name: "value / defaultValue", type: "string", note: "Controlled or starting text. Mentions in a starting text are marked." },
    { name: "defaultAttachments", type: "Attachment[]", note: "Files already attached, such as a restored draft." },
    { name: "upload", type: "(file: File) => Promise<{ url }>", note: "Upload as files are added. Without it, files stay local." },
    { name: "queue", type: "boolean", default: "true", note: "Messages sent while it works wait and go out in order." },
    { name: "placeholder", type: "string", default: "Ask the Captain / Ask <model>", note: "While it works the field reads Add to the task." },
    { name: "noCaptain", type: "boolean", default: "false", note: "Hide the Captain switch and its swarm." },
  ],
  keys: [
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
    "The Captain is a real switch named Captain; the swarm is read once as one sentence: who leads, how many agents and on which model.",
    "The model picker and the Captain settings are a listbox and a dialog with arrow keys, Escape and focus returned to their buttons.",
    "Sends, stops, queued messages and errors are announced in a polite live region.",
    "Reduced motion fades the swarm in place instead of dealing it.",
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
