"use client";
// uimaxxer · Captain sidebar, MIT. Idea: one Captain that runs swarms, with the questions that need you dealt as a deck on top. Delight: answer the top card in place and your answer flies into its mission, where the waiting cell turns back to work, in 260 ms.
import { AnimatePresence, motion } from "motion/react";
import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type MutableRefObject, type ReactNode } from "react";
import { EASE, cx, useIsoLayoutEffect } from "@/registry/captain/ui/captain";
import { Icon, type IconName } from "@/registry/captain/ui/icons";
import {
  AGENT_ORDER, AGENT_STATES, AUTONOMY, AUTONOMY_LONG, HANDOFF_MS, STATES, ago, count, dur, money, rovingKeyDown, search, summarize, wrap,
  useAnnouncer, useCaptainSidebar, useHydrated, useMedia, useNow,
  type Agent, type Autonomy, type CaptainSidebarProps, type CaptainState, type HistoryItem, type Mission, type QueueItem, type SidebarState,
} from "./captain-sidebar-core";
import { Helm, Mark, Ring, Swarm, TYPES } from "./captain-sidebar-marks";

export * from "./captain-sidebar-core";
export { Helm, Mark, Ring, Swarm, TYPES, pose, typeOf } from "./captain-sidebar-marks";

const T = { duration: 0.22, ease: EASE } as const;
const FOCUS = "outline-none focus-visible:bg-hover";
const ROW = cx("pressable relative flex w-full min-w-0 items-center gap-2.5 rounded-inner px-2 text-left hover:bg-hover", FOCUS);
const ICON_BTN = cx("pressable relative grid size-7 flex-none place-items-center rounded-inner text-ink-2 hover:bg-hover hover:text-ink before:absolute before:-inset-2 before:content-['']", FOCUS);

/* ---------- small parts ---------- */

/** A number that rolls in from below when it changes. */
function Num({ v, reduced }: { v: number | string; reduced?: boolean }) {
  const hydrated = useHydrated();
  return (
    <motion.span key={String(v)} className="tnum inline-block" initial={hydrated ? { opacity: 0, y: reduced ? 0 : "0.45em" } : false} animate={{ opacity: 1, y: 0 }} transition={T}>
      {v}
    </motion.span>
  );
}

/** Text that wipes in once when it changes (the Captain's line, a mission's phase). */
function Wipe({ k, children, className }: { k: string; children: ReactNode; className?: string }) {
  const hydrated = useHydrated();
  return (
    <motion.span key={k} className={className} initial={hydrated ? { clipPath: "inset(0 100% 0 0)" } : false} animate={{ clipPath: "inset(0 0% 0 0)" }} transition={{ duration: 0.28, ease: "linear" }}>
      {children}
    </motion.span>
  );
}


/** The original interface icons by their old names, drawn from the Captain icon set. */
const IC: Record<string, IconName> = { search: "search", panel: "sidebar", updown: "updown", chev: "chevron", more: "more", plus: "plus", check: "check", x: "x", ask: "ask", stamp: "stamp", clash: "clash", pause: "pause", play: "play", stop: "stop", warn: "warn", clock: "clock" };
export type IcName = keyof typeof IC;
export const ICONS = Object.keys(IC) as IcName[];
/** An interface icon by its original name: 24 px grid, 1.5 px stroke. */
export function Ic({ i, s = 16 }: { i: IcName; s?: number }) {
  return <Icon name={IC[i] ?? "ask"} size={s} />;
}

const OUT: Record<HistoryItem["outcome"], IconName> = { merged: "check", shipped: "check", stopped: "stop", failed: "warn" };
const OUT_TONE: Record<HistoryItem["outcome"], string> = { merged: "text-success", shipped: "text-success", stopped: "text-ink-3", failed: "text-danger" };

/* ---------- context ---------- */

type MenuItem = { label: string; icon?: ReactNode; sub?: ReactNode; on?: boolean; multi?: boolean; keep?: boolean; run(): void } | null;
type MenuSpec = { label: string; x: number; y?: number; b?: number; items: MenuItem[] };
type Api = {
  p: CaptainSidebarProps;
  st: SidebarState;
  root: MutableRefObject<HTMLDivElement | null>;
  rh: number;
  dark: boolean;
  from: MutableRefObject<DOMRect | null>;
  setMenu(m: MenuSpec | null): void;
  under: boolean;
  setUnder(v: boolean): void;
  openPal(): void;
  missionMenu(m: Mission, x: number, y: number): void;
};
export interface SidebarContext { p: CaptainSidebarProps; st: SidebarState; mode: "panel" | "rail" | "sheet"; dark: boolean; accent: string; api: Api }
const Ctx = createContext<SidebarContext | null>(null);
/** The sidebar's context: its props, the headless state, the layout mode and the theme. For parts inside Sidebar.Root. */
export function useSidebar(): SidebarContext {
  const c = useContext(Ctx);
  if (!c) throw new Error("captain-sidebar: parts must be inside <Sidebar.Root>.");
  return c;
}

const actionsOf = (p: CaptainSidebarProps) => {
  const l = p.missionActions ?? (p.onMissionAction ? ["pause", "add", "stop"] : []);
  return { pause: l.includes("pause"), add: l.includes("add"), stop: l.includes("stop"), any: l.length > 0 };
};

/* ---------- header and Captain ---------- */

/** The top bar: the workspace switcher, search and collapse. */
export function SidebarHeader() {
  const { p, api, mode } = useSidebar();
  if (mode === "sheet") return null;
  const ws = p.workspace;
  return (
    <div className="flex h-11 flex-none items-center gap-1 px-2.5">
      <button
        type="button"
        data-k=""
        className={cx(ROW, "h-8 w-auto flex-1 gap-2 px-1.5")}
        aria-haspopup={p.workspaces ? "menu" : undefined}
        onClick={(e) => {
          if (!p.workspaces || !api.root.current) return;
          const r = e.currentTarget.getBoundingClientRect(), R = api.root.current.getBoundingClientRect();
          api.setMenu({ label: "Workspaces", x: r.left - R.left, y: r.bottom - R.top + 4, items: p.workspaces.map((w) => ({ label: w.name, icon: <span className="size-3.5 rounded-[4px]" style={{ background: w.color || "var(--captain-ink)" }} />, on: w.name === ws?.name, run: () => p.onWorkspace?.(w) })) });
        }}
      >
        <span className="grid size-[22px] flex-none place-items-center rounded-[6px] text-[12px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,.3),0_1px_2px_rgba(17,18,20,.2)]" style={{ background: ws?.color || "var(--captain-ink)" }} aria-hidden="true">
          {(ws?.name || "W").slice(0, 1).toUpperCase()}
        </span>
        {/* Named by its own text, so the visible name and the spoken name always match. */}
        <span className="min-w-0 truncate text-[13.5px] font-medium text-ink"><span className="sr-only">Workspace: </span>{ws?.name || "Workspace"}</span>
        {p.workspaces ? <span className="text-ink-3"><Icon name="updown" size={14} /></span> : null}
      </button>
      <button type="button" className={ICON_BTN} aria-label="Search" aria-keyshortcuts="Meta+K" title="Search ⌘K" onClick={api.openPal}>
        <Icon name="search" />
      </button>
      <button type="button" className={ICON_BTN} aria-label="Collapse the sidebar" aria-keyshortcuts="Meta+\" title="Collapse ⌘\" onClick={() => api.st.setCollapsed(true)}>
        <Icon name="sidebar" />
      </button>
    </div>
  );
}

