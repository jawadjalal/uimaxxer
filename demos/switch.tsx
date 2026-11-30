"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EASE } from "@/registry/captain/ui/captain";
import { Switch } from "@/registry/captain/ui/switch";

export default function SwitchDemo() {
  const [tests, setTests] = useState(false);
  const [ask, setAsk] = useState(false);
  const [cap, setCap] = useState(true);
  const touched = useRef(false);
  const reduce = useReducedMotion();

  // The middle setting turns itself on once, so the stretch is seen before anyone touches it.
  useEffect(() => {
    const t = setTimeout(() => !touched.current && setAsk(true), 900);
    return () => clearTimeout(t);
  }, []);

  const rows = [
    { label: "Run tests before every push", sub: tests ? "312 tests, about 2 minutes a push." : "Agents push without running the suite.", on: tests, set: setTests },
    {
      label: "Ask before merging into main",
      sub: ask ? "Agents open the pull request and wait for your yes." : "Agents merge as soon as every check passes.",
      on: ask,
      set: (v: boolean) => {
        touched.current = true;
        setAsk(v);
      },
    },
    { label: "Stop at the spend cap", sub: cap ? "All four agents pause at $40.00 for this run." : "Agents keep going past $40.00.", on: cap, set: setCap },
  ];

  return (
    <div className="lifted mx-auto w-full max-w-[600px] rounded-shell px-2 pt-6 pb-2 sm:px-3 sm:pt-7 sm:pb-3">
      <div className="px-4 sm:px-5">
        <p className="text-[19px] font-medium text-ink">Swarm on #482</p>
        <p className="tnum mt-1 text-[14px] text-ink-2">Four agents fixing duplicate Stripe charges, $40.00 cap</p>
      </div>
      <div className="mt-4 flex flex-col">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-6 rounded-inner px-4 py-4 sm:px-5">
            <div className="min-w-0">
              <p className="text-[16px] text-ink">{r.label}</p>
              <div className="relative mt-1">
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.p
                    key={r.sub}
                    initial={{ opacity: 0, y: reduce ? 0 : 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: reduce ? 0 : -6 }}
                    transition={{ duration: 0.2, ease: EASE }}
                    className="text-[14px] leading-[1.45] text-ink-2"
                  >
                    {r.sub}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>
            <Switch size="lg" aria-label={r.label} checked={r.on} onCheckedChange={r.set} />
          </div>
        ))}
      </div>
    </div>
  );
}
