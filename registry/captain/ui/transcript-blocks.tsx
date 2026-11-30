"use client";
// uimaxxer · Transcript blocks, MIT. Every block body, each in its own material: code sits in wells, the preview is a window, picks lift out of their tray, a cost fills its track.
import { createContext, Fragment, memo, useContext, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as RKeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import type {
  ActionEvent, Block, BlockProps, ChoiceBlock, ConflictBlock, CostBlock, DiagramBlock, DiffBlock, DiffFile, DiffHunk, DiffNote, FilesBlock,
  PreviewBlock, State, TerminalBlock, TestsBlock, TextBlock, ThinkingBlock, TimelineBlock, ToolBlock, TranscriptProps,
  DiffRendererProps, HunkVerdict, Renderers, ReviewHunk, StreamRendererProps, ToolRendererProps,
} from "@/registry/captain/ui/transcript-types";
import { ICONS, MARKS, cells, hue, paths, typeOf } from "@/registry/captain/ui/transcript-marks";
import { clock, dur, highlight, langOf, money, onTick, plural, reducedMotion, rnd, tree, useIsoLayoutEffect } from "@/registry/captain/ui/transcript-core";
import { cx } from "@/registry/captain/ui/captain";
import { Thinking } from "@/registry/captain/ui/thinking";

const vars = (o: Record<string, string | number | undefined>): CSSProperties => o as CSSProperties;

/* ---------- context: what every block needs from the transcript ---------- */
export interface TranscriptContextValue {
  act: (e: ActionEvent) => void;
  onLink?: (blockId: string) => void;
  blocks?: TranscriptProps["blocks"];
  renderers?: Renderers;
  name: string;
}
export const TranscriptContext = createContext<TranscriptContextValue>({ act: () => {}, name: "Captain" });

/* ---------- glyphs: square pixels, shared with the composer and the sidebar ---------- */
/** A pixel icon from the shared set: copy, link, check, x, chev, grip, plus, drag, dir, file, down, term, warn, play. */
export function Icon({ i, s = 14 }: { i: string; s?: number }) {
  const r = ICONS[i];
  if (!r) return null;
  const [a, b] = paths(r, 0);
  return (
    <svg className="shrink-0" width={s} height={s} viewBox={`0 0 ${r[0]!.length} ${r.length}`} shapeRendering="crispEdges" fill="currentColor" aria-hidden="true" focusable="false">
      <path d={a} />{b && <path d={b} opacity={0.5} />}
    </svg>
  );
}
/** An agent's mark in its type colour. `work` steps the dither; `ink` draws it in the current colour. */
export const Mark = memo(function Mark({ type, work, s = 16, ink }: { type: string; work?: boolean; s?: number; ink?: boolean }) {
  const cap = type === "captain", t = cap ? null : typeOf(type), r = MARKS[cap ? "captain" : t![1]]!;
  const [a, d0] = paths(r, 0), d1 = paths(r, 1)[1];
  const reduce = useReducedMotion();
  const ref = useRef<SVGSVGElement>(null);
  // the dither swaps phase on the shared clock while the agent works, so every working mark on the page steps together
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || !work || reduce) return;
    let last = -1;
    return onTick((now) => { const k = Math.floor(now / 260) % 2; if (k !== last) { last = k; el.dataset.ph = String(k); } });
  }, [work, reduce]);
  return (
    <svg ref={ref} className="group/mk shrink-0" width={s} height={s} viewBox="0 0 16 16" shapeRendering="crispEdges" fill="currentColor"
      style={cap || ink ? undefined : { color: t![2] }} aria-hidden="true" focusable="false" data-ph="0">
      <path d={a} />
      <path d={d0} className="group-data-[ph=1]/mk:opacity-0" />
      <path d={d1} className="opacity-0 group-data-[ph=1]/mk:opacity-100" />
    </svg>
  );
});
/** Twelve pixels of motion for a state, painted outside React on the shared clock. */
export function StateGlyph({ s }: { s: State }) {
  const ref = useRef<SVGPathElement>(null);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const t0 = performance.now(), still = reducedMotion();
    let last = "", n = 0;
    const paint = (now: number) => { const d = cells(s, still ? (s === "done" ? 1e4 : 0) : Math.floor((now - t0) / 100) * 100); if (d !== last) el.setAttribute("d", (last = d)); };
    paint(t0);
    if (still) return;
    return onTick((now) => { if (s === "done" && ++n > 30) return; paint(now); });
  }, [s]);
  return (
    <svg className={cx("shrink-0", s === "waiting" ? "text-accent-ink" : "text-ink-2")} width={12} height={12} viewBox="0 0 12 12" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true" focusable="false">
      <path ref={ref} />
    </svg>
  );
}
/** A timer that counts up from `at` without re-rendering React. */
export function Since({ at, fmt = dur }: { at: number; fmt?: (ms: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useIsoLayoutEffect(() => {
    let last = "";
    const paint = () => { const v = fmt(Date.now() - at); if (v !== last && ref.current) ref.current.textContent = last = v; };
    paint();
    return onTick(paint);
  }, [at, fmt]);
  return <span ref={ref} className="tnum" />;
}

/* ---------- prose: bold, code, #refs and links ---------- */
const INL = /(\*\*[^*]+\*\*|`[^`]+`|#\d+\b|\[[^\]]+\]\([^)]+\))/g;
const SAFE = /^(https?:|mailto:|\/|#|\.)/i;
const INLINE_CODE = "rounded-chip bg-band px-[5px] py-px font-mono text-[0.86em] text-ink";
function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  text.split(INL).forEach((part, i) => {
    if (!part) return;
    if (!(i % 2)) { out.push(part); return; }
    const k = out.length;
    if (part[0] === "*") out.push(<b key={k} className="font-semibold text-ink">{part.slice(2, -2)}</b>);
    else if (part[0] === "`") out.push(<code key={k} className={INLINE_CODE}>{part.slice(1, -1)}</code>);
    else if (part[0] === "#") out.push(<span key={k} className="tnum font-medium text-accent-ink">{part}</span>);
    else {
      const m = /\[([^\]]+)\]\(([^)]+)\)/.exec(part)!;
      const href = m[2]!.trim();
      out.push(SAFE.test(href)
        ? <a key={k} className="text-accent-ink underline decoration-[color-mix(in_srgb,currentColor_35%,transparent)] underline-offset-[3px] hover:decoration-current" href={href} target="_blank" rel="noreferrer noopener">{m[1]}</a>
        : <span key={k}>{m[1]}</span>);
    }
  });
  return out;
}
/** Short-form markdown: paragraphs, **bold**, `code`, [links](https://…) and #123. Unsafe link schemes render as text. */
export function Prose({ text }: { text: string; streaming?: boolean }) {
  return <>{String(text || "").split(/\n{2,}/).map((p, i) => <p key={i} className="[&+p]:mt-3">{inline(p)}</p>)}</>;
}
/** Syntax colour for ts, tsx, css, json and shell, from theme tokens. */
const TOK: Record<string, string> = { c: "text-ink-3", s: "text-success", k: "text-accent-ink", n: "text-warning", t: "text-accent-ink", f: "text-ink", p: "text-ink-2" };
export const Code = memo(function Code({ text, lang }: { text: string; lang: string }) {
  return <>{highlight(text, lang).map(([k, s], i) => (k ? <span key={i} className={TOK[k]}>{s}</span> : s))}</>;
});

