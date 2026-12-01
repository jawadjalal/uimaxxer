"use client";
// uimaxxer · Composer, MIT. Idea: one Captain switch, inside the input box, turns one agent into a swarm of N. Delight: flip it and the agents deal out of the switch's thumb into a tray above it, the count and the cost climbing as each one lands.
import { animate, AnimatePresence, motion, useMotionValue, usePresence, useReducedMotion, useTransform } from "motion/react";
import {
  createContext, forwardRef, useCallback, useContext, useEffect, useId, useRef, useState,
  type ButtonHTMLAttributes, type HTMLAttributes, type KeyboardEvent as RKeyboardEvent, type MutableRefObject, type ReactNode, type TextareaHTMLAttributes,
} from "react";
import { EASE, cx, useIsoLayoutEffect } from "@/registry/captain/ui/captain";
import { Icon } from "@/registry/captain/ui/icons";
import { Switch as CaptainSwitch } from "@/registry/captain/ui/switch";
import { DEFAULT_CAPTAIN, planSwarm, useComposer, type ComposerApi } from "./composer-core";
import type { Autonomy, CaptainSettings, ComposerOptions, Mention, MentionItem, Usage } from "./composer-types";
import { BRANDS, findBrand, type Brand } from "./composer-brands";
import { MARKS, TYPE_COLOR, TYPE_MARK, type MarkName } from "./composer-marks";

export * from "./composer-core";
export type * from "./composer-types";
export { fromChat, toFileParts, type ChatLike, type FilePart, type FromChatOptions } from "./composer-ai-sdk";
export { BRANDS, findBrand, type Brand } from "./composer-brands";

/** Your handler runs first; the composer's runs unless yours called preventDefault. */
function chain<E extends { defaultPrevented: boolean }>(yours: ((e: E) => void) | undefined, ours: ((e: E) => void) | undefined) {
  return (e: E) => {
    yours?.(e);
    if (!e.defaultPrevented) ours?.(e);
  };
}
/** Both always run: for bookkeeping (the drag depth) that must not be skipped when your handler calls preventDefault. */
function both<E>(yours: ((e: E) => void) | undefined, ours: (e: E) => void) {
  return (e: E) => {
    yours?.(e);
    ours(e);
  };
}

/* ---------- context ---------- */
const Ctx = createContext<ComposerApi | null>(null);
const NO_BRANDS: readonly Brand[] = [];
const BrandsCtx = createContext<readonly Brand[]>(NO_BRANDS);
type SwarmShared = { origin: MutableRefObject<HTMLDivElement | null>; opts: MutableRefObject<CaptainProps> };
const SwarmCtx = createContext<SwarmShared | null>(null);

/** The composer's state and actions, inside `Composer.Root`. */
export function useComposerContext(): ComposerApi {
  const c = useContext(Ctx);
  if (!c) throw new Error("Composer parts must be inside <Composer.Root>.");
  return c;
}

/* ---------- marks ---------- */
/** A 16x16 pixel mark for an agent type. `working` makes the lit pixels shimmer, offset by `phase` seconds.
 *  The lit pixels are their own layer and shimmer by a CSS opacity animation, so a row of working marks runs on the
 *  compositor and starting them costs no script. */
const MARK_CSS = `.cu-mark{display:inline-grid;flex-shrink:0}.cu-mark>svg{grid-area:1/1}.cu-mark-lit{opacity:.55;transition:opacity .2s}.cu-mark[data-working] .cu-mark-lit{animation:cu-mark-shimmer 1.1s ease-in-out infinite;will-change:opacity}@keyframes cu-mark-shimmer{0%,100%{opacity:.3}50%{opacity:1}}@media (prefers-reduced-motion:reduce){.cu-mark[data-working] .cu-mark-lit{animation:none}}`;
export function Mark({ type, name, size = 14, working, label, phase = 0 }: { type?: string; name?: MarkName; size?: number; working?: boolean; label?: string; phase?: number }) {
  const m = MARKS[name ?? TYPE_MARK[type ?? ""] ?? "cube"];
  const color = type ? TYPE_COLOR[type] ?? `var(--captain-type-${type}, var(--captain-ink-2))` : undefined;
  return (
    <span className="cu-mark" data-working={working ? "" : undefined} style={{ color }}
      role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <style href="uimaxxer-composer-mark" precedence="medium">{MARK_CSS}</style>
      <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" fill="currentColor" aria-hidden="true">
        <path d={m.solid} />
      </svg>
      <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" fill="currentColor" aria-hidden="true"
        className="cu-mark-lit" style={phase ? { animationDelay: `${phase}s` } : undefined}>
        <path d={m.lit} />
      </svg>
    </span>
  );
}

/** The real brand mark for a model or connector name, or nothing. */
export function BrandMark({ name, size = 14 }: { name?: string; size?: number }) {
  const b = findBrand(name, useContext(BrandsCtx));
  if (!b) return null;
  return (
    <svg className={cx("shrink-0", b.dark && "[.dark_&]:invert [[data-theme=dark]_&]:invert")} viewBox={b.viewBox || "0 0 24 24"} width={size} height={size}
      aria-hidden="true" dangerouslySetInnerHTML={{ __html: b.svg }} />
  );
}

/** Close a popover on outside press and Escape; hand focus back to its button. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const close = useCallback((refocus = true) => {
    setOpen(false);
    if (refocus) btn.current?.focus();
  }, []);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !btn.current?.contains(t)) close(false);
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [open, close]);
  return { open, setOpen, close, btn, panel };
}
const isRtl = (el: Element | null) => !!el && getComputedStyle(el).direction === "rtl";

// A popover grows from its trigger: from scale .96 and a few pixels, never from nothing.
const POP = {
  initial: { opacity: 0, y: 6, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 4, scale: 0.98, transition: { duration: 0.12, ease: EASE } },
  transition: { duration: 0.18, ease: EASE },
} as const;
// glass, but dense enough that the composer's own text never reads through it
const FLOAT = { background: "color-mix(in srgb, var(--captain-surface) 94%, transparent)" } as const;
const quiet = "key-press inline-flex items-center rounded-inner text-ink-2 transition-colors duration-150 hover:bg-hover hover:text-ink focus-visible:bg-hover focus-visible:text-ink outline-none disabled:opacity-40";

/* ---------- Root ---------- */
export interface RootProps extends ComposerOptions, Omit<HTMLAttributes<HTMLDivElement>, "onSubmit" | "defaultValue"> {
  children?: ReactNode;
  /** Give the composer an accessible name (default "Message composer"). */
  label?: string;
  /** Drop the root's own surface (the lifted shell), for when you place the parts on a surface of your own. */
  unstyled?: boolean;
  /** The brand marks the model picker can show, matched by `ModelOption.brand` or the label. Import only the ones
   *  you use (`import { claude, openai } from './composer-brands'`); `CaptainComposer` defaults to all 20. */
  brands?: readonly Brand[];
}

