"use client";
// uimaxxer · Composer, MIT. Idea: sending is one gesture with one detent rail. Click or drag the rail to choose how many agents go (1, 4, 12, 40); the thumb clicks between numbers on a spring. Send posts your message into the key, and the crew leaves with it.
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  createContext, forwardRef, useCallback, useContext, useEffect, useId, useRef, useState,
  type ButtonHTMLAttributes, type HTMLAttributes, type KeyboardEvent as RKeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode, type TextareaHTMLAttributes,
} from "react";
import { EASE, cx, useIsoLayoutEffect } from "@/registry/captain/ui/captain";
import { Icon } from "@/registry/captain/ui/icons";
import { DEFAULT_CAPTAIN, planSwarm, useComposer, type ComposerApi } from "./composer-core";
import type { CaptainSettings, ComposerOptions, Mention, MentionItem } from "./composer-types";
import { BRANDS, findBrand, type Brand } from "./composer-brands";
import { MARKS, TYPE_MARK, type MarkName } from "./composer-marks";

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

/** The composer's state and actions, inside {@link Root}. */
export function useComposerContext(): ComposerApi {
  const c = useContext(Ctx);
  if (!c) throw new Error("Composer parts must be inside <Composer.Root>.");
  return c;
}

/* ---------- marks ---------- */
/** A 16x16 pixel mark for an agent type. working makes the lit pixels shimmer, offset by phase seconds.
 *  The lit pixels are their own layer and shimmer by a CSS opacity animation, so a row of working marks runs on the
 *  compositor and starting them costs no script. */
