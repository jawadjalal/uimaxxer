"use client";
// uimaxxer · Scrub number, MIT. Idea: drag the label to change the number; Shift is ten times faster, Alt a tenth. Delight: a ruler of ticks runs under the number with your finger, so you feel each step go by.
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { EASE, SPRING, SPRING_RELEASE, clamp, cx, rubber } from "@/registry/captain/ui/captain";

type ScrubNumberProps = {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Pixels of drag per step. */
  pixelsPerStep?: number;
  /** The drag handle and the field's name. */
  label: ReactNode;
  prefix?: string;
  unit?: string;
  /** Formats the number (without prefix or unit). Defaults to grouped digits at the step's precision. */
  format?: (value: number) => string;
  disabled?: boolean;
  /** md for forms, lg for a feature moment: a 76px field with a 40px number. */
  size?: "md" | "lg";
  className?: string;
};

const TICK = 6; // px between ticks on the tape; every fifth is taller
const places = (n: number) => {
  const s = String(n);
  if (s.includes("e-")) return Number(s.split("e-")[1]);
  return (s.split(".")[1] ?? "").length;
};
const round = (v: number, q: number) => Number((Math.round(v / q) * q).toFixed(places(q)));

export function ScrubNumber({
  value,
  defaultValue = 0,
  onValueChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  pixelsPerStep = 2,
  label,
  prefix = "",
  unit,
  format,
  disabled,
  size = "md",
  className,
}: ScrubNumberProps) {
  const lg = size === "lg";
  const [inner, setInner] = useState(defaultValue);
  const v = value ?? inner;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [scrubbing, setScrubbing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const nudge = useMotionValue(0);
  const tape = useMotionValue(0);
  const tk = lg ? 12 : TICK;
  const tapeX = useTransform(tape, (t) => (((t % (tk * 5)) + tk * 5) % (tk * 5)) - tk * 5);
  const [mult, setMult] = useState(1);
  const reduce = useReducedMotion();
  const id = useId();
  const live = useRef(v);
  live.current = v;
  const s = useRef<{ id: number; last: number; cur: number; over: number; moved: number; x: number } | null>(null);

  const dp = Math.max(places(step), places(v));
  const show = (n: number) =>
    format ? format(n) : n.toLocaleString("en-GB", { minimumFractionDigits: places(step), maximumFractionDigits: Math.max(places(step), Math.min(dp, 6)) });

  const set = (n: number) => {
    const next = clamp(n, min, max);
    if (next === live.current) return;
    live.current = next;
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };

  const down = (e: PointerEvent<HTMLSpanElement>) => {
    if (disabled || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    s.current = { id: e.pointerId, last: e.clientX, cur: live.current, over: 0, moved: 0, x: e.clientX };
  };
  const move = (e: PointerEvent<HTMLSpanElement>) => {
    const d = s.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.last;
    d.last = e.clientX;
    d.moved = Math.max(d.moved, Math.abs(e.clientX - d.x));
    if (d.moved < 3) return;
    if (!scrubbing) {
      setScrubbing(true);
      document.documentElement.style.cursor = "ew-resize";
    }
    const m = e.shiftKey ? 10 : e.altKey ? 0.1 : 1;
    if (m !== mult) setMult(m);
    const q = step * m;
    const per = q / pixelsPerStep;
    // Spend any stored overshoot first, so turning back responds at once.
    let px = dx;
    if (d.over !== 0 && Math.sign(px) !== Math.sign(d.over)) {
      const used = Math.sign(px) * Math.min(Math.abs(px), Math.abs(d.over));
      d.over += used;
      px -= used;
    }
    let raw = d.cur + px * per;
    if (raw > max) {
      d.over += (raw - max) / per;
      raw = max;
    } else if (raw < min) {
      d.over += (raw - min) / per;
      raw = min;
    }
    // The tape moves with the finger for every step taken, and stops at a limit where the rubber band takes over.
    tape.set(tape.get() + (raw - d.cur) / per);
    d.cur = raw;
    nudge.set(rubber(d.over, lg ? 18 : 10));
    set(round(raw, q));
  };
  const up = (e: PointerEvent<HTMLSpanElement>) => {
    const d = s.current;
    if (!d || d.id !== e.pointerId) return;
    s.current = null;
    document.documentElement.style.cursor = "";
    if (scrubbing) setScrubbing(false);
    setMult(1);
    animate(nudge, 0, reduce ? { duration: 0 } : SPRING_RELEASE);
    if (d.moved < 3) input.current?.focus();
  };

  const parse = (t: string) => {
    const n = Number(t.replace(/[^0-9.\-]/g, ""));
    return Number.isFinite(n) && t.trim() !== "" ? n : null;
  };
  const begin = () => {
    setDraft(show(v).replace(/,/g, ""));
    setEditing(true);
    requestAnimationFrame(() => input.current?.select());
  };
  const finish = (keep: boolean) => {
    if (keep) {
      const n = parse(draft);
      if (n !== null) set(n);
    }
    setEditing(false);
  };
  const key = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      finish(true);
      input.current?.blur();
    } else if (e.key === "Escape") {
      e.preventDefault();
      finish(false);
      input.current?.blur();
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const q = step * (e.shiftKey ? 10 : e.altKey ? 0.1 : 1);
      const base = editing ? parse(draft) ?? v : v;
      const n = clamp(round(base + (e.key === "ArrowUp" ? q : -q), q), min, max);
      set(n);
      if (editing) {
        setDraft(String(n));
        requestAnimationFrame(() => input.current?.select());
      }
    }
  };

  const text = show(v);

  const field = (
    <>
      <input
        ref={input}
        type="text"
        inputMode="decimal"
        role="spinbutton"
        aria-labelledby={id}
        aria-valuenow={v}
        aria-valuemin={Number.isFinite(min) ? min : undefined}
        aria-valuemax={Number.isFinite(max) ? max : undefined}
        aria-valuetext={`${prefix}${text}${unit ? ` ${unit}` : ""}`}
        disabled={disabled}
        value={editing ? draft : `${prefix}${text}`}
        onFocus={begin}
        onBlur={() => editing && finish(true)}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={key}
        className={cx(
          "tnum h-full w-full min-w-0 bg-transparent text-right outline-none",
          lg ? "display text-[56px] font-medium sm:text-[84px]" : "text-[14px]",
          editing ? "text-ink caret-accent" : "cursor-text text-transparent caret-transparent selection:bg-transparent",
        )}
        spellCheck={false}
        autoComplete="off"
      />
      {!editing ? (
        <span aria-hidden className={cx("tnum pointer-events-none absolute inset-y-0 right-0 flex items-center text-ink", lg ? "display text-[56px] font-medium sm:text-[84px]" : "text-[14px]")}>
          <Roll text={`${prefix}${text}`} reduce={!!reduce} />
        </span>
      ) : null}
    </>
  );

  const ticks = (
    <motion.svg className="absolute inset-y-0 left-0 h-full text-ink-3" style={{ x: tapeX, width: `calc(100% + ${tk * 10}px)` }}>
      <defs>
        <pattern id={`${id}-tape`} width={tk * 5} height="100%" patternUnits="userSpaceOnUse">
          {[0, 1, 2, 3, 4].map((k) => (
            <rect
              key={k}
              x={k * tk}
              y={k === 0 ? 0 : lg ? "50%" : "45%"}
              width={lg ? 2 : 1}
              height={k === 0 ? "100%" : lg ? "50%" : "55%"}
              rx={lg ? 1 : 0.5}
              fill="currentColor"
              opacity={k === 0 ? 0.9 : 0.5}
            />
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id}-tape)`} />
    </motion.svg>
  );

  const grab = {
    onPointerDown: down,
    onPointerMove: move,
    onPointerUp: up,
    onPointerCancel: up,
  };

  if (lg) {
    // The feature layout: the label is a raised handle, the number is set large, and a ruler under them runs with the finger.
    return (
      <div className={cx("relative select-none", disabled && "opacity-45", className)}>
        <div className="flex items-center justify-between gap-5">
          <span
            id={id}
            {...grab}
            className={cx(
              "relative flex h-12 shrink-0 touch-pan-y items-center gap-2 rounded-[10px] pr-4 pl-3 text-[17px] font-medium whitespace-nowrap",
              "transition-[scale,background-color,box-shadow,color] duration-150 ease-snap before:absolute before:-inset-1.5 before:content-['']",
              disabled ? "cursor-not-allowed text-ink-3" : "cursor-ew-resize text-ink",
              scrubbing ? "well scale-[0.97]" : "raised hover:bg-band",
            )}
          >
            <svg aria-hidden viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="text-ink-3">
              <path d="M8 7l-5 5 5 5M16 7l5 5-5 5" />
            </svg>
            {label}
            {scrubbing && mult !== 1 ? <span className="tnum text-accent-ink">×{mult}</span> : null}
          </span>
          <div className="flex min-w-0 flex-1 items-center justify-end">
            <motion.div className="relative h-[72px] min-w-0 flex-1 sm:h-[104px]" style={{ x: nudge }}>
              {field}
            </motion.div>
            {unit ? <span className="pl-2 text-[18px] text-ink-3">{unit}</span> : null}
          </div>
        </div>
        <div
          {...grab}
          aria-hidden
          className={cx("relative mt-6 h-16 touch-pan-y overflow-hidden", disabled ? "cursor-not-allowed" : "cursor-ew-resize")}
          style={{
            maskImage: "linear-gradient(to right, transparent, #000 18%, #000 82%, transparent)",
            WebkitMaskImage: "linear-gradient(to right, transparent, #000 18%, #000 82%, transparent)",
          }}
        >
          <motion.div className="absolute inset-0" initial={false} animate={{ opacity: scrubbing ? 1 : 0.55 }} transition={{ duration: 0.16, ease: EASE }}>
            {ticks}
          </motion.div>
          <span className="absolute inset-y-0 left-1/2 -ml-px w-[3px] rounded-[2px] bg-accent" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={cx(
        "well relative flex items-center transition-colors duration-150",
        "h-9 rounded-inner pr-2.5",
        disabled && "opacity-45",
        className,
      )}
    >
      <span aria-hidden className={cx("raised pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-150 ease-snap", editing ? "opacity-100" : "opacity-0")} />
      <span
        id={id}
        {...grab}
        className={cx(
          "relative z-10 flex h-full shrink-0 touch-pan-y items-center gap-2 whitespace-nowrap select-none",
          "rounded-l-inner pr-3 pl-2.5 text-[13px]",
          "transition-colors duration-150 before:absolute before:-inset-y-1 before:inset-x-0 before:content-['']",
          "after:inset-[3px] after:rounded-[6px]",
          "after:absolute after:-z-10 after:bg-press after:opacity-0 after:transition-opacity after:duration-150 after:content-['']",
          disabled ? "cursor-not-allowed text-ink-3" : "cursor-ew-resize text-ink-2 hover:text-ink",
          scrubbing && "text-ink after:opacity-100",
        )}
      >
        {label}
        {scrubbing && mult !== 1 ? <span className="tnum text-accent-ink">×{mult}</span> : null}
      </span>
      <motion.div className="relative z-10 flex h-full min-w-0 flex-1 items-center" style={{ x: nudge }}>
        {field}
      </motion.div>
      {unit ? <span className="relative z-10 pl-1.5 text-[13px] text-ink-3 select-none">{unit}</span> : null}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute inset-x-2.5 bottom-[3px] h-1 overflow-hidden"
        initial={false}
        animate={{ opacity: scrubbing ? 1 : 0 }}
        transition={{ duration: 0.16, ease: EASE }}
      >
        {ticks}
      </motion.span>
    </div>
  );
}

/** Each digit is a 0–9 column that slides to its value; other characters sit still. Keys count from the right so units stay put. Sized in em, so it takes the parent's font size. */
export function Roll({ text, reduce = false }: { text: string; reduce?: boolean }) {
  const chars = [...text];
  return (
    <span className="flex h-[1.25em] overflow-hidden leading-[1.25em]">
      <AnimatePresence initial={false} mode="popLayout">
        {chars.map((c, i) => {
          const k = chars.length - i;
          const d = c >= "0" && c <= "9" ? Number(c) : -1;
          return (
            <motion.span
              key={`${k}-${d < 0 ? c : "d"}`}
              layout="position"
              initial={{ opacity: 0, y: reduce ? 0 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduce ? 0 : -6 }}
              transition={{ duration: 0.18, ease: EASE }}
              className="relative block h-[1.25em]"
            >
              {d < 0 ? (
                <span className="block">{c}</span>
              ) : (
                <motion.span
                  className="flex flex-col"
                  initial={false}
                  animate={{ y: `${-d * 10}%` }}
                  transition={reduce ? { duration: 0 } : SPRING}
                >
                  {"0123456789".split("").map((n) => (
                    <span key={n} className="block h-[1.25em]">
                      {n}
                    </span>
                  ))}
                </motion.span>
              )}
            </motion.span>
          );
        })}
      </AnimatePresence>
    </span>
  );
}
