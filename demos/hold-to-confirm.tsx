"use client";
import { motion, useMotionValue, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import { cx } from "@/registry/captain/ui/captain";
import { HoldToConfirm } from "@/registry/captain/ui/hold-to-confirm";

// One destructive action, as the whole moment: the hold strikes the branch out as it fills.
export default function HoldToConfirmDemo() {
  const [gone, setGone] = useState(false);
  const strike = useMotionValue(0);
  const reduce = useReducedMotion();
  const back = useRef<ReturnType<typeof setTimeout> | null>(null);
  return (
    <div className="lifted mx-auto w-full max-w-[460px] rounded-shell p-6">
      <p className={cx("display relative w-fit text-[30px] font-medium leading-[1.15] transition-colors duration-200", gone ? "text-ink-3" : "text-ink")}>
        agent/pricing-table
        <motion.span
          aria-hidden="true"
          className="absolute inset-x-[-2px] top-[54%] h-[3px] origin-left rounded-[2px] bg-danger"
          style={{ scaleX: reduce ? undefined : strike, opacity: reduce ? strike : 1 }}
        />
      </p>
      <p className="tnum mt-2 text-[14px] text-ink-3">14 commits, merged into main 2 days ago</p>
      <HoldToConfirm
        size="lg"
        tone="solid"
        icon="trash"
        doneLabel="Branch deleted"
        duration={1600}
        resetAfter={2600}
        progress={strike}
        className="mt-6 w-full"
        onConfirm={() => {
          setGone(true);
          if (back.current) clearTimeout(back.current);
          back.current = setTimeout(() => setGone(false), 2600);
        }}
      >
        Hold to delete branch
      </HoldToConfirm>
    </div>
  );
}
