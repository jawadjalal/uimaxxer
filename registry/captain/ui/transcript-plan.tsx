"use client";
// uimaxxer · Transcript plan and swarm, MIT. The plan is drawn as the swarm it will start: every step carries its crew of agent cells. Delight: drag a crew sideways and agents split off or fold back into it, the order reshuffles under your finger, and what you approve is exactly the swarm that runs.
import { AnimatePresence, Reorder, motion, useDragControls, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type KeyboardEvent as RKeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import type { BlockProps, PlanBlock, PlanStep, SwarmAgent, SwarmBlock } from "@/registry/captain/ui/transcript-types";
import { clock, plural } from "@/registry/captain/ui/transcript-core";
import { typeOf } from "@/registry/captain/ui/transcript-marks";
import { SPRING, SPRING_LAYOUT, clamp, cx } from "@/registry/captain/ui/captain";
import { Icon as CIcon } from "@/registry/captain/ui/icons";
import { ActionButton as Btn, Acts, AgentCell, Mark, type CellLook } from "@/registry/captain/ui/transcript-blocks";

const MAX = 8;
const STEP_PX = 26; // how far a crew drag travels per agent: one cell and its gap

/* ---------- a crew: the agents one step will start. Drag it, use the arrows, or tap the open cell ---------- */
function Crew({ step, live, onChange, className }: { step: PlanStep; live: boolean; onChange: (n: number) => void; className?: string }) {
  const n = step.agents || 1;
  const reduce = useReducedMotion();
  const drag = useRef<{ x: number; n0: number } | null>(null);
  const [held, setHeld] = useState(false);
  const cells = Array.from({ length: n }, (_, i) => i);
  const look: CellLook = live ? "ready" : "done";
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    if (!live || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, n0: n };
    setHeld(true);
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const next = clamp(d.n0 + Math.round((e.clientX - d.x) / STEP_PX), 1, MAX);
    if (next !== n) onChange(next);
  };
  const up = () => { drag.current = null; setHeld(false); };
  const key = (e: RKeyboardEvent<HTMLDivElement>) => {
    const next = e.key === "ArrowRight" || e.key === "ArrowUp" ? n + 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? n - 1 : e.key === "Home" ? 1 : e.key === "End" ? MAX : null;
    if (next == null) return;
    e.preventDefault(); e.stopPropagation();
    onChange(clamp(next, 1, MAX));
  };
  const label = typeOf(step.type)[0];
  const body = (
    <motion.span layout={!reduce} transition={SPRING_LAYOUT} className="flex items-center gap-1">
      <AnimatePresence initial={false} mode="popLayout">
        {cells.map((i) => (
          <motion.span key={i} layout={!reduce} transition={SPRING} initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4, x: -14 }}
            animate={{ opacity: 1, scale: 1, x: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4, x: -14, transition: { duration: 0.16 } }}>
            <AgentCell type={step.type} look={look} s={live ? 22 : 16} />
          </motion.span>
        ))}
      </AnimatePresence>
      {live && n < MAX && (
        // A pointer shortcut only, so it is not a button: the slider around it already takes the arrow keys.
        <motion.span layout={!reduce} transition={SPRING_LAYOUT} aria-hidden="true" onPointerDown={(e) => e.stopPropagation()} onClick={() => onChange(n + 1)}
          className="pressable well grid size-[22px] place-items-center rounded-[6px] text-ink-3 opacity-50 transition-opacity duration-150 hover:text-ink group-hover/step:opacity-100 group-focus-within/step:opacity-100 [@media(hover:none)]:opacity-100">
          <CIcon name="plus" size={12} />
        </motion.span>
      )}
    </motion.span>
  );
  if (!live) return <span className={cx("flex items-center", className)} aria-label={`${plural(n, "agent")}, ${label}`}>{body}</span>;
  return (
    <div role="slider" tabIndex={0} aria-label={`Agents on ${step.title}`} aria-valuemin={1} aria-valuemax={MAX} aria-valuenow={n} aria-valuetext={`${plural(n, label.toLowerCase() + " agent")}`}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
      className={cx("relative -my-1 flex min-h-11 touch-pan-y select-none items-center rounded-inner px-1.5 outline-none transition-colors duration-150 focus-visible:bg-hover", className,
        held ? "cursor-grabbing bg-hover" : "cursor-ew-resize hover:bg-hover")}>
      {body}
    </div>
  );
}