/** The Captain at the top: its Helm, its live state and the one line of what it is doing. */
export function SidebarCaptain() {
  const { p, mode } = useSidebar();
  if (mode === "sheet") return null;
  const c = p.captain ?? { state: "idle" as const };
  const s = c.state || "idle";
  const sel = p.selected === "captain";
  const line = s === "asking" ? undefined : c.line;
  return (
    <div className="flex-none px-2.5 pb-1">
      <button
        type="button"
        data-k=""
        data-cap=""
        aria-current={sel || undefined}
        className={cx(ROW, line ? "items-start" : "items-center", "gap-2.5 py-1.5", sel && "bg-hover")}
        onClick={() => p.onOpen?.("captain", "captain")}
      >
        <span className="well grid size-8 flex-none place-items-center rounded-[8px]">
          <Helm s={s} size={22} />
        </span>
        <span className={cx("flex min-w-0 flex-1 flex-col gap-0.5", line && "pt-px")}>
          <span className="flex items-baseline gap-2">
            <span className="text-[13.5px] leading-[18px] font-medium text-ink">{c.name || "Captain"}<span className="sr-only">, </span></span>
            <Wipe k={s} className={cx("min-w-0 flex-1 truncate text-[12.5px]", s === "asking" ? "text-accent-ink" : "text-ink-2")}>{STATES[s] ?? s}</Wipe>
          </span>
          {line ? (
            <span className="block truncate text-[12.5px] leading-[17px] text-ink-3" aria-hidden="true">
              <Wipe k={s + line.replace(/[\d$.,]+/g, "#")}>{line}</Wipe>
            </span>
          ) : null}
        </span>
      </button>
    </div>
  );
}

/* ---------- the deck: what needs you ---------- */

function answersFor(q: QueueItem): [label: string, answer: string, primary: boolean][] {
  if (q.kind === "approval") return [["Approve", "approve", true], ["Deny", "deny", false]];
  if (q.kind === "conflict") return [[`Keep ${q.from ? q.from.id : "first"}`, "a", true], [`Keep ${q.vs ? q.vs.id : "second"}`, "b", false]];
  return (q.options ?? ["Yes", "No"]).map((o, i) => [o, o, i === 0]);
}

function QueueCard({ q, api }: { q: QueueItem; api: Api }) {
  const { p, st } = api;
  const now = useNow();
  const mission = (p.missions ?? []).find((m) => m.id === q.mission);
  const acts = answersFor(q);
  const titleId = useId();
  return (
    <div role="group" aria-labelledby={titleId} className="lifted relative rounded-[10px] p-2.5">
      <div className="flex items-start gap-2.5">
        <span className="well relative grid size-7 flex-none place-items-center rounded-[7px]">
          {q.from ? <Mark type={q.from.type} s={16} /> : <Helm s="asking" size={18} />}
          {q.vs ? <span className="raised absolute -right-1.5 -bottom-1.5 grid size-[18px] place-items-center rounded-[5px]"><Mark type={q.vs.type} s={12} /></span> : null}
        </span>
        <span className="min-w-0 flex-1">
          <span id={titleId} className="line-clamp-2 text-[13.5px] leading-[18px] font-medium text-ink">{q.title}</span>
          <span className="mt-0.5 block truncate text-[12px] leading-4 text-ink-3">
            {q.from ? q.from.id : "Captain"}
            {q.vs ? ` and ${q.vs.id}` : ""}
            {mission ? `, ${mission.title}` : ""}
          </span>
        </span>
        {q.at && now ? <span className="tnum flex-none text-[11.5px] leading-[18px] text-ink-3">{ago(q.at, now)}</span> : null}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1 pl-[38px]">
        {acts.map(([label, a, primary]) => (
          <button
            key={a}
            type="button"
            data-k=""
            className={cx(
              "pressable relative h-7 rounded-[6px] px-2.5 text-[12.5px] font-medium outline-none before:absolute before:-inset-x-0.5 before:-inset-y-2 before:content-['']",
              primary ? "bg-primary text-primary-ink shadow-[inset_0_1px_0_rgba(255,255,255,.16),0_1px_2px_rgba(17,18,20,.24)] focus-visible:bg-accent" : "text-ink-2 hover:bg-hover hover:text-ink focus-visible:bg-hover",
            )}
            onClick={(e) => {
              api.from.current = e.currentTarget.getBoundingClientRect();
              st.resolve(q, a, label);
            }}
          >
            {label}
          </button>
        ))}
              </div>
    </div>
  );
}

/** What needs you: questions, approvals and conflicts as a deck, the top one answerable in place. */
export function SidebarQueue({ limit = 4 }: { limit?: number }) {
  const { p, st, api } = useSidebar();
  const queue = (p.queue ?? []).filter((q) => !st.leaving[q.id]);
  const shown = st.queueAll ? queue : queue.slice(0, Math.max(1, limit));
  const top = shown.find((q) => q.id === st.activeQueue) ?? shown[0];
  const rest = shown.filter((q) => q !== top);
  const behind = Math.min(2, rest.length);
  const reduced = st.reduced;
  const total = (p.queue ?? []).length;
  const [clip, setClip] = useState(false);
  return (
    <AnimatePresence initial={false}>
      {top ? (
        <motion.section
          key="queue"
          aria-label="Needs you"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={T}
          onAnimationStart={() => setClip(true)}
          onAnimationComplete={() => setClip(false)}
          className={cx("flex-none", clip && "overflow-hidden")}
        >
          <div className="px-3 pt-1">
            <h2 className="flex h-7 items-center gap-1.5 px-1 text-[12px] font-medium text-accent-ink">
              Needs you <Num v={total} reduced={reduced} />
            </h2>
            <div className="relative mb-2" style={{ paddingBottom: behind * 7 }}>
              {/* The cards behind: only their edges show, so you can see how many are waiting. A tap brings the next one up. */}
              {Array.from({ length: behind }, (_, i) => behind - i).map((d) => (
                <button
                  key={d}
                  type="button"
                  tabIndex={d === 1 ? 0 : -1}
                  aria-label={d === 1 && rest[0] ? `Next: ${rest[0].title}` : undefined}
                  aria-hidden={d === 1 ? undefined : true}
                  onClick={() => rest[0] && st.setActiveQueue(rest[0].id)}
                  className="lifted absolute inset-x-0 top-0 rounded-[10px] outline-none focus-visible:bg-hover"
                  style={{ bottom: behind * 7, transform: `translateY(${d * 7}px) scale(${1 - d * 0.04})`, transformOrigin: "50% 100%" }}
                />
              ))}
              <AnimatePresence initial={false} mode="popLayout">
                <motion.div
                  key={top.id}
                  className="relative"
                  initial={{ opacity: 0, y: reduced ? 0 : 6, scale: reduced ? 1 : 0.95, zIndex: 0 }}
                  animate={{ opacity: 1, y: 0, scale: 1, zIndex: 0, transition: { type: "spring", stiffness: 560, damping: 42, mass: 0.8, opacity: { duration: 0.16, delay: 0.09 } } }}
                  exit={{ opacity: 0, scale: reduced ? 1 : 0.97, zIndex: 2, transition: { duration: 0.1, ease: EASE } }}
                  style={{ transformOrigin: "50% 100%" }}
                >
                  <QueueCard q={top} api={api} />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </motion.section>
      ) : null}
    </AnimatePresence>
  );
}

