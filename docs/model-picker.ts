import type { Meta } from "@/lib/types";

const meta: Meta = {
  slug: "model-picker",
  title: "Model picker",
  line: "Choosing a model is watching a race. Every model streams the same answer at once, at its own real speed. Each bar is time: pale while it waits for the first token, solid while it writes, with a hairline where the fastest finished. Point at a lane and its answer streams in full below, with what one task costs.",
  category: "Agent",
  tier: "free",
  files: ["registry/captain/ui/model-picker.tsx"],
  deps: ["motion"],
  props: [
    { name: "models", type: "{ id; name; tps; ttft; input; output; disabled? }[]", note: "tps is output tokens a second, ttft the wait for the first token in ms, input and output are $ per million tokens." },
    { name: "sample", type: "string", note: "The answer every model streams, so only the speed differs." },
    { name: "task", type: "{ label: string; input: number; output: number }", note: "The job the cost is quoted for, in tokens, e.g. one review." },
    { name: "prompt", type: "string", note: "What was asked, shown above the race." },
    { name: "value", type: "string", note: "Controlled model id." },
    { name: "defaultValue", type: "string", default: "models[0].id", note: "Initial model when uncontrolled." },
    { name: "onValueChange", type: "(id: string) => void", note: "Called when a model is picked." },
  ],
  keys: [
    ["↑ ↓", "Move to the next model and pick it"],
    ["Home / End", "First or last model"],
    ["Enter / Space", "Pick the focused model"],
  ],
  a11y: [
    "role=listbox with role=option and aria-selected; selection follows focus, so arrows pick and the answer below always belongs to the lane you are on.",
    "Each option is named by its model, speed and cost; the streamed text is hidden from screen readers and the full answer is linked once with aria-describedby, so the race never talks over the user.",
    "Race again is a real button with visible text.",
    "A disabled model stays in the list with aria-disabled and cannot be picked.",
    "The fastest lane is announced as fastest in text; the hairline and the accent colour are not the only signal.",
    "Reduced motion shows every lane finished at once, with the time each would take.",
  ],
  usage: `import { ModelPicker } from "@/components/ui/model-picker"

<ModelPicker
  models={[{ id: "fast", name: "Fast", tps: 160, ttft: 250, input: 0.8, output: 4 }]}
  sample="Store event.id before charging and return 200 if you have seen it."
  task={{ label: "review", input: 18000, output: 1200 }}
/>`,
  ref: { name: "Vercel AI Playground", url: "https://sdk.vercel.ai/playground" },
  stage: { height: 440 },
};

export default meta;
