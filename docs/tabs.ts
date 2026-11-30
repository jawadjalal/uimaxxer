import type { Meta } from "@/lib/types";

const meta: Meta = {
  slug: "tabs",
  title: "Tabs",
  line: "An ink block slides under the labels and swaps their colour exactly at its edge, stretching the way it travels. Grab the block and drag it, and the labels turn under your finger.",
  category: "Navigation",
  tier: "free",
  files: ["registry/captain/ui/tabs.tsx"],
  deps: ["motion"],
  props: [
    { name: "items", type: "{ value: string; label: ReactNode; content: ReactNode; disabled?: boolean }[]", note: "The tabs and their panels." },
    { name: "value", type: "string", note: "Controlled value." },
    { name: "defaultValue", type: "string", default: "items[0].value", note: "Initial tab when uncontrolled." },
    { name: "onValueChange", type: "(value: string) => void", note: "Called on click or arrow key." },
    { name: "aria-label", type: "string", note: "Names the tab list." },
    { name: "size", type: '"md" | "lg"', default: '"md"', note: "lg sets 48px tabs that share the width, in a recessed tray." },
    { name: "panelClassName", type: "string", note: "Classes for the panel area." },
  ],
  keys: [
    ["← →", "Previous / next tab"],
    ["Home / End", "First / last tab"],
    ["Tab", "Into the panel"],
  ],
  a11y: [
    "role=tablist, tab and tabpanel, with aria-selected, aria-controls and aria-labelledby.",
    "Roving tabindex with automatic activation, as the WAI-ARIA tabs pattern describes.",
    "The ink copy of the labels is aria-hidden, so each label is read once.",
  ],
  usage: `import { Tabs } from "@/components/ui/tabs"

<Tabs
  aria-label="Pull request"
  items={[
    { value: "overview", label: "Overview", content: <Overview /> },
    { value: "changes", label: "Changes", content: <Changes /> },
  ]}
/>`,
  ref: { name: "Emil Kowalski, clip-path tabs", url: "https://emilkowal.ski/ui/the-magic-of-clip-path" },
  stage: { height: 440 },
};

export default meta;