const MARK_CSS = ".cu-dot{animation:cu-dot 1.1s ease-in-out infinite;will-change:opacity}@keyframes cu-dot{0%,100%{opacity:.25}50%{opacity:1}}@media (prefers-reduced-motion:reduce){.cu-dot{animation:none}}.cu-mark{display:inline-grid;flex-shrink:0}.cu-mark>svg{grid-area:1/1}.cu-mark-lit{opacity:.55;transition:opacity .2s}.cu-mark[data-working] .cu-mark-lit{animation:cu-mark-shimmer 1.1s ease-in-out infinite;will-change:opacity}@keyframes cu-mark-shimmer{0%,100%{opacity:.3}50%{opacity:1}}@media (prefers-reduced-motion:reduce){.cu-mark[data-working] .cu-mark-lit{animation:none}}";
export function Mark({ type, name, size = 14, working, label, phase = 0 }: { type?: string; name?: MarkName; size?: number; working?: boolean; label?: string; phase?: number }) {
  const m = MARKS[name ?? TYPE_MARK[type ?? ""] ?? "cube"];
  return (
    <span className="cu-mark" data-working={working ? "" : undefined} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <style href="uimaxxer-composer-mark" precedence="medium">{MARK_CSS}</style>
      <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" fill="currentColor" aria-hidden="true">
        <path d={m.solid} />
      </svg>
      <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" fill="currentColor" aria-hidden="true"
        className="cu-mark-lit" style={phase ? { animationDelay: phase + "s" } : undefined}>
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
    <svg className={cx("shrink-0 [filter:grayscale(1)] opacity-80", b.dark && "[.dark_&]:invert [[data-theme=dark]_&]:invert")} viewBox={b.viewBox || "0 0 24 24"} width={size} height={size}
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

// A popover grows from its trigger: from scale .97 and a few pixels, never from nothing.
const POP = {
  initial: { opacity: 0, y: 6, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 4, scale: 0.98, transition: { duration: 0.12, ease: EASE } },
  transition: { duration: 0.18, ease: EASE },
} as const;
const PANEL = "absolute bottom-full z-30 mb-2 border border-rim bg-surface shadow-[0_-6px_22px_-10px_var(--captain-rim-strong)]";
const ring = "outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent-ink";
const quiet = cx(ring, "inline-flex items-center rounded-inner text-ink-2 transition-[color,background-color,transform] duration-150 hover:bg-hover hover:text-ink active:scale-[.96] disabled:opacity-40 disabled:active:scale-100");

/* ---------- Root ---------- */
export interface RootProps extends ComposerOptions, Omit<HTMLAttributes<HTMLDivElement>, "onSubmit" | "defaultValue"> {
  children?: ReactNode;
  /** Give the composer an accessible name (default "Message composer"). */
  label?: string;
  /** Drop the root's own surface (the hairline card), for when you place the parts on a surface of your own. */
  unstyled?: boolean;
  /** What a failed turn says under the field. Default "Not sent. Your message is still here." */
  errorText?: string;
  /** The brand marks the model picker can show, matched by ModelOption.brand or the label. Import only the ones
   *  you use (import { claude, openai } from './composer-brands'); CaptainComposer defaults to all 20. */
  brands?: readonly Brand[];
}

/* ---------- posting ---------- */
// A send posts the message into the send key: the text lifts off the field as a sheet, folds down into a strip,
// slides to the key and drops into it, and the key takes the weight. Then the crew leaves: one pixel agent per
// step of the dial climbs out of the key and fades. One read of the layout at the press, then only transform and opacity.
function post(root: HTMLElement, text: string, field: HTMLTextAreaElement | null, held: number, crew: string[]) {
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
    Object.assign(paper.style, { position: "absolute", inset: "0", background: "var(--captain-surface)", border: "1px solid var(--captain-rim)", borderRadius: "var(--captain-radius-chip)", opacity: "0" });
    Object.assign(edge.style, { position: "absolute", inset: "0", background: "currentColor", borderRadius: "1px", opacity: "0" });
    el.style.position = "relative";
    sheet.append(paper, el, edge);
    host.appendChild(sheet);
    const h = Math.max(1, sheet.offsetHeight), w = Math.max(1, r.width);
    const s = 2 / h, dx = k.left + k.width / 2 - (r.left + w / 2), dy = k.top - 5 - (r.top + h / 2);
    const o = { duration: 470, delay, fill: "both" as const };
    const anim = sheet.animate([
      { transform: "none", easing: "cubic-bezier(.3,0,.2,1)" },
      { offset: 0.18, transform: "translateY(-5px)", easing: "cubic-bezier(.6,0,.4,1)" },
      { offset: 0.46, transform: "translateY(-5px) scale(1, " + s + ")", easing: "cubic-bezier(.5,0,.2,1)" },
      { offset: 0.8, transform: "translate(" + dx + "px, " + dy + "px) scale(" + (k.width - 8) / w + ", " + s + ")", easing: "cubic-bezier(.6,0,1,1)" },
      { transform: "translate(" + dx + "px, " + (dy + 10) + "px) scale(" + (k.width - 16) / w + ", " + s + ")" },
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
  const landed = 390 + (sheets.at(-1)?.delay ?? 0);
  // the key goes down as the message drops in
  key.animate([{ transform: "translateY(0)" }, { transform: "translateY(2px)", offset: 0.35 }, { transform: "translateY(0)" }],
    { duration: 220, delay: landed, easing: "cubic-bezier(.3,0,.2,1)", composite: "add" });
  // the crew leaves out of the key
  crew.forEach((type, i) => {
    const m = MARKS[TYPE_MARK[type] ?? "cube"];
    const a = document.createElement("div");
    a.setAttribute("aria-hidden", "true");
    a.innerHTML = '<svg viewBox="0 0 16 16" width="12" height="12" shape-rendering="crispEdges" fill="currentColor"><path d="' + m.solid + '"/></svg>';
    Object.assign(a.style, { position: "fixed", left: k.left + k.width / 2 - 6 + "px", top: k.top + k.height / 2 - 6 + "px", zIndex: "60", pointerEvents: "none", color: "var(--captain-accent)", opacity: "0" });
    host.appendChild(a);
    const spread = crew.length === 1 ? 0 : (i / (crew.length - 1) - 0.5) * 2;
    const f = a.animate([
      { opacity: 0, transform: "translate(0, 6px) scale(.5)" },
      { opacity: 1, offset: 0.2 },
      { opacity: 0, transform: "translate(" + spread * 46 + "px, " + (-34 - (i % 3) * 14) + "px) scale(1)" },
    ], { duration: 640, delay: landed + 80 + i * 36, easing: "cubic-bezier(.2,.8,.2,1)", fill: "both" });
    f.finished.then(() => a.remove(), () => a.remove());
  });
}

/** Holds the state and provides it to every part. Renders a labelled group with a live region for announcements. */
export const Root = forwardRef<HTMLDivElement, RootProps>(function Root(props, ref) {
  const {
    value, defaultValue, onValueChange, status, onSubmit, onStop, disabled, disabledReason, queue, triggers, models, model, defaultModel,
    onModelChange, captain, defaultCaptain, onCaptainChange, accept, maxFileSize, maxAttachments, upload, agentLabel, defaultAttachments,
    children, className, label = "Message composer", unstyled, errorText = "Not sent. Your message is still here.", brands = NO_BRANDS, onDragEnter, onDragLeave, onDragOver, onDrop, ...rest
  } = props;
  const api = useComposer({
    value, defaultValue, onValueChange, status, onSubmit, onStop, disabled, disabledReason, queue, triggers, models, model, defaultModel,
    onModelChange, captain, defaultCaptain, onCaptainChange, accept, maxFileSize, maxAttachments, upload, agentLabel, defaultAttachments,
  });
  const drop = api.getDropProps();
  const self = useRef<HTMLDivElement | null>(null);
  const draft = useRef("");
  const crew = useRef<string[]>([]);
  const reduceMotion = useReducedMotion();
  useIsoLayoutEffect(() => {
    const cap = api.captain;
    const types = cap?.types.length ? cap.types : DEFAULT_CAPTAIN.types;
    crew.current = cap?.enabled ? Array.from({ length: Math.min(7, Math.ceil(Math.log2(cap.size) * 1.4)) }, (_, i) => types[i % types.length] ?? "build") : [];
  }, [api.captain]);
  useIsoLayoutEffect(() => {
    if (!api.sent || reduceMotion || !self.current) return;
    const f = api.inputRef.current;
    post(self.current, draft.current.trim(), f, Number(f?.dataset.held) || 0, crew.current);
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
        <div ref={setRoot} role="group" aria-label={label}
          className={cx(
            !unstyled && "@container relative flex flex-col rounded-shell border border-rim-strong bg-surface text-ink transition-colors duration-150 focus-within:border-ink-3 data-[status=error]:border-danger",
            disabled && "opacity-60", className,
          )}
          data-status={api.status} data-disabled={disabled || undefined} {...rest} data-dragging={drop["data-dragging"]}
          onDragEnter={both(onDragEnter, drop.onDragEnter)} onDragLeave={both(onDragLeave, drop.onDragLeave)}
          onDragOver={chain(onDragOver, drop.onDragOver)} onDrop={both(onDrop, drop.onDrop)}>
          {children}
          {api.status === "error" && <p role="alert" className="px-4 pb-2 text-[12.5px] text-danger">{errorText}</p>}
          {drop["data-dragging"] && (
            <div className="pointer-events-none absolute inset-1 z-40 grid place-items-center rounded-inner border border-dashed border-accent bg-accent-tint text-[14px] font-medium text-accent-ink" aria-hidden="true">
              Drop to attach
            </div>
          )}
          <div id={api.ids.live} className="sr-only" role="status" aria-live="polite" aria-atomic="true">{api.announcement}</div>
        </div>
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

/** The text field. A textarea, so IME, spellcheck, autofill and screen readers behave natively. Mentions read as accent-tinted tokens. */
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
    t.dataset.over = String(t.scrollHeight > maxHeight);
  }, [c.value, maxHeight]);
  const setRefs = (node: HTMLTextAreaElement | null) => {
    el.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };
  // while it works, anything typed joins the running task; otherwise the field says who will answer
  const model = c.models.find((m) => m.id === c.model);
  const ask = c.captain?.enabled ? "Brief the crew" : model ? "Ask " + model.label : "Ask";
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
              <mark key={i} className="bg-transparent font-medium text-accent-ink">{c.value.slice(r.a, r.b)}</mark>
            ) : (
              <span key={i}>{c.value.slice(r.a, r.b)}</span>
            ),
          )}
          {"\u200b"}
        </div>
      )}
      <textarea
        {...p}
        ref={setRefs}
        className={cx(
          "relative block min-h-[60px] w-full resize-none bg-transparent px-4 pt-4 pb-2 text-[15px] leading-6 outline-none placeholder:text-ink-3 selection:bg-accent-tint data-[over=true]:[mask-image:linear-gradient(to_bottom,black_calc(100%-28px),transparent)]",
          marked ? "text-transparent caret-ink" : "text-ink",
          className,
        )}
        style={{ outline: "none" }}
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
  if (item.kind === "file") return <Icon name="file" size={16} className="text-ink-2" />;
  if (item.kind === "skill") return <span className="w-4 text-center text-[14px] font-medium text-ink-3" aria-hidden="true">/</span>;
  return <span className="text-ink-2"><Mark type={item.type ?? "captain"} size={14} /></span>;
}