/* ---------- missions ---------- */

function AgentRow({ a, y, api }: { a: Agent; y: number; api: Api }) {
  const ref = useRef<HTMLButtonElement>(null);
  const was = useRef(a.state);
  useEffect(() => {
    const el = ref.current;
    if (el && was.current !== a.state && !api.st.reduced && (a.state === "done" || was.current === "needs")) {
      const tone = a.state === "done" ? "var(--captain-success)" : "var(--captain-accent)";
      el.animate([{ backgroundColor: `color-mix(in srgb, ${tone} 16%, transparent)` }, { backgroundColor: "transparent" }], { duration: 600, easing: "ease-out" });
    }
    was.current = a.state;
  }, [a.state, api.st.reduced]);
  const word = a.state === "working" || a.state === "needs" ? a.step || AGENT_STATES[a.state] : AGENT_STATES[a.state];
  return (
    <button
      ref={ref}
      type="button"
      data-k="a"
      tabIndex={-1}
      className={cx("absolute inset-x-0 top-0 flex items-center gap-2 rounded-[6px] px-2 text-left text-[12.5px] hover:bg-hover", FOCUS, a.state === "done" && "opacity-60")}
      style={{ height: api.rh, transform: `translateY(${y}px)`, transition: "transform .24s cubic-bezier(.23,1,.32,1)" }}
      onClick={() => api.p.onSelect?.("agent", a.id)}
    >
      <Mark type={a.type} work={a.state === "working"} s={12} />
      <span className="flex-none font-medium text-ink">{a.name || a.id}</span>
      <span className={cx("min-w-0 flex-1 truncate", a.state === "needs" ? "text-accent-ink" : a.state === "failed" ? "text-danger" : "text-ink-3")}>{word}</span>
      <span className="tnum flex-none text-ink-3">{a.ms != null ? dur(a.ms) : ""}</span>
    </button>
  );
}

function AgentList({ agents, api, label }: { agents: Agent[]; api: Api; label: string }) {
  const [top, setTop] = useState(0);
  const rh = api.rh, n = agents.length, win = n > 30;
  const s = win ? Math.max(0, Math.floor(top / rh) - 4) : 0, e = win ? Math.min(n, s + 16) : n;
  return (
    <div role="group" aria-label={label} className="relative overflow-auto [scrollbar-width:none]" style={{ height: Math.min(n, 6) * rh }} onScroll={win ? (ev) => setTop(ev.currentTarget.scrollTop) : undefined}>
      <div className="relative" style={{ height: n * rh }}>
        {agents.slice(s, e).map((a, i) => <AgentRow key={a.id} a={a} y={(s + i) * rh} api={api} />)}
      </div>
    </div>
  );
}

function MissionBody({ m, api }: { m: Mission; api: Api }) {
  const sorted = useMemo(() => m.agents.slice().sort((a, b) => AGENT_ORDER[a.state] - AGENT_ORDER[b.state]), [m.agents]);
  const can = actionsOf(api.p);
  const act = (a: "pause" | "resume" | "stop") => api.p.onMissionAction?.(m.id, a);
  const quiet = cx("pressable flex h-7 items-center gap-1.5 rounded-[6px] px-2 text-[12px] text-ink-2 hover:bg-hover hover:text-ink", FOCUS);
  return (
    <div className="pb-1.5 pl-[44px]">
      {sorted.length ? <AgentList agents={sorted} api={api} label={`Agents on ${m.title}`} /> : <p className="px-2 py-1.5 text-[12.5px] text-ink-3">The Captain is still planning this one.</p>}
      {can.pause || can.stop || m.cost != null ? (
        <div className="mt-0.5 flex items-center gap-0.5">
          {can.pause ? <button type="button" data-k="" className={quiet} onClick={() => act(m.paused ? "resume" : "pause")}><Icon name={m.paused ? "play" : "pause"} size={14} />{m.paused ? "Resume" : "Pause"}</button> : null}
          {can.stop ? <button type="button" data-k="" className={quiet} onClick={() => act("stop")}><Icon name="stop" size={14} />Stop</button> : null}
          {m.cost != null ? <span className="tnum ml-auto pr-2 text-[12px] text-ink-3">{money(m.cost)}</span> : null}
        </div>
      ) : null}
    </div>
  );
}

function MissionRow({ m, open, sel, api, landing }: { m: Mission; open: boolean; sel: boolean; api: Api; landing: boolean }) {
  const c = useMemo(() => count(m.agents), [m.agents]);
  const sm = summarize(m);
  const reduced = api.st.reduced;
  const [shown, setShown] = useState(open);
  useEffect(() => {
    if (open) setShown(true);
    else { const t = setTimeout(() => setShown(false), 260); return () => clearTimeout(t); }
  }, [open]);
  const meta =
    sm.kind === "needs" ? <span className="text-accent-ink"><Num v={c.needs} reduced={reduced} /> need{c.needs > 1 ? "" : "s"} you</span>
    : sm.kind === "failed" ? <><Num v={c.done} reduced={reduced} /> of {c.n} done, <span className="text-danger">{c.failed} retrying</span></>
    : sm.kind === "progress" ? <><Num v={c.done} reduced={reduced} /> of {c.n} done</>
    : sm.kind === "done" ? <span className="text-success">Done, {c.n} agents</span>
    : <Wipe k={"state" in sm ? sm.state : sm.kind}>{sm.text}</Wipe>;
  return (
    <div data-mission={m.id} className="relative">
      <button
        type="button"
        data-k=""
        data-m={m.id}
        aria-expanded={open}
        aria-current={sel || undefined}
        className={cx(ROW, "py-1.5", sel && "bg-hover")}
        onClick={() => api.st.toggle(m.id)}
        onContextMenu={(e) => { e.preventDefault(); api.missionMenu(m, e.clientX, e.clientY); }}
      >
        <span data-swarm="" className="well relative grid size-8 flex-none place-items-center overflow-hidden rounded-[8px]">
          <Swarm agents={m.agents} c={c} dark={api.dark} size={24} />
          {/* The handoff lands here: the tray lights for a moment as the answer arrives. */}
          <AnimatePresence>
            {landing ? (
              <motion.span
                key="land"
                aria-hidden="true"
                className="absolute inset-0 rounded-[8px] bg-accent-tint"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0, 1] }}
                exit={{ opacity: 0, transition: { duration: 0.24, ease: EASE } }}
                transition={{ duration: HANDOFF_MS / 1000, times: [0, 0.7, 1] }}
              />
            ) : null}
          </AnimatePresence>
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[13.5px] leading-[18px] font-medium text-ink">{m.title}</span>
          <span className="truncate text-[12px] leading-4 text-ink-3">{meta}</span>
        </span>
        {c.needs ? (
          <span className="tnum grid h-5 min-w-5 flex-none place-items-center rounded-[5px] bg-accent px-1 text-[11.5px] font-semibold text-white" aria-hidden="true">
            <Num v={c.needs} reduced={reduced} />
          </span>
        ) : m.paused ? <span className="flex-none text-ink-3"><Icon name="pause" size={14} /></span> : null}
      </button>
      <motion.div initial={false} animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }} transition={T} className="overflow-hidden" inert={!open}>
        {shown ? <MissionBody m={m} api={api} /> : null}
      </motion.div>
    </div>
  );
}