/* ---------- posting ---------- */
// A send posts the message into the send key: the text lifts off the field as a sheet, folds down into a strip,
// slides to the key and drops into it, and the key takes the weight. Attachments go in just ahead of it.
// One read of the layout at the press, then only transform and opacity, on the compositor.
function post(root: HTMLElement, text: string, field: HTMLTextAreaElement | null, held: number) {
  const key = root.querySelector<HTMLElement>("[data-mode]");
  if (!key) return;
  const k = key.getBoundingClientRect();
  const sheets: { el: HTMLElement; r: DOMRect; delay: number }[] = [];
  const list = root.querySelector<HTMLElement>('[aria-label="Attachments"]');
  if (list) {
    const r = list.getBoundingClientRect();
    const el = list.cloneNode(true) as HTMLElement;
    el.removeAttribute("aria-label");
    el.querySelectorAll("button").forEach((b) => b.remove());
    sheets.push({ el, r, delay: 0 });
  }
  if (text && field) {
    const r = field.getBoundingClientRect(), cs = getComputedStyle(field);
    const el = document.createElement("div");
    el.textContent = text;
    for (const p of ["font-family", "font-size", "font-weight", "line-height", "letter-spacing", "padding-top", "padding-right", "padding-bottom", "padding-left"]) el.style.setProperty(p, cs.getPropertyValue(p));
    Object.assign(el.style, { whiteSpace: "pre-wrap", overflowWrap: "break-word", maxHeight: "240px", overflow: "hidden" });
    sheets.push({ el, r, delay: list ? 50 : 0 });
  }
  const host = root.ownerDocument.body;
  const flights: Promise<unknown>[] = [];
  for (const { el, r, delay } of sheets) {
    const sheet = document.createElement("div");
    sheet.setAttribute("aria-hidden", "true");
    Object.assign(sheet.style, { position: "fixed", left: r.left + "px", top: r.top + "px", width: r.width + "px", zIndex: "60", pointerEvents: "none", color: "var(--captain-ink)", transformOrigin: "50% 50%" });
    const paper = document.createElement("div"), edge = document.createElement("div");
    Object.assign(paper.style, { position: "absolute", inset: "0", background: "var(--captain-surface)", borderRadius: "4px", opacity: "0" });
    Object.assign(edge.style, { position: "absolute", inset: "0", background: "currentColor", borderRadius: "2px", opacity: "0" });
    el.style.position = "relative";
    sheet.append(paper, el, edge);
    host.appendChild(sheet);
    const h = Math.max(1, sheet.offsetHeight), w = Math.max(1, r.width);
    const s = 3 / h, dx = k.left + k.width / 2 - (r.left + w / 2), dy = k.top - 7 - (r.top + h / 2);
    const o = { duration: 470, delay, fill: "both" as const };
    const anim = sheet.animate([
      { transform: "none", easing: "cubic-bezier(.3,0,.2,1)" },
      { offset: 0.18, transform: "translateY(-5px)", easing: "cubic-bezier(.6,0,.4,1)" },
      { offset: 0.46, transform: `translateY(-5px) scale(1, ${s})`, easing: "cubic-bezier(.5,0,.2,1)" },
      { offset: 0.8, transform: `translate(${dx}px, ${dy}px) scale(${(k.width - 8) / w}, ${s})`, easing: "cubic-bezier(.6,0,1,1)" },
      { transform: `translate(${dx}px, ${dy + 10}px) scale(${(k.width - 16) / w}, ${s})` },
    ], o);
    sheet.animate([{ opacity: 1 }, { offset: 0.86, opacity: 1 }, { opacity: 0 }], o);
    paper.animate([{ opacity: 1 }, { opacity: 1 }], o);
    el.animate([{ opacity: 1 }, { offset: 0.22, opacity: 1 }, { offset: 0.42, opacity: 0 }, { opacity: 0 }], o);
    edge.animate([{ opacity: 0 }, { offset: 0.3, opacity: 0 }, { offset: 0.46, opacity: 1 }, { opacity: 1 }], o);
    flights.push(anim.finished.then(() => sheet.remove(), () => sheet.remove()));
  }
  // the field keeps its height until the sheet has gone, so nothing under the sheet moves while it flies
  if (field && held) {
    field.style.minHeight = held + "px";
    void Promise.all(flights).then(() => { field.style.minHeight = ""; });
  }
  // the key goes down as the message drops in
  key.animate([{ transform: "translateY(0)" }, { transform: "translateY(2px)", offset: 0.35 }, { transform: "translateY(0)" }],
    { duration: 220, delay: 390 + (sheets.at(-1)?.delay ?? 0), easing: "cubic-bezier(.3,0,.2,1)", composite: "add" });
}

