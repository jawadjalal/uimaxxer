import type { Meta } from "@/lib/types";

const meta: Meta = {
  slug: "hold-to-confirm",
  title: "Hold to confirm",
  line: "Press and hold to confirm something you cannot undo. The fill runs at the speed of time, an early release snaps back in 200ms, and it reports its progress so other parts can draw with your hold.",
  category: "Buttons & inputs",
  tier: "free",
  files: ["registry/captain/ui/hold-to-confirm.tsx"],
  deps: ["motion"],
  props: [
    { name: "children", type: "ReactNode", note: "The label, e.g. Delete branch." },
    { name: "onConfirm", type: "() => void", note: "Called once the hold completes." },
    { name: "duration", type: "number", default: "1600", note: "Hold length in ms. The fill is linear because time is." },
    { name: "icon", type: "IconName", note: "Leading icon. Turns into a check when confirmed." },
    { name: "doneLabel", type: "ReactNode", note: "Label after confirming, e.g. Deleted." },
    { name: "tone", type: '"danger" | "solid" | "ink"', default: '"danger"', note: "Colour of the fill. solid fills with the full danger colour." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', note: "32, 40 or 48px tall. The hit area is always 44px or more." },
    { name: "resetAfter", type: "number | null", default: "2200", note: "Return to idle after this many ms; null keeps the done state." },
    { name: "progress", type: "MotionValue<number>", note: "Your own motion value; the hold writes 0 to 1 into it every frame, so you can draw with it without re-rendering." },
    { name: "onProgress", type: "(p: number) => void", note: "Called every frame with the fill." },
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

<HoldToConfirm icon="trash" doneLabel="Deleted" onConfirm={deleteBranch}>
  Delete branch
</HoldToConfirm>`,
  ref: { name: "Emil Kowalski, hold to delete", url: "https://emilkowal.ski/ui/building-a-hold-to-delete-component" },
  stage: { height: 340 },
};

export default meta;
