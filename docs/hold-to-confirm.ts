import type { Meta } from "@/lib/types";

const meta: Meta = {
  slug: "hold-to-confirm",
  title: "Hold to confirm",
  line: "A key you hold down until it bottoms out. Its face sinks onto its base at the speed of time while the colour wipes through it; let go early and it springs back up, hold on and it lands with a thunk. It reports its progress, so other parts can draw with your hold.",
  category: "Buttons & inputs",
  tier: "free",
  files: ["registry/captain/ui/hold-to-confirm.tsx"],
  deps: ["motion"],
  props: [
    { name: "children", type: "ReactNode", note: "The label, e.g. Hold to delete." },
    { name: "onConfirm", type: "() => void", note: "Called once the hold completes." },
    { name: "duration", type: "number", default: "1200", note: "Hold length in ms. The fill is linear because time is." },
    { name: "doneLabel", type: "ReactNode", note: "Label after confirming, with a check, e.g. Deleted." },
    { name: "tone", type: '"danger" | "ink"', default: '"danger"', note: "Colour of the label and the fill." },
    { name: "size", type: '"md" | "lg"', default: '"md"', note: "44 or 52px tall, plus the 4px base. Always a touch-sized target." },
    { name: "resetAfter", type: "number | null", default: "2200", note: "Return to idle after this many ms; null keeps the key pressed down." },
    { name: "progress", type: "MotionValue<number>", note: "Your own motion value; the hold writes 0 to 1 into it every frame, so you can draw with it without re-rendering." },
    { name: "onHoldChange", type: "(holding: boolean) => void", note: "A hold started or ended." },
  ],
  keys: [["Space (hold)", "Fill"], ["Enter (hold)", "Fill"]],
  a11y: [
    "A real button; the hold length is announced through aria-describedby.",
    "Space and Enter hold works the same as a pointer hold, and releasing early cancels.",
    "The result is announced in a polite live region.",
    "Dragging off the button by more than 24px cancels, so a slipped finger never confirms.",
  ],
  usage: `import { HoldToConfirm } from "@/components/ui/hold-to-confirm"

<HoldToConfirm doneLabel="Deleted" onConfirm={deleteBranch}>
  Hold to delete branch
</HoldToConfirm>`,
  ref: { name: "Emil Kowalski, hold to delete", url: "https://emilkowal.ski/ui/building-a-hold-to-delete-component" },
  stage: { height: 340 },
};

export default meta;
