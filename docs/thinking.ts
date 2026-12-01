import type { Meta } from "@/lib/types";

const meta: Meta = {
  slug: "thinking",
  title: "Thinking",
  line: "The agent's reasoning condenses into its label. While it thinks the lines stream under a rippling “Thinking”; when it ends they fold up, bottom line first, into “Thought for 12s”, where they sit as a folded note, a stack of paper edges as thick as the reasoning, and pour back out on click.",
  aka: ["reasoning", "chain of thought", "collapsible"],
  category: "Agent",
  tier: "free",
  files: ["registry/captain/ui/thinking.tsx"],
  deps: ["motion"],
  props: [
    { name: "active", type: "boolean", note: "True while the model is still reasoning." },
    { name: "children", type: "string", note: "The reasoning so far. It can grow while active." },
    { name: "startedAt", type: "number", note: "Epoch ms when reasoning started, for the timer." },
    { name: "seconds", type: "number", note: "How long it took, if you already know." },
    { name: "openWhileActive", type: "boolean", default: "false", note: "Show the reasoning as it streams, then fold it into the label when thinking ends." },
    { name: "defaultOpen", type: "boolean", default: "false", note: "Start open." },
  ],
  keys: [["Enter / Space", "Open or close the reasoning"]],
  a11y: ["A disclosure button with aria-expanded.", "The label is read once, not letter by letter.", "Streaming text is a polite live region while open.", "Under reduced motion the ripple stops and the fold is a plain fade."],
  usage: `import { Thinking } from "@/components/ui/thinking"

<Thinking active={part.state === "streaming"}>{part.text}</Thinking>`,
  ref: { name: "affectUI Thinking Loader", url: "https://www.affectui.com/components/thinking-loader" },
  stage: { height: 340 },
};

export default meta;
