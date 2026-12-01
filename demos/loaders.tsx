"use client";
// Thirty-five loaders on one clock. Grab the ruler and the whole sheet scrubs together; fling it and they spin on, then settle back to real time.
import { animate, useReducedMotion, type AnimationPlaybackControls } from "motion/react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { CATALOG, createLoaderClock, useLoaderClock, type LoaderClock } from "@/registry/captain/ui/loaders";
import { DEFS } from "@/registry/captain/ui/loaders-defs";
import { cx, project, rubber } from "@/registry/captain/ui/captain";
import { Icon } from "@/registry/captain/ui/icons";

/** Words for the text loaders, short enough to sit in one cell. */
const WORDS: Record<string, string | string[]> = {
  scramble: "Decoding",
  typewriter: ["Reading", "Writing"],
  shimmer: "Thinking",
  anagram: "Planner",
  braille: "Working",
};
const PPS = 56; // ruler px per second

export default function LoadersDemo() {
  const clock = useMemo(() => createLoaderClock(), []);
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5 text-ink">
      <ul className="grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-7" aria-label="Thirty-five loaders on one clock">
        {CATALOG.map(({ name, title, Component }) => {
          const text = name in WORDS;
          // wide loaders (bars, skeletons) shrink to the cell's width instead of spilling into their neighbours
          const size = text ? 26 : Math.min(44, Math.floor(88 / (DEFS[name].aspect ?? 1)));
          return (
            <li key={name} className="flex flex-col items-center gap-1.5">
              <span className="grid h-11 w-full place-items-center">
                <Component clock={clock} size={size} text={WORDS[name]} label={title} seed={7} />
              </span>
              <span className="text-[11.5px] leading-none tracking-[0.01em] text-ink-3">{title}</span>
            </li>
          );
        })}
      </ul>
      <ClockBar clock={clock} />
    </div>
  );
}

