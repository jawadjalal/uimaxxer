"use client";
// uimaxxer · Transcript, MIT. A chat thread where the agent's work is drawn: plans you edit, live swarms, diffs you review, previews you drag, tests as cells. Delight: drag a plan step's crew and the swarm it will start reshapes under your finger; approve, and that exact swarm runs.
import { createContext, forwardRef, memo, useCallback, useContext, useEffect, useId, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent as RKeyboardEvent, ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { ActionEvent, AgentRef, Block, BlockProps, CaptainMessage, EventMessage, Message, State, TranscriptHandle, TranscriptProps, YouMessage } from "@/registry/captain/ui/transcript-types";
import { BASE_BODIES, Icon, Mark, PM, Prose, StateGlyph, TranscriptContext, Ghost, type TranscriptContextValue } from "@/registry/captain/ui/transcript-blocks";
import { PlanBody, SwarmBody, swarmMeta } from "@/registry/captain/ui/transcript-plan";
import { DOM, STATES, TITLES, clock, copyText, dur, money, plural, stateWord, toText, useAnnouncements, useTranscriptList, type ListRow, type UseTranscriptList } from "@/registry/captain/ui/transcript-core";
import { EASE, cx } from "@/registry/captain/ui/captain";
import { Icon as CIcon } from "@/registry/captain/ui/icons";

export * from "@/registry/captain/ui/transcript-types";
export { Icon, Mark, StateGlyph, Since, Prose, Code, ActionButton, AgentCell, TranscriptContext, PlainTool, PlainDiff, PlainStream } from "@/registry/captain/ui/transcript-blocks";
export type { TranscriptContextValue, ActionButtonProps } from "@/registry/captain/ui/transcript-blocks";
export { useTranscriptList, useAnnouncements, toText, describe, highlight, tree, estimate, offsets, rowAt, waitingIn, copyText, STATES, BLOCKS, BLOCK_STATES, TITLES, stateWord } from "@/registry/captain/ui/transcript-core";
export type { ListRow, UseTranscriptList, TreeRow, TokenClass } from "@/registry/captain/ui/transcript-core";
export { TYPES, typeOf, hue, cells, MARKS, ICONS } from "@/registry/captain/ui/transcript-marks";

/** The built-in block bodies, by type. Pass `blocks` to the transcript to add kinds or replace these. */
export const BODIES: Record<string, React.ComponentType<BlockProps<any>>> = { ...BASE_BODIES, plan: PlanBody, swarm: SwarmBody }; // eslint-disable-line @typescript-eslint/no-explicit-any
/* text, thinking and tool calls carry their own header, so the shell draws none */
const BARE: Record<string, 1> = { text: 1, thinking: 1, tool: 1 };

/* what a finished block says about itself in its header */
function meta(b: Block): ReactNode {
  switch (b.type) {
    case "plan": return `${plural((b.steps || []).length, "step")} · ${plural((b.steps || []).reduce((n, s) => n + (s.agents || 1), 0), "agent")}`;
    case "swarm": return swarmMeta(b);
    case "diff": case "files": { const f = b.files || []; return <>{plural(f.length, "file")} <PM add={f.reduce((n, x) => n + (x.add || 0), 0)} del={f.reduce((n, x) => n + (x.del || 0), 0)} /></>; }
    case "timeline": return dur(b.ms || 0);
    case "preview": return b.url;
    case "tests": return b.failed ? `${b.failed} failed` : null;
    default: return null;
  }
}

/* ---------- a block: the header every kind shares (no box; each body brings its own material) ---------- */
/** One block with its header (state, title, who made it), copy and permalink, folding, and keys: digits answer, Enter takes the main action. */
export const BlockView = memo(function BlockView({ block: b, turn }: { block: Block; turn: State }) {
  const ctx = useContext(TranscriptContext);
  const st: State = b.state || "done";
  const [ok, setOk] = useState("");
  const [fold, setFold] = useState(!!b.folded);
  const ids = useId(), bodyId = "ctb" + ids.replace(/:/g, ""), titleId = bodyId + "t";
  const act = useCallback((action: string, value?: unknown) => ctx.act({ block: b.id, type: b.type, action, value }), [ctx, b.id, b.type]);
  const Body = (ctx.blocks && ctx.blocks[b.type]) || BODIES[b.type];
  const bare = !!BARE[b.type] && !(ctx.blocks && ctx.blocks[b.type] && !BODIES[b.type]);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  const flash = (k: string) => { setOk(k); clearTimeout(t.current); t.current = setTimeout(() => setOk(""), 1200); };
  if (!Body) return null;
  const tool = "grid size-7 place-items-center rounded-chip text-ink-3 outline-none transition-colors hover:bg-hover hover:text-ink focus-visible:bg-hover focus-visible:text-ink";
  const tools = (
    <span className={cx("flex shrink-0 items-center opacity-0 transition-opacity duration-150 group-hover/blk:opacity-100 group-focus-within/blk:opacity-100 [@media(hover:none)]:opacity-100", bare && "absolute -top-1 right-0 z-10")}>
      <button type="button" className={tool} title={ok === "c" ? "Copied" : "Copy"} aria-label={ok === "c" ? "Copied" : "Copy"} onClick={() => { copyText(toText(b)).then((y) => y && flash("c")); }}>
        <CIcon name={ok === "c" ? "check" : "copy"} size={15} />
      </button>
      <button type="button" className={tool} title={ok === "l" ? "Link copied" : "Copy link"} aria-label={ok === "l" ? "Link copied" : "Copy link"}
        onClick={() => { const u = location.href.split("#")[0] + "#ct-" + b.id; copyText(u).then((y) => y && flash("l")); try { history.replaceState(null, "", "#ct-" + b.id); } catch { /* sandboxed */ } ctx.onLink?.(b.id); }}>
        <CIcon name={ok === "l" ? "check" : "link"} size={15} />
      </button>
    </span>
  );
  const keys = (e: RKeyboardEvent<HTMLDivElement>) => {
    const tg = e.target as HTMLElement;
    if (e.metaKey || e.ctrlKey || e.altKey || tg.closest("input,textarea,[role=slider]")) return;
    const root = e.currentTarget;
    if (/^[1-9]$/.test(e.key)) {
      const btn = root.querySelectorAll<HTMLButtonElement>("[data-acts] button, [data-opt]")[+e.key - 1];
      if (btn && !btn.disabled) { btn.click(); e.preventDefault(); }
    } else if (e.key === "Enter" && tg === root) {
      const p = root.querySelector<HTMLButtonElement>("[data-act=primary]");
      if (p) { p.click(); e.preventDefault(); }
    }
  };
  const ghost = st === "thinking" && b.type !== "thinking" && b.type !== "tool";
  const word = st === "done" ? null : stateWord(b, st);
  const by = b.by || (st === "delegating" ? b.to : null);
  const byl: AgentRef[] = by ? (Array.isArray(by) ? by : [by]) : [];
  const m = word ? null : meta(b);
  return (
    <div id={"ct-" + b.id} data-block={b.id} data-state={st} role={bare ? undefined : "group"} aria-labelledby={bare ? undefined : titleId}
      tabIndex={st === "waiting" ? 0 : -1} onKeyDown={keys}
      className="group/blk relative scroll-mt-6 rounded-inner outline-none transition-colors focus-visible:bg-hover">
      {!bare && (
        <div className="mb-2 flex min-h-8 items-center gap-1">
          <button type="button" onClick={() => setFold(!fold)} aria-expanded={!fold} aria-controls={bodyId}
            className="-ml-1.5 flex min-h-8 min-w-0 flex-1 items-center gap-2 rounded-chip px-1.5 text-left outline-none transition-colors hover:bg-hover focus-visible:bg-hover">
            {word && <StateGlyph s={st} />}
            <span id={titleId} className="truncate text-[13.5px] font-medium text-ink">{b.title || TITLES[b.type] || b.type.replace(/^x-/, "")}</span>
            {word
              ? <span className={cx("tnum shrink-0 text-[13px]", st === "waiting" ? "font-medium text-accent-ink" : "text-ink-2")}>{word}</span>
              : m != null && <span className="tnum min-w-0 truncate text-[13px] text-ink-3">{m}</span>}
            <span className={cx("shrink-0 text-ink-3 transition-transform duration-200 ease-snap", fold && "-rotate-90")}><CIcon name="chevron" size={14} /></span>
          </button>
          {byl.length > 0 && (
            <span className="flex shrink-0 items-center gap-1 text-[12.5px] text-ink-2">
              {byl.slice(0, 4).map((a, i) => (
                <motion.span key={a.id} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.2, ease: EASE, delay: i * 0.08 }} className="flex items-center gap-1">
                  <Mark type={a.type} s={14} />{i === 0 && <span>{byl.length > 1 ? `${a.id} +${byl.length - 1}` : a.id}</span>}
                </motion.span>
              ))}
            </span>
          )}
          {tools}
        </div>
      )}
      {bare && tools}
      <div id={bodyId} hidden={fold} aria-busy={ghost || undefined}>
        {!fold && (ghost ? <Ghost type={b.type} id={b.id} /> : <Body block={b} state={st} turn={turn} act={act} />)}
      </div>
    </div>
  );
});

