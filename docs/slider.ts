import type { Meta } from "@/lib/types";

const meta: Meta = {
  slug: "slider",
  title: "Slider",
  line: "Grab anywhere on the track and it follows your finger 1:1. Pull past an end and the track squashes like rubber; let go and it springs to the nearest step.",
  category: "Buttons & inputs",
  tier: "free",
  files: ["registry/captain/ui/slider.tsx"],
  deps: ["motion"],
  props: [
    { name: "value", type: "number[]", note: "Controlled. One value, or two for a range." },
    { name: "defaultValue", type: "number[]", default: "[min]", note: "Initial value when uncontrolled." },
    { name: "onValueChange", type: "(value: number[]) => void", note: "Called each time the value steps." },
    { name: "onValueCommit", type: "(value: number[]) => void", note: "Called when a drag or key press ends." },
    { name: "min / max / step", type: "number", default: "0 / 100 / 1", note: "The scale. Decimal steps are kept exact." },
    { name: "minStepsBetweenThumbs", type: "number", default: "0", note: "Range only: how close the thumbs may get." },
    { name: "ticks", type: "boolean", default: "false", note: "Marks each step on the track, up to 40." },
    { name: "label", type: "ReactNode", note: "Shown above the track with the live readout." },
    { name: "format", type: "(value: number) => string", default: "String", note: "Formats the readout and aria-valuetext." },
    { name: "thumbLabels", type: "string[]", note: "Names for each thumb, read by screen readers." },
    { name: "size", type: '"md" | "lg"', default: '"md"', note: "lg is a 16px track with a 40px thumb, for a feature moment." },
    { name: "disabled", type: "boolean", note: "Dims and ignores input." },
  ],
  keys: [
    ["← →", "One step"],
    ["Shift + ← →", "Ten steps"],
    ["Page Up / Down", "Ten steps"],
    ["Home / End", "Minimum / maximum"],
  ],
  a11y: [
    "Each thumb is role=slider with aria-valuenow, aria-valuetext and its own bounds.",
    "Range thumbs cannot cross; their min and max follow each other.",
    "Pressing the track focuses the thumb it moves, so the keyboard carries on from there.",
  ],
  usage: `import { Slider } from "@/components/ui/slider"

<Slider label="Spend cap per run" defaultValue={[12.5]} max={50} step={2.5} format={(v) => \`$\${v.toFixed(2)}\`} />
<Slider label="Agents may merge" defaultValue={[9, 17.5]} min={6} max={22} step={0.5} />`,
  ref: { name: "Radix Slider", url: "https://www.radix-ui.com/primitives/docs/components/slider" },
  stage: { height: 420 },
};

export default meta;
