"use client";
import { ModelPicker } from "@/registry/captain/ui/model-picker";

// Illustrative tiers: set tps, ttft and prices from your provider's published numbers.
const MODELS = [
  { id: "fast", name: "Fast", tps: 160, ttft: 250, input: 0.8, output: 4 },
  { id: "balanced", name: "Balanced", tps: 72, ttft: 600, input: 3, output: 15 },
  { id: "local", name: "Local", tps: 24, ttft: 300, input: 0, output: 0 },
  { id: "deep", name: "Deep", tps: 38, ttft: 1400, input: 15, output: 75 },
];

const SAMPLE =
  "The retry handler charges again because it keys on the request, not the Stripe event. Store event.id before charging and return 200 if you have seen it. I would also move the email send after the commit, so a rollback never mails a receipt.";

export default function ModelPickerDemo() {
  return (
    <ModelPicker
      className="mx-auto w-full max-w-[720px]"
      aria-label="Model for code review"
      prompt="Why does the Stripe webhook charge twice on retry?"
      models={MODELS}
      defaultValue="balanced"
      sample={SAMPLE}
      task={{ label: "review", input: 18_000, output: 1_200 }}
    />
  );
}
