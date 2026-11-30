import type { Meta } from "@/lib/types";

const meta: Meta = {
  slug: "agent-status",
  title: "Agent status",
  line: "One glyph for what an agent is doing: a flatline at rest, thoughts in orbit, a live waveform while it works, a question when it needs you, a check, a cross. Its three strokes travel between them, so a change of state is one motion, never an icon swap.",
  category: "Agent",
  tier: "free",
  files: ["registry/captain/ui/agent-status.tsx"],
  deps: ["motion"],
  props: [
    { name: "state", type: '"idle" | "thinking" | "working" | "waiting" | "done" | "failed"', note: "Change it any time, even mid-morph: the strokes retarget from where they are." },
    { name: "label", type: "string | null", note: "Overrides the quiet label. null hides it; the state is still announced." },
    { name: "size", type: "number", default: "18", note: "Glyph size in px." },
    { name: "toward", type: "{ state; amount }", note: "Hold the glyph part-way to another state, amount 0 to 1, for example under a finger. Remove it and the strokes spring the rest of the way." },
  ],
  a11y: [
    "role=status with the state as its accessible name, so changes are announced politely.",
    "Colour is never the only signal: every state has its own shape.",
    "Under reduced motion the shape changes at once and nothing spins or bobs.",
    "The demo's state track is a slider: arrows step through states, Home and End jump to the ends.",
  ],
  usage: `import { AgentStatus } from "@/components/ui/agent-status"

<AgentStatus state={run.state} />`,
  ref: { name: "affectUI agent status", url: "https://affectui.com/components" },
  stage: { height: 460 },
};

export default meta;
