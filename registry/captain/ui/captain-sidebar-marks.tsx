"use client";
// uimaxxer · Captain sidebar marks, MIT. The Captain's Helm, the agents' pixel marks, a mission's swarm of cells and its ring.
// Every pose is a pure function of time on one shared clock, so many marks on a page never drift and a recording can step them.
import { memo, useMemo, useRef, useState, useEffect } from "react";
import { useIsoLayoutEffect } from "@/registry/captain/ui/captain";
import { DOM, type AgentType, type CaptainState, type Counts, type Mission, type Agent } from "./captain-sidebar-core";

const still = () => DOM && matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- one clock for every motion on the page ---------- */
const subs = new Set<(t: number) => void>();
let raf = 0;
function loop(t: number) {
  subs.forEach((f) => f(t));
  raf = subs.size ? requestAnimationFrame(loop) : 0;
}
export function onTick(f: (t: number) => void) {
  subs.add(f);
  if (!raf && DOM) raf = requestAnimationFrame(loop);
  return () => { subs.delete(f); };
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const eo = (p: number) => 1 - Math.pow(1 - p, 3);
const eio = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const back = (p: number) => 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2);
const bump = (p: number) => (p <= 0 || p >= 1 ? 0 : Math.sin(Math.PI * p));

/* ---------- square-pixel glyphs: '#' solid, '+' 50% dither ---------- */
const M16 = "................";
const P = (s: string) => s.split("/");
const MK: Record<string, string[]> = {
  eye: P(`${M16}/${M16}/${M16}/......####....../...##########.../..####....####../.####..##..####./####..####..####/####..####..####/.####..##..####./..####....####../...++++++++++.../......++++....../${M16}/${M16}/${M16}`),
  nib: P(`${M16}/.......##......./......####....../.....######...../....########..../....###..###..../...####..####.../...#####.####.../...####.#####.../....###.####..../....###.###...../.....++++++...../.....++++++...../.....++++++...../${M16}/${M16}`),
  flask: P(`${M16}/.....######...../......####....../......####....../......####....../.....######...../....###..###..../...###....###.../..###......###../..##++++++++##../.###++++++++###./.##++++++++++##./.##############./${M16}/${M16}/${M16}`),
  bolt: P(`${M16}/.........####.../........####..../.......####...../......####....../.....####......./....##########../...##########.../........####..../.......####...../......++++....../.....+++......../....++........../${M16}/${M16}/${M16}`),
  lens: P(`${M16}/....######....../...########...../..###++++###..../..##++++++##..../..##++++++##..../..##++++++##..../..###++++###..../...########...../....#######...../.........###..../..........###.../...........###../............##../${M16}/${M16}`),
  shield: P(`${M16}/..############../..##++++++####../..##++++++####../..##++++++####../..##++++++####../..###+++++####../...##+++++###.../...###++++###.../....##++++##..../.....##++##...../......####....../.......##......./${M16}/${M16}/${M16}`),
  leaf: P(`${M16}/............##../.........#####../......########../....##########../...###++######../..###++#######../..##++#######.../..##+#######..../..#.######....../.#..####......../#.............../${M16}/${M16}/${M16}/${M16}`),
  cube: P(`${M16}/${M16}/.......++......./.....++++++...../...++++++++++.../..++++++++++++../..##++++++++##../..####++++####../..######.######./..######.######./..######.######./..######.######./...#####.#####../.....###.###..../${M16}/${M16}`),
};
const pc = new Map<string, [string, string]>();
function paths(rows: string[], ph: number): [string, string] {
  const k = rows.join() + ph;
  const hit = pc.get(k);
  if (hit) return hit;
  let s = "", d = "";
  rows.forEach((r, y) => {
    let run = -1;
    for (let x = 0; x <= r.length; x++) {
      const c = r[x];
      if (c === "#") { if (run < 0) run = x; } else if (run >= 0) { s += `M${run} ${y}h${x - run}v1h${run - x}z`; run = -1; }
      if (c === "+" && (x + y + ph) % 2 === 0) d += `M${x} ${y}h1v1h-1z`;
    }
  });
  pc.set(k, [s, d]);
  return [s, d];
}

