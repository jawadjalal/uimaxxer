"use client";
import { motion, useMotionValue, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import { cx } from "@/registry/captain/ui/captain";
import { HoldToConfirm } from "@/registry/captain/ui/hold-to-confirm";
import { Icon } from "@/registry/captain/ui/icons";

// One destructive action as the whole moment: the hold strikes the branch name out as the key sinks.
export default function HoldToConfirmDemo() {
  const [gone, setGone] = useState(false);
  const strike = useMotionValue(0);
  const reduce = useReducedMotion();
  const back = useRef<ReturnType<typeof setTimeout> | null>(null);
  return (
    <div className="mx-auto flex w-full max-w-[440px] flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
      <p className={cx("relative w-fit font-mono text-[16px] leading-6 transition-colors duration-200", gone ? "text-ink-3" : "text-ink")}>
        agent/pricing-table
        <motion.span
          aria-hidden="true"
          className="absolute inset-x-[-2px] top-1/2 h-[1.5px] origin-left bg-danger"
          style={{ scaleX: reduce ? undefined : strike, opacity: reduce ? strike : 1 }}
        />
      </p>
      <HoldToConfirm
        doneLabel="Deleted"
        progress={strike}
        className="min-w-40"
        onConfirm={() => {
          setGone(true);
          if (back.current) clearTimeout(back.current);
          back.current = setTimeout(() => setGone(false), 2600);
        }}
      >
        <Icon name="trash" size={16} />
        Hold to delete
      </HoldToConfirm>
    </div>
  );
}