/* ---------- buttons: one ink block, the rest quiet ---------- */
export interface ActionButtonProps { kind?: "ink"; onClick?: () => void; children?: ReactNode; k?: string; tip?: string; disabled?: boolean }
/** The transcript's button. `ink` is the one filled primary; `k` shows its key. */
export function ActionButton({ kind, onClick, children, k, tip, disabled }: ActionButtonProps) {
  return (
    <button type="button" onClick={onClick} title={tip} disabled={disabled} data-act={kind === "ink" ? "primary" : "secondary"}
      className={cx("pressable inline-flex h-9 items-center gap-2 rounded-inner px-3 text-[13.5px] font-medium outline-none transition-colors duration-150 disabled:opacity-50",
        kind === "ink" ? "bg-primary text-primary-ink focus-visible:bg-accent" : "text-ink-2 hover:bg-hover hover:text-ink focus-visible:bg-hover")}>
      {children}
      {k && <kbd aria-hidden="true" className={cx("tnum font-sans text-[12px]", kind === "ink" ? "opacity-55" : "text-ink-3")}>{k}</kbd>}
    </button>
  );
}
const Btn = ActionButton;
export function Acts({ children }: { children: ReactNode }) {
  return <div className="mt-3 flex flex-wrap items-center gap-1" data-acts="">{children}</div>;
}
/** Lines added and removed, in tabular figures. */
export const PM = ({ add, del }: { add?: number; del?: number }) => (
  <span className="tnum inline-flex gap-1.5 text-[12.5px]">
    {add ? <span className="text-success"><span className="sr-only">added </span>+{add}</span> : null}
    {del ? <span className="text-danger"><span className="sr-only">removed </span>{"−"}{del}</span> : null}
  </span>
);

/* ---------- agent cells: one per agent, in the agent type's colour. The plan's crews and the swarm's lanes are drawn from the same cell. ---------- */
export type CellLook = "queued" | "ready" | "working" | "needs" | "failed" | "done";
export const AgentCell = memo(function AgentCell({ type, look, s = 24 }: { type: string; look: CellLook; s?: number }) {
  const h = hue(type);
  const bg =
    look === "queued" ? undefined
    : look === "done" ? h
    : look === "needs" ? "var(--captain-accent)"
    : look === "failed" ? "color-mix(in srgb, var(--captain-danger) 16%, transparent)"
    : `color-mix(in srgb, ${h} ${look === "ready" ? 15 : 20}%, transparent)`;
  return (
    <span className={cx("relative grid shrink-0 place-items-center rounded-[6px] transition-[background-color,box-shadow] duration-200",
      look === "queued" && "well", (look === "done" || look === "needs") && "shadow-[inset_0_1px_0_rgba(255,255,255,.28),0_1px_2px_rgba(17,18,20,.18)]")}
      style={{ width: s, height: s, background: bg, color: look === "done" || look === "needs" ? "#fff" : look === "failed" ? "var(--captain-danger)" : h }}>
      {look === "queued" ? null : <Mark type={type} s={Math.round(s * 0.62)} work={look === "working"} ink={look === "done" || look === "needs" || look === "failed"} />}
    </span>
  );
});

/* ---------- ghosts: a block's shape while the Captain is still deciding it ---------- */
export function Ghost({ type, id }: { type: string; id: string }) {
  const r = rnd(id + type);
  const rows = type === "terminal" || type === "diff" ? 6 : type === "preview" ? 0 : 4;
  if (type === "preview") return <div aria-hidden="true" className="well aspect-[16/10] w-full animate-pulse rounded-shell" />;
  return (
    <div aria-hidden="true" className="flex animate-pulse flex-col gap-2 py-1">
      {Array.from({ length: rows }, (_, i) => <i key={i} className="well block h-2.5 rounded-chip" style={{ width: `${40 + r() * 55}%`, marginInlineStart: type === "diff" && i % 3 ? 16 : 0 }} />)}
    </div>
  );
}