const NAMES = ["eye", "nib", "flask", "bolt", "lens", "shield", "leaf", "cube"] as const;
const HUES = ["#2E5BFF", "#C98A0B", "#1E8A4C", "#0E7C86", "#6B4BD6", "#A63A9C"];
/** The eight built-in agent types: [label, mark, colour]. Shared with composer-kit. */
export const TYPES: Record<string, [string, string, string]> = {
  review: ["Review", "eye", "#2E5BFF"], tests: ["Tests", "flask", "#1E8A4C"], build: ["Build", "cube", "#0E7C86"],
  research: ["Research", "lens", "#6B4BD6"], security: ["Security", "shield", "#A63A9C"], docs: ["Docs", "leaf", "#8A6A12"],
  design: ["Design", "nib", "#C2410C"], ship: ["Ship", "bolt", "#C98A0B"],
};
const hash = (s: string) => { let n = 0; for (const c of String(s)) n = (n * 31 + c.charCodeAt(0)) >>> 0; return n; };
export const typeOf = (t: AgentType): [string, string, string] => TYPES[t] ?? [String(t), NAMES[hash(t) % 8]!, HUES[hash(t) % 6]!];

/** An agent's mark: a 16-pixel glyph in its type's colour. While it works, the dither shimmers on the shared clock. */
export const Mark = memo(function Mark({ type, work, s = 14 }: { type: AgentType; work?: boolean; s?: number }) {
  const t = typeOf(type);
  const rows = MK[t[1]]!;
  const [a, d0] = paths(rows, 0);
  const d1 = paths(rows, 1)[1];
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (!work || still()) return;
    let ph = -1;
    return onTick((now) => {
      const p = Math.floor(now / 400) % 2;
      if (p === ph || !ref.current) return;
      ph = p;
      ref.current.dataset.ph = String(p);
    });
  }, [work]);
  return (
    <svg ref={ref} width={s} height={s} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className="group/mk block flex-none" style={{ color: t[2] }} data-ph="0">
      <path d={a} fill="currentColor" />
      <path d={d0} fill="currentColor" className="group-data-[ph=1]/mk:hidden" />
      <path d={d1} fill="currentColor" className="hidden group-data-[ph=1]/mk:inline" />
    </svg>
  );
});

/* ---------- the Captain's Helm: one at the centre, six around it, a motion for each state ---------- */
const KN = 6, KR = 8.6, A0 = -Math.PI / 2;
/** A pose of the Helm: [core scale, then radius, scale and opacity for each of the six]. Pure, for recordings. */
export function pose(s: CaptainState, t: number, T: number): number[] {
  const v = [1];
  for (let i = 0; i < KN; i++) {
    let r = KR, k = 1, o = 1;
    if (s === "thinking") { const p = (((T / 1500 - i / KN) % 1) + 1) % 1, b = bump(p / 0.42); r -= 1.7 * b; k += 0.2 * b; }
    else if (s === "planning") { const c = t % 2800, p = c - 120 - i * 150; k = p < 0 ? 0 : back(clamp(p / 420)); if (c > 2300) k *= 1 - eio(clamp((c - 2300) / 380)); }
    else if (s === "delegating") { const c = t % 2200, q = clamp((c - 60 - i * 110) / 620); r = lerp(3.4, KR, back(q)); k = lerp(0.45, 1, q); o = clamp(q * 4); if (c > 1800) o *= 1 - clamp((c - 1800) / 340); }
    else if (s === "waiting") { o = 0.38 + 0.62 * (0.5 + 0.5 * Math.sin(T / 540 + i * 2.25)); }
    else if (s === "asking") { if (i) o = 0.32; else { const c = t % 2200; r += 1.5 * (bump(c / 280) + bump((c - 380) / 280)); k = 1.12; } }
    else if (s === "reviewing") { const d = (((T / 230 - i) % KN) + KN) % KN, w = clamp(1 - d / 1.7); k = 1 + 0.42 * w; o = 0.42 + 0.58 * w; }
    else if (s === "merging") { const c = t % 2000, q = eio(clamp((c - i * 55) / 820)); r = lerp(KR, 2.4, q); k = lerp(1, 0.5, q); o = 1 - clamp((q - 0.72) / 0.28); if (c > 1420) { r = KR; k = 1; o = eo(clamp((c - 1420) / 420)); } }
    else if (s === "done") { k = 1 + 0.3 * bump(clamp((t - 60 - i * 40) / 380)); }
    else if (s === "paused") o = 0.38;
    else if (s === "offline") o = 0.26;
    v.push(r, k, o);
  }
  if (s === "thinking") v[0] = 1 + 0.1 * Math.sin(T / 380);
  else if (s === "delegating") v[0] = 1 - 0.14 * bump((t % 2200) / 320);
  else if (s === "merging") v[0] = 1 + 0.3 * bump(((t % 2000) - 820) / 520);
  else if (s === "done") v[0] = 1 + 0.34 * Math.exp(-t / 240) * Math.sin(Math.min(t, 1400) / 95);
  else if (s === "asking") v[0] = 1.06;
  return v;
}
const STILL: Partial<Record<CaptainState, 1>> = { idle: 1, paused: 1, offline: 1 };
const CORE: Partial<Record<CaptainState, string>> = { asking: "fill-accent", done: "fill-success" };