/* ---------- turns ---------- */
/** The Captain's mark: stepping while it works. */
export const CaptainMark = memo(function CaptainMark({ s = 20, work }: { s?: number; work?: boolean }) {
  return <span className="grid shrink-0 place-items-center text-ink"><Mark type="captain" s={s} work={work} /></span>;
});
export function YouTurn({ message: m }: { message: YouMessage }) {
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="max-w-[min(85%,560px)] rounded-shell rounded-br-[5px] bg-band px-3.5 py-2.5 text-[15px] leading-[1.55] text-ink [text-wrap:pretty]"><Prose text={m.text} /></div>
      {m.note && <div className="px-1 text-[12.5px] text-ink-3">{m.note}</div>}
    </div>
  );
}
export function CaptainTurn({ message: m, name }: { message: CaptainMessage; name: string }) {
  const st = m.state || "done", live = st !== "done";
  return (
    <div className="flex flex-col">
      <div className="mb-2.5 flex h-7 items-center gap-2">
        <CaptainMark s={18} work={live && st !== "waiting"} />
        <span className="text-[14px] font-semibold text-ink">{m.name || name}</span>
        {live && (
          <span className={cx("tnum flex items-center gap-1.5 text-[13px]", st === "waiting" ? "font-medium text-accent-ink" : "text-ink-2")}>
            <StateGlyph s={st} />{STATES[st] || st}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-5">{(m.blocks || []).map((b) => <BlockView key={b.id} block={b} turn={st} />)}</div>
      {!live && m.ms != null && <div className="tnum mt-4 text-[12.5px] text-ink-3">{[`Worked for ${dur(m.ms)}`, m.agents ? plural(m.agents, "agent") : "", m.cost != null ? money(m.cost) : ""].filter(Boolean).join(" · ")}</div>}
    </div>
  );
}
export function EventTurn({ message: m }: { message: EventMessage }) {
  return <div className={cx("flex items-center justify-center gap-1.5 text-[12.5px]", m.tone === "bad" ? "text-danger" : "text-ink-3")}>{m.tone === "bad" && <Icon i="x" s={12} />}{m.text}</div>;
}

/* ---------- the list context ---------- */
interface ListContextValue { list: UseTranscriptList; messages: Message[]; name: string; label: string }
const ListContext = createContext<ListContextValue | null>(null);
/** The list state from inside a Transcript.Root: rows, scroll position, chips. For your own parts. */
export function useTranscript(): ListContextValue {
  const c = useContext(ListContext);
  if (!c) throw new Error("useTranscript() must be used inside <Transcript.Root>.");
  return c;
}

/* ---------- Root ---------- */
export interface RootProps extends TranscriptProps { children?: ReactNode }
/** Owns the messages (controlled with `messages`, or uncontrolled with `defaultMessages` and the handle's append and update), the virtual list, theme, accent and direction. */
export const Root = forwardRef<TranscriptHandle, RootProps>(function Root(props, ref) {
  const { messages: controlled, defaultMessages, onAction, theme, accent, name = "Captain", width, overscan = 800, blocks, renderers, onLink, label = "Conversation with the Captain", dir, className, style, children } = props;
  const [own, setOwn] = useState<Message[]>(() => defaultMessages || []);
  const messages = controlled || own;
  const msgRef = useRef(messages); msgRef.current = messages;
  const box = useRef<HTMLDivElement>(null);
  const list = useTranscriptList(messages, overscan);
  const cb = useRef(onAction); cb.current = onAction;
  const ctx = useMemo<TranscriptContextValue>(() => ({ act: (e: ActionEvent) => cb.current && cb.current(e), onLink, blocks, renderers, name }), [onLink, blocks, renderers, name]);

  useImperativeHandle(ref, () => ({
    scrollToBlock: list.scrollToBlock,
    scrollToEnd: list.scrollToEnd,
    append: (...m: Message[]) => { if (controlled) warn("append"); else setOwn((x) => [...x, ...m]); },
    update: (id, patch) => {
      if (controlled) { warn("update"); return; }
      setOwn((x) => { const i = x.findIndex((y) => y.id === id); if (i < 0) return x; const n = x.slice(); n[i] = typeof patch === "function" ? patch(x[i]!) : ({ ...x[i]!, ...patch } as Message); return n; });
    },
    get messages() { return msgRef.current; },
    get element() { return box.current; },
  }), [list.scrollToBlock, list.scrollToEnd, controlled]);

  // a permalink in the address bar scrolls to its block once
  useEffect(() => { if (DOM && /^#ct-/.test(location.hash)) list.scrollToBlock(decodeURIComponent(location.hash.slice(4)), false); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const lc = useMemo<ListContextValue>(() => ({ list, messages, name, label }), [list, messages, name, label]);
  const st: CSSProperties = { ...(accent ? { ["--captain-accent" as string]: accent } : null), ["--captain-transcript-width" as string]: (width || 760) + "px", ...style };
  return (
    <TranscriptContext.Provider value={ctx}>
      <ListContext.Provider value={lc}>
        <div ref={box} data-theme={theme === "system" ? undefined : theme} dir={dir} style={st}
          className={cx("relative flex h-full min-h-0 flex-col font-sans text-ink", theme === "dark" && "dark", className)}>{children}</div>
      </ListContext.Provider>
    </TranscriptContext.Provider>
  );
});
const warn = (f: string) => { if (typeof console !== "undefined") console.warn(`transcript: ${f}() only works without the messages prop. Change messages instead.`); };

/* ---------- Viewport: the scrolling feed ---------- */
const Row = memo(function Row({ message: m, fresh, skim, height, pos, size, name }: ListRow & { pos: number; size: number; name: string }) {
  const reduce = useReducedMotion();
  if (skim) return (
    <div data-id={m.id} data-skim="" aria-hidden="true" style={{ height }} className="flex flex-col gap-2 py-4">
      <i className="well block h-3 w-1/3 rounded-chip" /><i className="well block h-3 w-4/5 rounded-chip" /><i className="well block h-3 w-3/5 rounded-chip" />
    </div>
  );
  const lab = m.role === "you" ? "You" : m.role === "captain" ? (m.name || name) : undefined;
  const busy = m.role === "captain" && (m.state || "done") !== "done" && m.state !== "waiting";
  return (
    <motion.article data-role={m.role} data-id={m.id} aria-posinset={pos} aria-setsize={size} aria-label={lab} aria-busy={busy || undefined} tabIndex={-1}
      initial={fresh && !reduce ? { opacity: 0, y: 8 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: EASE }}
      className="rounded-inner py-3 outline-none focus-visible:bg-hover">
      {m.role === "you" ? <YouTurn message={m} /> : m.role === "captain" ? <CaptainTurn message={m} name={name} /> : <EventTurn message={m} />}
    </motion.article>
  );
});
export interface ViewportProps { empty?: ReactNode; className?: string }
/** The scrolling thread. Only rows near the screen are in the DOM. PageDown and PageUp move between messages. */
export function Viewport({ empty, className }: ViewportProps) {
  const { list, messages, name, label } = useTranscript();
  const keys = useCallback((e: RKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "PageDown" && e.key !== "PageUp") return;
    // fields and scrolling code keep their own paging
    if ((e.target as HTMLElement).closest("input,textarea,select,[contenteditable]:not([contenteditable=false]),[data-scroll]")) return;
    const art = (e.target as HTMLElement).closest("article");
    if (!art || !art.parentElement) return;
    let n = (e.key === "PageDown" ? art.nextElementSibling : art.previousElementSibling) as HTMLElement | null;
    while (n && n.tagName !== "ARTICLE") n = (e.key === "PageDown" ? n.nextElementSibling : n.previousElementSibling) as HTMLElement | null;
    if (n) { e.preventDefault(); n.focus(); n.scrollIntoView({ block: "nearest" }); }
  }, []);
  const last = messages[messages.length - 1] as CaptainMessage | undefined;
  const busy = !!last && last.role === "captain" && (last.state || "done") !== "done" && last.state !== "waiting";
  return (
    <div ref={list.scrollRef} onScroll={list.onScroll} onKeyDown={keys} tabIndex={0} role="log" aria-label="Conversation" className={cx("min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]", className)}>
      {messages.length === 0 && (empty ?? <div className="grid h-full place-items-center content-center gap-3 text-[15px] text-ink-2"><CaptainMark s={40} /><span>Tell the {name} what to build.</span></div>)}
      <div className="@container mx-auto w-full max-w-[var(--captain-transcript-width,760px)] px-4 sm:px-6" style={{ paddingTop: list.padTop + 8, paddingBottom: list.padBottom + 20 }}>
        <div ref={list.rowsRef} role="feed" aria-label={label} aria-busy={busy || undefined} className="flex flex-col">
          {list.rows.map((r, i) => <Row key={r.message.id} {...r} pos={list.start + i + 1} size={messages.length} name={name} />)}
        </div>
      </div>
    </div>
  );
}

/* ---------- chips that bring the reader back ---------- */
/** Holds the chips at the bottom of the transcript. */
export function Float({ children }: { children?: ReactNode }) {
  return <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-2 [&>*]:pointer-events-auto">{children}</div>;
}
const CHIP = "glass pressable flex h-9 items-center gap-2 rounded-inner px-3 text-[13px] font-medium outline-none transition-colors focus-visible:bg-hover";
/** Shows when the reader has scrolled up. Says how many messages arrived meanwhile. */
export function JumpToLatest({ children }: { children?: (unseen: number) => ReactNode }) {
  const { list } = useTranscript();
  if (list.atBottom) return null;
  return <button type="button" className={cx(CHIP, "text-ink")} onClick={() => list.scrollToEnd(true)}><CIcon name="arrowUp" size={14} className="rotate-180" />{children ? children(list.unseen) : list.unseen > 0 ? `${list.unseen} new` : "Jump to latest"}</button>;
}
/** Shows when a block below the screen is waiting on you, and takes you to it. */
export function NeedsYou({ children }: { children?: (count: number) => ReactNode }) {
  const { list } = useTranscript();
  const w = list.waitingBelow;
  if (!w.length) return null;
  return <button type="button" className={cx(CHIP, "text-accent-ink")} onClick={() => { const [i, id] = w[w.length - 1]!; list.scrollToIndex(i, id, true); }}><StateGlyph s="waiting" />{children ? children(w.length) : `${w.length} needs you`}</button>;
}

/* ---------- Announcer ---------- */
/** A visually hidden live log for screen readers: state changes, blocks that start waiting on you, replies once they finish, test results. Never word by word. */
export function Announcer() {
  const { messages, name } = useTranscript();
  const log = useAnnouncements(messages, name);
  return <div className="sr-only" role="log" aria-live="polite" aria-relevant="additions">{log.map((a) => <p key={a.id}>{a.text}</p>)}</div>;
}

/* ---------- the whole thing ---------- */
/** The transcript with every part in place. Use the parts under `Transcript` to arrange your own. */
export const CaptainTranscript = forwardRef<TranscriptHandle, TranscriptProps>(function CaptainTranscript({ empty, children, ...p }, ref) {
  return (
    <Root ref={ref} {...p}>
      <Viewport empty={empty} />
      <Float><NeedsYou /><JumpToLatest /></Float>
      <Announcer />
      {children}
    </Root>
  );
});

export const Transcript = { Root, Viewport, Float, JumpToLatest, NeedsYou, Announcer };
export default CaptainTranscript;
