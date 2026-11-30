"use client";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Slider } from "@/registry/captain/ui/slider";
import { Roll } from "@/registry/captain/ui/scrub-number";

const AGENTS = 4;
const usd = (v: number) => `$${v.toFixed(2)}`;

export default function SliderDemo() {
  const [cap, setCap] = useState([0]);
  const touched = useRef(false);
  const reduce = useReducedMotion();

  // The cap slides up to today's setting on arrival, so the stage is already moving when you look at it.
  useEffect(() => {
    const t = setTimeout(() => !touched.current && setCap([32.5]), 350);
    return () => clearTimeout(t);
  }, []);

  const v = cap[0] ?? 0;
  return (
    <div className="lifted mx-auto w-full max-w-[680px] rounded-shell px-6 pt-7 pb-6 sm:px-12 sm:pt-10 sm:pb-9">
      <p className="text-[16px] text-ink-2">
        Spend cap per run
      </p>
      <div className="display mt-1 text-[56px] leading-none font-medium text-ink sm:text-[76px]" aria-hidden="true">
        <Roll text={usd(v)} reduce={!!reduce} />
      </div>
      <div className="mt-7 -mx-1">
        <Slider
          size="lg"
          aria-label="Spend cap per run"
          value={cap}
          onValueChange={(next) => {
            touched.current = true;
            setCap(next);
          }}
          min={0}
          max={50}
          step={2.5}
          format={usd}
        />
        <div className="tnum mt-1 flex justify-between px-1 text-[13px] text-ink-3">
          <span>$0</span>
          <span>$50</span>
        </div>
      </div>
      <p className="mt-6 text-[15px] leading-relaxed text-ink-2">
        {AGENTS} agents at the cap spend at most <span className="tnum text-ink">{usd(AGENTS * v)}</span> a run.
      </p>
    </div>
  );
}