/** The Captain's mark. `at` (ms) draws a still pose. */
export const Helm = memo(function Helm({ s = "idle", size = 18, at }: { s?: CaptainState; size?: number; at?: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const mem = useRef<number[] | null>(null);
  useIsoLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const els = root.querySelectorAll<SVGCircleElement>("[data-p]");
    const t0 = performance.now(), fixed = at != null, from = fixed ? null : mem.current, calm = still() && !fixed;
    const paint = (now: number) => {
      const tg = fixed ? pose(s, at, at) : pose(s, calm ? 1e4 : now - t0, calm ? 0 : now);
      const b = from && !calm ? eo(clamp((now - t0) / 320)) : 1;
      const v = b < 1 && from ? tg.map((x, i) => lerp(from[i] ?? x, x, b)) : tg;
      mem.current = v;
      els[0]?.setAttribute("r", (3.7 * v[0]!).toFixed(2));
      for (let i = 0; i < KN; i++) {
        const r = v[1 + i * 3]!, k = v[2 + i * 3]!, o = v[3 + i * 3]!, a = A0 + (i * Math.PI) / 3, kn = els[1 + i];
        if (!kn) continue;
        kn.setAttribute("cx", (12 + Math.cos(a) * r).toFixed(2));
        kn.setAttribute("cy", (12 + Math.sin(a) * r).toFixed(2));
        kn.setAttribute("r", (2.05 * k).toFixed(2));
        kn.setAttribute("opacity", o.toFixed(2));
      }
    };
    paint(t0);
    if (fixed || calm || (STILL[s] && !from)) return;
    const off = onTick((now) => {
      paint(now);
      if ((STILL[s] && now - t0 > 340) || (s === "done" && now - t0 > 1500)) off();
    });
    return off;
  }, [s, at]);
  const kids = [<circle key="c" data-p="" cx={12} cy={12} r={3.7} className={CORE[s] ?? (s === "offline" ? "fill-none stroke-current" : "fill-current")} strokeWidth={1.5} />];
  for (let i = 0; i < KN; i++) {
    const a = A0 + (i * Math.PI) / 3;
    kids.push(<circle key={i} data-p="" cx={12 + Math.cos(a) * KR} cy={12 + Math.sin(a) * KR} r={2.05} className={i === 0 && s === "asking" ? "fill-accent" : "fill-current"} />);
  }
  return (
    <svg ref={ref} data-s={s} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="block flex-none overflow-visible text-ink">
      {kids}
    </svg>
  );
});

/* ---------- a mission's progress: a ring that fills as agents finish ---------- */
const RC = 2 * Math.PI * 6;
export function Ring({ m, c, s = 14 }: { m: Pick<Mission, "state" | "paused">; c: Counts; s?: number }) {
  const st = m.paused ? "paused" : m.state;
  const plan = !c.n || st === "thinking" || st === "planning";
  const k = st === "done" || st === "merging" ? "done" : c.needs ? "needs" : st === "paused" ? "paused" : c.failed ? "failed" : plan ? "plan" : "run";
  const p = k === "done" ? 1 : c.n ? c.done / c.n : 0;
  return (
    <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden="true" className="block flex-none overflow-visible fill-none" strokeWidth={1.6} strokeLinecap="round">
      <circle cx={8} cy={8} r={6} className={k === "plan" ? "stroke-ink-3" : "stroke-rim-strong"} strokeDasharray={k === "plan" ? "2.4 2.31" : undefined} />
      {plan ? null : <circle cx={8} cy={8} r={6} transform="rotate(-90 8 8)" strokeDasharray={RC} style={{ strokeDashoffset: RC * (1 - p), transition: "stroke-dashoffset .28s cubic-bezier(.23,1,.32,1)" }} className={k === "done" ? "stroke-success" : "stroke-ink"} />}
      {k === "needs" || k === "failed" ? <circle cx={8} cy={8} r={2.2} className={k === "needs" ? "fill-accent stroke-none" : "fill-danger stroke-none"} />
        : k === "paused" ? <path d="M6.6 6.1v3.8M9.4 6.1v3.8" className="stroke-ink-2" strokeWidth={1.5} />
        : k === "done" ? <path d="M5.5 8.2 7.2 9.9 10.5 6.3" className="stroke-success" strokeWidth={1.5} strokeLinejoin="round" /> : null}
    </svg>
  );
}