/** Holds the state and provides it to every part. Renders a labelled group with a live region for announcements. */
export const Root = forwardRef<HTMLDivElement, RootProps>(function Root(props, ref) {
  const {
    value, defaultValue, onValueChange, status, onSubmit, onStop, disabled, disabledReason, queue, triggers, models, model, defaultModel,
    onModelChange, captain, defaultCaptain, onCaptainChange, accept, maxFileSize, maxAttachments, upload, agentLabel, defaultAttachments,
    children, className, label = "Message composer", unstyled, brands = NO_BRANDS, onDragEnter, onDragLeave, onDragOver, onDrop, ...rest
  } = props;
  const api = useComposer({
    value, defaultValue, onValueChange, status, onSubmit, onStop, disabled, disabledReason, queue, triggers, models, model, defaultModel,
    onModelChange, captain, defaultCaptain, onCaptainChange, accept, maxFileSize, maxAttachments, upload, agentLabel, defaultAttachments,
  });
  const drop = api.getDropProps();
  const origin = useRef<HTMLDivElement | null>(null);
  const opts = useRef<CaptainProps>({});
  const [swarm] = useState<SwarmShared>(() => ({ origin, opts }));
  const self = useRef<HTMLDivElement | null>(null);
  const draft = useRef("");
  const reduceMotion = useReducedMotion();
  useIsoLayoutEffect(() => {
    if (!api.sent || reduceMotion || !self.current) return;
    const f = api.inputRef.current;
    post(self.current, draft.current.trim(), f, Number(f?.dataset.held) || 0);
  }, [api.sent]); // eslint-disable-line react-hooks/exhaustive-deps
  useIsoLayoutEffect(() => {
    if (api.value) draft.current = api.value;
  }, [api.value]);
  const setRoot = (n: HTMLDivElement | null) => {
    self.current = n;
    if (typeof ref === "function") ref(n);
    else if (ref) ref.current = n;
  };
  return (
    <Ctx.Provider value={api}>
      <BrandsCtx.Provider value={brands}>
        <SwarmCtx.Provider value={swarm}>
          <div ref={setRoot} role="group" aria-label={label}
            className={cx(!unstyled && "well relative flex flex-col rounded-shell text-ink", disabled && "opacity-60", className)}
            data-status={api.status} data-disabled={disabled || undefined} {...rest} data-dragging={drop["data-dragging"]}
            onDragEnter={both(onDragEnter, drop.onDragEnter)} onDragLeave={both(onDragLeave, drop.onDragLeave)}
            onDragOver={chain(onDragOver, drop.onDragOver)} onDrop={both(onDrop, drop.onDrop)}>
            {children}
            {drop["data-dragging"] && (
              <div className="pointer-events-none absolute inset-1 z-40 grid place-items-center rounded-inner bg-accent-tint text-[14px] font-medium text-accent-ink" aria-hidden="true">
                Drop to attach
              </div>
            )}
            <div id={api.ids.live} className="sr-only" role="status" aria-live="polite" aria-atomic="true">{api.announcement}</div>
          </div>
        </SwarmCtx.Provider>
      </BrandsCtx.Provider>
    </Ctx.Provider>
  );
});

/* ---------- Input ---------- */
export interface InputProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "defaultValue" | "onChange"> {
  /** Grows with the text up to this many pixels, then scrolls. Default 240. */
  maxHeight?: number;
}

// what a className or style on Input usually changes; the mirror copies them so the marks sit on the typed text
const MIRROR = ["top", "right", "bottom", "left"].map((s) => "padding-" + s).concat("font-family font-size font-weight line-height letter-spacing text-align direction overflow-y".split(" "));

/** The text field. A textarea, so IME, spellcheck, autofill and screen readers behave natively. Mentions read as ink-blue tokens. */
export const Input = forwardRef<HTMLTextAreaElement, InputProps>(function Input({ className, maxHeight = 240, placeholder, onKeyDown, onPaste, onBlur, onSelect, onScroll, ...rest }, ref) {
  const c = useComposerContext();
  const p = c.getInputProps();
  const el = c.inputRef;
  useIsoLayoutEffect(() => {
    const t = el.current;
    if (!t) return;
    // the height before this change, so a send can hold the field open while the message is posted
    t.dataset.held = String(t.offsetHeight);
    t.style.height = "auto";
    t.style.height = Math.min(maxHeight, t.scrollHeight) + "px";
    t.style.overflowY = t.scrollHeight > maxHeight ? "auto" : "hidden";
  }, [c.value, maxHeight]);
  const setRefs = (node: HTMLTextAreaElement | null) => {
    el.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };
  // while it works, anything typed joins the running task; otherwise the field says who will answer
  const model = c.models.find((m) => m.id === c.model);
  const ask = c.captain?.enabled ? "Ask the Captain" : model ? `Ask ${model.label}` : "Ask";
  const hl = useRef<HTMLDivElement>(null);
  const spans = mentionRanges(c.value, c.mentions);
  const marked = spans.length > 0;
  const sync = () => {
    if (hl.current && el.current) hl.current.scrollTop = el.current.scrollTop;
  };
  useIsoLayoutEffect(() => {
    const h = hl.current, t = el.current;
    if (!h || !t) return;
    const cs = getComputedStyle(t);
    for (const k of MIRROR) h.style.setProperty(k, cs.getPropertyValue(k));
    sync();
  }, [c.value, marked]);
  return (
    <div className="relative">
      {marked && (
        <div ref={hl} className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre-wrap break-words text-ink" aria-hidden="true">
          {spans.map((r, i) =>
            r.m ? (
              <mark key={i} className="rounded-[3px] bg-accent-tint text-accent-ink [box-decoration-break:clone]">{c.value.slice(r.a, r.b)}</mark>
            ) : (
              <span key={i}>{c.value.slice(r.a, r.b)}</span>
            ),
          )}
          {"​"}
        </div>
      )}
      <textarea
        {...p}
        ref={setRefs}
        className={cx(
          "relative block min-h-[56px] w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-[15px] leading-[1.55] outline-none placeholder:text-ink-3 selection:bg-accent-tint",
          marked ? "text-transparent caret-ink" : "text-ink",
          className,
        )}
        placeholder={c.disabled && c.disabledReason ? c.disabledReason : c.busy ? "Add to the task" : placeholder ?? ask}
        aria-label={rest["aria-label"] ?? "Message"}
        {...rest}
        onKeyDown={chain(onKeyDown, p.onKeyDown)}
        onPaste={chain(onPaste, p.onPaste)}
        onBlur={chain(onBlur, p.onBlur)}
        onSelect={chain(onSelect, p.onSelect)}
        onScroll={both(onScroll, sync)}
      />
      <Menu />
    </div>
  );
});

