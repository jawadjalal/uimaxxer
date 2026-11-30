"use client";
// uimaxxer · Captain sidebar core, MIT. The headless part: types, state, keyboard, search and announcements, with no markup.
// Ported from github.com/jawadjalal/sidebar (captain-core.js); same names and data shape, so it can go back there.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type Dispatch, type MutableRefObject, type SetStateAction } from "react";

/* ---------- data ---------- */

/** The Captain's states. Shared with composer-kit's lead. */
export type CaptainState = "idle" | "thinking" | "planning" | "delegating" | "waiting" | "asking" | "reviewing" | "merging" | "done" | "paused" | "offline";
/** How much the Captain may do without you: ask first, ask only on risky steps, or never ask. */
export type Autonomy = "ask" | "risk" | "full";
/** Agent types with a built-in mark and colour; any other string gets a stable mark and colour from its name. */
export type AgentType = "review" | "tests" | "build" | "research" | "security" | "docs" | "design" | "ship" | (string & {});
export type AgentState = "queued" | "working" | "needs" | "failed" | "done";

export interface Captain {
  name?: string;
  state: CaptainState;
  /** What it is doing now, in one line. */
  line?: string;
  /** Epoch ms when the current state started; drives the m:ss timer. */
  since?: number;
}
export interface Agent {
  id: string;
  type: AgentType;
  state: AgentState;
  name?: string;
  /** The step it is on or, when state is 'needs', the question. */
  step?: string;
  /** Time spent working, in ms. */
  ms?: number;
}
export interface Mission {
  id: string;
  title: string;
  state: CaptainState;
  agents: Agent[];
  paused?: boolean;
  /** Dollars spent on this mission so far. */
  cost?: number;
}
export interface QueueItem {
  id: string;
  kind: "question" | "approval" | "conflict";
  title: string;
  /** For questions: up to two answers. The first is the primary. */
  options?: string[];
  mission?: string;
  from?: { id: string; type: AgentType };
  /** For conflicts: the other agent. */
  vs?: { id: string; type: AgentType };
  /** Epoch ms. */
  at?: number;
}
export interface HistoryItem {
  id: string;
  title: string;
  outcome: "merged" | "shipped" | "stopped" | "failed";
  detail?: string;
  agents?: number;
  cost?: number;
  /** Epoch ms. */
  at: number;
}
export interface Budget { spent: number; cap: number }
export type MissionAction = "pause" | "resume" | "stop" | "add" | "open";
/** For questions: the option text. For approvals: 'approve' or 'deny'. For conflicts: 'a' (keep from) or 'b' (keep vs). */
export type Answer = string;
export type Workspace = { name: string; color?: string };

export interface CaptainSidebarProps {
  captain?: Captain;
  missions?: Mission[];
  queue?: QueueItem[];
  history?: HistoryItem[];
  budget?: Budget;
  autonomy?: Autonomy;
  /** Agent types the Captain may use. Defaults to all eight. */
  roster?: AgentType[];
  workspace?: Workspace;
  workspaces?: Workspace[];
  /** 'inherit' (default here) lets the app's .dark decide; 'light' and 'dark' force one. */
  theme?: "light" | "dark" | "auto" | "inherit";
  /** 'auto' (default): a panel, or a bottom sheet under 640px. 'rail' starts collapsed. */
  layout?: "auto" | "panel" | "rail" | "sheet";
  density?: "compact" | "regular" | "comfy";
  /** The one colour: things that need you. Defaults to the theme's accent. */
  accent?: string;
  /** Kept for the original API. 0 turns the sheet's frosted glass off. */
  glass?: number;
  /** Panel width in px. Default 296. */
  width?: number;
  /** Keep the sheet, dim and palette inside the host instead of the viewport (previews and playgrounds). */
  contained?: boolean;
  /** Show a "Simulated" line in the footer. */
  simulated?: boolean;
  open?: string[];
  defaultOpen?: string[];
  onOpenChange?(open: string[]): void;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?(collapsed: boolean): void;
  searchOpen?: boolean;
  onSearchOpenChange?(open: boolean): void;
  historyOpen?: boolean;
  defaultHistoryOpen?: boolean;
  onHistoryOpenChange?(open: boolean): void;
  missionActions?: ("pause" | "add" | "stop")[];
  showRoster?: boolean;
  /** Announce changes in a polite live region. Default true. */
  announce?: boolean;
  /** Kept for the original API; the styles now come from the Captain theme, so it does nothing. */
  injectStyles?: boolean;
  /** The nav landmark's name. Default 'Captain'. */
  label?: string;
  emptyText?: string;
  dir?: "ltr" | "rtl" | "auto";
  className?: string;
  children?: React.ReactNode;
  /** Id of the selected item ('captain', a mission, a history item). */
  selected?: string;
  /** ⌘K search, ⌘J the Captain, ⌘\ collapse. Default true; one sidebar per page should own them. */
  hotkeys?: boolean;
  style?: React.CSSProperties;