/* ---------- the swarm: a square of cells, one per agent up to 36, then each cell is a share ----------
   It sits where an avatar would. A cell that changes state pops, so you see agents finish (or get your answer) without reading a number. */
const SO: Record<Agent["state"], number> = { done: 0, working: 1, needs: 2, failed: 3, queued: 4 };
const tok = (el: Element, n: string) => getComputedStyle(el).getPropertyValue(n).trim();
export const Swarm = memo(function Swarm({ agents, c, dark, size = 32 }: { agents: Agent[]; c: Counts; dark?: boolean; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const mem = useRef<{ prev: string[] | null; pop: Record<number, number>; was: number }>({ prev: null, pop: {}, was: 0 });
  const n = agents.length;
  const k = Math.min(n, 36), cols = Math.max(3, Math.ceil(Math.sqrt(k))), rows = Math.ceil(k / cols), pitch = Math.floor(size / cols), cell = Math.max(3, Math.round(pitch * 0.74));
  const ox = Math.round((size - (cols * pitch - (pitch - cell))) / 2), oy = Math.round((size - (rows * pitch - (pitch - cell))) / 2);
  const key = useMemo(() => { let v = ""; for (const a of agents) v += a.state[0] + a.type; return v; }, [agents]);
  const list = useMemo(() => {
    const s = agents.slice().sort((a, b) => SO[a.state] - SO[b.state]);
    return Array.from({ length: k }, (_, i) => s[Math.floor(((i + 0.5) * n) / k)]!);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  useIsoLayoutEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const g = mem.current, t0 = performance.now(), calm = still();
    if (g.prev && g.prev.length === list.length && !calm) list.forEach((a, i) => { if (g.prev![i] !== a.state) g.pop[i] = t0; });
    g.prev = list.map((a) => a.state);
    const r = Math.min(2, window.devicePixelRatio || 1), x = cv.getContext("2d");
    if (!x) return;
    const col: Record<string, string> = {
      done: tok(cv, "--captain-ink-3") || "#60646C", queued: tok(cv, "--captain-rim-strong") || "rgba(17,18,20,.18)",
      needs: tok(cv, "--captain-accent") || "#2E5BFF", failed: tok(cv, "--captain-danger") || "#C4321F",
    };
    cv.width = size * r; cv.height = size * r; x.setTransform(r, 0, 0, r, 0, 0);
    let ph = -1;
    const live = (t: number) => { let l = 0; for (const i in g.pop) { if (t - g.pop[i]! < 280) l = 1; else delete g.pop[i]; } return l; };
    const draw = (t: number) => {
      const p = calm ? 0 : Math.floor(t / 200) % 2, l = live(t);
      if (p === ph && !l && !g.was) return;
      ph = p; g.was = l;
      x.clearRect(0, 0, size, size);
      list.forEach((a, i) => {
        const cx = ox + (i % cols) * pitch + cell / 2, cy = oy + Math.floor(i / cols) * pitch + cell / 2, st = a.state;
        const q = g.pop[i] != null ? 1 - eo(clamp((t - g.pop[i]!) / 280)) : 0, z = cell * (1 + 0.5 * q);
        x.globalAlpha = st === "working" && (i + p) % 2 && !q ? 0.55 : st === "done" ? 0.5 : 1;
        x.fillStyle = st === "working" ? typeOf(a.type)[2] : col[st] ?? col.queued!;
        x.beginPath();
        if (x.roundRect) x.roundRect(cx - z / 2, cy - z / 2, z, z, Math.min(1.5, z / 4)); else x.rect(cx - z / 2, cy - z / 2, z, z);
        x.fill();
      });
    };
    draw(t0);
    if (!c.working && !live(t0)) return;
    const off = onTick((t) => { draw(t); if (!c.working && !live(t) && !g.was) off(); });
    return off;
  }, [list, dark, size, hydrated]);
  return n ? <canvas ref={ref} aria-hidden="true" className="block" style={{ width: size, height: size }} /> : <Ring m={{ state: "planning" }} c={c} s={20} />;
});