/** Where each picked mention sits in the text: whole tokens only, so a half-deleted one stops being marked. */
function mentionRanges(value: string, mentions: readonly Mention[]) {
  const hits: { a: number; b: number }[] = [];
  for (const m of mentions) {
    const t = m.trigger + m.label;
    for (let i = value.indexOf(t); i >= 0; i = value.indexOf(t, i + 1)) {
      const before = value[i - 1] ?? " ", after = value[i + t.length] ?? " ";
      if (/\s/.test(before) && /[\s.,;:!?]/.test(after)) hits.push({ a: i, b: i + t.length });
    }
  }
  if (!hits.length) return [];
  // at the same start, the longer mention wins (@Claude Code over @Claude)
  hits.sort((x, y) => x.a - y.a || y.b - x.b);
  const out: { a: number; b: number; m: boolean }[] = [];
  let at = 0;
  for (const h of hits) {
    if (h.a < at) continue;
    if (h.a > at) out.push({ a: at, b: h.a, m: false });
    out.push({ ...h, m: true });
    at = h.b;
  }
  if (at < value.length) out.push({ a: at, b: value.length, m: false });
  return out;
}

/* ---------- the @ and / menu ---------- */
function ItemMark({ item }: { item: MentionItem }) {
  if (item.kind === "file") return <Icon name="file" size={16} className="text-ink-3" />;
  if (item.kind === "skill") return <span className="w-4 text-center text-[14px] font-medium text-ink-3" aria-hidden="true">/</span>;
  return <Mark type={item.type ?? "captain"} size={14} />;
}

