"use client";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { EASE, clamp, cx, project, rubber } from "@/registry/captain/ui/captain";
import { AGENT_LABEL, AGENT_STATES as STATES, AgentStatus, type AgentState } from "@/registry/captain/ui/agent-status";

// One agent's real run, a line per state, so the rail reads as what the glyph means in use.
const RUN: Record<AgentState, string> = {
  idle: "No run yet",
  thinking: "Reading the failing test",
  working: "Editing billing/invoice.ts",
  waiting: "Wants to run pnpm db:reset",
  done: "Merged #482 into main",
  failed: "Health check timed out",
};

const LAST = STATES.length - 1;
// Always rests on a whole state with a clean glyph. The strokes only travel between states (under 300 ms),
// or under your finger while you hold the track.
const START = 2;
const MORPH = { duration: 0.26, ease: [0.23, 1, 0.32, 1] as const };

export default function AgentStatusDemo() {
  const reduce = useReducedMotion();
  const pos = useMotionValue(START);
  const [p, setP] = useState(START);
  useMotionValueEvent(pos, "change", setP);
  const track = useRef<HTMLDivElement | null>(null);
  const drag = useRef<{ id: number; last: number; t: number; v: number } | null>(null);
  const touched = useRef(false);
  // Until someone touches it, step through the states so a visitor sees each glyph and each morph.
  useEffect(() => {
    if (reduce) return;
    const t = window.setInterval(() => {
      if (touched.current || drag.current) return;
      animate(pos, (Math.round(pos.get()) + 1) % STATES.length, MORPH);
    }, 2200);
    return () => window.clearInterval(t);
  }, [pos, reduce]);
  const thumbY = useTransform(pos, (v) => `${((clamp(v, -0.3, LAST + 0.3) + 0.5) / STATES.length) * 100}%`);

  const at = clamp(p, 0, LAST);
  const base = Math.min(Math.floor(at), LAST);
  const frac = at - base;
  const state = STATES[base]!;
  const next = STATES[Math.min(base + 1, LAST)]!;
  const toward = frac > 0.002 && base < LAST ? { state: next, amount: frac } : undefined;
  const near = Math.round(at);
  // Which way the name rolls: forward through the states rolls up.
  const lastNear = useRef(near);
  const dir = near >= lastNear.current ? 1 : -1;
  useEffect(() => {
    lastNear.current = near;
  }, [near]);

  // The rail is vertical: position follows the finger's height.
  const toPos = (clientY: number) => {
    const r = track.current!.getBoundingClientRect();
    const raw = ((clientY - r.top) / r.height) * STATES.length - 0.5;
    return raw < 0 ? rubber(raw, 1) : raw > LAST ? LAST + rubber(raw - LAST, 1) : raw;
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pos.stop();
    touched.current = true;
    drag.current = { id: e.pointerId, last: e.clientY, t: performance.now(), v: 0 };
    pos.set(toPos(e.clientY));
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const now = performance.now();
    d.v = (e.clientY - d.last) / Math.max(1, now - d.t);
    d.last = e.clientY;
    d.t = now;
    pos.set(toPos(e.clientY));
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const w = track.current!.getBoundingClientRect().height / STATES.length;
    const target = clamp(Math.round(pos.get() + project(d.v * 1000, 0.99) / w), 0, LAST);
    // A stiff spring seeded with the flick: it lands on a whole state in about 250 ms.
    animate(pos, target, reduce ? { duration: 0 } : { type: "spring", stiffness: 720, damping: 52, velocity: (d.v * 1000) / w });
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key;
    const r = Math.round(pos.get());
    const to = k === "ArrowDown" || k === "ArrowRight" ? r + 1 : k === "ArrowUp" || k === "ArrowLeft" ? r - 1 : k === "Home" ? 0 : k === "End" ? LAST : null;
    if (to === null) return;
    e.preventDefault();
    touched.current = true;
    animate(pos, clamp(to, 0, LAST), reduce ? { duration: 0 } : MORPH);
  };

  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* The specimen: the glyph at display size, with the line of work it stands for. */}
      <div className="lifted relative grid h-[300px] place-items-center rounded-shell pb-14 sm:h-[400px]">
        <AgentStatus state={state} toward={toward} size={196} label={null} />
        <span aria-hidden="true" className="absolute inset-x-6 bottom-7 grid h-[52px] overflow-hidden text-center">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={STATES[near]}
              className="col-start-1 row-start-1"
              initial={{ y: reduce ? 0 : 52 * dir, opacity: reduce ? 0 : 1 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: reduce ? 0 : -52 * dir, opacity: reduce ? 0 : 1 }}
              transition={{ duration: 0.22, ease: EASE }}
            >
              <span className="display block text-[24px] font-semibold leading-7 text-ink">{AGENT_LABEL[STATES[near]!]}</span>
              <span className="block truncate text-[14px] leading-6 text-ink-2">{RUN[STATES[near]!]}</span>
            </motion.span>
          </AnimatePresence>
        </span>
      </div>

      {/* The rail is the control: every state drawn live, and a raised block you drag between them. */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Agent state"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={LAST}
        aria-valuenow={near}
        aria-valuetext={AGENT_LABEL[STATES[near]!]}
        onKeyDown={key}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className="well group/s relative h-[300px] cursor-grab touch-none select-none rounded-shell outline-none active:cursor-grabbing sm:h-[400px]"
      >
        <div ref={track} className="absolute inset-1.5">
          <motion.span
            className="raised absolute inset-x-0 -translate-y-1/2 rounded-inner group-focus-visible/s:bg-accent-tint"
            style={{ top: thumbY, height: `calc(${100 / STATES.length}% - 4px)` }}
          />
          <div className="relative grid h-full" style={{ gridTemplateRows: `repeat(${STATES.length}, minmax(0, 1fr))` }}>
            {STATES.map((s, i) => {
              const here = Math.abs(i - at) < 0.5;
              return (
                <span key={s} className="flex min-w-0 items-center gap-3.5 px-3.5">
                  <AgentStatus state={s} size={30} label={null} className="shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className={cx("block text-[14.5px] font-medium transition-colors duration-150", here ? "text-ink" : "text-ink-2")}>{AGENT_LABEL[s]}</span>
                    <span className={cx("block truncate text-[12.5px] transition-colors duration-150", here ? "text-ink-2" : "text-ink-3")}>{RUN[s]}</span>
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