  onOpen?(kind: "captain" | "queue" | "mission", id: string): void;
  onSelect?(kind: "mission" | "history" | "agent", id: string): void;
  onResolve?(item: QueueItem, answer: Answer): void;
  onMissionAction?(missionId: string | "*", action: MissionAction): void;
  onAutonomyChange?(autonomy: Autonomy): void;
  onBudgetChange?(cap: number): void;
  onRosterChange?(roster: AgentType[]): void;
  onLayoutChange?(layout: "panel" | "rail"): void;
  onWorkspace?(workspace: Workspace): void;
}

/* ---------- words ---------- */

export const DOM = typeof document !== "undefined";
export const STATES: Record<CaptainState, string> = { idle: "Idle", thinking: "Thinking", planning: "Planning", delegating: "Delegating", waiting: "Waiting on agents", asking: "Waiting on you", reviewing: "Reviewing", merging: "Merging", done: "Done", paused: "Paused", offline: "Offline" };
export const AGENT_STATES: Record<AgentState, string> = { queued: "Queued", working: "Working", done: "Done", needs: "Needs you", failed: "Failed, retrying" };
export const AUTONOMY: Record<Autonomy, string> = { ask: "Ask", risk: "On risk", full: "Full" };
export const AUTONOMY_LONG: Record<Autonomy, string> = { ask: "Ask before acting", risk: "Ask on risky steps", full: "Full autonomy" };
/** Sort order inside a mission: what needs you first, what is done last. */
export const AGENT_ORDER: Record<AgentState, number> = { needs: 0, failed: 1, working: 2, queued: 3, done: 4 };

/* ---------- pure helpers ---------- */

export interface Counts { n: number; done: number; working: number; needs: number; failed: number; queued: number }
export function count(agents: readonly Agent[]): Counts {
  const c: Counts = { n: agents.length, done: 0, working: 0, needs: 0, failed: 0, queued: 0 };
  for (const a of agents) c[a.state] += 1;
  return c;
}

export type Summary =
  | { kind: "done" | "needs" | "failed" | "progress"; c: Counts; text: string }
  | { kind: "state"; c: Counts; state: CaptainState; text: string };
/** The line under a mission's title, as data. */
export function summarize(m: Mission): Summary {
  const c = count(m.agents);
  const st: CaptainState = m.paused ? "paused" : m.state;
  const early = st === "thinking" || st === "planning";
  if (st === "done") return { kind: "done", c, text: `Done, ${c.n} agents` };
  if (c.needs) return { kind: "needs", c, text: `${c.needs} need${c.needs > 1 ? "" : "s"} you` };
  if (c.failed) return { kind: "failed", c, text: `${c.done} of ${c.n} done, ${c.failed} retrying` };
  if (c.n && !early && st !== "paused") return { kind: "progress", c, text: `${c.done} of ${c.n} done` };
  return { kind: "state", c, state: st, text: STATES[st] ?? "" };
}

/** Which mission opens first: the first that needs you, else the first. */
export function firstOpen(missions: readonly Mission[]): string[] {
  const m = missions.find((x) => count(x.agents).needs) ?? missions[0];
  return m ? [m.id] : [];
}

export type SearchResult =
  | { kind: "queue"; id: string; label: string; sub: string; ref: QueueItem; group: string }
  | { kind: "mission"; id: string; label: string; sub: string; ref: Mission; group: string }
  | { kind: "history"; id: string; label: string; sub: string; ref: HistoryItem; group: string }
  | { kind: "agent"; id: string; label: string; sub: string; ref: Agent; mission: Mission; group: string };
type Unplaced = SearchResult extends infer R ? (R extends SearchResult ? Omit<R, "group"> : never) : never;