/* ---------- one step ---------- */
function Step({ s, i, count, live, done, editing, setEditing, onTitle, onAgents, onRemove, onMove, onDragEnd }: {
  s: PlanStep; i: number; count: number; live: boolean; done: boolean; editing: boolean; setEditing: (v: boolean) => void;
  onTitle: (v: string) => void; onAgents: (n: number) => void; onRemove: () => void; onMove: (to: number) => void; onDragEnd: () => void;
}) {
  const controls = useDragControls();
  const reduce = useReducedMotion();
  const key = (e: RKeyboardEvent) => {
    const to = e.key === "ArrowUp" ? i - 1 : e.key === "ArrowDown" ? i + 1 : e.key === "Home" ? 0 : e.key === "End" ? count - 1 : null;
    if (to == null) return;
    e.preventDefault(); e.stopPropagation();
    onMove(to);
  };
  const row: ReactNode = (
    <>
      {live
        ? <button type="button" onPointerDown={(e) => controls.start(e)} onKeyDown={key} aria-label={`Move ${s.title}. Step ${i + 1} of ${count}. Arrow keys move it.`}
            className="grid h-11 w-6 shrink-0 cursor-grab touch-none place-items-center rounded-chip text-ink-3 outline-none transition-colors hover:text-ink focus-visible:bg-hover active:cursor-grabbing">
            <svg width="8" height="14" viewBox="0 0 8 14" fill="currentColor" aria-hidden="true"><circle cx="2" cy="2" r="1.25" /><circle cx="6" cy="2" r="1.25" /><circle cx="2" cy="7" r="1.25" /><circle cx="6" cy="7" r="1.25" /><circle cx="2" cy="12" r="1.25" /><circle cx="6" cy="12" r="1.25" /></svg>
          </button>
        : <span aria-hidden="true" className={cx("grid w-6 shrink-0 place-items-center", done ? "text-success" : "text-ink-3")}>{done ? <CIcon name="check" size={15} /> : <i className="block size-1.5 rounded-full bg-current" />}</span>}
      {editing
        ? <input aria-label="Step title" autoFocus defaultValue={s.title} onBlur={(e) => { onTitle(e.currentTarget.value); setEditing(false); }}
            onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") setEditing(false); e.stopPropagation(); }}
            className="well h-9 min-w-0 rounded-inner px-2.5 text-[14.5px] text-ink outline-none" />
        : live
          ? <button type="button" onClick={() => setEditing(true)} aria-label={`${s.title}. Edit`}
              className="min-w-0 rounded-chip py-1 text-left text-[14.5px] leading-snug text-ink outline-none transition-colors hover:text-accent-ink focus-visible:bg-hover">{s.title}</button>
          : <span className={cx("min-w-0 py-1 text-[14px] leading-snug", done ? "text-ink-2" : "text-ink")}>{s.title}</span>}
      <Crew step={s} live={live} onChange={onAgents} className="justify-self-end @max-[460px]:col-start-2 @max-[460px]:row-start-2 @max-[460px]:-ml-1.5 @max-[460px]:-mt-1 @max-[460px]:justify-self-start" />
      {live && (
        <button type="button" onClick={onRemove} aria-label={`Remove ${s.title}`}
          className="grid size-7 shrink-0 place-items-center rounded-chip text-ink-3 opacity-0 @max-[460px]:col-start-3 @max-[460px]:row-start-1 outline-none transition-[opacity,color,background-color] hover:bg-hover hover:text-ink focus-visible:bg-hover focus-visible:opacity-100 group-hover/step:opacity-100 [@media(hover:none)]:opacity-100">
          <CIcon name="x" size={14} />
        </button>
      )}
    </>
  );
  const cls = cx("group/step relative grid items-center gap-x-2 rounded-inner px-1", live ? "min-h-11 grid-cols-[24px_minmax(0,1fr)_auto_auto] @max-[460px]:grid-cols-[24px_minmax(0,1fr)_auto] @max-[460px]:pb-1.5" : "min-h-9 grid-cols-[24px_minmax(0,1fr)_auto]");
  if (!live) return <li data-step={s.id} className={cls}>{row}</li>;
  return (
    <Reorder.Item value={s} dragListener={false} dragControls={controls} onDragEnd={onDragEnd} layout="position" transition={SPRING_LAYOUT}
      whileDrag={{ scale: 1.015, boxShadow: "var(--captain-lift)", backgroundColor: "var(--captain-surface)", zIndex: 2 }} className={cls} data-step={s.id}>
      {row}
    </Reorder.Item>
  );
}