/** A titled section, for your own content in the sidebar's rhythm. */
export function SidebarSection({ title, count: n, children }: { title: ReactNode; count?: number; children?: ReactNode }) {
  const id = useId();
  const { st } = useSidebar();
  return (
    <section aria-labelledby={id} className="px-3 pt-2">
      <h2 id={id} className="flex h-7 items-center gap-1.5 px-1 text-[12px] font-medium text-ink-3">
        {title} {n ? <Num v={n} reduced={st.reduced} /> : null}
      </h2>
      {children}
    </section>
  );
}

/** The missions, each with its swarm; open one to see its agents. */
export function SidebarMissions() {
  const { p, st, api } = useSidebar();
  const missions = p.missions ?? [];
  const landing = st.handoff?.mission;
  return (
    <SidebarSection title="Missions" count={missions.length}>
      {missions.length ? (
        <div className="flex flex-col gap-px">
          {missions.map((m) => <MissionRow key={m.id} m={m} open={st.open.has(m.id)} sel={p.selected === m.id} api={api} landing={landing === m.id} />)}
        </div>
      ) : <p className="px-1 py-2 text-[12.5px] text-ink-3">{p.emptyText || "No missions yet. Tell the Captain what you need."}</p>}
    </SidebarSection>
  );
}

function Hist({ x, api, sel, now }: { x: HistoryItem; api: Api; sel: boolean; now: number | null }) {
  const sub = [x.detail || x.outcome[0]!.toUpperCase() + x.outcome.slice(1), x.agents ? x.agents + " agents" : "", x.cost != null ? money(x.cost) : ""].filter(Boolean).join(", ");
  return (
    <button type="button" data-k="" aria-current={sel || undefined} className={cx(ROW, "py-1.5", sel && "bg-hover")} onClick={() => api.p.onSelect?.("history", x.id)}>
      <span className={cx("grid size-9 flex-none place-items-center", OUT_TONE[x.outcome])}><Icon name={OUT[x.outcome]} size={16} /></span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[13px] leading-[18px] text-ink">{x.title}</span>
        <span className="tnum truncate text-[12px] leading-4 text-ink-3">{sub}</span>
      </span>
      {now ? <span className="tnum flex-none self-start pt-0.5 text-[11.5px] text-ink-3">{ago(x.at, now)}</span> : null}
    </button>
  );
}

/** Finished missions, folded by default. */
export function SidebarHistory({ limit = 6 }: { limit?: number }) {
  const { p, st, api } = useSidebar();
  const history = p.history ?? [];
  const now = useNow();
  const id = useId();
  if (!history.length) return null;
  return (
    <section aria-labelledby={id} className="px-3 pt-3 pb-2">
      <h2 id={id}>
        <button type="button" data-k="" aria-expanded={st.historyOpen} onClick={() => st.setHistoryOpen((v) => !v)} className={cx("pressable flex h-7 items-center gap-1.5 rounded-[6px] px-1 text-[12px] font-medium text-ink-3 hover:text-ink", FOCUS)}>
          History <Num v={history.length} reduced={st.reduced} />
          <motion.span animate={{ rotate: st.historyOpen ? 0 : -90 }} transition={T} className="grid place-items-center"><Icon name="chevron" size={14} /></motion.span>
        </button>
      </h2>
      <motion.div initial={false} animate={{ height: st.historyOpen ? "auto" : 0, opacity: st.historyOpen ? 1 : 0 }} transition={T} className="overflow-hidden" inert={!st.historyOpen}>
        {history.slice(0, limit).map((x) => <Hist key={x.id} x={x} api={api} sel={p.selected === x.id} now={now} />)}
        {history.length > limit ? (
          <button type="button" data-k="" onClick={api.openPal} className={cx(ROW, "h-8 justify-between text-[12.5px] text-ink-2")}>
            Search all {history.length}<kbd className="font-sans text-[11.5px] text-ink-3">⌘K</kbd>
          </button>
        ) : null}
      </motion.div>
    </section>
  );
}

/** The scrolling middle. Put Queue, Missions and History (or your own sections) inside. */
export function SidebarContent({ children }: { children?: ReactNode }) {
  const { api } = useSidebar();
  const ref = useRef<HTMLDivElement>(null);
  const check = () => { const el = ref.current; if (el) api.setUnder(el.scrollHeight - el.scrollTop - el.clientHeight > 1); };
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    if (el.firstElementChild) for (const c of el.children) ro.observe(c);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div ref={ref} data-scroll="" onScroll={check} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain pb-2 [scrollbar-width:none]">
      {children ?? (<><SidebarQueue /><SidebarMissions /><SidebarHistory /></>)}
    </div>
  );
}

/* ---------- footer ---------- */

