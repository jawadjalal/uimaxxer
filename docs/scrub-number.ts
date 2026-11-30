import type { Meta } from "@/lib/types";

const meta: Meta = {
  slug: "scrub-number",
  title: "Scrub number",
  line: "A number field you scrub by dragging its label: Shift for ten times faster, Alt for a tenth. Click the number to type, and the digits roll as it changes.",
  category: "Text & numbers",
  tier: "free",
  files: ["registry/captain/ui/scrub-number.tsx"],
  deps: ["motion"],
  props: [
    { name: "value", type: "number", note: "Controlled value." },
    { name: "defaultValue", type: "number", default: "0", note: "Initial value when uncontrolled." },
    { name: "onValueChange", type: "(value: number) => void", note: "Called while scrubbing, on arrow keys and when typing is committed." },
    { name: "label", type: "ReactNode", note: "The field's name and its drag handle." },
    { name: "min / max", type: "number", default: "-∞ / ∞", note: "Past a limit the number leans like rubber and springs back." },
    { name: "step", type: "number", default: "1", note: "One step per pixelsPerStep of drag, and per arrow key." },
    { name: "pixelsPerStep", type: "number", default: "2", note: "How far to drag for one step." },
    { name: "prefix / unit", type: "string", note: "Shown before and after the number, e.g. $ and s." },
    { name: "format", type: "(value: number) => string", note: "Formats the number. Defaults to grouped digits at the step's precision." },
    { name: "size", type: '"md" | "lg"', default: '"md"', note: "lg sets the label as a raised handle over a large number and a ruler, for a feature moment." },
    { name: "disabled", type: "boolean", note: "Dims and ignores input." },
  ],
  keys: [
    ["↑ ↓", "One step"],
    ["Shift + ↑ ↓", "Ten steps"],
    ["Alt + ↑ ↓", "A tenth of a step"],
    ["Enter", "Commit what you typed"],
    ["Escape", "Discard what you typed"],
  ],
  a11y: [
    "The field is a real text input with role=spinbutton, aria-valuenow and its limits.",
    "The label names the input, so scrubbing is optional: arrows and typing do the same.",
    "The rolling digits are decorative and hidden from screen readers.",
  ],
  usage: `import { ScrubNumber } from "@/components/ui/scrub-number"

<ScrubNumber label="Timeout" defaultValue={90} min={5} max={600} step={5} unit="s" />`,
  ref: { name: "Figma number inputs", url: "https://help.figma.com/hc/en-us/articles/360039956914" },
  stage: { height: 400 },
};

export default meta;