function ClockBar({ clock }: { clock: LoaderClock }) {
  const { playing } = useLoaderClock(clock);
  const reduce = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const [held, setHeld] = useState(false);
  const [now, setNow] = useState(0);
  const drag = useRef<{ x: number; t0: number; was: boolean; last: number; at: number; v: number } | null>(null);
  const fling = useRef<AnimationPlaybackControls | null>(null);
  const resume = useRef(true);

  // the ruler and the readout repaint from the clock every frame, outside React
  useEffect(() => {
    let raf = 0, lastLabel = "";
    // Size and ink are read once and on resize or theme change, never per frame: a read here would force a style
    // and layout pass right after thirty-five loaders have written to the page.
    // Setting a canvas font resolves the canvas's style too, so the font is set only when the context is fresh.
    let W = 0, H = 0, ink = "", font = "", fresh = true;
    const measure = () => {
      const c = canvas.current;
      if (!c) return;
      const cs = getComputedStyle(c);
      W = c.clientWidth; H = c.clientHeight; ink = cs.color; font = `500 11px ${cs.fontFamily}`; fresh = true;
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (canvas.current) ro.observe(canvas.current);
    const mo = new MutationObserver(measure);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
    const paint = () => {
      raf = requestAnimationFrame(paint);
      const t = clock.now();
      const label = `${t.toFixed(2)}`;
      if (readout.current && label !== lastLabel) readout.current.textContent = lastLabel = label;
      const c = canvas.current;
      if (!c) return;
      const g = c.getContext("2d");
      if (!g) return;
      const r = Math.min(2, window.devicePixelRatio || 1);
      if (c.width !== Math.round(W * r)) { c.width = Math.round(W * r); c.height = Math.round(H * r); fresh = true; }
      if (fresh) {
        g.setTransform(r, 0, 0, r, 0, 0);
        g.font = font;
        g.textAlign = "center";
        fresh = false;
      }
      g.clearRect(0, 0, W, H);
      const mid = W / 2;
      g.fillStyle = ink;
      const from = Math.floor((t - mid / PPS) * 4) / 4, to = t + mid / PPS;
      for (let s = from; s <= to; s += 0.25) {
        if (s < 0) continue;
        const x = mid + (s - t) * PPS, whole = Math.abs(s - Math.round(s)) < 1e-6;
        // ticks fade toward the ends of the window, so the ruler reads as a dial turning under glass
        g.globalAlpha = 0.25 + 0.75 * (1 - Math.abs(x - mid) / mid) ** 1.5;
        if (whole) {
          g.fillRect(x - 1, 9, 2, 12);
          g.fillText(String(Math.round(s)), x, H - 7);
        } else g.fillRect(x - 0.75, 13, 1.5, 5);
      }
      g.globalAlpha = 1;
    };
    paint();
    return () => { cancelAnimationFrame(raf); ro.disconnect(); mo.disconnect(); };
  }, [clock]);

  useEffect(() => clock.subscribe(() => setNow(Math.round(clock.now() * 10) / 10)), [clock]);

  const stopFling = () => { fling.current?.stop(); fling.current = null; };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const was = fling.current ? resume.current : clock.playing;
    stopFling();
    clock.pause();
    drag.current = { x: e.clientX, t0: clock.now(), was, last: e.clientX, at: e.timeStamp, v: 0 };
    setHeld(true);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    // the ruler moves 1:1 with the finger: dragging left moves time forward
    const raw = d.t0 - (e.clientX - d.x) / PPS;
    clock.set(raw < 0 ? rubber(raw * PPS, 120) / PPS : raw);
    const dt = Math.max(1, e.timeStamp - d.at);
    d.v = 0.7 * (-(e.clientX - d.last) / PPS / (dt / 1000)) + 0.3 * d.v;
    d.last = e.clientX; d.at = e.timeStamp;
  };
  const up = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setHeld(false);
    resume.current = d.was;
    const from = clock.now();
    const to = Math.max(0, from + (reduce ? 0 : project(d.v * 1000) / 1000));
    if (reduce || Math.abs(to - from) < 0.01) { clock.set(Math.max(0, from)); if (d.was) clock.play(); return; }
    // a fling spins the clock on, seeded with the finger's speed, then hands back to real time
    fling.current = animate(from, to, {
      type: "spring", velocity: d.v, stiffness: 120, damping: 26, restDelta: 0.001,
      onUpdate: (v) => clock.set(v),
      onComplete: () => { fling.current = null; if (resume.current) clock.play(); },
    });
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 1 : 0.1;
    const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? step : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -step : e.key === "Home" ? -Infinity : null;
    if (d == null) return;
    e.preventDefault();
    stopFling();
    clock.pause();
    clock.set(d === -Infinity ? 0 : Math.max(0, clock.now() + d));
  };
  const toggle = () => { stopFling(); if (clock.playing) clock.pause(); else clock.play(); };

  return (
    <div className="raised flex items-center gap-3 rounded-shell p-2 pr-4">
      <button type="button" onClick={toggle} aria-label={playing ? "Pause the clock" : "Play the clock"}
        className="grid size-10 shrink-0 place-items-center rounded-inner key-ink outline-none focus-visible:bg-accent">
        <Icon name={playing ? "pause" : "play"} size={18} />
      </button>
      <div role="slider" tabIndex={0} aria-label="Clock, in seconds" aria-valuemin={0} aria-valuemax={3600}
        aria-valuenow={now} aria-valuetext={`${now.toFixed(1)} seconds`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
        className={cx("well relative h-10 min-w-0 flex-1 touch-none select-none overflow-hidden rounded-inner text-ink-2 outline-none focus-visible:bg-hover",
          held ? "cursor-grabbing" : "cursor-grab")}>
        <canvas ref={canvas} className="absolute inset-0 size-full" aria-hidden="true" />
        <span aria-hidden="true" className={cx("absolute inset-y-1 left-1/2 w-[3px] -translate-x-1/2 rounded-full bg-accent transition-transform duration-150 ease-snap",
          held && "scale-y-110")} />
      </div>
      <span className="w-[68px] shrink-0 text-right text-[17px] leading-none text-ink display tnum">
        <span ref={readout}>0.00</span><span className="ml-0.5 text-[13px] text-ink-3">s</span>
      </span>
    </div>
  );
}