/** ⌘K's search over the sidebar's data: every word must match. */
export function search(
  data: { queue?: readonly QueueItem[]; missions?: readonly Mission[]; history?: readonly HistoryItem[] },
  query: string,
  options: { limits?: Partial<Record<"queue" | "missions" | "history" | "agents", number>> } = {},
): SearchResult[] {
  const w = String(query || "").toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (s: string) => w.every((x) => s.toLowerCase().includes(x));
  const L = { queue: 4, missions: w.length ? 6 : 4, history: w.length ? 6 : 3, agents: 5, ...options.limits };
  const out: SearchResult[] = [];
  const add = (group: string, arr: Unplaced[], lim: number) => {
    let n = 0;
    for (const it of arr) {
      if (n >= lim) break;
      if (hit(it.label + " " + (it.sub || ""))) { out.push({ ...it, group } as SearchResult); n++; }
    }
  };
  add("Needs you", (data.queue ?? []).map((x) => ({ kind: "queue" as const, id: x.id, label: x.title, sub: x.from ? x.from.id : "", ref: x })), L.queue);
  add("Missions", (data.missions ?? []).map((m) => ({ kind: "mission" as const, id: m.id, label: m.title, sub: `${m.agents.length} agents`, ref: m })), L.missions);
  add("History", (data.history ?? []).map((x) => ({ kind: "history" as const, id: x.id, label: x.title, sub: x.outcome, ref: x })), L.history);
  if (w.length) {
    const ag: Unplaced[] = [];
    for (const m of data.missions ?? []) for (const a of m.agents) {
      if (ag.length >= 200) break;
      ag.push({ kind: "agent", id: a.id, label: a.name || a.id, sub: `${a.type}, ${m.title}`, ref: a, mission: m });
    }
    add("Agents", ag, L.agents);
  }
  return out;
}

export interface Snapshot { captain?: Captain; queue?: readonly QueueItem[]; history?: readonly HistoryItem[]; missions?: readonly Mission[] }
/** What changed between two snapshots, in sentences for a screen reader. */
export function describeChanges(prev: Snapshot | null, next: Snapshot): string[] {
  if (!prev) return [];
  const out: string[] = [];
  const pc = prev.captain, nc = next.captain;
  if (nc && pc?.state !== nc.state && STATES[nc.state]) out.push(`${nc.name || "Captain"}: ${STATES[nc.state].toLowerCase()}`);
  const had = new Set((prev.queue ?? []).map((q) => q.id));
  const fresh = (next.queue ?? []).filter((q) => !had.has(q.id));
  if (fresh.length > 2) out.push(`${fresh.length} new things need you`);
  else for (const q of fresh) out.push(`${q.from ? q.from.id : "The Captain"} needs you: ${q.title}`);
  const seen = new Set((prev.history ?? []).map((x) => x.id));
  for (const x of (next.history ?? []).filter((x) => !seen.has(x.id)).slice(0, 3)) out.push(`${x.title}: ${x.outcome}`);
  const pm = new Set((prev.missions ?? []).map((m) => m.id));
  for (const m of (next.missions ?? []).filter((m) => !pm.has(m.id)).slice(0, 2)) out.push(`New mission: ${m.title}`);
  return out;
}

/** Index of the next item for arrow keys, clamped at both ends. */
export const step = (i: number, n: number, dir: 1 | -1) => Math.max(0, Math.min(n - 1, (i < 0 ? (dir > 0 ? -1 : n) : i) + dir));
/** Wrapping version, for menus and the palette. */
export const wrap = (i: number, n: number, dir: 1 | -1) => (n ? (i + dir + n) % n : 0);