/** The suggestion list for `@` and `/`. Rendered by `Composer.Input`; you rarely place it yourself. */
export function Menu() {
  const c = useComposerContext();
  const reduce = useReducedMotion();
  const m = c.menu;
  return (
    <AnimatePresence>
      {m && (
        <motion.div key="menu" {...c.getMenuProps()} {...(reduce ? {} : POP)}
          style={FLOAT} className="glass absolute bottom-full left-2 z-30 mb-2 w-[min(380px,calc(100%-16px))] origin-bottom-left rounded-shell p-1">
          {m.items.length === 0 && <div className="px-2.5 py-2 text-[13px] text-ink-3" role="presentation">{m.trigger.char === "/" ? "No skill matches" : "No match"}</div>}
          {m.items.map((it, i) => (
            <div key={it.id} {...c.getOptionProps(i)}
              className={cx("flex h-9 cursor-default items-center gap-2.5 rounded-inner px-2.5 text-[13.5px]", m.active === i && "bg-hover")}>
              <span className="grid w-4 place-items-center"><ItemMark item={it} /></span>
              <span className="shrink-0 font-medium text-ink">{m.trigger.char === "/" ? "/" : ""}{it.label}</span>
              {it.description && <span className="min-w-0 truncate text-ink-3">{it.description}</span>}
              {it.shortcut && <kbd className="ml-auto font-sans text-[12px] text-ink-3 tnum">{it.shortcut}</kbd>}
            </div>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- Toolbar and helpers ---------- */
export const Toolbar = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function Toolbar({ className, ...rest }, ref) {
  return <div ref={ref} role="toolbar" aria-label="Message options" aria-orientation="horizontal" className={cx("flex items-center gap-0.5 px-2 pt-1 pb-2", className)} {...rest} />;
});
export function Spacer() {
  return <span className="flex-1" aria-hidden="true" />;
}
export const Footer = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function Footer({ className, ...rest }, ref) {
  return <div ref={ref} className={cx("px-4 pb-2.5 text-[12px] text-ink-3", className)} {...rest} />;
});

/* ---------- Send ---------- */
/** Send; becomes Stop (a square) while a turn runs and the field is empty, and Queue when it isn't. */
export const Send = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(function Send({ className, onClick, ...rest }, ref) {
  const c = useComposerContext();
  const p = c.getSendProps();
  const reduce = useReducedMotion();
  const live = c.sendMode === "stop" || c.canSend;
  return (
    <button ref={ref} {...p} data-mode={c.sendMode} title={p["aria-label"]} {...rest}
      className={cx(
        "relative grid size-9 shrink-0 place-items-center rounded-inner outline-none transition-colors duration-150 before:absolute before:-inset-1 before:content-['']",
        live ? "key-ink focus-visible:bg-accent" : "bg-press text-ink-3",
        className,
      )}
      onClick={chain(onClick, () => { p.onClick(); c.focus(); })}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={c.sendMode === "stop" ? "stop" : "send"} className="grid place-items-center"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4, rotate: c.sendMode === "stop" ? -90 : 0, y: c.sendMode === "stop" ? 0 : 6 }}
          animate={{ opacity: 1, scale: 1, rotate: 0, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4, y: c.sendMode === "stop" ? 0 : -8 }}
          transition={{ duration: 0.18, ease: EASE }}>
          {c.sendMode === "stop" ? <span className="block size-[11px] rounded-[2.5px] bg-current" /> : <Icon name="arrowUp" size={18} />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
});

/* ---------- Attachments ---------- */
/** The + button: opens the file picker. */
export const AttachButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(function AttachButton({ className, onClick, ...rest }, ref) {
  const c = useComposerContext();
  const file = useRef<HTMLInputElement>(null);
  return (
    <>
      <button ref={ref} type="button" aria-label="Attach files" title="Attach files" disabled={c.disabled} {...rest}
        className={cx(quiet, "relative size-8 justify-center before:absolute before:-inset-1.5 before:content-['']", className)}
        onClick={chain(onClick, () => file.current?.click())}>
        <Icon name="plus" size={18} />
      </button>
      <input ref={file} type="file" multiple hidden tabIndex={-1} aria-hidden="true" accept={c.accept}
        onChange={(e) => {
          if (e.target.files) c.addFiles(e.target.files);
          e.target.value = "";
          c.focus();
        }} />
    </>
  );
});

const fmt = (b?: number) => (b == null ? "" : b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
/** The attached files, each with a remove button. Renders nothing when empty. */
export function Attachments({ className }: { className?: string }) {
  const c = useComposerContext();
  if (!c.attachments.length) return null;
  return (
    <ul className={cx("flex flex-wrap gap-2 px-3 pt-3", className)} aria-label="Attachments">
      {c.attachments.map((a) => (
        <li key={a.id} className="flex h-11 max-w-full items-center gap-2.5 rounded-inner pr-1 pl-1.5" data-status={a.status}>
          {a.url && a.type?.startsWith("image/") ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="size-8 rounded-shell object-cover" src={a.url} alt="" />
          ) : (
            <span className="well grid size-8 shrink-0 place-items-center rounded-shell text-ink-2"><Icon name="file" size={16} /></span>
          )}
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="max-w-[180px] truncate text-[13px] font-medium text-ink">{a.name}</span>
            <span className={cx("text-[11.5px] tnum", a.status === "error" ? "text-danger" : "text-ink-3")}>
              {a.status === "error" ? a.error : a.status === "uploading" ? "Uploading" : fmt(a.size)}
            </span>
          </span>
          <button type="button" aria-label={`Remove ${a.name}`} className={cx(quiet, "relative size-7 justify-center text-ink-3 before:absolute before:-inset-2 before:content-['']")}
            onClick={() => { c.removeAttachment(a.id); c.focus(); }}>
            <Icon name="x" size={14} />
          </button>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Model picker ---------- */

/** A button that opens a listbox of models, with real provider marks and, when given, what one task costs on each. */
export function ModelPicker({ className }: { className?: string }) {
  const c = useComposerContext();
  const models = c.models;
  const pop = usePopover();
  const [active, setActive] = useState(0);
  const id = useId();
  const reduce = useReducedMotion();
  const cur = models.find((m) => m.id === c.model) ?? models[0];
  useEffect(() => {
    if (pop.open) {
      setActive(Math.max(0, models.findIndex((m) => m.id === c.model)));
      pop.panel.current?.focus();
    }
  }, [pop.open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!models.length) return null;
  const choose = (i: number) => {
    const m = models[i];
    if (!m) return;
    c.setModel(m.id);
    c.say(`Model: ${m.label}`);
    pop.close();
  };
  const key = (e: RKeyboardEvent) => {
    const n = models.length;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((active + 1) % n); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((active - 1 + n) % n); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(n - 1); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(active); }
    else if (e.key === "Escape") { e.preventDefault(); pop.close(); }
    else if (e.key === "Tab") pop.close(false);
  };
  return (
    <div className={cx("relative", className)}>
      <button ref={pop.btn} type="button" aria-haspopup="listbox" aria-expanded={pop.open} aria-controls={pop.open ? `${id}-lb` : undefined}
        aria-label={`Model: ${cur?.label}`} onClick={() => pop.setOpen(!pop.open)}
        onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); pop.setOpen(true); } }}
        className={cx(quiet, "h-8 gap-1.5 pr-1.5 pl-2 text-[13px] font-medium", pop.open && "bg-hover text-ink")}>
        <BrandMark name={cur?.brand ?? cur?.label} />
        <span className="whitespace-nowrap">{cur?.label}</span>
        <Icon name="chevron" size={14} className="text-ink-3" />
      </button>
      <AnimatePresence>
        {pop.open && (
          <motion.div key="lb" ref={pop.panel} id={`${id}-lb`} role="listbox" aria-label="Model" tabIndex={-1} aria-activedescendant={`${id}-o${active}`} onKeyDown={key}
            {...(reduce ? {} : POP)} style={FLOAT} className="glass absolute bottom-full left-0 z-30 mb-2 w-[260px] origin-bottom-left rounded-shell p-1 outline-none">
            {models.map((m, i) => (
              <div key={m.id} id={`${id}-o${i}`} role="option" aria-selected={m.id === c.model}
                className={cx("flex h-10 cursor-default items-center gap-2.5 rounded-inner px-2.5 text-[13.5px]", i === active && "bg-hover")}
                onMouseMove={() => setActive(i)} onClick={() => choose(i)}>
                <span className="grid w-4 place-items-center"><BrandMark name={m.brand ?? m.label} /></span>
                <span className="font-medium text-ink">{m.label}</span>
                {m.description && <span className="truncate text-ink-3">{m.description}</span>}
                <span className="ml-auto flex items-center gap-2">
                  <span className="grid w-3.5 place-items-center text-ink">{m.id === c.model && <Icon name="check" size={14} />}</span>
                </span>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- segmented radio group (roving tabindex) ---------- */
function Radios<T extends string | number>({ label, options, value, onChange, describe }: {
  label: string; options: { v: T; label: string }[]; value: T; onChange: (v: T) => void; describe?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const idx = Math.max(0, options.findIndex((o) => o.v === value));
  const key = (e: RKeyboardEvent<HTMLButtonElement>) => {
    const rtl = isRtl(e.currentTarget), n = options.length;
    const nextKeys = ["ArrowDown", rtl ? "ArrowLeft" : "ArrowRight"], prevKeys = ["ArrowUp", rtl ? "ArrowRight" : "ArrowLeft"];
    let j = -1;
    if (nextKeys.includes(e.key)) j = (idx + 1) % n;
    else if (prevKeys.includes(e.key)) j = (idx - 1 + n) % n;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = n - 1;
    if (j < 0) return;
    const o = options[j];
    if (!o) return;
    e.preventDefault();
    onChange(o.v);
    refs.current[j]?.focus();
  };
  const gid = useId();
  return (
    <div className="grid grid-cols-[76px_1fr] items-center gap-x-3 gap-y-1">
      <span className="text-[12.5px] text-ink-2" id={`${gid}-l`}>{label}</span>
      <div className="well flex rounded-shell p-0.5" role="radiogroup" aria-labelledby={`${gid}-l`} aria-describedby={describe ? `${gid}-d` : undefined}>
        {options.map((o, i) => (
          <button key={String(o.v)} ref={(el) => { refs.current[i] = el; }} type="button" role="radio" aria-checked={o.v === value} tabIndex={i === idx ? 0 : -1}
            onClick={() => onChange(o.v)} onKeyDown={key}
            className={cx(
              "h-7 flex-1 rounded-shell px-2 text-[12.5px] whitespace-nowrap outline-none transition-colors duration-150 tnum",
              o.v === value ? "key-cap font-medium text-ink" : "text-ink-2 hover:text-ink focus-visible:bg-hover",
            )}>
            {o.label}
          </button>
        ))}
      </div>
      {describe && <span className="sr-only" id={`${gid}-d`}>{describe}</span>}
    </div>
  );
}

/* ---------- Captain ---------- */
const AUTONOMY: { v: Autonomy; label: string; d: string }[] = [
  { v: "ask", label: "Ask me", d: "Asks before every write" },
  { v: "risk", label: "On risk", d: "Asks only before deletes, deploys and spend" },
  { v: "full", label: "Full send", d: "Never asks; stops at the budget" },
];
const TYPES = ["review", "tests", "build", "research", "security", "docs", "design", "ship"];
const cap1 = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const nlab = (n: number) => (n >= 1000 ? `${n / 1000}k` : String(n));

export interface CaptainProps {
  className?: string;
  /** Swarm sizes offered in the settings. */
  sizes?: number[];
  budgets?: number[];
  /** Agent types offered as switches. */
  types?: string[];
}

/** The Captain switch: off, the message goes to one agent; on, a Captain leads a swarm. Lives in the toolbar. */
export function Captain({ className, ...opts }: CaptainProps) {
  const c = useComposerContext();
  const sw = useContext(SwarmCtx);
  const s = c.captain ?? DEFAULT_CAPTAIN;
  if (sw) sw.opts.current = opts;
  // in a custom layout with no captain passed, the settings shown are the ones that get sent
  useEffect(() => { if (!c.captain) c.setCaptain(DEFAULT_CAPTAIN); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (on: boolean) => {
    c.setCaptain({ ...s, enabled: on });
    c.say(on ? `Captain on, a swarm of ${s.size}` : "One agent");
  };
  return (
    <div ref={sw?.origin} className={cx("flex h-8 items-center gap-2 rounded-inner pr-1.5 pl-2", className)}>
      <span className={cx("flex cursor-default items-center gap-1.5 text-[13px] font-medium transition-colors duration-150 select-none", s.enabled ? "text-ink" : "text-ink-2")}
        onClick={() => set(!s.enabled)} aria-hidden="true">
        <Mark type="captain" size={14} />
        Captain
      </span>
      <CaptainSwitch size="sm" aria-label="Captain" checked={s.enabled} onCheckedChange={set} disabled={c.disabled} />
    </div>
  );
}

/* ---------- the swarm tray ---------- */
// the agents sit as a dealt hand: each tile overlaps the last, with a small gap where the type changes
const TILE = 22, STEP = 15, SLACK = 40;
const piecesOf = (root: HTMLElement | null) => Array.from(root?.querySelectorAll<HTMLElement>("[data-piece]") ?? []);

export interface SwarmProps extends CaptainProps {}

/** The swarm the Captain will run: the lead, every agent by type, the model they run on and the cost against the budget.
 *  Opens above the toolbar when the Captain switch is on; its count opens the settings. */
export function Swarm(props: SwarmProps) {
  const c = useComposerContext();
  const on = !!c.captain?.enabled;
  // a tray that is open on the first frame is just there; one opened later is dealt
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; }, []);
  return <AnimatePresence initial={false}>{on && <SwarmTray key="swarm" deal={mounted.current} {...props} />}</AnimatePresence>;
}

function SwarmTray({ deal, className, ...own }: SwarmProps & { deal: boolean }) {
  const c = useComposerContext();
  const sw = useContext(SwarmCtx);
  const s = c.captain ?? DEFAULT_CAPTAIN;
  const opts = { ...sw?.opts.current, ...Object.fromEntries(Object.entries(own).filter(([, v]) => v !== undefined)) } as CaptainProps;
  const plan = planSwarm(s, c.models, c.model);
  const reduce = useReducedMotion();
  const [isPresent, safeToRemove] = usePresence();
  const outer = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<number | null>(null);
  const n = plan.agents.length;
  const count = useMotionValue(n);
  const countText = useTransform(count, (v) => nlab(Math.round(v)));
  const pop = usePopover();
  const id = useId();

  // how many tiles fit; past that, the last slot says how many more
  useIsoLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const calc = (w: number) => Math.max(4, Math.floor((w - TILE - SLACK) / STEP) + 1);
    setFit(calc(el.clientWidth));
    const ro = new ResizeObserver(([e]) => e && setFit(calc(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const types = s.types.length ? s.types : ["build"];
  const tiles: string[] = fit == null ? [] : n <= fit ? plan.agents.map((a) => a.type)
    : Array.from({ length: fit - 1 }, (_, i) => types[i % types.length] ?? "build").sort((a, b) => types.indexOf(a) - types.indexOf(b));
  const more = n - tiles.length;

  // where the switch's thumb rests when on: every piece comes out of it, and goes back into it
  // (the switch is read once per deal, then each piece: every read lands on one clean layout)
  const thumbOf = () => sw?.origin.current?.querySelector('[role="switch"]')?.getBoundingClientRect();
  const fromThumb = (el: HTMLElement, sw0 = thumbOf()) => {
    const r = el.getBoundingClientRect();
    if (!sw0) return { x: 0, y: 24 };
    return { x: sw0.right - sw0.height / 2 - (r.left + r.width / 2), y: sw0.top + sw0.height / 2 - (r.top + r.height / 2) };
  };

  const key = `${s.size}:${types.join()}`;
  const lastKey = useRef<string | null>(null);
  useIsoLayoutEffect(() => {
    if (fit == null) return;
    const first = lastKey.current === null;
    const changed = lastKey.current !== key;
    lastKey.current = key;
    if (!changed || (first && !deal)) {
      count.set(n);
      return;
    }
    const els = piecesOf(outer.current);
    // measure every piece where it will rest before the tray is folded shut for the opening
    const sw0 = thumbOf();
    const from = els.map((el) => fromThumb(el, sw0));
    // the tray opens over 160ms while the pieces are dealt into it; the last one lands by 280ms
    if (first && outer.current) {
      const o = outer.current;
      const h = o.scrollHeight;
      o.style.clipPath = "inset(0 -40px -160px -40px)";
      o.style.height = "0px";
      animate(o, { height: [0, h] }, { duration: reduce ? 0 : 0.16, ease: EASE }).then(() => {
        o.style.height = "auto";
        o.style.clipPath = "none";
      });
    }
    const stagger = els.length > 1 ? Math.min(0.011, 0.1 / (els.length - 1)) : 0;
    const dur = 0.16;
    els.forEach((el, i) => {
      if (reduce) {
        animate(el, { opacity: [0, 1] }, { duration: 0.12 });
        return;
      }
      // each piece flies on the compositor: a dealt hand of twenty is twenty WAAPI animations, no script per frame
      const d = from[i] ?? { x: 0, y: 24 };
      const delay = (0.02 + i * stagger) * 1000;
      el.animate([{ transform: `translate(${d.x}px, ${d.y}px) scale(0.4)` }, { transform: "none" }],
        { duration: dur * 1000, delay, easing: `cubic-bezier(${EASE.join(",")})`, fill: "backwards" });
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 50, delay, fill: "backwards" });
    });
    // the count rolls up as the agents land
    const span = reduce ? 0 : 0.02 + stagger * Math.max(0, els.length - 1) + dur;
    animate(count, [1, n], { duration: span, ease: "linear" });
  }, [fit, key]); // eslint-disable-line react-hooks/exhaustive-deps

  // switching off sends every piece back into the thumb, then the tray closes
  useEffect(() => {
    if (isPresent) return;
    const o = outer.current;
    const els = piecesOf(o).reverse();
    if (!o || reduce) { safeToRemove?.(); return; }
    o.style.clipPath = "inset(0 -40px -160px -40px)";
    const stagger = els.length > 1 ? Math.min(0.006, 0.07 / (els.length - 1)) : 0;
    const sw0 = thumbOf();
    const to = els.map((el) => fromThumb(el, sw0));
    els.forEach((el, i) => {
      const d = to[i]!, o2 = { duration: 140, delay: i * stagger * 1000, fill: "forwards" as const };
      el.animate([{ transform: "none" }, { transform: `translate(${d.x}px, ${d.y}px) scale(0.4)` }], { ...o2, easing: "cubic-bezier(0.5,0,0.75,0)" });
      el.animate([{ opacity: 1 }, { opacity: 0 }], { ...o2, easing: "cubic-bezier(0.8,0,1,1)" });
    });
    animate(count, 1, { duration: 0.14 });
    animate(o, { height: 0 }, { duration: 0.16, delay: 0.06, ease: EASE }).then(() => safeToRemove?.());
  }, [isPresent]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (pop.open) (pop.panel.current?.querySelector('[tabindex="0"],button') as HTMLElement | null)?.focus();
  }, [pop.open]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (patch: Partial<CaptainSettings>) => c.setCaptain({ ...s, ...patch });
  const sizes = opts.sizes ?? [6, 12, 24, 200, 1000];
  const budgets = opts.budgets ?? [1, 2, 5];
  const allTypes = opts.types ?? TYPES;
  const lead = plan.lead;
  const crew = plan.crew;

  return (
    <div ref={outer} className={cx("flex flex-col justify-end", className)}>
      <div className="relative mx-2 mb-1 flex shrink-0 items-center gap-3 rounded-inner well py-2 pr-3 pl-2" role="group" aria-label="Swarm">
        <span data-piece className="lifted grid size-10 shrink-0 place-items-center rounded-shell">
          <Mark type="captain" size={18} working={c.busy} />
        </span>
        <div className="min-w-0 flex-1">
          <div ref={row} className="flex h-[22px] items-center" aria-hidden="true">
            {tiles.map((t, i) => (
              <span key={`${key}-${i}`} data-piece style={{ zIndex: i + 1, marginLeft: i === 0 ? 0 : t === tiles[i - 1] ? -(TILE - STEP) : 3 }}
                className="raised relative flex size-[22px] shrink-0 items-center rounded-shell pl-[3px]">
                <Mark type={t} size={12} working={c.busy} phase={(i % 6) * 0.12} />
              </span>
            ))}
            {more > 0 && (
              <span data-piece className="grid h-[22px] shrink-0 place-items-center pl-2 text-[12px] font-medium text-ink-2 tnum">+{nlab(more)}</span>
            )}
          </div>
          <p className="mt-1.5 text-[12.5px] leading-[18px] text-ink-2">
            {lead && <><span className="font-medium text-ink">{lead.label}</span> leads </>}
            <span className="relative inline-block">
              <button ref={pop.btn} type="button" aria-haspopup="dialog" aria-expanded={pop.open} aria-controls={pop.open ? `${id}-dlg` : undefined}
                onClick={() => pop.setOpen(!pop.open)}
                className={cx("key-press -mx-1 inline-flex items-center gap-0.5 rounded-shell px-1 font-medium text-ink outline-none transition-colors duration-150 hover:bg-hover focus-visible:bg-hover", pop.open && "bg-hover")}>
                <motion.span className="tnum">{countText}</motion.span> agents
                <Icon name="chevron" size={13} className="text-ink-3" />
              </button>
            </span>
            {crew && <> on <span className="font-medium text-ink">{crew.label}</span></>}
          </p>
        </div>
        <span className="sr-only">
          {`${lead ? `${lead.label} leads ` : ""}${n} agents${crew ? ` on ${crew.label}` : ""}`}
        </span>
        <AnimatePresence>
          {pop.open && (
            <motion.div key="dlg" ref={pop.panel} id={`${id}-dlg`} role="dialog" aria-label="Captain settings" {...(reduce ? {} : POP)}
              onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); pop.close(); } }}
              style={FLOAT} className="glass absolute bottom-full left-1/2 z-30 mb-2 flex w-[min(372px,calc(100vw-24px))] -translate-x-1/2 origin-bottom flex-col gap-2.5 rounded-shell p-3">
              <Radios label="Swarm" options={sizes.map((v) => ({ v, label: nlab(v) }))} value={s.size} onChange={(v) => set({ size: v })} />
              <Radios label="Autonomy" options={AUTONOMY.map((a) => ({ v: a.v, label: a.label }))} value={s.autonomy} onChange={(v) => set({ autonomy: v })}
                describe={AUTONOMY.find((a) => a.v === s.autonomy)?.d} />
              <Radios label="Budget" options={budgets.map((v) => ({ v, label: `$${v}` }))} value={s.budget} onChange={(v) => set({ budget: v })} />
              {c.models.length > 1 && (
                <Radios label="Agents on" options={c.models.map((m) => ({ v: m.id, label: m.label }))} value={crew?.id ?? ""} onChange={(v) => set({ crew: v })} />
              )}
              <div className="grid grid-cols-[76px_1fr] gap-x-3" role="group" aria-labelledby={`${id}-types`}>
                <span id={`${id}-types`} className="pt-1.5 text-[12.5px] text-ink-2">May use</span>
                <div className="grid grid-cols-4 gap-1">
                  {allTypes.map((t) => {
                    const on = s.types.includes(t);
                    return (
                      <button key={t} type="button" aria-pressed={on}
                        onClick={() => set({ types: on ? s.types.filter((x) => x !== t) : s.types.concat(t) })}
                        className={cx(
                          "key-press flex h-10 flex-col items-center justify-center gap-1 rounded-shell text-[11.5px] outline-none transition-colors duration-150",
                          on ? "key-cap text-ink" : "text-ink-3 hover:bg-hover focus-visible:bg-hover [&_svg]:opacity-40",
                        )}>
                        <Mark type={t} size={12} />
                        {cap1(t)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------- Meter ---------- */
/** Tokens and spend so far; turns amber at 80% of the Captain's budget. */
export function Meter({ usage, className }: { usage?: Usage; className?: string }) {
  const c = useComposerContext();
  if (!usage || (usage.tokens == null && usage.usd == null)) return null;
  const budget = c.captain?.enabled ? c.captain.budget : undefined, usd = usage.usd ?? 0;
  const state = budget ? (usd >= budget ? "over" : usd >= budget * 0.8 ? "warn" : undefined) : undefined;
  const tok = usage.tokens == null ? "" : usage.tokens >= 1000 ? `${(usage.tokens / 1000).toFixed(usage.tokens >= 1e5 ? 0 : 1)}k` : String(usage.tokens);
  return (
    <span className={cx("flex items-center gap-2 px-1.5 text-[12px] tnum", state === "over" ? "text-danger" : state === "warn" ? "text-warning" : "text-ink-3", className)}
      data-state={state} role="status" aria-label={`${usage.tokens ?? 0} tokens, $${usd.toFixed(2)}${budget ? ` of $${budget}` : ""}`}>
      {tok && <span>{tok}</span>}
      {usage.usd != null && <span>${usd.toFixed(2)}{budget ? <span className="text-ink-3">/${budget}</span> : null}</span>}
    </span>
  );
}

/* ---------- Status ---------- */
export interface StatusProps {
  className?: string;
  /** What the timer says. Default "Working". */
  label?: string;
  /** Shown while the turn waits for its first token (status `submitted`), such as a loader. */
  thinking?: ReactNode;
}

/** How long the turn has run, as plain type. While it waits for the first token, `thinking` shows instead. */
export function Status({ className, label, thinking }: StatusProps) {
  const c = useComposerContext();
  const [t0, setT0] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!c.busy) { setT0(null); return; }
    const s = Date.now();
    setT0(s);
    setNow(s);
    const h = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(h);
  }, [c.busy]);
  if (!c.busy || t0 == null) return null;
  if (thinking && c.status === "submitted") return <span className={cx("px-1.5 text-[12.5px] text-ink-2", className)} aria-hidden="true">{thinking}</span>;
  const sec = Math.floor((now - t0) / 1000);
  return (
    <span className={cx("px-1.5 text-[12.5px] text-ink-2", className)} aria-hidden="true">
      {label ?? "Working"} <span className="text-ink tnum">{Math.floor(sec / 60)}:{String(sec % 60).padStart(2, "0")}</span>
    </span>
  );
}

/* ---------- Queue ---------- */
/** Messages waiting for the turn to end. Each can be edited back into the field or removed. */
export function Queue({ className }: { className?: string }) {
  const c = useComposerContext();
  if (!c.queue.length) return null;
  return (
    <ol className={cx("well mx-2 mt-2 flex flex-col rounded-inner p-1", className)} aria-label={`Queued, ${c.queue.length} waiting`}>
      {c.queue.map((m, i) => (
        <li key={m.id} className="flex h-8 items-center gap-2 rounded-shell pr-0.5 pl-2 text-[13px]">
          <span className="w-3 text-[12px] text-ink-3 tnum" aria-hidden="true">{i + 1}</span>
          <span className="min-w-0 flex-1 truncate text-ink">{m.text || `${m.attachments.length} file${m.attachments.length === 1 ? "" : "s"}`}</span>
          <button type="button" className={cx(quiet, "size-7 justify-center text-ink-3")} aria-label={`Edit queued message ${i + 1}`} onClick={() => c.editQueued(m.id)}><Icon name="pen" size={14} /></button>
          <button type="button" className={cx(quiet, "size-7 justify-center text-ink-3")} aria-label={`Remove queued message ${i + 1}`} onClick={() => c.removeQueued(m.id)}><Icon name="x" size={14} /></button>
        </li>
      ))}
    </ol>
  );
}

/* ---------- the default layout ---------- */
export interface CaptainComposerProps extends RootProps {
  /** Default: "Ask the Captain" with the switch on, "Ask <model>" with it off; "Add to the task" while it works. */
  placeholder?: string;
  /** Kept for compatibility. Spend belongs in the thread, so the default layout does not show it; place `Composer.Meter` yourself to show it. */
  usage?: Usage;
  /** Shown in the footer band, such as the repo and branch. */
  footer?: ReactNode;
  /** Hide the Captain switch and its swarm. */
  noCaptain?: boolean;
  /** Kept for compatibility. Status belongs in the thread; place `Composer.Status` yourself to show it. */
  thinking?: ReactNode;
}

/** Every part in the default layout. Use the parts directly when you want a different one. */
export const CaptainComposer = forwardRef<HTMLDivElement, CaptainComposerProps>(function CaptainComposer(
  { placeholder, usage: _usage, footer, noCaptain, thinking: _thinking, brands = BRANDS, ...root }, ref,
) {
  // the Captain switch shows DEFAULT_CAPTAIN when nothing is passed, so the state starts there too
  const defaultCaptain = root.defaultCaptain ?? (noCaptain || root.captain ? undefined : DEFAULT_CAPTAIN);
  return (
    <Root ref={ref} {...root} brands={brands} defaultCaptain={defaultCaptain}>
      <Attachments />
      <Queue />
      <Input placeholder={placeholder} />
      {!noCaptain && <Swarm />}
      <Toolbar>
        <AttachButton />
        <ModelPicker />
        {!noCaptain && <Captain />}
        <Spacer />
        <Send />
      </Toolbar>
      {footer && <Footer>{footer}</Footer>}
    </Root>
  );
});

/** The parts, as one namespace: `<Composer.Root>`, `<Composer.Input>`... */
export const Composer = { Root, Input, Menu, Toolbar, Spacer, Footer, Send, AttachButton, Attachments, ModelPicker, Captain, Swarm, Meter, Status, Queue };