/** The suggestion list for @ and /. Rendered by Composer.Input; you rarely place it yourself. */
export function Menu() {
  const c = useComposerContext();
  const reduce = useReducedMotion();
  const m = c.menu;
  return (
    <AnimatePresence>
      {m && (
        <motion.div key="menu" {...c.getMenuProps()} {...(reduce ? {} : POP)}
          className={cx(PANEL, "left-0 w-[min(420px,100%)] origin-bottom-left rounded-shell p-1")}>
          {m.items.length === 0 && <div className="px-2.5 py-2 text-[13px] text-ink-3" role="presentation">{m.trigger.char === "/" ? "No skill matches" : "No match"}</div>}
          {m.items.map((it, i) => (
            <div key={it.id} {...c.getOptionProps(i)}
              className={cx("flex h-9 cursor-default items-center gap-2.5 rounded-inner px-2.5 text-[13.5px]", m.active === i && "bg-hover")}>
              <span className="grid w-4 place-items-center"><ItemMark item={it} /></span>
              <span className="shrink-0 font-medium text-ink">{m.trigger.char === "/" ? "/" : ""}{it.label}</span>
              {it.description && <span className="min-w-0 truncate text-ink-2">{it.description}</span>}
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
  return <div ref={ref} role="toolbar" aria-label="Message options" aria-orientation="horizontal" className={cx("flex items-center gap-1 px-2 pt-1 pb-2 @sm:px-2.5 @sm:pb-2.5", className)} {...rest} />;
});
export function Spacer() {
  return <span className="min-w-2 flex-1" aria-hidden="true" />;
}
export const Footer = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function Footer({ className, ...rest }, ref) {
  return <div ref={ref} className={cx("border-t border-rim-soft px-4 py-2 text-[12px] text-ink-3", className)} {...rest} />;
});

/* ---------- Send ---------- */
/** Send; becomes Stop (a square) while a turn runs and the field is empty, and Queue when it isn't.  */
export const Send = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(function Send({ className, onClick, ...rest }, ref) {
  const c = useComposerContext();
  const p = c.getSendProps();
  const reduce = useReducedMotion();
  const live = c.sendMode === "stop" || c.canSend;
  return (
    <button ref={ref} {...p} data-mode={c.sendMode} title={p["aria-label"]} {...rest}
      className={cx(
        ring, "relative grid size-8 shrink-0 place-items-center rounded-full transition-[background-color,color,transform] duration-150 active:scale-[.94] before:absolute before:-inset-1 before:content-['']",
        live ? "bg-primary text-primary-ink" : "bg-sink text-ink-3",
        className,
      )}
      onClick={chain(onClick, () => { p.onClick(); c.focus(); })}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={c.sendMode === "stop" ? "stop" : "send"} className="grid place-items-center"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4, rotate: c.sendMode === "stop" ? -90 : 0, y: c.sendMode === "stop" ? 0 : 6 }}
          animate={{ opacity: 1, scale: 1, rotate: 0, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4, y: c.sendMode === "stop" ? 0 : -8 }}
          transition={{ duration: 0.18, ease: EASE }}>
          {c.sendMode === "stop" ? <span className="block size-[11px] rounded-[2px] bg-current" /> : <Icon name="arrowUp" size={16} />}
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
        className={cx(quiet, "relative size-8 justify-center before:absolute before:-inset-1 before:content-['']", className)}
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

/** The attached files as one row of chips, each with a remove button. Renders nothing when empty. */
export function Attachments({ className }: { className?: string }) {
  const c = useComposerContext();
  if (!c.attachments.length) return null;
  return (
    <ul className={cx("flex gap-1.5 overflow-x-auto px-3 pt-3 [scrollbar-width:none]", className)} aria-label="Attachments">
      {c.attachments.map((a) => (
        <li key={a.id} className={cx("flex h-8 min-w-0 shrink-0 items-center gap-2 rounded-inner bg-sink pr-1 pl-2 text-[13px]", a.status === "error" && "ring-1 ring-danger")} data-status={a.status}>
          {a.url && a.type?.startsWith("image/") ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="size-5 rounded-chip object-cover" src={a.url} alt="" />
          ) : (
            <Icon name="file" size={15} className="shrink-0 text-ink-3" />
          )}
          <span className="max-w-[160px] truncate text-ink">{a.name}</span>
          {a.status !== "ready" && <span className={cx("shrink-0 text-[12px]", a.status === "error" ? "text-danger" : "text-ink-3")}>{a.status === "error" ? a.error : "Uploading"}</span>}
          <button type="button" aria-label={"Remove " + a.name} className={cx(quiet, "relative size-6 shrink-0 justify-center text-ink-3 before:absolute before:-inset-2 before:content-['']")}
            onClick={() => { c.removeAttachment(a.id); c.focus(); }}>
            <Icon name="x" size={13} />
          </button>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Model picker ---------- */

/** A button that opens a listbox of models, with real provider marks. */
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
    c.say("Model: " + m.label);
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
    <div className={cx("relative min-w-0", className)}>
      <button ref={pop.btn} type="button" aria-haspopup="listbox" aria-expanded={pop.open} aria-controls={pop.open ? id + "-lb" : undefined}
        aria-label={"Model: " + cur?.label} onClick={() => pop.setOpen(!pop.open)}
        onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); pop.setOpen(true); } }}
        className={cx(quiet, "relative h-8 max-w-full gap-1.5 pr-1.5 pl-2 text-[13px] font-medium", pop.open && "bg-hover text-ink")}>
        <BrandMark name={cur?.brand ?? cur?.label} />
        <span className="truncate whitespace-nowrap">{cur?.label}</span>
        <Icon name="chevron" size={14} className="shrink-0 text-ink-3" />
      </button>
      <AnimatePresence>
        {pop.open && (
          <motion.div key="lb" ref={pop.panel} id={id + "-lb"} role="listbox" aria-label="Model" tabIndex={-1} aria-activedescendant={id + "-o" + active} onKeyDown={key}
            {...(reduce ? {} : POP)} className={cx(PANEL, "left-0 w-[260px] max-w-[calc(100vw-32px)] origin-bottom-left rounded-shell p-1 outline-none")}>
            {models.map((m, i) => (
              <div key={m.id} id={id + "-o" + i} role="option" aria-selected={m.id === c.model}
                className={cx("flex h-10 cursor-default items-center gap-2.5 rounded-inner px-2.5 text-[13.5px]", i === active && "bg-hover")}
                onMouseMove={() => setActive(i)} onClick={() => choose(i)}>
                <span className="grid w-4 place-items-center"><BrandMark name={m.brand ?? m.label} /></span>
                <span className="font-medium text-ink">{m.label}</span>
                {m.description && <span className="truncate text-ink-3">{m.description}</span>}
                <span className="ml-auto grid w-3.5 place-items-center text-ink">{m.id === c.model && <Icon name="check" size={14} />}</span>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Crew ---------- */
const DEFAULT_STEPS = [4, 12, 40];

export interface CrewProps {
  className?: string;
  /** The sizes after one agent, in order. Default 4, 12 and 40. */
  sizes?: number[];
}

/** How many agents the message goes to: one chip, one short list. */
export function Crew({ className, sizes = DEFAULT_STEPS }: CrewProps) {
  const c = useComposerContext();
  const reduce = useReducedMotion();
  const s: CaptainSettings = c.captain ?? { ...DEFAULT_CAPTAIN, enabled: false };
  const detents = [1, ...sizes];
  const cur = s.enabled ? detents.reduce((best, d) => (Math.abs(d - s.size) < Math.abs(best - s.size) ? d : best), 1) : 1;
  const off = c.disabled || c.busy;
  const pop = usePopover();
  const [active, setActive] = useState(0);
  const id = useId();
  const cost = (n: number) => {
    const p = planSwarm({ ...s, size: n }, c.models, c.model);
    return p.usd == null ? null : { text: "~$" + p.usd.toFixed(2), over: p.over };
  };
  const now = cost(cur);
  const label = cur + (cur === 1 ? " agent" : " agents") + (now ? " · " + now.text : "");
  useEffect(() => {
    if (pop.open) {
      setActive(Math.max(0, detents.indexOf(cur)));
      pop.panel.current?.focus();
    }
  }, [pop.open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (c.busy) {
    return (
      <div className={cx("flex h-8 shrink-0 items-center gap-2 pe-2 text-[13px] text-ink-2 tnum", className)} role="status" aria-label={cur + (cur === 1 ? " agent working" : " agents working")}>
        <span className={cx("flex items-center gap-1", cur > 1 ? "text-accent" : "text-ink-3")} aria-hidden="true">
          <style href="uimaxxer-composer-dots" precedence="medium">{MARK_CSS}</style>
          {[0, 1, 2].map((i) => <i key={i} className="cu-dot block size-1.5 rounded-full bg-current" style={{ animationDelay: i * 0.18 + "s" }} />)}
        </span>
        <span aria-hidden="true">{cur}<span className="hidden @sm:inline"> working</span></span>
      </div>
    );
  }
  const choose = (i: number) => {
    const n = detents[i];
    if (n === undefined) return;
    c.setCaptain({ ...s, enabled: n > 1, size: n > 1 ? n : s.size });
    c.say(n > 1 ? "Crew of " + n : "One agent");
    pop.close();
  };
  const key = (e: RKeyboardEvent) => {
    const n = detents.length;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((active + 1) % n); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((active - 1 + n) % n); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(n - 1); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(active); }
    else if (e.key === "Escape") { e.preventDefault(); pop.close(); }
    else if (e.key === "Tab") pop.close(false);
  };
  return (
    <div className={cx("relative shrink-0", className)}>
      <button ref={pop.btn} type="button" aria-haspopup="listbox" aria-expanded={pop.open} aria-controls={pop.open ? id + "-lb" : undefined} aria-label={"Agents: " + label} disabled={off}
        onClick={() => pop.setOpen(!pop.open)} onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); pop.setOpen(true); } }}
        className={cx(quiet, "relative h-8 gap-1 pr-1.5 pl-2 text-[13px] font-medium tnum", cur > 1 ? "bg-accent-tint text-accent-ink hover:bg-accent-tint hover:text-accent-ink" : "", pop.open && "bg-hover")}>
        <span className={now?.over ? "text-danger" : undefined}>{label}</span>
        <Icon name="chevron" size={14} className="shrink-0 opacity-70" />
      </button>
      <AnimatePresence>
        {pop.open && (
          <motion.div key="lb" ref={pop.panel} id={id + "-lb"} role="listbox" aria-label="Agents" tabIndex={-1} aria-activedescendant={id + "-o" + active} onKeyDown={key}
            {...(reduce ? {} : POP)} className={cx(PANEL, "right-0 w-[176px] origin-bottom-right rounded-shell p-1 outline-none")}>
            {detents.map((n, i) => (
              <div key={n} id={id + "-o" + i} role="option" aria-selected={n === cur} className={cx("flex h-9 cursor-default items-center gap-2.5 rounded-inner px-2.5 text-[13.5px]", i === active && "bg-hover")}
                onMouseMove={() => setActive(i)} onClick={() => choose(i)}>
                <span className="font-medium text-ink tnum">{n + (n === 1 ? " agent" : " agents")}</span>
                {cost(n) && <span className={cx("tnum text-[13px]", cost(n)?.over ? "text-danger" : "text-ink-3")}>{cost(n)?.text}</span>}
                <span className="ml-auto grid w-3.5 place-items-center text-ink">{n === cur && <Icon name="check" size={14} />}</span>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Queue ---------- */
/** Messages waiting for the turn to end. Each can be edited back into the field or removed. */
export function Queue({ className }: { className?: string }) {
  const c = useComposerContext();
  if (!c.queue.length) return null;
  return (
    <ol className={cx("mx-1 mt-1 flex flex-col border-b border-rim-soft p-1", className)} aria-label={"Queued, " + c.queue.length + " waiting"}>
      {c.queue.map((m, i) => (
        <li key={m.id} className="flex h-9 items-center gap-2 rounded-inner pr-0.5 pl-2 text-[13px]">
          <span className="w-3 text-[12px] text-ink-3 tnum" aria-hidden="true">{i + 1}</span>
          <span className="min-w-0 flex-1 truncate text-ink">{m.text || m.attachments.length + " file" + (m.attachments.length === 1 ? "" : "s")}</span>
          <button type="button" className={cx(quiet, "relative size-8 justify-center text-ink-3 before:absolute before:-inset-1 before:content-['']")} aria-label={"Edit queued message " + (i + 1)} onClick={() => c.editQueued(m.id)}><Icon name="pen" size={14} /></button>
          <button type="button" className={cx(quiet, "relative size-8 justify-center text-ink-3 before:absolute before:-inset-1 before:content-['']")} aria-label={"Remove queued message " + (i + 1)} onClick={() => c.removeQueued(m.id)}><Icon name="x" size={14} /></button>
        </li>
      ))}
    </ol>
  );
}

/* ---------- the default layout ---------- */
export interface CaptainComposerProps extends RootProps {
  /** Default: "Brief the crew" with a crew, "Ask <model>" with one agent; "Add to the task" while it works. */
  placeholder?: string;
  /** Shown under the field, such as the repo and branch. */
  footer?: ReactNode;
  /** Hide the crew dial. */
  noCaptain?: boolean;
  /** The crew sizes after one agent. Default 4, 12 and 40. */
  crewSizes?: number[];
}

/** Every part in the default layout. Use the parts directly when you want a different one. */
export const CaptainComposer = forwardRef<HTMLDivElement, CaptainComposerProps>(function CaptainComposer(
  { placeholder, footer, noCaptain, crewSizes, brands = BRANDS, ...root }, ref,
) {
  // one agent until the dial moves, so a plain composer is a plain composer
  const defaultCaptain = root.defaultCaptain ?? (noCaptain || root.captain ? undefined : { ...DEFAULT_CAPTAIN, enabled: false });
  return (
    <Root ref={ref} {...root} brands={brands} defaultCaptain={defaultCaptain}>
      <Attachments />
      <Queue />
      <Input placeholder={placeholder} />
      <Toolbar>
        <AttachButton />
        <ModelPicker />
        {noCaptain ? <Spacer /> : <><Spacer /><Crew sizes={crewSizes} /></>}
        <Send />
      </Toolbar>
      {footer && <Footer>{footer}</Footer>}
    </Root>
  );
});

/** The parts, as one namespace: <Composer.Root>, <Composer.Input>... */
export const Composer = { Root, Input, Menu, Toolbar, Spacer, Footer, Send, AttachButton, Attachments, ModelPicker, Crew, Queue };