/** The footer: what the swarms have spent against the cap, and how much the Captain may do without you. */
export function SidebarFooter() {
  const { p, api } = useSidebar();
  const b = p.budget ?? { spent: 0, cap: 0 };
  const pct = b.cap ? b.spent / b.cap : 0;
  const on = p.roster ?? Object.keys(TYPES);
  const au: Autonomy = p.autonomy ?? "ask";
  const per = useMemo(() => {
    const o: Record<string, number> = {};
    for (const m of p.missions ?? []) for (const a of m.agents) if (a.state !== "done") o[a.type] = (o[a.type] ?? 0) + 1;
    return o;
  }, [p.missions]);
  const showBudget = !!p.budget, showAuto = p.autonomy !== undefined || !!p.onAutonomyChange;
  if (!showBudget && !showAuto && !p.showRoster && !p.simulated) return null;
  const pop = (el: HTMLElement, label: string, items: MenuItem[]) => {
    const R = api.root.current?.getBoundingClientRect();
    if (!R) return;
    const r = el.getBoundingClientRect();
    api.setMenu({ label, x: Math.max(8, Math.min(r.left - R.left, R.width - 228)), b: R.bottom - r.top + 6, items });
  };
  const warn = pct >= 1 ? 2 : pct >= 0.8 ? 1 : 0;
  return (
    <div className={cx("relative z-10 flex-none bg-band px-2.5 pt-1 pb-1.5 transition-shadow duration-200", api.under && "shadow-[0_-8px_14px_-6px_var(--captain-scrim)]")}>
      {p.showRoster ? (
        <div className="mb-1 flex flex-wrap gap-0.5 px-1">
          {Object.keys(TYPES).map((t) => (
            <button
              key={t}
              type="button"
              data-k=""
              aria-haspopup="menu"
              aria-label={`${TYPES[t]![0]}: ${per[t] ?? 0} working`}
              className={cx("pressable flex h-7 items-center gap-1 rounded-[6px] px-1.5 text-[11.5px] text-ink-3 hover:bg-hover", FOCUS, !on.includes(t) && "opacity-40")}
              onClick={(e) => pop(e.currentTarget, "Roster", Object.keys(TYPES).map((k) => ({ label: TYPES[k]![0], icon: <Mark type={k} s={12} />, sub: per[k] ?? 0, on: on.includes(k), multi: true, keep: true, run: () => p.onRosterChange?.(on.includes(k) ? on.filter((x) => x !== k) : [...on, k]) })))}
            >
              <Mark type={t} work={(per[t] ?? 0) > 0} s={14} />
              <span className="tnum" aria-hidden="true">{per[t] || ""}</span>
            </button>
          ))}
        </div>
      ) : null}
      {showBudget || showAuto ? (
        <div className="flex items-center gap-1">
          {showBudget ? (
            <button
              type="button"
              data-k=""
              aria-haspopup="menu"
              className={cx(ROW, "h-8 flex-1 gap-2.5 px-2")}
              onClick={(e) => pop(e.currentTarget, "Budget", [10, 25, 50, 100, 250].map((v) => ({ label: `Stop at $${v}`, on: b.cap === v, run: () => p.onBudgetChange?.(v) })))}
            >
              <span className="flex flex-none items-baseline gap-1 text-[12px] leading-4">
                <span className="sr-only">Spent </span>
                <span className="tnum font-medium text-ink">{money(b.spent)}</span>
                {b.cap ? <span className="tnum text-ink-3">of ${b.cap}</span> : null}
                {warn ? <span className={cx("tnum", warn === 2 ? "text-danger" : "text-warning")}>{warn === 2 ? "Paused at the cap" : `${Math.round(pct * 100)}%`}</span> : null}
              </span>
              <span className="well relative block h-1.5 min-w-6 flex-1 overflow-hidden rounded-[3px]" aria-hidden="true">
                <span className={cx("absolute inset-y-0 left-0 w-full origin-left rounded-[3px]", warn === 2 ? "bg-danger" : warn ? "bg-warning" : "bg-ink")} style={{ transform: `scaleX(${Math.min(1, pct)})`, transition: "transform .28s cubic-bezier(.23,1,.32,1)" }} />
              </span>
            </button>
          ) : <span className="flex-1" />}
          {showAuto ? (
            <button
              type="button"
              data-k=""
              aria-haspopup="menu"
              aria-label={`Autonomy: ${AUTONOMY_LONG[au]}`}
              className={cx("pressable flex h-8 flex-none items-center gap-1 rounded-inner px-2 text-[12.5px] font-medium text-ink-2 hover:bg-hover hover:text-ink", FOCUS)}
              onClick={(e) => pop(e.currentTarget, "Autonomy", (["ask", "risk", "full"] as const).map((a) => ({ label: AUTONOMY_LONG[a], on: au === a, run: () => p.onAutonomyChange?.(a) })))}
            >
              {AUTONOMY[au]}
              <span className="text-ink-3"><Icon name="chevron" size={14} /></span>
            </button>
          ) : null}
        </div>
      ) : null}
      {p.simulated ? <p className="px-2 pt-1 text-[11.5px] text-ink-3">Simulated, no agents are running</p> : null}
    </div>
  );
}

/* ---------- the rail ---------- */

/** The collapsed rail: the Captain and every mission in 56 px. */
export function SidebarRail() {
  const { p, api } = useSidebar();
  const missions = p.missions ?? [], captain = p.captain ?? { state: "idle" as const }, ws = p.workspace, needs = (p.queue ?? []).length, shown = missions.slice(0, 9);
  const said = (STATES[captain.state] ?? "Idle").toLowerCase();
  return (
    <div className="flex h-full flex-col items-center gap-1 py-2.5">
      <span className="mb-1 grid size-[22px] place-items-center rounded-[6px] text-[12px] font-semibold text-white" style={{ background: ws?.color || "var(--captain-ink)" }} title={ws?.name} aria-hidden="true">{(ws?.name || "W").slice(0, 1).toUpperCase()}</span>
      <button type="button" className={ICON_BTN} aria-label="Expand the sidebar" title="Expand ⌘\" onClick={() => api.st.setCollapsed(false)}><Icon name="sidebar" /></button>
      <button type="button" data-k="" data-cap="" aria-label={`${captain.name || "Captain"}, ${said}`} title={`Captain, ${said}`} onClick={() => p.onOpen?.("captain", "captain")} className={cx("pressable well mt-1 grid size-10 place-items-center rounded-[10px]", FOCUS)}>
        <Helm s={captain.state || "idle"} size={26} />
      </button>
      {needs ? (
        <button type="button" data-k="" aria-label={`${needs} need${needs > 1 ? "" : "s"} you`} onClick={() => api.st.setCollapsed(false)} className={cx("pressable relative mt-1 grid size-9 place-items-center rounded-inner text-accent-ink hover:bg-hover", FOCUS)}>
          <Icon name="ask" size={18} />
          <span className="tnum absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-[4px] bg-accent px-0.5 text-[10.5px] font-semibold text-white" aria-hidden="true">{needs}</span>
        </button>
      ) : null}
      <span className="my-1.5 h-2" />
      {shown.map((m) => (
        <button key={m.id} type="button" data-k="" aria-label={`${m.title}, ${summarize(m).text}`} title={m.title} onClick={() => { api.st.setCollapsed(false); api.st.toggle(m.id, true); }} className={cx("pressable grid size-9 place-items-center rounded-inner hover:bg-hover", FOCUS)}>
          <Ring m={m} c={count(m.agents)} s={18} />
        </button>
      ))}
      {missions.length > 9 ? <span className="tnum text-[11.5px] text-ink-3">+{missions.length - 9}</span> : null}
      <span className="flex-1" />
      <button type="button" className={ICON_BTN} aria-label="Search" onClick={api.openPal}><Icon name="search" /></button>
      {p.budget ? <span className={cx("tnum mt-1 text-[11.5px]", p.budget.spent >= p.budget.cap * 0.8 ? "text-warning" : "text-ink-3")} aria-label={`Spent ${money(p.budget.spent)}`}>${Math.round(p.budget.spent)}</span> : null}
    </div>
  );
}

/* ---------- menus and the ⌘K palette ---------- */

