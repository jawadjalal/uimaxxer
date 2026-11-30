"use client";
import { useState } from "react";
import { useReducedMotion } from "motion/react";
import { Roll, ScrubNumber } from "@/registry/captain/ui/scrub-number";

const RUNS = 24;

export default function ScrubNumberDemo() {
  const [cost, setCost] = useState(1.85);
  const reduce = useReducedMotion();
  const total = RUNS * cost;
  return (
    <div className="lifted mx-auto w-full max-w-[640px] overflow-hidden rounded-shell">
      <div className="px-5 pt-6 pb-5 sm:px-9 sm:pt-9 sm:pb-7">
        <ScrubNumber
          size="lg"
          label="Each run"
          value={cost}
          onValueChange={setCost}
          min={0}
          max={20}
          step={0.05}
          pixelsPerStep={4}
          prefix="$"
          format={(n) => n.toFixed(2)}
        />
      </div>
      <div className="flex items-center justify-between gap-4 bg-band px-5 py-4 sm:px-9 sm:py-5">
        <p className="tnum text-[15px] text-ink-2">Batch of {RUNS} runs</p>
        <p className="display text-[28px] leading-none font-medium text-ink sm:text-[32px]">
          <span className="sr-only">${total.toFixed(2)}</span>
          <span aria-hidden="true">
            <Roll text={`$${total.toFixed(2)}`} reduce={!!reduce} />
          </span>
        </p>
      </div>
    </div>
  );
}