/* ---------- default renderers: light, free, on the theme tokens. Swap any of them with the transcript's `renderers` prop. ---------- */
const json = (v: unknown): string => { try { return typeof v === "string" ? v : JSON.stringify(v, null, 2) ?? ""; } catch { return String(v); } };
/** A tool call as a one-line command and its result, the terminal look. Opens to show the arguments. */
export function PlainTool({ name, title, status, args, result, error, startedAt, duration, className }: ToolRendererProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const call = `${name}(${args === undefined ? "" : json(args).replace(/\s*\n\s*/g, " ")})`;
  return (
    <div className={className}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id}
        className="flex min-h-9 w-full items-center gap-2.5 rounded-inner px-1.5 text-left outline-none transition-colors hover:bg-hover focus-visible:bg-hover">
        <span className={cx("grid w-4 shrink-0 place-items-center", status === "error" ? "text-danger" : status === "running" ? "text-ink-2" : "text-success")}>
          {status === "running" ? <StateGlyph s="working" /> : <Icon i={status === "error" ? "x" : "check"} s={12} />}
        </span>
        <span className="min-w-0 flex-1 truncate text-[14px] text-ink">{title}</span>
        <span className="tnum shrink-0 text-[12.5px] text-ink-3">{status === "running" ? (startedAt ? <Since at={startedAt} /> : "Running") : duration != null ? (duration < 6e4 ? `${(duration / 1000).toFixed(1)}s` : dur(duration)) : null}</span>
        <span className={cx("shrink-0 text-ink-3 transition-transform duration-200 ease-snap", !open && "-rotate-90")}><Icon i="chev" s={12} /></span>
      </button>
      <div id={id} hidden={!open} className="mt-1.5 flex flex-col gap-1.5">
        {open && (
          <>
            <pre data-scroll="" className="well max-h-[240px] overflow-auto whitespace-pre-wrap break-all rounded-inner px-3 py-2.5 font-mono text-[12.5px] leading-[1.6] text-ink"><span className="select-none text-ink-3">$ </span>{call}</pre>
            {error ? <div className="well rounded-inner px-3 py-2.5 text-[13.5px] text-danger">{error}</div>
              : result !== undefined && <pre data-scroll="" className="well max-h-[200px] overflow-auto rounded-inner px-3 py-2.5 font-mono text-[12.5px] leading-[1.6] text-ink-2">{json(result)}</pre>}
          </>
        )}
      </div>
    </div>
  );
}
/** Streamed text with a caret while it arrives. */
export function PlainStream({ text, done, className }: StreamRendererProps) {
  return <div className={className}><Prose text={text} />{!done && <span aria-hidden="true" className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[3px] bg-accent motion-safe:animate-pulse" />}</div>;
}
/** A plain review: every hunk in a well, with accept and reject beside it. */
export function PlainDiff({ hunks, value = {}, onValueChange, className }: DiffRendererProps) {
  const set = (id: string, v: HunkVerdict) => onValueChange?.({ ...value, [id]: value[id] === v ? undefined : v });
  return (
    <div className={cx("flex flex-col gap-2", className)}>
      {hunks.map((h) => {
        const v = value[h.id];
        return (
          <div key={h.id} className={cx("well overflow-hidden rounded-inner transition-opacity duration-200", v === "rejected" && "opacity-50")}>
            <div className="flex min-h-9 items-center gap-2 px-3 text-[13px]">
              <span className="min-w-0 flex-1 truncate"><span className="font-medium text-ink">{h.file}</span> <span className="text-ink-3">{h.header}</span></span>
              {(["accepted", "rejected"] as const).map((k) => (
                <button key={k} type="button" aria-pressed={v === k} onClick={() => set(h.id, k)}
                  className={cx("pressable h-7 rounded-chip px-2 text-[12.5px] font-medium outline-none transition-colors focus-visible:bg-hover",
                    v === k ? (k === "accepted" ? "bg-[color-mix(in_srgb,var(--captain-success)_16%,transparent)] text-success" : "bg-[color-mix(in_srgb,var(--captain-danger)_14%,transparent)] text-danger") : "text-ink-2 hover:bg-hover")}>
                  {k === "accepted" ? "Accept" : "Reject"}
                </button>
              ))}
            </div>
            <div data-scroll="" className="overflow-x-auto pb-2 font-mono text-[12.5px] leading-[1.7]">
              {h.lines.map((l, i) => (
                <div key={i} className={cx("flex pr-3", l.type === "add" && "bg-[color-mix(in_srgb,var(--captain-success)_11%,transparent)]", l.type === "del" && "bg-[color-mix(in_srgb,var(--captain-danger)_10%,transparent)]")}>
                  <span aria-hidden="true" className="tnum w-9 shrink-0 select-none pr-1 text-right text-ink-3">{l.n ?? ""}</span>
                  <span className={cx("w-5 shrink-0 select-none text-center", l.type === "add" ? "text-success" : l.type === "del" ? "text-danger" : "")}>
                    {l.type === "ctx" ? "" : <><span aria-hidden="true">{l.type === "del" ? "\u2212" : "+"}</span><span className="sr-only">{l.type === "del" ? "removed" : "added"}</span></>}
                  </span>
                  <code className="whitespace-pre text-ink">{l.text}</code>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- text and thinking ---------- */
function TextBody({ block: b }: BlockProps<TextBlock>) {
  // a reply that streamed here keeps the streaming view once it ends, so the last words never re-render in a different shape
  const streamed = useRef(!!b.streaming);
  if (b.streaming) streamed.current = true;
  const Stream = useContext(TranscriptContext).renderers?.stream ?? PlainStream;
  return (
    <div className="text-[15px] leading-[1.6] text-ink [text-wrap:pretty]">
      {streamed.current ? <Stream text={b.text} done={!b.streaming} /> : <Prose text={b.text} />}
    </div>
  );
}
function ThinkingBody({ block: b, state: st }: BlockProps<ThinkingBlock>) {
  return <Thinking active={st !== "done"} startedAt={b.since} seconds={b.ms ? Math.round(b.ms / 1000) : undefined} openWhileActive>{b.text}</Thinking>;
}

/* ---------- a tool call, as its JSON unfolding ---------- */
function ToolBody({ block: b, state: st }: BlockProps<ToolBlock>) {
  const running = st !== "done" && st !== "waiting";
  const Tool = useContext(TranscriptContext).renderers?.tool ?? PlainTool;
  return (
    <Tool name={b.name} title={b.title || b.name} status={b.error ? "error" : running ? "running" : "success"} args={b.args} result={b.result}
      error={b.error} startedAt={b.since} duration={b.ms ?? undefined} className={Tool === PlainTool ? "-mx-1.5" : "-mx-3"} />
  );
}

/* ---------- files: an indented tree in a well ---------- */
export function Tree({ files, sel, onSel, by }: { files: Array<Pick<DiffFile, "path" | "add" | "del" | "by">>; sel?: number; onSel?: (i: number) => void; by?: boolean }) {
  const rows = useMemo(() => tree(files), [files]);
  return (
    <ul className="flex flex-col py-1 text-[13px]" aria-label="Files">
      {rows.map((r, j) => {
        const pad = { paddingInlineStart: 10 + r.depth * 16 };
        if (r.dir) return <li key={"d" + j} className="flex h-7 items-center gap-2 pr-3 text-ink-3" style={pad}><Icon i="dir" s={12} /><span className="truncate">{r.name}</span></li>;
        const inner = (
          <>
            {by && r.by ? <Mark type={r.by.type} s={12} /> : <span className="text-ink-3"><Icon i="file" s={12} /></span>}
            <span className="min-w-0 flex-1 truncate text-left">{r.name}</span>
            <PM add={r.add} del={r.del} />
          </>
        );
        return (
          <li key={r.path}>
            {onSel
              ? <button type="button" style={pad} aria-current={sel === r.i ? "true" : undefined} onClick={() => onSel(r.i!)}
                  className={cx("flex h-7 w-full items-center gap-2 rounded-chip pr-3 outline-none transition-colors hover:bg-hover focus-visible:bg-hover", sel === r.i ? "font-medium text-ink" : "text-ink-2")}>{inner}</button>
              : <span className="flex h-7 items-center gap-2 pr-3 text-ink-2" style={pad}>{inner}</span>}
          </li>
        );
      })}
    </ul>
  );
}
function FilesBody({ block: b, state: st }: BlockProps<FilesBlock>) {
  return <div className="well rounded-inner px-1"><Tree files={b.files || []} by={st === "delegating"} /></div>;
}

/* ---------- diff: read in a well; when it waits on you, every hunk is a card you scrub and fling ---------- */
function HunkLines({ hk, lang, note }: { hk: DiffHunk; lang: string; note?: DiffNote | null }) {
  let o = hk.at ? hk.at[0] : 1, n = hk.at ? hk.at[1] : 1;
  return (
    <>
      {hk.skip ? <div className="flex h-7 items-center gap-2 px-3 font-sans text-[12px] text-ink-3"><Icon i="drag" s={12} />{plural(hk.skip, "unchanged line")}</div> : null}
      {hk.lines.map(([s, t], i) => {
        const on = s === "+" ? "" : o++, nn = s === "-" ? "" : n++;
        return (
          <Fragment key={i}>
            <div className={cx("flex pr-3", s === "+" && "bg-[color-mix(in_srgb,var(--captain-success)_11%,transparent)]", s === "-" && "bg-[color-mix(in_srgb,var(--captain-danger)_10%,transparent)]")}>
              <span aria-hidden="true" className="tnum w-9 shrink-0 select-none pr-1 text-right text-ink-3">{on}</span>
              <span aria-hidden="true" className="tnum w-9 shrink-0 select-none pr-1 text-right text-ink-3">{nn}</span>
              <span className={cx("w-5 shrink-0 select-none text-center", s === "+" ? "text-success" : s === "-" ? "text-danger" : "")}>
                {s === " " ? "" : <><span aria-hidden="true">{s === "-" ? "−" : "+"}</span><span className="sr-only">{s === "-" ? "removed" : "added"}</span></>}
              </span>
              <code className="whitespace-pre"><Code text={t} lang={lang} /></code>
            </div>
            {note && note.line === i && (
              <div role="note" className="raised mx-3 my-2 flex items-start gap-2 rounded-inner px-3 py-2 font-sans text-[13px] leading-[1.45]">
                <Mark type={note.by.type} s={14} /><b className="shrink-0 font-medium">{note.by.id}</b><span className="text-ink-2">{note.text}</span>
              </div>
            )}
          </Fragment>
        );
      })}
    </>
  );
}
const toHunks = (files: DiffFile[]): ReviewHunk[] =>
  files.flatMap((f) => f.hunks.map((hk, i) => {
    let o = hk.at ? hk.at[0] : 1, n = hk.at ? hk.at[1] : 1;
    return {
      id: `${f.path}#${i}`, file: f.path, header: hk.at ? `line ${hk.at[1]}` : "",
      lines: hk.lines.map(([s, t]) => (s === "+" ? { type: "add" as const, text: t, n: n++ } : s === "-" ? { type: "del" as const, text: t, n: o++ } : { type: "ctx" as const, text: t, n: (o++, n++) })),
    };
  }));
function DiffBody({ block: b, state: st, act }: BlockProps<DiffBlock>) {
  const files = b.files || [];
  const [sel, setSel] = useState(0);
  const [all, setAll] = useState(false);
  const hunks = useMemo(() => toHunks(files), [files]);
  const [verdicts, setVerdicts] = useState<Record<string, HunkVerdict | undefined>>({});
  const Review = useContext(TranscriptContext).renderers?.diff ?? PlainDiff;
  const f = files[Math.min(sel, files.length - 1)];
  if (!f) return null;
  if (st === "waiting") {
    const rejected = Object.values(verdicts).filter((v) => v === "rejected").length;
    return (
      <>
        <Review hunks={hunks} value={verdicts} onValueChange={setVerdicts} hint />
        <Acts>
          <Btn kind="ink" k="↵" onClick={() => act("accept", verdicts)}>{rejected ? `Accept the rest` : "Accept changes"}</Btn>
          <Btn onClick={() => act("changes", verdicts)}>Ask for changes</Btn>
        </Acts>
      </>
    );
  }
  const lang = langOf(f.path);
  const total = f.hunks.reduce((n, x) => n + x.lines.length, 0);
  let left = all ? 1e9 : 22;
  const shown = f.hunks.map((x) => { const take = Math.max(0, Math.min(x.lines.length, left)); left -= take; return take < x.lines.length ? { ...x, lines: x.lines.slice(0, take) } : x; }).filter((x) => x.lines.length);
  return (
    <div className={cx("grid gap-2", files.length > 1 && "@min-[560px]:grid-cols-[200px_minmax(0,1fr)]")}>
      {files.length > 1 && <div className="well max-h-[320px] overflow-y-auto rounded-inner px-1 @max-[559px]:max-h-[132px]"><Tree files={files} sel={sel} onSel={setSel} by={st === "delegating"} /></div>}
      <div className="well min-w-0 overflow-hidden rounded-inner">
        <div className="flex h-9 items-center gap-2 px-3 text-[13px]"><span className="min-w-0 flex-1 truncate font-medium text-ink">{f.path}</span><PM add={f.add} del={f.del} /></div>
        <div dir="ltr" tabIndex={0} data-scroll="" aria-label={`Changes to ${f.path}`} className="max-h-[360px] overflow-auto pb-2 font-mono text-[12.5px] leading-[1.7] text-ink outline-none focus-visible:bg-hover">
          {shown.map((x, i) => <HunkLines key={i} hk={x} lang={lang} note={st === "reviewing" && i === 0 ? b.note : null} />)}
        </div>
        {total > 22 && (
          <button type="button" onClick={() => setAll(!all)} aria-expanded={all}
            className="flex h-8 w-full items-center px-3 text-left text-[12.5px] font-medium text-ink-2 outline-none transition-colors hover:bg-hover hover:text-ink focus-visible:bg-hover">
            {all ? "Show less" : `Show all ${total} lines`}
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------- terminal: the command, its last lines, and how it ended ---------- */
function TerminalBody({ block: b, state: st, act }: BlockProps<TerminalBlock>) {
  const [open, setOpen] = useState(false);
  const lines = b.lines || [];
  const run = st !== "done" && st !== "waiting" && b.exit == null;
  const show = open ? lines : lines.slice(-6);
  return (
    <>
      <div dir="ltr" className="well overflow-hidden rounded-inner font-mono text-[12.5px] leading-[1.65]">
        <div className="flex gap-2 px-3.5 pt-3 text-ink"><span aria-hidden="true" className="select-none text-ink-3">$</span><code className="min-w-0 break-all"><Code text={b.cmd || ""} lang="sh" /></code></div>
        {lines.length > 6 && (
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
            className="mt-1 h-6 px-3.5 font-sans text-[12px] font-medium text-ink-3 outline-none transition-colors hover:text-ink focus-visible:text-ink">
            {open ? "Fewer lines" : `${lines.length - 6} earlier lines`}
          </button>
        )}
        {st !== "waiting" && lines.length > 0 && (
          <pre data-scroll="" className="max-h-[260px] overflow-auto px-3.5 pt-1 text-ink-2">
            {show.map((l, i) => <span key={i} className={cx("block min-h-[1lh]", /error|fail|✗/i.test(l) ? "text-danger" : /✓|pass|ok\b|ready/i.test(l) ? "text-success" : undefined)}>{l || " "}</span>)}
          </pre>
        )}
        <div className="tnum flex h-9 items-center gap-3 px-3.5 font-sans text-[12.5px] text-ink-3">
          {run ? <><span className="text-ink-2">Running</span>{b.since && <Since at={b.since} />}</>
            : st === "waiting" ? <span>Not run yet</span>
            : <><span className={b.exit ? "text-danger" : "text-success"}>{b.exit ? `Exit ${b.exit}` : "Exit 0"}</span>{b.ms != null && <span>{dur(b.ms)}</span>}</>}
        </div>
      </div>
      {st === "waiting" && <Acts><Btn kind="ink" k="↵" onClick={() => act("run")}>Run it</Btn><Btn onClick={() => act("always")}>Always allow</Btn><Btn onClick={() => act("deny")}>Skip</Btn></Acts>}
    </>
  );
}

/* ---------- preview: the running app in a window, with a before and after you drag between ---------- */
function Shot({ v, alt }: { v: ReactNode; alt: string }) { return typeof v === "string" ? <img src={v} alt={alt} draggable={false} className="size-full object-cover object-top" /> : <>{v}</>; }
const shotRole = (v: ReactNode, alt: string) => (typeof v === "string" ? {} : { role: "img", "aria-label": alt });
function PreviewBody({ block: b, state: st, act }: BlockProps<PreviewBlock>) {
  const [x, setX] = useState(b.split != null ? b.split : 0.5);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (b.split != null) setX(b.split); }, [b.split]);
  const two = b.before != null && b.after != null;
  const go = (e: RPointerEvent<HTMLDivElement>) => {
    const r = box.current!.getBoundingClientRect();
    const set = (ev: { clientX: number }) => setX(Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)));
    set(e);
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* jsdom */ }
    const up = () => { removeEventListener("pointermove", set); removeEventListener("pointerup", up); };
    addEventListener("pointermove", set); addEventListener("pointerup", up);
  };
  const key = (e: RKeyboardEvent) => {
    const step = e.shiftKey ? 0.2 : 0.05;
    const v = e.key === "ArrowLeft" || e.key === "ArrowDown" ? x - step : e.key === "ArrowRight" || e.key === "ArrowUp" ? x + step : e.key === "Home" ? 0 : e.key === "End" ? 1 : null;
    if (v == null) return;
    e.preventDefault(); e.stopPropagation();
    setX(Math.min(1, Math.max(0, v)));
  };
  const pct = Math.round(x * 100);
  const first = two ? b.before : (b.after ?? b.before);
  return (
    <>
      <div className="raised overflow-hidden rounded-shell">
        <div className="flex h-8 items-center justify-center bg-band px-3">
          <span className="truncate text-[12px] text-ink-3">{b.url || "localhost:3000"}</span>
        </div>
        <div ref={box} dir="ltr" className="relative select-none overflow-hidden [container-type:inline-size]" style={{ aspectRatio: b.ratio || "16 / 10" }}>
          <div className="absolute inset-0" {...shotRole(first, two ? "Before" : "Preview")}><Shot v={first} alt={two ? "Before" : "Preview"} /></div>
          {two && <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${x * 100}%)` }} {...shotRole(b.after, "After")}><Shot v={b.after} alt="After" /></div>}
          {two && (
            <div role="slider" tabIndex={0} onPointerDown={go} onKeyDown={key} aria-label="Before and after" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}
              aria-valuetext={pct <= 0 ? "All after" : pct >= 100 ? "All before" : `${pct}% before, ${100 - pct}% after`}
              className="group/split absolute inset-y-0 z-10 -ml-[22px] flex w-11 cursor-ew-resize touch-none justify-center outline-none" style={{ left: x * 100 + "%" }}>
              <span className="h-full w-[2px] bg-white shadow-[0_0_0_1px_rgba(17,18,20,.12)]" />
              <span className="absolute top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-white text-[#111214] shadow-[0_1px_2px_rgba(17,18,20,.25),0_6px_16px_-4px_rgba(17,18,20,.35)] transition-transform duration-150 ease-snap group-active/split:scale-95 group-focus-visible/split:bg-[#E8EDFF]">
                <Icon i="drag" s={14} />
              </span>
            </div>
          )}
          {two && <span aria-hidden="true" className="glass absolute bottom-2.5 left-2.5 rounded-chip px-2 py-0.5 text-[12px] font-medium text-ink transition-opacity" style={{ opacity: x > 0.16 ? 1 : 0 }}>Before</span>}
          {two && <span aria-hidden="true" className="glass absolute bottom-2.5 right-2.5 rounded-chip px-2 py-0.5 text-[12px] font-medium text-ink transition-opacity" style={{ opacity: x < 0.84 ? 1 : 0 }}>After</span>}
        </div>
      </div>
      {st === "waiting" && <Acts><Btn kind="ink" k="↵" onClick={() => act("ship")}>Keep the new one</Btn><Btn onClick={() => act("revert")}>Go back</Btn></Acts>}
    </>
  );
}

/* ---------- tests: the count, and one cell per test ---------- */
function TestsBody({ block: b, state: st, act }: BlockProps<TestsBlock>) {
  const cases = b.cases || "";
  const cnt = (c: string) => (cases.match(new RegExp(c, "g")) || []).length;
  const p = b.passed ?? cnt("p"), f = b.failed ?? cnt("f"), s = b.skipped ?? cnt("s");
  const run = st !== "done" && st !== "waiting";
  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <b className="display tnum text-[28px] font-semibold leading-none text-ink">{p.toLocaleString("en")}</b>
          <span className="text-[14px] text-ink-2">{run ? "passing so far" : "passed"}</span>
          <span className="tnum ml-auto text-[13px] text-ink-3">{[f ? `${f} failed` : "", s ? `${s} skipped` : "", b.ms != null ? dur(b.ms) : ""].filter(Boolean).join(" · ")}</span>
        </div>
        <div aria-hidden="true" className="flex flex-wrap gap-[3px]">
          {Array.from(cases, (c, i) => (
            <i key={i} className={cx("block h-3 w-[6px] rounded-[1.5px] transition-colors duration-200",
              c === "p" ? "bg-success" : c === "f" ? "bg-danger" : c === "s" ? "bg-[color-mix(in_srgb,var(--captain-ink)_22%,transparent)]" : "well")} />
          ))}
        </div>
        {(b.failures || []).map((x, i) => (
          <div key={i} className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-[13.5px]"><span className="text-danger"><Icon i="x" s={12} /></span><span className="font-medium text-ink">{x.name}</span>{x.at && <span className="text-ink-3">{x.at}</span>}</div>
            {x.message && <code className="well block rounded-inner px-3 py-2 font-mono text-[12.5px] text-ink-2">{x.message}</code>}
          </div>
        ))}
      </div>
      {st === "waiting" && f > 0 && <Acts><Btn kind="ink" k="↵" onClick={() => act("fix")}>Fix the {f === 1 ? "failing test" : f + " failing tests"}</Btn><Btn onClick={() => act("ignore")}>Ship anyway</Btn></Acts>}
    </>
  );
}

/* ---------- timeline: who did what, when ---------- */
function TimelineBody({ block: b, state: st }: BlockProps<TimelineBlock>) {
  const T = b.ms || 1, lanes = b.lanes || [];
  const ticks: number[] = [], step = T > 6e5 ? 3e5 : T > 18e4 ? 6e4 : T > 6e4 ? 3e4 : 1e4;
  for (let t = 0; t <= T; t += step) ticks.push(t);
  return (
    <div className="flex flex-col gap-1.5 text-[12.5px]">
      {lanes.map((l, i) => (
        <div key={l.agent.id} className="grid grid-cols-[112px_minmax(0,1fr)] items-center gap-3">
          <span className="flex min-w-0 items-center gap-1.5 text-ink-2"><Mark type={l.agent.type} s={14} /><span className="truncate">{l.agent.id}</span></span>
          <span className="sr-only">{l.spans.map((s) => `${s.label || "working"} ${clock(s.t0)} to ${clock(s.t1)}`).join(", ")}</span>
          <span aria-hidden="true" className="well relative h-3.5 rounded-chip">
            {l.spans.map((s, j) => (
              <i key={j} title={s.label} className="absolute inset-y-[2px] block rounded-[3px]"
                style={vars({ left: (s.t0 / T) * 100 + "%", width: Math.max(0.8, ((s.t1 - s.t0) / T) * 100) + "%",
                  background: s.state === "failed" ? "var(--captain-danger)" : s.state === "waiting" ? "var(--captain-accent)" : s.state === "idle" ? "transparent" : hue(l.agent.type),
                  opacity: s.state === "waiting" ? 0.55 : 1, "--d": (i * 3 + j) * 60 + "ms" })} />
            ))}
            {b.now != null && st !== "done" && <b className="absolute -inset-y-1 w-[2px] rounded-full bg-accent" style={{ left: (b.now / T) * 100 + "%" }} />}
          </span>
        </div>
      ))}
      <div aria-hidden="true" className="grid grid-cols-[112px_minmax(0,1fr)] gap-3">
        <span />
        <span className="tnum relative h-4 text-[11.5px] text-ink-3">{ticks.map((t) => <em key={t} className="absolute not-italic [translate:-50%_0] first:[translate:0_0]" style={{ left: (t / T) * 100 + "%" }}>{clock(t)}</em>)}</span>
      </div>
    </div>
  );
}

/* ---------- conflict: two agents, side by side; the one you pick stays lit ---------- */
function ConflictBody({ block: b, state: st, act }: BlockProps<ConflictBlock>) {
  const done = st === "done" || b.picked != null;
  const side = (x: ConflictBlock["a"], k: "a" | "b") => (
    <div className={cx("raised flex min-w-0 flex-col gap-2 rounded-inner p-3 transition-opacity duration-200", b.picked != null && b.picked !== k && "opacity-45")}>
      <div className="flex items-center gap-2 text-[13px]">
        <Mark type={x.agent.type} s={14} /><b className="font-medium text-ink">{x.agent.id}</b><span className="truncate text-ink-2">{x.title}</span>
        {b.picked === k && <span className="ml-auto text-success"><Icon i="check" s={12} /><span className="sr-only">(picked)</span></span>}
      </div>
      {x.code && <pre dir="ltr" tabIndex={0} data-scroll="" className="well overflow-x-auto rounded-chip px-2.5 py-2 font-mono text-[12px] leading-[1.6] text-ink outline-none"><Code text={x.code} lang={x.lang || "ts"} /></pre>}
    </div>
  );
  const opts = b.options || [`Use ${b.a.agent.id}'s`, `Use ${b.b.agent.id}'s`];
  return (
    <>
      <p className="mb-2.5 text-[15px] text-ink">{b.question}</p>
      <div className="grid gap-2 @min-[520px]:grid-cols-2">{side(b.a, "a")}{side(b.b, "b")}</div>
      {!done && <Acts>{opts.map((o, i) => <Btn key={o} kind={i ? undefined : "ink"} k={String(i + 1)} onClick={() => act("pick", i === 0 ? "a" : i === 1 ? "b" : o)}>{o}</Btn>)}</Acts>}
    </>
  );
}

/* ---------- choice: options in a tray; the one you pick lifts out of it ---------- */
function ChoiceBody({ block: b, state: st, act }: BlockProps<ChoiceBlock>) {
  const [p, setP] = useState(b.picked ?? null);
  useEffect(() => setP(b.picked ?? null), [b.picked]);
  const open = st === "waiting" && p == null, qid = useId();
  return (
    <div role="radiogroup" aria-labelledby={b.question ? qid : undefined} aria-label={b.question ? undefined : "Pick one"}>
      {b.question && <p id={qid} className="mb-2.5 text-[15px] text-ink">{b.question}</p>}
      <div className="well flex flex-col gap-0.5 rounded-shell p-1">
        {(b.options || []).map((o, i) => {
          const on = p === o.id;
          return (
            <button key={o.id} type="button" role="radio" aria-checked={on} disabled={!open && !on} data-opt=""
              onClick={() => { if (!open) return; setP(o.id); act("pick", o.id); }}
              className={cx("pressable flex min-h-11 items-center gap-3 rounded-inner px-3 py-2 text-left outline-none transition-[background-color,box-shadow,opacity] duration-200",
                on ? "raised" : open ? "hover:bg-hover focus-visible:bg-hover" : "opacity-45")}>
              <kbd aria-hidden="true" className="tnum w-3 font-sans text-[12.5px] text-ink-3">{i + 1}</kbd>
              <span className="flex min-w-0 flex-1 flex-col">
                <b className="text-[14px] font-medium text-ink">{o.label}</b>
                {o.detail && <span className="text-[13px] text-ink-2">{o.detail}</span>}
              </span>
              {o.cost && <span className="tnum text-[13px] text-ink-3">{o.cost}</span>}
              {on && <span className="text-success"><Icon i="check" s={12} /></span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- cost: what it cost, filling its cap ---------- */
function CostBody({ block: b, state: st, act }: BlockProps<CostBlock>) {
  const items = b.items || [], sum = items.reduce((n, x) => n + x.cost, 0) || b.spent || 1;
  const cap = b.cap, spent = b.spent != null ? b.spent : sum, near = !!cap && spent / cap >= 0.8;
  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <b className="display tnum text-[28px] font-semibold leading-none text-ink">{money(spent)}</b>
          {cap ? <span className="tnum text-[14px] text-ink-2">of {money(cap)}</span> : null}
          <span className="tnum ml-auto text-[13px] text-ink-3">{[b.tokens ? `${(b.tokens / 1e6).toFixed(1)}M tokens` : "", b.agents ? plural(b.agents, "agent") : ""].filter(Boolean).join(" · ")}</span>
        </div>
        <div aria-hidden="true" className="well h-3 overflow-hidden rounded-chip p-[2px]">
          <div className="flex h-full gap-[2px]" style={{ width: cap ? Math.min(100, (spent / cap) * 100) + "%" : "100%" }}>
            {items.map((x) => <i key={x.type} className="block h-full rounded-[2px]" style={{ flex: x.cost, background: hue(x.type) }} />)}
          </div>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px]">
          {items.map((x) => <li key={x.type} className="flex items-center gap-1.5 text-ink-2"><Mark type={x.type} s={12} />{typeOf(x.type)[0]}<span className="tnum text-ink">{money(x.cost)}</span></li>)}
        </ul>
      </div>
      {st === "waiting" && near && cap && <Acts><Btn kind="ink" onClick={() => act("raise", cap * 2)}>Raise the cap to {money(cap * 2)}</Btn><Btn onClick={() => act("stop")}>Stop at the cap</Btn></Acts>}
    </>
  );
}

/* ---------- diagram: nodes on a 0 to 100 grid; hot edges flow while the Captain works ---------- */
function DiagramBody({ block: b, state: st, act }: BlockProps<DiagramBlock>) {
  const nodes = b.nodes || [], edges = b.edges || [], W = 720, H = b.h || 220, NW = 62, mid = useId().replace(/:/g, "");
  const at: Record<string, [number, number]> = Object.fromEntries(nodes.map((n) => [n.id, [(n.x / 100) * W, (n.y / 100) * H]]));
  const name = (id: string) => nodes.find((n) => n.id === id)?.label || id;
  const label = `Diagram: ${edges.map((e) => `${name(e.from)} to ${name(e.to)}${e.label ? ` (${e.label})` : ""}`).join("; ")}`;
  return (
    <>
      <div dir="ltr" className="well overflow-x-auto rounded-shell px-2 py-3">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="block w-full min-w-[520px]">
          <defs><marker id={mid} viewBox="0 0 8 8" refX={7} refY={4} markerWidth={7} markerHeight={7} orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" fill="var(--captain-ink-3)" /></marker></defs>
          {edges.map((e, i) => {
            const [x1, y1] = at[e.from] || [0, 0], [x2, y2] = at[e.to] || [0, 0], v = Math.abs(y2 - y1) > Math.abs(x2 - x1);
            let d: string, lx: number, ly: number, anchor: "middle" | "start" | "end" = "middle";
            if (v) { const sy = y2 > y1 ? 1 : -1, a1 = y1 + sy * 18, a2 = y2 - sy * 20; d = `M${x1} ${a1}C${x1} ${(a1 + a2) / 2} ${x2} ${(a1 + a2) / 2} ${x2} ${a2}`; lx = (x1 + x2) / 2 + 10; ly = (y1 + y2) / 2 + 4; anchor = "start"; }
            else { const sx = x2 > x1 ? 1 : -1, a1 = x1 + sx * NW, a2 = x2 - sx * (NW + 2), flat = Math.abs(y1 - y2) < 4; d = flat ? `M${a1} ${y1}L${a2} ${y2}` : `M${a1} ${y1}C${(a1 + a2) / 2} ${y1} ${(a1 + a2) / 2} ${y2} ${a2} ${y2}`; lx = (a1 + a2) / 2 + (flat ? 0 : sx * 8); ly = flat ? y1 - 8 : (y1 + y2) / 2 + 4; anchor = flat ? "middle" : sx > 0 ? "start" : "end"; }
            return (
              <g key={i}>
                <path d={d} fill="none" stroke={e.hot ? "var(--captain-accent)" : "var(--captain-ink-3)"} strokeWidth={e.hot ? 1.75 : 1.25} markerEnd={`url(#${mid})`}
                  strokeDasharray={e.hot && st !== "done" ? "5 5" : undefined} className={e.hot && st !== "done" ? "motion-safe:animate-[ct-flow_900ms_linear_infinite]" : undefined} />
                {e.label && <text x={lx} y={ly} textAnchor={anchor} fontSize={12} fill="var(--captain-ink-2)">{e.label}</text>}
              </g>
            );
          })}
          {nodes.map((n) => {
            const [x, y] = at[n.id]!;
            const fill = n.kind === "you" ? "var(--captain-primary)" : n.kind === "new" ? "var(--captain-accent-tint)" : "var(--captain-surface)";
            const ink = n.kind === "you" ? "var(--captain-primary-ink)" : n.kind === "new" ? "var(--captain-accent-ink)" : "var(--captain-ink)";
            return (
              <g key={n.id} transform={`translate(${x - NW} ${y - 18})`}>
                <rect y={1.5} width={NW * 2} height={36} rx={6} fill="rgba(17,18,20,.10)" />
                <rect width={NW * 2} height={36} rx={6} fill={fill} />
                <text x={NW} y={22.5} textAnchor="middle" fontSize={13} fontWeight={500} fill={ink}>{n.label}</text>
              </g>
            );
          })}
        </svg>
        <style>{"@keyframes ct-flow{to{stroke-dashoffset:-10}}"}</style>
      </div>
      {st === "waiting" && <Acts><Btn kind="ink" k="↵" onClick={() => act("approve")}>This is right</Btn><Btn onClick={() => act("changes")}>Change it</Btn></Acts>}
    </>
  );
}

/** The built-in block bodies, by type, except plan and swarm, which live in transcript-plan. */
export const BASE_BODIES: Record<string, React.ComponentType<BlockProps<any>>> = { // eslint-disable-line @typescript-eslint/no-explicit-any
  text: TextBody, thinking: ThinkingBody, diff: DiffBody, files: FilesBody, terminal: TerminalBody, preview: PreviewBody,
  tests: TestsBody, timeline: TimelineBody, conflict: ConflictBody, choice: ChoiceBody, cost: CostBody, diagram: DiagramBody, tool: ToolBody,
};
export type { Block };