function Menu({ m, close }: { m: MenuSpec; close(): void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const back = document.activeElement as HTMLElement | null;
    const b = () => [...el.querySelectorAll<HTMLElement>("[role^=menuitem]")];
    b()[0]?.focus();
    const key = (e: KeyboardEvent) => {
      const l = b(), i = l.indexOf(document.activeElement as HTMLElement);
      if (e.key === "Escape" || e.key === "Tab") { if (e.key === "Escape") e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); e.stopPropagation(); l[wrap(i, l.length, e.key === "ArrowDown" ? 1 : -1)]?.focus(); }
      else if (e.key === "Home" || e.key === "End") { e.preventDefault(); l[e.key === "Home" ? 0 : l.length - 1]?.focus(); }
    };
    const out = (e: PointerEvent) => { if (!el.contains(e.target as Node)) close(); };
    el.addEventListener("keydown", key);
    document.addEventListener("pointerdown", out, true);
    return () => {
      el.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", out, true);
      if (back?.focus && (el.contains(document.activeElement) || document.activeElement === document.body)) back.focus();
    };
  }, [close]);
  return (
    <motion.div
      ref={ref}
      role="menu"
      aria-label={m.label}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.16, ease: EASE }}
      className="glass absolute z-30 w-[220px] rounded-[10px] p-1"
      style={{ left: m.x, top: m.y, bottom: m.b, transformOrigin: m.b != null ? "0 100%" : "0 0" }}
    >
      {m.items.map((it, i) =>
        it ? (
          <button
            key={i}
            type="button"
            role={it.on === undefined ? "menuitem" : it.multi ? "menuitemcheckbox" : "menuitemradio"}
            aria-checked={it.on === undefined ? undefined : !!it.on}
            tabIndex={-1}
            className="flex h-8 w-full items-center gap-2 rounded-[6px] px-2 text-left text-[13px] text-ink outline-none hover:bg-hover focus:bg-hover"
            onClick={() => { it.run(); if (!it.keep) close(); }}
          >
            {it.icon ? <span className="grid w-4 place-items-center text-ink-2">{it.icon}</span> : null}
            <span className="min-w-0 flex-1 truncate">{it.label}</span>
            {it.sub != null ? <span className="tnum text-[12px] text-ink-3">{it.sub}</span> : null}
            {it.on ? <Icon name="check" size={14} /> : null}
          </button>
        ) : <span key={i} className="mx-2 my-1 block h-px bg-rim-soft" />,
      )}
    </motion.div>
  );
}

function Palette({ api, close, contained }: { api: Api; close(): void; contained?: boolean }) {
  const [q, setQ] = useState(""), [ix, setIx] = useState(0);
  const { p, st } = api;
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  type Item = { label: string; sub?: string; icon: ReactNode; group: string; run(): void };
  const items = useMemo<Item[]>(() => {
    const found: Item[] = search(p, q).map((x) => ({
      label: x.label, sub: x.kind === "mission" || x.kind === "history" ? undefined : x.sub, group: x.group,
      icon: x.kind === "queue" ? <Icon name={x.ref.kind === "question" ? "ask" : x.ref.kind === "approval" ? "stamp" : "clash"} size={14} />
        : x.kind === "mission" ? <Ring m={x.ref} c={count(x.ref.agents)} />
        : x.kind === "history" ? <Icon name={OUT[x.ref.outcome]} size={14} /> : <Mark type={x.ref.type} s={12} />,
      run: x.kind === "queue" ? () => { st.setActiveQueue(x.id); p.onOpen?.("queue", x.id); }
        : x.kind === "mission" ? () => { st.toggle(x.id, true); p.onSelect?.("mission", x.id); }
        : x.kind === "history" ? () => p.onSelect?.("history", x.id) : () => p.onSelect?.("agent", x.id),
    }));
    const acts: Omit<Item, "group">[] = [
      { label: "Open the Captain", sub: "⌘J", icon: <Helm size={16} />, run: () => p.onOpen?.("captain", "captain") },
      { label: "Pause every swarm", icon: <Icon name="pause" size={14} />, run: () => p.onMissionAction?.("*", "pause") },
      { label: "Resume every swarm", icon: <Icon name="play" size={14} />, run: () => p.onMissionAction?.("*", "resume") },
      ...(["ask", "risk", "full"] as const).map((a) => ({ label: "Autonomy: " + AUTONOMY_LONG[a], icon: <Icon name="stamp" size={14} />, run: () => p.onAutonomyChange?.(a) })),
      { label: "Collapse the sidebar", sub: "⌘\\", icon: <Icon name="sidebar" size={14} />, run: () => st.setCollapsed(true) },
    ];
    const wl = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return [...found, ...acts.filter((a) => wl.every((x) => a.label.toLowerCase().includes(x))).slice(0, wl.length ? 4 : 3).map((a) => ({ ...a, group: "Actions" }))];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, p.queue, p.missions, p.history]);
  useEffect(() => setIx(0), [q]);
  useEffect(() => { list.current?.querySelector("[data-a]")?.scrollIntoView({ block: "nearest" }); }, [ix]);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    return () => { if (back?.focus && back.isConnected) back.focus(); };
  }, []);
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setIx((i) => wrap(i, items.length, e.key === "ArrowDown" ? 1 : -1)); }
    else if (e.key === "Enter" && items[ix]) { e.preventDefault(); items[ix].run(); close(); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === "Tab") e.preventDefault();
  };
  const groups: { name: string; items: [Item, number][] }[] = [];
  items.forEach((it, i) => { const g = groups[groups.length - 1]; if (g && g.name === it.group) g.items.push([it, i]); else groups.push({ name: it.group, items: [[it, i]] }); });
  const lid = id + "l", oid = (i: number) => `${id}o${i}`;
  return (
    <motion.div
      className={cx(contained ? "absolute" : "fixed", "inset-0 z-40 flex items-start justify-center bg-scrim p-3 pt-[12%]")}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.14 } }} transition={{ duration: 0.16 }}
      onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}
    >
      <motion.div role="dialog" aria-modal="true" aria-label="Search the sidebar" className="glass w-full max-w-[420px] overflow-hidden rounded-shell" initial={{ scale: 0.96, y: -4 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.98 }} transition={{ duration: 0.2, ease: EASE }}>
        <label className="m-2 flex h-10 items-center gap-2 rounded-inner px-3 text-ink-3 well">
          <Icon name="search" size={16} />
          <input
            autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={key} placeholder="Search missions, agents and history"
            role="combobox" aria-label="Search" aria-expanded="true" aria-controls={lid} aria-autocomplete="list" aria-activedescendant={items[ix] ? oid(ix) : undefined}
            autoComplete="off" spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-[13.5px] text-ink outline-none placeholder:text-ink-3"
          />
        </label>
        <div ref={list} id={lid} role="listbox" aria-label="Results" className="max-h-[280px] overflow-y-auto px-1.5 pb-1.5">
          {items.length ? groups.map((g) => (
            <div key={g.name} role="group" aria-label={g.name}>
              <div aria-hidden="true" className="px-2 pt-2 pb-1 text-[11.5px] font-medium text-ink-3">{g.name}</div>
              {g.items.map(([it, i]) => (
                <div key={i} id={oid(i)} role="option" aria-selected={i === ix} data-a={i === ix ? "" : undefined} onPointerMove={() => setIx(i)} onClick={() => { it.run(); close(); }}
                  className={cx("flex h-8 cursor-default items-center gap-2.5 rounded-[6px] px-2 text-[13px] text-ink", i === ix && "bg-hover")}>
                  <span aria-hidden="true" className="grid w-4 place-items-center text-ink-2">{it.icon}</span>
                  <span className="min-w-0 flex-1 truncate">{it.label}</span>
                  {it.sub ? <span className="flex-none text-[12px] text-ink-3">{it.sub}</span> : null}
                </div>
              ))}
            </div>
          )) : <p className="px-2 py-3 text-[13px] text-ink-3">Nothing matches &ldquo;{q}&rdquo;.</p>}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ---------- the handoff: the answer itself travels into its mission ---------- */

