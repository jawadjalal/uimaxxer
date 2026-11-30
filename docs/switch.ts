import type { Meta } from "@/lib/types";

const meta: Meta = {
  slug: "switch",
  title: "Switch",
  line: "Tap it, or grab the thumb and drag. It follows your finger, stretches as you press, and a flick decides.",
  aka: ["toggle", "checkbox", "on off"],
  category: "Buttons & inputs",
  tier: "free",
  files: ["registry/captain/ui/switch.tsx"],
  deps: ["motion"],
  props: [
    { name: "checked", type: "boolean", note: "Controlled state." },
    { name: "defaultChecked", type: "boolean", default: "false", note: "Initial state when uncontrolled." },
    { name: "onCheckedChange", type: "(checked: boolean) => void", note: "Called on tap, drag release or keyboard." },
    { name: "label", type: "ReactNode", note: "Visible label; clicking it toggles too." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', note: "36×22, 46×28 or 60×36. The hit area is always at least 44px." },
    { name: "disabled", type: "boolean", note: "Dims and ignores input." },
  ],
  keys: [["Space", "Toggle"], ["Enter", "Toggle"]],
  a11y: ["role=switch with aria-checked.", "The label is wired with aria-labelledby.", "Dragging is optional: tap and keyboard do the same thing."],
  usage: `import { Switch } from "@/components/ui/switch"

<Switch label="Ask before merging" onCheckedChange={setAsk} />`,
  ref: { name: "Base UI Switch", url: "https://base-ui.com/react/components/switch" },
  stage: { height: 400 },
};

export default meta;