export const money = (v?: number) => "$" + (v ?? 0).toFixed(2);
export const ago = (at: number, now: number) => {
  const s = (now - at) / 1e3;
  return s < 45 ? "now" : s < 3600 ? Math.round(s / 60) + "m" : s < 86400 ? Math.round(s / 3600) + "h" : Math.round(s / 86400) + "d";
};
export const dur = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1e3)), m = Math.floor(s / 60);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}:${String(s % 60).padStart(2, "0")}`;
};

/* ---------- hooks ---------- */

/** Controlled when `value` is given, uncontrolled otherwise. */
export function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (v: T) => void): [T, Dispatch<SetStateAction<T>>] {
  const [inner, setInner] = useState(defaultValue);
  const controlled = value !== undefined;
  const cur = controlled ? value : inner;
  const ref = useRef(cur);
  ref.current = cur;
  const set = useCallback<Dispatch<SetStateAction<T>>>((v) => {
    const nv = typeof v === "function" ? (v as (p: T) => T)(ref.current) : v;
    if (Object.is(nv, ref.current)) return;
    if (!controlled) setInner(nv);
    onChange?.(nv);
  }, [controlled, onChange]);
  return [cur, set];
}

const noop = () => () => {};
/** False on the server and during hydration, true afterwards. Anything that differs between them waits for it. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}

/** Same result on the server and on the first client render, then follows the browser. */
export function useMedia(q: string): boolean {
  return useSyncExternalStore(
    useCallback((f: () => void) => {
      if (!DOM) return () => {};
      const l = matchMedia(q);
      l.addEventListener("change", f);
      return () => l.removeEventListener("change", f);
    }, [q]),
    () => matchMedia(q).matches,
    () => false,
  );
}
export const useReducedMotion = () => useMedia("(prefers-reduced-motion: reduce)");

/** The wall clock, ticking every `ms`. Null until hydrated, so relative times never mismatch the server. */
export function useNow(ms = 30000): number | null {
  const hydrated = useHydrated();
  const [now, setNow] = useState(() => (DOM ? Date.now() : 0));
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return hydrated ? now : null;
}

/** ⌘K, ⌘J and ⌘\ (Ctrl elsewhere). One sidebar per page should own them. */
export function useHotkeys(enabled: boolean, map: Record<string, (e: KeyboardEvent) => void>) {
  const ref = useRef(map);
  ref.current = map;
  useEffect(() => {
    if (!enabled || !DOM) return;
    const k = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      const f = ref.current[e.key.toLowerCase()];
      if (f) { e.preventDefault(); f(e); }
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [enabled]);
}

/** The last few announcements for a polite live region. */
export function useAnnouncer(data: Snapshot, { enabled = true, max = 4 }: { enabled?: boolean; max?: number } = {}) {
  const prev = useRef<Snapshot | null>(null);
  const [log, setLog] = useState<{ id: number; text: string }[]>([]);
  const seq = useRef(0);
  const snap: Snapshot = { captain: data.captain, queue: data.queue, history: data.history, missions: data.missions };
  useEffect(() => {
    if (!enabled) { prev.current = snap; return; }
    const lines = describeChanges(prev.current, snap);
    prev.current = snap;
    if (lines.length) setLog((l) => [...l, ...lines.map((t) => ({ id: ++seq.current, text: t }))].slice(-max));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.captain?.state, data.queue, data.history, data.missions?.length, enabled]);
  const say = useCallback((text: string) => setLog((l) => [...l, { id: ++seq.current, text }].slice(-max)), [max]);
  return { log, say };
}

/** Where an answered queue item is travelling: from the answer button to its mission (or the Captain). */
export interface Handoff { id: string; answer: string; label: string; mission?: string; at: number }

export interface SidebarState {
  open: Set<string>;
  setOpen: Dispatch<SetStateAction<string[]>>;
  toggle(id: string, open?: boolean): void;
  isOpen(id: string): boolean;
  collapsed: boolean;
  setCollapsed: Dispatch<SetStateAction<boolean>>;
  searchOpen: boolean;
  setSearchOpen: Dispatch<SetStateAction<boolean>>;
  historyOpen: boolean;
  setHistoryOpen: Dispatch<SetStateAction<boolean>>;
  /** The queue item on top of the deck. */
  activeQueue: string | undefined;
  setActiveQueue(id: string | null): void;
  queueAll: boolean;
  setQueueAll: Dispatch<SetStateAction<boolean>>;
  /** Queue items on their way out after an answer. */
  leaving: Record<string, 1>;
  /** The answer in flight to its mission, for the handoff. */
  handoff: Handoff | null;
  /** Answers a queue item: it folds into its mission, then onResolve runs. */
  resolve(item: QueueItem, answer: Answer, label?: string): void;
  reduced: boolean;
  focusCaptain: MutableRefObject<(() => void) | null>;
}

/** How long an answered card takes to fold into its mission. onResolve runs at the end. */
export const HANDOFF_MS = 260;

/** The whole sidebar's state with no markup. Takes the same props as <CaptainSidebar />. */
export function useCaptainSidebar(props: CaptainSidebarProps): SidebarState {
  const { missions = [], queue = [], hotkeys = true } = props;
  const reduced = useReducedMotion();
  const [open, setOpen] = useControllable<string[]>(props.open, props.defaultOpen ?? firstOpen(missions), props.onOpenChange);
  const { onCollapsedChange, onLayoutChange } = props;
  const onCollapsed = useCallback((v: boolean) => { onCollapsedChange?.(v); onLayoutChange?.(v ? "rail" : "panel"); }, [onCollapsedChange, onLayoutChange]);
  const [collapsed, setCollapsed] = useControllable(props.collapsed, props.defaultCollapsed ?? props.layout === "rail", onCollapsed);
  const [searchOpen, setSearchOpen] = useControllable(props.searchOpen, false, props.onSearchOpenChange);
  const [historyOpen, setHistoryOpen] = useControllable(props.historyOpen, props.defaultHistoryOpen ?? false, props.onHistoryOpenChange);
  const [activeQ, setActiveQ] = useState<string | null>(null);
  const [queueAll, setQueueAll] = useState(false);
  const [leaving, setLeaving] = useState<Record<string, 1>>({});
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const lastLayout = useRef(props.layout);
  useEffect(() => {
    if (props.layout === lastLayout.current) return;
    lastLayout.current = props.layout;
    if (props.layout === "rail" || props.layout === "panel") setCollapsed(props.layout === "rail");
  }, [props.layout, setCollapsed]);

  const openSet = useMemo(() => new Set(open ?? []), [open]);
  // Until you open or close a mission yourself, the one that needs you (else the first) opens as missions arrive.
  const touched = useRef(props.defaultOpen !== undefined);
  const lead = firstOpen(missions)[0];
  useEffect(() => {
    if (!touched.current && props.open === undefined && lead && !openSet.has(lead)) setOpen((o) => [...(o ?? []), lead]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lead]);
  const toggle = useCallback((id: string, v?: boolean) => {
    touched.current = true;
    setOpen((o) => {
      const s = new Set(o ?? []);
      const on = v ?? !s.has(id);
      if (on) s.add(id); else s.delete(id);
      return [...s];
    });
  }, [setOpen]);

  const { onResolve } = props;
  const resolve = useCallback((q: QueueItem, a: Answer, label?: string) => {
    setLeaving((o) => ({ ...o, [q.id]: 1 }));
    setHandoff({ id: q.id, answer: a, label: label ?? a, mission: q.mission, at: DOM ? performance.now() : 0 });
    setTimeout(() => {
      onResolve?.(q, a);
      setLeaving((o) => { const n = { ...o }; delete n[q.id]; return n; });
      setHandoff((h) => (h && h.id === q.id ? null : h));
    }, reduced ? 0 : HANDOFF_MS);
  }, [onResolve, reduced]);
  const top = queue.find((q) => !leaving[q.id])?.id;
  const activeQueue = queue.some((q) => q.id === activeQ && !leaving[q.id]) ? activeQ! : top;

  const focusCaptain = useRef<(() => void) | null>(null);
  useHotkeys(hotkeys, {
    k: () => setSearchOpen((v) => !v),
    j: () => { focusCaptain.current?.(); props.onOpen?.("captain", "captain"); },
    "\\": () => setCollapsed((v) => !v),
  });

  return {
    open: openSet, setOpen, toggle, isOpen: (id) => openSet.has(id),
    collapsed, setCollapsed, searchOpen, setSearchOpen, historyOpen, setHistoryOpen,
    activeQueue, setActiveQueue: setActiveQ, queueAll, setQueueAll, leaving, handoff, resolve,
    reduced, focusCaptain,
  };
}

/** Arrow keys, Home and End over [data-k] items in `root`; Left and Right fold missions (mirrored in RTL). */
export function rovingKeyDown(
  e: { key: string; target: EventTarget | null; shiftKey?: boolean; preventDefault(): void },
  root: HTMLElement,
  handlers: { selector?: string; onToggle?(id: string, open: boolean): void; onMenu?(id: string, el: HTMLElement): void; onEscape?(el: HTMLElement): void } = {},
) {
  const { selector = "[data-k]", onToggle, onMenu, onEscape } = handlers;
  const t = e.target as HTMLElement | null;
  if (!t || t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.closest("[role=menu],[role=dialog][aria-modal=true]")) return;
  const shown = (x: HTMLElement) => (typeof x.checkVisibility === "function" ? x.checkVisibility() : !x.closest("[hidden],[inert]"));
  const items = () => [...root.querySelectorAll<HTMLElement>(selector)].filter((x) => (x.tabIndex >= 0 || x.dataset.k === "a") && shown(x));
  const rtl = getComputedStyle(root).direction === "rtl";
  const k = e.key;
  if (k === "ArrowDown" || k === "ArrowUp" || k === "Home" || k === "End") {
    const l = items(), i = l.indexOf(t);
    e.preventDefault();
    const j = k === "Home" ? 0 : k === "End" ? l.length - 1 : step(i, l.length, k === "ArrowDown" ? 1 : -1);
    l[j]?.focus();
  } else if (t.dataset.m && (k === "ArrowRight" || k === "ArrowLeft")) {
    e.preventDefault();
    onToggle?.(t.dataset.m, (k === "ArrowRight") !== rtl);
  } else if (t.dataset.m && (k === "." || k === "ContextMenu" || (k === "F10" && e.shiftKey))) {
    e.preventDefault();
    onMenu?.(t.dataset.m, t);
  } else if (k === "Escape") onEscape?.(t);
}
