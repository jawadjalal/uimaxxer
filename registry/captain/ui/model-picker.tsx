"use client";
// uimaxxer · Model picker, MIT. One idea: choosing a model is watching a race. Every model streams the same answer at once, at its own real speed; each bar is time, pale while it waits for its first token and solid while it writes, and a hairline marks where the fastest finished. Point at a lane and its answer streams in full below.
import { useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { cx } from "@/registry/captain/ui/captain";
import { Icon } from "@/registry/captain/ui/icons";

export type PickerModel = {
  id: string;
  name: string;
  /** Output tokens per second. */
  tps: number;
  /** Time to first token, ms. */
  ttft: number;
  /** US dollars per million input and output tokens. */
  input: number;
  output: number;
  /** Shown but not pickable, for a model the plan does not include. */
  disabled?: boolean;
};

type ModelPickerProps = {
  models: PickerModel[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** The answer every model streams, so only the speed differs. */
  sample: string;
  /** The task the cost is quoted for, in tokens. */
  task: { label: string; input: number; output: number };
  /** What was asked, shown above the race. */
  prompt?: string;
  "aria-label"?: string;
  className?: string;
};

const TOKENS_PER_WORD = 1.3;
const money = (n: number) => (n === 0 ? "Free" : n < 0.1 ? "$" + n.toFixed(3) : "$" + n.toFixed(2));
export const costPerTask = (m: PickerModel, t: { input: number; output: number }) => (t.input * m.input + t.output * m.output) / 1e6;

/** Words shown and seconds on the clock for one model, t ms after the start. */
function lane(m: PickerModel, words: string[], spoken: number, t: number) {
  const perWord = (1000 * TOKENS_PER_WORD) / m.tps;
  const total = m.ttft + perWord * spoken;
  const said = t < m.ttft ? 0 : Math.min(spoken, Math.floor((t - m.ttft) / perWord) + 1);
  let n = 0;
  let seen = 0;
  while (n < words.length && seen < said) {
    if (words[n]?.trim()) seen++;
    n++;
  }
  return { n: said >= spoken ? words.length : n, said, clock: Math.min(t, total), done: said >= spoken, total };
}

export function ModelPicker({ models, value, defaultValue, onValueChange, sample, task, prompt, className, ...rest }: ModelPickerProps) {
  const [inner, setInner] = useState(defaultValue ?? models.find((m) => !m.disabled)?.id ?? "");
  const picked = value ?? inner;
  const words = sample.split(/(\s+)/).filter(Boolean);
  const spoken = words.filter((w) => w.trim()).length;
  const finish = (m: PickerModel) => m.ttft + ((1000 * TOKENS_PER_WORD) / m.tps) * spoken;
  const longest = Math.max(...models.map(finish));
  const winner = models.reduce<PickerModel | undefined>((w, m) => (!w || finish(m) < finish(w) ? m : w), undefined);
  const mark = winner && longest ? (finish(winner) / longest) * 100 : 0;
  // It opens on the finished race, so the result is never blank, then runs it once shortly after load.
  const [t, setT] = useState(longest);
  const [run, setRun] = useState(0); // bump to race again
  const opts = useRef<Array<HTMLButtonElement | null>>([]);
  const reduce = useReducedMotion();
  const id = useId();

  // One clock for the whole race, so every lane starts on the same gun.
  useEffect(() => {
    if (reduce) {
      setT(longest);
      return;
    }
    let raf = 0;
    const go = () => {
      setT(0);
      const t0 = performance.now();
      const tick = () => {
        const now = performance.now() - t0;
        setT(Math.min(now, longest));
        if (now < longest) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const wait = setTimeout(go, run === 0 ? 1400 : 0);
    return () => {
      clearTimeout(wait);
      cancelAnimationFrame(raf);
    };
  }, [run, longest, reduce]);

  const select = (m: PickerModel) => {
    if (m.disabled) return;
    if (value === undefined) setInner(m.id);
    onValueChange?.(m.id);
  };
  const key = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = models.length;
    const to = e.key === "ArrowDown" ? (i + 1) % n : e.key === "ArrowUp" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    // Selection follows focus, so the answer below always belongs to the lane you are on.
    opts.current[to]?.focus();
    const m = models[to]!;
    if (!m.disabled) select(m);
  };

  if (!models.length) return <p className={cx("rounded-shell border border-dashed border-rim px-4 py-8 text-center text-[13px] text-ink-3", className)}>No models</p>;

  return (
    <div className={cx("@container rounded-shell border border-rim bg-surface", className)}>
      <div className="flex items-center gap-3 px-4 pb-1.5 pt-3.5">
        <p className="line-clamp-2 min-w-0 flex-1 text-[13.5px] leading-[1.4] text-ink-2">{prompt ?? "The same answer from every model"}</p>
        <button
          type="button"
          onClick={() => setRun((r) => r + 1)}
          className="relative -me-2 flex h-8 items-center gap-1.5 rounded-inner px-2.5 text-[13px] font-medium text-ink-2 transition-colors before:absolute before:-inset-1 before:content-[''] hover:bg-hover hover:text-ink active:bg-press"
        >
          <Icon name="replay" size={15} />
          Race again
        </button>
      </div>
      <p id={id + "-answer"} className="sr-only">
        Every model streams this answer: {sample}
      </p>
      <div
        role="listbox"
        aria-label={rest["aria-label"] ?? "Model"}
        aria-orientation="vertical"
        aria-describedby={id + "-answer"}
        className="flex flex-col gap-0.5 p-2"
      >
        {models.map((m, i) => {
          const on = m.id === picked;
          const l = lane(m, words, spoken, t);
          const fast = m.id === winner?.id;
          // The bar is time, not progress: it grows with the race clock and freezes where this model finished,
          // so the finished race still reads as a race (short bars won). Pale while it waits, solid while it writes.
          const waited = longest ? (Math.min(l.clock, m.ttft) / longest) * 100 : 0;
          const wrote = longest ? (Math.max(0, l.clock - m.ttft) / longest) * 100 : 0;
          return (
            <button
              key={m.id}
              ref={(el) => {
                opts.current[i] = el;
              }}
              type="button"
              role="option"
              aria-selected={on}
              aria-disabled={m.disabled || undefined}
              tabIndex={on ? 0 : -1}
              onClick={() => select(m)}
              onKeyDown={(e) => key(e, i)}
              className={cx(
                "group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 rounded-inner px-3 py-3 text-start transition-colors duration-150 @[560px]:grid-cols-[11rem_minmax(0,1fr)_3.5rem]",
                "relative before:absolute before:inset-y-2 before:start-0 before:w-[3px] before:rounded-full before:transition-colors",
                on ? "bg-band before:bg-ink" : "hover:bg-hover active:bg-press",
                m.disabled && "opacity-45",
              )}
            >
              <span className="col-start-1 row-start-1 min-w-0">
                <span className={cx("flex items-center gap-1.5 text-[14.5px] text-ink", on ? "font-semibold" : "font-medium")}>
                  <span className="truncate">{m.name}</span>
                  {on ? <Icon name="check" size={16} className="[&_path]:[stroke-width:2.4]" /> : null}
                </span>
                <span className="tnum block truncate text-[12.5px] text-ink-3">
                  {m.tps} tokens/s, first token {(m.ttft / 1000).toFixed(1)} s
                </span>
              </span>
              <span className="tnum col-start-2 row-start-1 text-end text-[13px] text-ink-2 @[560px]:col-start-3">{money(costPerTask(m, task))}</span>

              {/* The track: pale while the model waits, solid while it writes. The clock rides the tip of the bar and stops where this model finished. */}
              <span aria-hidden="true" className="relative col-span-2 row-start-2 me-[4.5rem] h-2 rounded-full bg-[color-mix(in_srgb,var(--captain-ink)_7%,transparent)] @[560px]:col-span-1 @[560px]:col-start-2 @[560px]:row-start-1">
                <span className="absolute inset-y-0 left-0 overflow-hidden rounded-full" style={{ width: waited + wrote + "%" }}>
                  <span className="absolute inset-0 bg-[color-mix(in_srgb,var(--captain-ink)_16%,transparent)]" />
                  <span
                    className={cx("absolute inset-y-0 right-0", on ? "bg-ink" : "bg-[color-mix(in_srgb,var(--captain-ink)_52%,transparent)]")}
                    style={{ width: waited + wrote ? (wrote / (waited + wrote)) * 100 + "%" : "0%" }}
                  />
                </span>
                <span className="absolute -inset-y-8 hidden w-px bg-accent opacity-60 @[560px]:block" style={{ left: mark + "%" }} />
                {i === 0 ? (
                  <span className="absolute bottom-[calc(100%+9px)] hidden -translate-x-1/2 whitespace-nowrap text-[11px] font-medium text-accent-ink @[560px]:block" style={{ left: mark + "%" }}>
                    fastest finish
                  </span>
                ) : null}
                <span
                  className={cx("tnum absolute top-1/2 ms-2.5 -translate-y-1/2 whitespace-nowrap text-[13px] font-medium transition-colors duration-150", !l.done ? "text-ink-3" : fast ? "text-accent-ink" : "text-ink")}
                  style={{ left: waited + wrote + "%" }}
                >
                  {(l.clock / 1000).toFixed(1)} s{fast && l.done ? <span className="sr-only"> fastest</span> : null}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <Answer model={models.find((m) => m.id === picked) ?? models[0]} words={words} spoken={spoken} t={t} task={task} />
    </div>
  );
}

/** The full answer for one model, wrapped and growing at that model's speed. Its height is fixed, so nothing below moves. */
function Answer({ model, words, spoken, t, task }: { model?: PickerModel; words: string[]; spoken: number; t: number; task: { label: string; input: number; output: number } }) {
  if (!model) return null;
  const l = lane(model, words, spoken, t);
  return (
    <div aria-hidden="true" className="border-t border-rim-soft px-4 py-3">
      <p className="mb-1 flex justify-between text-[12.5px] text-ink-3">
        <span className="font-medium">{model.name}</span>
        <span className="tnum">{money(costPerTask(model, task))} per {task.label}</span>
      </p>
      {/* The whole answer sits invisible underneath, so the pane is its final height from the first frame. */}
      <p className="grid text-[14px] leading-[1.55] text-ink">
        <span className="invisible col-start-1 row-start-1">{words.join("")}</span>
        <span className="col-start-1 row-start-1">
          {words.slice(0, l.n).join("")}
          {!l.done ? <span className="ms-px inline-block h-[1.05em] w-[2px] translate-y-[3px] bg-accent" /> : null}
        </span>
      </p>
    </div>
  );
}