/* ---------- the plan ---------- */
export function PlanBody({ block: b, state: st, act }: BlockProps<PlanBlock>) {
  const [steps, setSteps] = useState<PlanStep[]>(b.steps || []);
  const [edit, setEdit] = useState<string | null>(null);
  const [say, setSay] = useState("");
  const reduce = useReducedMotion();
  useEffect(() => { setSteps(b.steps || []); }, [b.steps]);
  const live = st === "waiting";
  // side effects stay out of state updaters: StrictMode runs updaters twice
  const cur = useRef(steps); cur.current = steps;
  const change = (n: PlanStep[], action: "reorder" | "edit") => { cur.current = n; setSteps(n); act(action, n); };
  const move = (from: number, to: number) => {
    const s = cur.current;
    if (to < 0 || to >= s.length || to === from) return;
    const n = s.slice(), x = n.splice(from, 1)[0]!; n.splice(to, 0, x);
    change(n, "reorder"); setSay(`${x.title}, step ${to + 1} of ${n.length}`);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-step="${CSS.escape(x.id)}"] button`)?.focus());
  };
  const agents = steps.reduce((n, s) => n + (s.agents || 1), 0);
  const list = live
    ? (
      <Reorder.Group axis="y" values={steps} onReorder={(n) => { cur.current = n; setSteps(n); }} className="flex flex-col" aria-label="Steps" as="ol">
        {steps.map((s, i) => (
            <Step key={s.id} s={s} i={i} count={steps.length} live done={false} editing={edit === s.id} setEditing={(v) => setEdit(v ? s.id : null)}
              onTitle={(v) => { v = v.trim(); if (v && v !== s.title) change(cur.current.map((y) => (y.id === s.id ? { ...y, title: v } : y)), "edit"); }}
              onAgents={(n) => { change(cur.current.map((y) => (y.id === s.id ? { ...y, agents: n } : y)), "edit"); setSay(`${s.title}: ${plural(n, "agent")}`); }}
              onRemove={() => change(cur.current.filter((y) => y.id !== s.id), "edit")}
              onMove={(to) => move(i, to)} onDragEnd={() => act("reorder", cur.current)} />
        ))}
      </Reorder.Group>
    )
    : (
      <ol className="flex flex-col" aria-label="Steps">
        {steps.map((s, i) => <Step key={s.id} s={s} i={i} count={steps.length} live={false} done={st === "done"} editing={false} setEditing={() => {}} onTitle={() => {}} onAgents={() => {}} onRemove={() => {}} onMove={() => {}} onDragEnd={() => {}} />)}
      </ol>
    );
  return (
    <div className={cx("@container", live && "lifted rounded-shell px-2 pb-2 pt-1.5", st === "planning" && "opacity-70")}>
      {list}
      <span className="sr-only" aria-live="assertive">{say}</span>
      {live && (
        <div className="mt-2 flex flex-wrap items-center gap-1 px-1">
          <Btn kind="ink" k="↵" onClick={() => act("approve", steps)}>
            <span>Approve and start{" "}
              <span className="tnum relative inline-grid overflow-hidden align-bottom">
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.span key={agents} initial={reduce ? { opacity: 0 } : { y: "-70%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={reduce ? { opacity: 0 } : { y: "70%", opacity: 0 }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}>
                    {agents}
                  </motion.span>
                </AnimatePresence>
              </span>{" "}{agents === 1 ? "agent" : "agents"}</span>
          </Btn>
          <Btn onClick={() => { const id = "s" + Date.now().toString(36); const n = [...cur.current, { id, title: "New step", type: "build", agents: 1 }]; change(n, "edit"); setEdit(id); }}>
            <CIcon name="plus" size={14} />Add step
          </Btn>
        </div>
      )}
    </div>
  );
}

/* ---------- the swarm: the same cells, now running ---------- */
const ASTATE: Record<string, string> = { queued: "Queued", working: "Working", needs: "Needs you", failed: "Failed, retrying", done: "Done" };
export function SwarmBody({ block: b, state: st, act }: BlockProps<SwarmBlock>) {
  const [pick, setPick] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const lanes = b.lanes || [];
  const big = lanes.reduce((n, l) => n + l.agents.length, 0) > 120;
  let k = 0;
  const ask = b.ask;
  return (
    <div className="flex flex-col gap-1">
      {lanes.map((l) => {
        const sel: SwarmAgent | undefined = pick ? l.agents.find((a) => a.id === pick) : undefined;
        return (
          <div key={l.id} role="group" aria-label={l.title} className="flex flex-col gap-1.5 rounded-inner py-1 @min-[520px]:grid @min-[520px]:grid-cols-[minmax(0,1fr)_auto] @min-[520px]:items-center @min-[520px]:gap-4">
            <span aria-hidden="true" className="truncate text-[13.5px] text-ink-2">{l.title}</span>
            <div className="flex flex-wrap gap-1 @min-[520px]:justify-end">
              {l.agents.map((a) => {
                const d = (k++ * 0.035) % 1.4;
                return (
                  <motion.button key={a.id} type="button" aria-pressed={pick === a.id} aria-label={`${a.id}, ${ASTATE[a.state] || a.state}`} title={big ? undefined : `${a.id} · ${ASTATE[a.state] || a.state}`}
                    onClick={() => setPick(pick === a.id ? null : a.id)}
                    initial={st === "delegating" && !reduce ? { opacity: 0, scale: 0.5, y: -6 } : false} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ ...SPRING, delay: st === "delegating" ? d : 0 }}
                    className={cx("pressable rounded-[6px] outline-none transition-[translate,box-shadow] duration-150 ease-snap focus-visible:brightness-110", pick === a.id && "-translate-y-[3px] shadow-lift")}>
                    <AgentCell type={a.type} look={a.state as CellLook} s={big ? 10 : 24} />
                  </motion.button>
                );
              })}
            </div>
            {sel && (
              <div className="col-span-2 flex items-center gap-2 text-[13px]">
                <Mark type={sel.type} s={14} /><b className="font-medium text-ink">{sel.id}</b><span className="truncate text-ink-2">{sel.step || ASTATE[sel.state]}</span>
                {sel.ms != null && <span className="tnum ml-auto text-ink-3">{clock(sel.ms)}</span>}
              </div>
            )}
          </div>
        );
      })}
      {ask && st === "waiting" && (
        <div className="raised mt-2 rounded-shell p-3">
          <div className="flex items-start gap-2 text-[14px] leading-snug">
            <span className="mt-0.5"><Mark type={ask.from.type} s={16} /></span>
            <p><b className="font-medium text-ink">{ask.from.id}</b> <span className="text-ink-2">{ask.text}</span></p>
          </div>
          <Acts>{ask.options.map((o, i) => <Btn key={o} kind={i ? undefined : "ink"} k={String(i + 1)} onClick={() => act("answer", o)}>{o}</Btn>)}</Acts>
        </div>
      )}
    </div>
  );
}
export function swarmMeta(b: SwarmBlock): ReactNode {
  let n = 0; const c: Record<string, number> = {};
  for (const l of b.lanes || []) for (const a of l.agents) { n++; c[a.state] = (c[a.state] || 0) + 1; }
  return <>{plural(n, "agent")}{c.working ? ` · ${c.working} working` : ""}{c.done && c.done !== n ? ` · ${c.done} done` : ""}{c.failed ? ` · ${c.failed} retrying` : ""}{c.needs ? <span className="text-accent-ink"> · {c.needs} needs you</span> : ""}</>;
}
