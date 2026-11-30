import type { Meta } from "@/lib/types";

const meta: Meta = {
  slug: "toast",
  title: "Toast",
  line: "A promise toast turns from loading into done in place: the spinner's arc bends into the check, and its clock stops on the time it took. Swipe any toast back the way it came.",
  category: "Overlays",
  tier: "free",
  files: ["registry/captain/ui/toast.tsx"],
  deps: ["motion"],
  props: [
    { name: "toast(title, options)", type: "function", note: "Shows a toast and returns its id. Options: description, action, duration, type, id." },
    { name: "toast.success / toast.error", type: "function", note: "Same, with a drawn check or a warning glyph." },
    { name: "toast.promise(p, messages)", type: "function", note: "One toast that morphs from loading to success or error in place." },
    { name: "toast.dismiss(id?)", type: "function", note: "Dismiss one, or all with no id." },
    { name: "Toaster position", type: '"bottom-right" | "bottom-center" | … | "top-left"', default: '"bottom-right"', note: "Toasts enter from that edge and swipe back toward it." },
    { name: "Toaster duration", type: "number", default: "4000", note: "Time on screen in ms. Paused while hovered, focused or the tab is hidden." },
    { name: "Toaster visible", type: "number", default: "3", note: "How many show in the deck." },
    { name: "Toaster inline", type: "boolean", note: "Position inside the nearest positioned parent instead of the viewport." },
    { name: "Toaster expand", type: "boolean", default: "false", note: "Keep the deck fanned out instead of stacked until hover." },
    { name: "Toaster width", type: "number", default: "356", note: "Toast width in px." },
  ],
  keys: [["Alt+T", "Focus the newest toast"], ["Tab", "Move through toasts and their actions"], ["Esc", "Dismiss the focused toast"]],
  a11y: [
    "A labelled region with a polite live list; errors use role=alert.",
    "Timers pause while the deck is hovered or focused, so nobody has to race a toast.",
    "Swiping is optional: Esc dismisses and every action is a real button.",
  ],
  usage: `import { Toaster, toast } from "@/components/ui/toast"

<Toaster />

toast("Archived run 1187", { action: { label: "Undo", onClick: restore } })
toast.promise(merge(482), { loading: "Merging #482", success: "Merged #482 into main", error: "Merge failed" })`,
  ref: { name: "Sonner", url: "https://sonner.emilkowal.ski" },
  stage: { height: 420 },
};

export default meta;