function HandoffGhost({ api }: { api: Api }) {
  const h = api.st.handoff;
  const [flight, setFlight] = useState<{ id: string; label: string; x0: number; y0: number; w: number; h: number; dx: number; dy: number } | null>(null);
  useIsoLayoutEffect(() => {
    const root = api.root.current, src = api.from.current;
    if (!h || !root || !src || api.st.reduced) { setFlight(null); return; }
    const R = root.getBoundingClientRect();
    const scroller = root.querySelector<HTMLElement>("[data-scroll]")?.getBoundingClientRect();
    const tray = h.mission ? root.querySelector<HTMLElement>(`[data-mission="${CSS.escape(h.mission)}"] [data-swarm]`) : null;
    let tgt = tray?.getBoundingClientRect() ?? null;
    if (tgt && scroller && (tgt.bottom < scroller.top || tgt.top > scroller.bottom)) tgt = null;
    tgt ??= root.querySelector<HTMLElement>("[data-cap]")?.getBoundingClientRect() ?? null;
    if (!tgt) { setFlight(null); return; }
    setFlight({
      id: h.id, label: h.label, x0: src.left - R.left, y0: src.top - R.top, w: src.width, h: src.height,
      dx: tgt.left + tgt.width / 2 - (src.left + src.width / 2), dy: tgt.top + tgt.height / 2 - (src.top + src.height / 2),
    });
    api.from.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [h?.id]);
  if (!flight || !h || flight.id !== h.id) return null;
  return (
    <motion.span
      key={flight.id}
      aria-hidden="true"
      className="pointer-events-none absolute z-20 grid place-items-center overflow-hidden rounded-[6px] bg-primary px-2.5 text-[12.5px] font-medium whitespace-nowrap text-primary-ink shadow-[0_6px_16px_-4px_rgba(17,18,20,.35)]"
      style={{ left: flight.x0, top: flight.y0, height: flight.h, minWidth: flight.w }}
      initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
      animate={{ x: flight.dx, y: flight.dy, scale: 0.3, opacity: [1, 1, 0] }}
      transition={{ duration: HANDOFF_MS / 1000, ease: [0.4, 0, 0.2, 1], opacity: { duration: HANDOFF_MS / 1000, times: [0, 0.72, 1] } }}
    >
      {flight.label}
    </motion.span>
  );
}

/* ---------- phones: a bottom sheet that follows the finger ---------- */

function Sheet({ api, children }: { api: Api; children: ReactNode }) {
  const { p } = api;
  const captain = p.captain ?? { state: "idle" as const }, needs = (p.queue ?? []).length, b = p.budget;
  const el = useRef<HTMLDivElement>(null);
  const d = useRef<{ y: number; t: number; v: number; ly: number; lt: number; moved: number } | null>(null);
  const first = useRef(true);
  const [snap, setSnap] = useState(0);
  const PEEK = 68;
  const pos = (s: number) => { const H = el.current?.offsetHeight ?? 0; return [H - PEEK, H * 0.42, 0][s] ?? 0; };
  const put = (y: number, anim: boolean) => {
    const s = el.current;
    if (!s) return;
    s.style.transition = anim && !api.st.reduced ? "transform .3s cubic-bezier(.32,.72,0,1)" : "none";
    s.style.transform = `translateY(${y}px)`;
  };
  useIsoLayoutEffect(() => {
    put(pos(snap), !first.current);
    first.current = false;
    if (!el.current) return;
    const ro = new ResizeObserver(() => put(pos(snap), false));
    ro.observe(el.current);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snap]);
  const down = (e: React.PointerEvent) => { if (e.button) return; d.current = { y: e.clientY, t: pos(snap), v: 0, ly: e.clientY, lt: e.timeStamp, moved: 0 }; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = (e: React.PointerEvent) => {
    const g = d.current;
    if (!g) return;
    const dy = e.clientY - g.y, max = pos(0);
    let y = g.t + dy;
    if (y < 0) y /= 3;
    if (y > max) y = max + (y - max) / 3;
    g.v = (e.clientY - g.ly) / Math.max(1, e.timeStamp - g.lt); g.ly = e.clientY; g.lt = e.timeStamp; g.moved = Math.max(g.moved, Math.abs(dy));
    if (g.moved > 3) put(y, false);
  };
  const up = (e: React.PointerEvent) => {
    const g = d.current;
    d.current = null;
    if (!g) return;
    if (g.moved <= 3) { setSnap((s) => (s ? 0 : 1)); return; }
    const y = g.t + (e.clientY - g.y) + g.v * 220, pts = [0, 1, 2].map(pos);
    const best = pts.reduce((bi, pt, i) => (Math.abs(pt - y) < Math.abs(pts[bi]! - y) ? i : bi), 0);
    put(pos(best), true);
    setSnap(best);
  };
  return (
    <>
      <div className={cx("absolute inset-0 bg-scrim transition-opacity duration-200", snap ? "opacity-100" : "pointer-events-none opacity-0")} onClick={() => setSnap(0)} />
      <div ref={el} role="dialog" aria-label={p.label || "Captain"} className="glass absolute inset-x-0 bottom-0 flex h-[88%] flex-col rounded-t-[14px]">
        <div className="flex-none touch-none px-3 pt-2 pb-2" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <span className="mx-auto mb-2 block h-1 w-9 rounded-[2px] bg-rim-strong" />
          <div className="flex items-center gap-2.5">
            <span className="well grid size-9 flex-none place-items-center rounded-[9px]"><Helm s={captain.state || "idle"} size={22} /></span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[13.5px] font-medium text-ink">{STATES[captain.state] ?? "Idle"}</span>
              <span className="truncate text-[12px] text-ink-3">{captain.line ?? ""}</span>
            </span>
            {needs ? <span className="tnum grid h-5 min-w-5 place-items-center rounded-[5px] bg-accent px-1 text-[11.5px] font-semibold text-white">{needs}</span> : null}
            {b ? <span className="tnum text-[12px] text-ink-3">{money(b.spent)}</span> : null}
            <button type="button" className={ICON_BTN} aria-label="Search" onPointerDown={(e) => e.stopPropagation()} onClick={api.openPal}><Icon name="search" /></button>
          </div>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    </>
  );
}

/* ---------- the root ---------- */

/**
 * The root. With no children it renders the whole sidebar; give it children (the Sidebar parts, or your own) to compose it.
 * Collapsed, it renders the rail; on phones it wraps the children in a bottom sheet.
 */
export function SidebarRoot(props: CaptainSidebarProps) {
  const { missions = [], theme = "inherit", layout = "auto", density = "regular", accent, width = 296, contained } = props;
  const root = useRef<HTMLDivElement | null>(null);
  const from = useRef<DOMRect | null>(null);
  const st = useCaptainSidebar(props);
  const sys = useMedia("(prefers-color-scheme: dark)");
  const phone = useMedia("(max-width: 640px)");
  const [inherited, setInherited] = useState(false);
  useEffect(() => {
    if (theme !== "inherit") return;
    const check = () => setInherited(!!root.current?.closest(".dark, [data-theme='dark']"));
    check();
    const mo = new MutationObserver(check);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });
    return () => mo.disconnect();
  }, [theme]);
  const dark = theme === "dark" || (theme === "auto" && sys) || (theme === "inherit" && inherited);
  const [menu, setMenu] = useState<MenuSpec | null>(null);
  const [under, setUnder] = useState(false);
  const mode: "panel" | "rail" | "sheet" = layout === "sheet" || (layout === "auto" && phone && !contained) ? "sheet" : st.collapsed ? "rail" : "panel";
  const { log } = useAnnouncer(props, { enabled: props.announce !== false });
  st.focusCaptain.current = () => root.current?.querySelector<HTMLElement>("[data-cap]")?.focus();
  const api: Api = {
    p: props, st, root, from, dark, setMenu, under, setUnder,
    rh: { compact: 24, regular: 28, comfy: 32 }[density] ?? 28,
    openPal: () => st.setSearchOpen(true),
    missionMenu: (m, x, y) => {
      const R = root.current?.getBoundingClientRect();
      if (!R) return;
      const act = (a: "pause" | "resume" | "add" | "stop") => props.onMissionAction?.(m.id, a), can = actionsOf(props);
      const items: (MenuItem | false)[] = [
        { label: "Open", icon: <Icon name="chevron" size={14} />, run: () => props.onOpen?.("mission", m.id) },
        can.pause && { label: m.paused ? "Resume the swarm" : "Pause the swarm", icon: <Icon name={m.paused ? "play" : "pause"} size={14} />, run: () => act(m.paused ? "resume" : "pause") },
        can.add && { label: "Add agents", icon: <Icon name="plus" size={14} />, sub: m.agents.length, run: () => act("add") },
        can.stop && null,
        can.stop && { label: "Stop the mission", icon: <Icon name="stop" size={14} />, run: () => act("stop") },
      ];
      setMenu({ label: m.title, x: Math.min(x - R.left, R.width - 228), y: Math.min(y - R.top, R.height - 200), items: items.filter((x): x is MenuItem => x !== false) });
    },
  };
  const nav = (e: React.KeyboardEvent) => {
    if (!root.current) return;
    rovingKeyDown(e, root.current, {
      onToggle: (id, v) => st.toggle(id, v),
      onMenu: (id, t) => { const r = t.getBoundingClientRect(), m = missions.find((x) => x.id === id); if (m) api.missionMenu(m, r.left + 40, r.bottom); },
      onEscape: (t) => { setMenu(null); t.blur(); },
    });
  };
  const ctx: SidebarContext = { p: props, st, mode, dark, accent: accent ?? "var(--captain-accent)", api };
  const kids = props.children ?? (<><SidebarHeader /><SidebarCaptain /><SidebarContent /><SidebarFooter /></>);
  const style = { ...(accent ? { "--captain-accent": accent, "--captain-accent-tint": `color-mix(in srgb, ${accent} 14%, transparent)` } : null), ...props.style } as CSSProperties;
  return (
    <Ctx.Provider value={ctx}>
      <div
        ref={root}
        dir={props.dir}
        data-theme={theme === "inherit" ? undefined : dark ? "dark" : "light"}
        data-layout={mode}
        className={cx("relative isolate flex h-full min-h-0 font-sans text-ink antialiased", mode !== "sheet" && "bg-band", props.className)}
        style={{ width: mode === "sheet" ? "100%" : mode === "rail" ? 56 : width, transition: "width .26s cubic-bezier(.23,1,.32,1)", ...style }}
        onKeyDown={nav}
      >
        {mode === "sheet" ? (
          <Sheet api={api}>{kids}</Sheet>
        ) : (
          <nav aria-label={props.label || "Captain"} className="flex min-h-0 w-full flex-col overflow-hidden">
            {mode === "rail" ? <SidebarRail /> : kids}
          </nav>
        )}
        <div className="sr-only" role="log" aria-live="polite" aria-relevant="additions">{log.map((x) => <p key={x.id}>{x.text}</p>)}</div>
        <HandoffGhost api={api} />
        {menu ? <Menu m={menu} close={() => setMenu(null)} /> : null}
        <AnimatePresence>{st.searchOpen ? <Palette key="pal" api={api} close={() => st.setSearchOpen(false)} contained={contained} /> : null}</AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}

/** The whole sidebar in one component: Sidebar.Root with the default parts. */
export function CaptainSidebar(props: CaptainSidebarProps) {
  return <SidebarRoot {...props} />;
}
export default CaptainSidebar;

/** The parts: <Sidebar.Root><Sidebar.Captain /><Sidebar.Content /><Sidebar.Footer /></Sidebar.Root>. */
export const Sidebar = {
  Root: SidebarRoot, Header: SidebarHeader, Captain: SidebarCaptain, Content: SidebarContent, Section: SidebarSection,
  Queue: SidebarQueue, Missions: SidebarMissions, History: SidebarHistory, Footer: SidebarFooter, Rail: SidebarRail,
};

/* ---------- kept from the original API ---------- */

/** The two springs every motion used, as CSS linear() easings. */
export const SPRING = "linear(0,.009 1%,.035 2.1%,.141 4.6%,.281 7.1%,.438 10%,.592 13.2%,.723 16.6%,.83 20.4%,.907 24.5%,.959 28.9%,.99 33.6%,1.006 38.7%,1.012 44.5%,1.01 51.7%,1.003 62%,1)";
export const BOUNCE = "linear(0,.018 1.1%,.072 2.3%,.29 5.1%,.555 8.2%,.79 11.6%,.958 15.3%,1.055 19.1%,1.094 22.7%,1.093 26.3%,1.064 30.4%,1.023 35.4%,.996 40.6%,.986 45.7%,.988 51.5%,.998 61.4%,1.001 72%,1)";
/** The styles now come from the Captain theme (captain.css), so there is no private stylesheet to inject. */
const NO_STYLES = "";
export { NO_STYLES as CSS, NO_STYLES as TOKENS };
export function ensureStyles(_doc?: Document | null) {}
