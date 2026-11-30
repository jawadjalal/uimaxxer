import type { Meta } from "@/lib/types";

const meta: Meta = {
  slug: "loaders",
  title: "Loaders",
  line: "Thirty-five loading states on one shared clock, so a page full of them never drifts. Drag the clock and every one scrubs with it.",
  aka: ["spinner", "loading", "thinking", "skeleton"],
  category: "Agent",
  tier: "free",
  files: ["registry/captain/ui/loaders.tsx", "registry/captain/ui/loaders-core.ts", "registry/captain/ui/loaders-defs.ts"],
  props: [
    { name: "size", type: "number", default: "48", note: "Height in px. Text loaders use half of it as their font size." },
    { name: "color", type: "string", default: "currentColor", note: "Ink for the neutral parts, so it follows your text colour and theme." },
    { name: "palette", type: "string[]", note: "Accent colours, used in order." },
    { name: "speed", type: "number", default: "1", note: "1 is the designed speed. Changing it keeps the current pose." },
    { name: "clock", type: "LoaderClock", default: "pageClock", note: "The clock it follows. createLoaderClock() makes one you can pause, set and scrub." },
    { name: "phase", type: "number", default: "0", note: "Seconds ahead of the clock, to stagger a list on purpose." },
    { name: "progress", type: "number", note: "0 to 1 on liquid, ticks, inchworm, counter and line. Leave it out for indeterminate." },
    { name: "done", type: "boolean", note: "Eases the motion to a stop and announces doneLabel." },
    { name: "text", type: "string | string[]", note: "Words for the text loaders. An array cycles." },
    { name: "reducedMotion", type: '"user" | "always" | "never"', default: '"user"', note: "user follows the OS and shows a designed still pose." },
  ],
  keys: [["Left / Right", "Scrub the demo clock a tenth of a second"], ["Shift + arrows", "A whole second"], ["Home", "Back to zero"]],
  a11y: ["Each loader is role=status with a stable label; the moving art is aria-hidden.", "Under reduced motion each one holds a designed still pose.", "A loader off screen stops drawing and picks the beat up again when it returns."],
  usage: `import { Orbit, Thinking, createLoaderClock } from "@/components/ui/loaders"

<Thinking size={24} />

// Your own clock: pause it, set it, scrub it, and every loader on it follows.
const clock = createLoaderClock()
<Orbit clock={clock} size={64} />`,
  ref: { name: "React Bits loaders", url: "https://reactbits.dev" },
  stage: { height: 560 },
};

export default meta;
