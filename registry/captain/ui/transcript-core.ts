"use client";
// uimaxxer · Transcript core, MIT. The headless core: no styles and no markup decisions. Formatting, the syntax tokenizer, the file tree,
// plain-text export, the virtual list, the shared clock, and screen-reader announcements.
// Everything here is safe to import on the server; hooks only touch the DOM inside effects.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Block, DiffFile, Message, State, CaptainMessage } from "@/registry/captain/ui/transcript-types";

export const DOM = typeof document !== 'undefined';
export const useIsoLayoutEffect = DOM ? useLayoutEffect : useEffect;
export const reducedMotion = (): boolean => DOM && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const cx = (...a: unknown[]): string => a.filter(Boolean).join(' ');

/* ---------- one clock for every live number and motion on the page ---------- */
const subs = new Set<(t: number) => void>();
let raf = 0;
function loop(t: number) { subs.forEach(f => f(t)); raf = subs.size ? requestAnimationFrame(loop) : 0; }
export function onTick(f: (t: number) => void): () => void {
  subs.add(f);
  if (!raf && DOM) raf = requestAnimationFrame(loop);
  return () => { subs.delete(f); };
}

/* ---------- formatting ---------- */
export const money = (v?: number): string => '$' + (v || 0).toFixed(2);
export const dur = (ms: number): string => { const s = Math.max(0, Math.floor(ms / 1e3)), m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : m ? `${m}m ${s % 60}s` : `${s}s`; };
export const clock = (ms: number): string => { const s = Math.max(0, Math.floor(ms / 1e3)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const plural = (n: number, w: string): string => `${n.toLocaleString('en')} ${w}${n === 1 ? '' : 's'}`;
export const rnd = (seed: string): (() => number) => { let s = 0; for (const c of seed) s = (s * 31 + c.charCodeAt(0)) >>> 0; s = s % 2147483646 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

/* ---------- states ---------- */
export const STATES: Record<State, string> = { thinking: 'Thinking', planning: 'Planning', delegating: 'Handing out', working: 'Agents working', waiting: 'Needs you', reviewing: 'Reviewing', done: 'Done' };
export const BLOCKS = ['text', 'thinking', 'plan', 'swarm', 'diff', 'files', 'terminal', 'preview', 'tests', 'timeline', 'conflict', 'choice', 'cost', 'diagram', 'tool'] as const;
export const BLOCK_STATES: State[] = ['thinking', 'planning', 'delegating', 'working', 'waiting', 'reviewing', 'done'];
/** Some kinds say their live state in their own words. */
export const WORDS: Partial<Record<string, Partial<Record<State, string>>>> = { terminal: { working: 'Running' }, tests: { working: 'Running' }, diff: { working: 'Writing' }, files: { working: 'Writing' }, preview: { working: 'Building', reviewing: 'Checking' }, tool: { working: 'Running', thinking: 'Writing the call' } };
export const TITLES: Record<string, string> = { plan: 'Plan', swarm: 'Swarm', diff: 'Changes', files: 'Files', terminal: 'Terminal', preview: 'Preview', tests: 'Tests', timeline: 'What each agent did', conflict: 'Two agents disagree', choice: 'Pick one', cost: 'Cost', diagram: 'Diagram', tool: 'Tool' };
export const stateWord = (b: Block, st: State): string => (WORDS[b.type] && WORDS[b.type]![st]) || STATES[st];

/* ---------- syntax colour: a small tokenizer for ts, tsx, js, css, json and shell ---------- */
export type TokenClass = 0 | 'c' | 's' | 'k' | 'n' | 't' | 'f' | 'p';
const KW = 'import|from|export|default|const|let|var|function|return|if|else|await|async|new|class|extends|type|interface|true|false|null|undefined|try|catch|throw|for|of|in|while|switch|case|break|as|void|this|typeof';
const PARTS: Array<[Exclude<TokenClass, 0>, string]> = [
  ['c', String.raw`\/\/.*|\/\*[^]*?\*\/`],
  ['s', String.raw`'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|` + '`(?:[^`\\\\]|\\\\.)*`'],
  ['k', String.raw`\b(?:${KW})\b`],
  ['n', String.raw`#[0-9a-fA-F]{3,8}\b|\b\d[\d_.]*(?:px|ms|s|%)?\b`],
  ['t', String.raw`<\/?[A-Za-z][\w.]*|\/?>`],
  ['f', String.raw`[A-Za-z_$][\w$]*(?=\()`],
  ['p', String.raw`[\w-]+(?=\??:\s)`],
];
const RX: Record<string, [RegExp, TokenClass[]]> = {};
function rx(lang: string): [RegExp, TokenClass[]] {
  if (RX[lang]) return RX[lang];
  const use = PARTS.filter(([c]) => !(lang === 'sh' && (c === 'p' || c === 't' || c === 'c')) && !(lang === 'css' && (c === 'k' || c === 't')) && !(lang === 'json' && (c === 'k' || c === 't' || c === 'f')));
  if (lang === 'sh') use.unshift(['c', String.raw`(?:^|\s)#.*`], ['p', String.raw`\s--?[\w-]+`]);
  return (RX[lang] = [new RegExp(use.map(([, r]) => `(${r})`).join('|'), 'g'), use.map(([c]) => c)]);
}
const hlc = new Map<string, Array<[TokenClass, string]>>();
/** Split code into coloured tokens. Cached. */
export function highlight(code: string, lang: string): Array<[TokenClass, string]> {
  const key = lang + '\u0000' + code, hit = hlc.get(key);
  if (hit) return hit;
  const [re, cls] = rx(lang), out: Array<[TokenClass, string]> = [];
  let last = 0, m: RegExpExecArray | null;
  re.lastIndex = 0;
  while ((m = re.exec(code))) {
    if (!m[0].length) { re.lastIndex++; continue; }
    let g = 1; while (m[g] === undefined) g++;
    if (m.index > last) out.push([0, code.slice(last, m.index)]);
    out.push([cls[g - 1]!, m[0]]);
    last = m.index + m[0].length;
  }
  if (last < code.length) out.push([0, code.slice(last)]);
  if (hlc.size > 4000) hlc.clear();
  hlc.set(key, out);
  return out;
}
export const langOf = (p?: string): string => ({ ts: 'ts', tsx: 'tsx', js: 'ts', jsx: 'tsx', mjs: 'ts', css: 'css', json: 'json', sh: 'sh' } as Record<string, string>)[String(p || '').split('.').pop() || ''] || 'ts';

/* ---------- the file tree ---------- */
export interface TreeRow { dir?: boolean; name: string; depth: number; i?: number; path?: string; add?: number; del?: number; by?: DiffFile['by'] }
interface TreeNode { kids: Map<string, TreeNode>; files: Array<TreeRow & { i: number }> }
/** Files as rows of a folder tree; single-child folders collapse into one row ("app/(auth)/sign-in"). */
export function tree(files: Array<Pick<DiffFile, 'path' | 'add' | 'del' | 'by'>>): TreeRow[] {
  const root: TreeNode = { kids: new Map(), files: [] };
  files.forEach((f, i) => {
    const parts = f.path.split('/'), name = parts.pop() || f.path;
    let n = root;
    for (const p of parts) { if (!n.kids.has(p)) n.kids.set(p, { kids: new Map(), files: [] }); n = n.kids.get(p)!; }
    n.files.push({ ...f, name, i, depth: 0 });
  });
  const rows: TreeRow[] = [];
  const walk = (n: TreeNode, depth: number) => {
    for (const [name, kid] of n.kids) {
      let label = name, k = kid;
      while (!k.files.length && k.kids.size === 1) { const [n2, k2] = [...k.kids][0]!; label += '/' + n2; k = k2; }
      rows.push({ dir: true, name: label, depth });
      walk(k, depth + 1);
    }
    for (const f of n.files) rows.push({ ...f, depth });
  };
  walk(root, 0);
  return rows;
}

/* ---------- plain text, for copy ---------- */
const tc = (ms: number) => clock(ms);
/** The block as plain text: what the copy action puts on the clipboard. A diff comes out as a unified diff. */
export function toText(b: Block): string {
  switch (b.type) {
    case 'text': case 'thinking': return b.text || '';
    case 'plan': return (b.title ? b.title + '\n' : '') + (b.steps || []).map(s => `- ${s.title} (${s.agents || 1} ${s.type})`).join('\n');
    case 'swarm': return (b.lanes || []).map(l => `${l.title}\n` + l.agents.map(a => `  ${a.id}: ${a.state}${a.step ? ' · ' + a.step : ''}`).join('\n')).join('\n');
    case 'diff': return (b.files || []).map(f => `--- a/${f.path}\n+++ b/${f.path}\n` + f.hunks.map(x => `@@ -${x.at ? x.at[0] : 1} +${x.at ? x.at[1] : 1} @@\n` + x.lines.map(([s, l]) => s + l).join('\n')).join('\n')).join('\n');
    case 'files': return (b.files || []).map(f => `${f.path} +${f.add || 0} -${f.del || 0}`).join('\n');
    case 'terminal': return `$ ${b.cmd}\n${(b.lines || []).join('\n')}`;
    case 'preview': return b.url || '';
    case 'tests': return `${b.passed ?? 0} passed, ${b.failed || 0} failed, ${b.skipped || 0} skipped` + (b.failures || []).map(f => `\n✗ ${f.name}: ${f.message || ''}`).join('');
    case 'timeline': return (b.lanes || []).map(l => `${l.agent.id}: ` + l.spans.map(s => `${s.label || ''} ${tc(s.t0)}-${tc(s.t1)}`).join(', ')).join('\n');
    case 'conflict': return `${b.question}\nA (${b.a.agent.id}): ${b.a.title}\nB (${b.b.agent.id}): ${b.b.title}`;
    case 'choice': return `${b.question || ''}\n` + (b.options || []).map((o, i) => `${i + 1}. ${o.label}${o.detail ? ': ' + o.detail : ''}`).join('\n');
    case 'cost': return `${money(b.spent)}${b.cap ? ' of ' + money(b.cap) : ''}\n` + (b.items || []).map(x => `${x.type}: ${money(x.cost)}`).join('\n');
    case 'diagram': return (b.edges || []).map(e => `${e.from} -> ${e.to}${e.label ? ' (' + e.label + ')' : ''}`).join('\n');
    case 'tool': { const j = (v: unknown) => { try { return typeof v === 'string' ? v : JSON.stringify(v, null, 2) ?? ''; } catch { return String(v); } }; return `${b.name}(${b.args === undefined ? '' : j(b.args)})` + (b.error ? `\nerror: ${b.error}` : b.result !== undefined ? `\n${j(b.result)}` : ''); }
    default: return '';
  }
}

/** A short sentence about a block, for screen readers. */
export function describe(b: Block, st: State, name = 'Captain'): string {
  const t = b.title || TITLES[b.type] || b.type;
  if (st === 'waiting') {
    if (b.type === 'swarm' && b.ask) return `${b.ask.from.id} asks: ${b.ask.text} Answers: ${b.ask.options.join(', ')}.`;
    if (b.type === 'conflict') return `${b.question} ${b.a.agent.id}: ${b.a.title}. ${b.b.agent.id}: ${b.b.title}.`;
    if (b.type === 'choice') return `${b.question || 'Pick one'}: ${b.options.map(o => o.label).join(', ')}.`;
    return `${t} needs you.`;
  }
  if (st === 'done') {
    if (b.type === 'text') return `${name}: ${b.text.length > 280 ? b.text.slice(0, 277) + '…' : b.text}`;
    if (b.type === 'tests') return `Tests: ${b.passed ?? 0} passed${b.failed ? `, ${b.failed} failed` : ''}.`;
    if (b.type === 'thinking') return '';
    return `${t} done.`;
  }
  return `${t}: ${stateWord(b, st)}.`;
}

/* ---------- the virtual list ---------- */
const ESTC = new WeakMap<Message, number>();
const BLOCK_EST: Record<string, number> = { text: 64, thinking: 36, plan: 260, swarm: 220, diff: 420, files: 180, terminal: 200, preview: 460, tests: 180, timeline: 220, conflict: 280, choice: 220, cost: 160, diagram: 300, tool: 64 };
const est0 = (m: Message) => m.role === 'you' ? 64 : m.role === 'captain' ? 72 + (m.blocks || []).reduce((n, b) => n + (BLOCK_EST[b.type] || 120), 0) : 40;
/** A first guess at a row's height, before it has been measured. Cached per message object. */
export const estimate = (m: Message): number => { let v = ESTC.get(m); if (v == null) ESTC.set(m, (v = est0(m))); return v; };
/** Offsets of every row: o[i] is the top of row i, o[n] the total height. O(n). */
export function offsets(messages: Message[], measured: Map<string, number>): Float64Array {
  const n = messages.length, o = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) { const m = messages[i]!; o[i + 1] = o[i]! + (measured.get(m.id) || estimate(m)); }
  return o;
}
/** The row at height y, by binary search. */
export function rowAt(o: Float64Array, y: number): number {
  let lo = 0, hi = o.length - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (o[mid + 1]! <= y) lo = mid + 1; else hi = mid; }
  return lo;
}
/** Blocks waiting on you, newest first: [row index, block id]. Looks at live turns only. */
export function waitingIn(messages: Message[], limit = 50): Array<[number, string]> {
  const w: Array<[number, string]> = [];
  for (let i = messages.length - 1; i >= 0 && w.length < limit; i--) {
    const m = messages[i]!;
    if (m.role === 'captain' && m.state !== 'done') for (const b of m.blocks || []) if (b.state === 'waiting') w.push([i, b.id]);
  }
  return w;
}

export interface ListRow { message: Message; fresh: boolean; skim: boolean; height?: number }
export interface UseTranscriptList {
  /** Put on the scrolling element. */
  scrollRef: React.RefObject<HTMLDivElement | null>;
  onScroll: () => void;
  /** Put on the element whose children are the rows. */
  rowsRef: React.RefObject<HTMLDivElement | null>;
  padTop: number; padBottom: number;
  /** Index of the first rendered row. */
  start: number;
  rows: ListRow[];
  atBottom: boolean;
  /** Messages that arrived while the reader was scrolled up. */
  unseen: number;
  /** Waiting blocks below the screen. */
  waitingBelow: Array<[number, string]>;
  scrollToIndex(i: number, blockId?: string | null, smooth?: boolean): void;
  scrollToBlock(id: string, smooth?: boolean): void;
  scrollToEnd(smooth?: boolean): void;
}
/**
 * Virtualises a thread: only rows near the screen are rendered, heights are measured as rows render,
 * the reader's place holds when something above changes height, and the list follows new messages while
 * the reader is at the bottom. While flinging, rows that were not drawn yet come back as skims (cheap
 * stand-ins) until scrolling settles. Rows appended at the end are marked fresh, so only they animate in.
 */
export function useTranscriptList(messages: Message[], overscan = 800): UseTranscriptList {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const rowsRef = useRef<HTMLDivElement | null>(null);
  const measured = useRef(new Map<string, number>());
  const msgs = useRef(messages); msgs.current = messages;
  // rows the size observer watches; reset when it disconnects, so a remount (StrictMode, Activity) observes them again
  const watched = useRef(new WeakSet<Element>());
  const [ver, setVer] = useState(0);
  const [vp, setVp] = useState({ top: 0, h: 800 });
  const bottom = useRef(true);
  // set by scrollToEnd: keep following the end until the reader scrolls themselves, even while heights settle
  const pin = useRef(false);
  const [away, setAway] = useState(false);
  const seenN = useRef(messages.length);
  const lastTop = useRef(0), skimRef = useRef(false), skimT = useRef<ReturnType<typeof setTimeout>>(undefined), full = useRef(new Set<string>());
  const [skim, setSkim] = useState(false);
  useEffect(() => () => clearTimeout(skimT.current), []);

  // rows that arrive at the end animate in; rows that scroll into view do not
  const fresh = useRef(new Set<string>()), prevM = useRef<Message[] | null>(null);
  if (prevM.current !== messages) {
    const p = prevM.current;
    if (p && p.length && messages.length > p.length && messages[0] && p[0] && messages[0].id === p[0].id) {
      for (let i = p.length; i < messages.length; i++) fresh.current.add(messages[i]!.id);
      if (fresh.current.size > 400) fresh.current = new Set([...fresh.current].slice(-200));
    } else if (!p || !messages[0] || !p[0] || messages[0].id !== p[0].id) fresh.current = new Set();
    prevM.current = messages;
  }

  const off = useMemo(() => offsets(messages, measured.current), [messages, ver]);
  const total = off[messages.length];
  const a = Math.max(0, rowAt(off, vp.top - overscan)), z = Math.min(messages.length, rowAt(off, vp.top + vp.h + overscan) + 1);

  const ro = useMemo(() => DOM && typeof ResizeObserver !== 'undefined' ? new ResizeObserver((es, obs) => {
    let changed = false, above = 0;
    const el = scrollRef.current; if (!el) return;
    for (const e of es) {
      const t = e.target as HTMLElement;
      if (!t.isConnected) { obs.unobserve(t); continue; }
      if (t.hasAttribute('data-skim')) continue;
      const id = t.getAttribute('data-id'); if (!id) continue;
      const hh = Math.round(e.borderBoxSize && e.borderBoxSize[0] ? e.borderBoxSize[0].blockSize : t.offsetHeight);
      const old = measured.current.get(id);
      if (old === hh) continue;
      // before its first measurement a row stood in at its estimate, so that is what it grew or shrank from
      const m = msgs.current[+(t.getAttribute('aria-posinset') || 0) - 1];
      const was = old ?? (m && m.id === id ? estimate(m) : hh);
      measured.current.set(id, hh); changed = true;
      if (!bottom.current && t.offsetTop + was < el.scrollTop) above += hh - was;
    }
    if (changed) { if (pin.current) el.scrollTop = el.scrollHeight; else if (above) el.scrollTop += above; setVer(v => v + 1); }
  }) : null, []);
  useEffect(() => () => { ro && ro.disconnect(); watched.current = new WeakSet(); }, [ro]);
  useIsoLayoutEffect(() => {
    const box = rowsRef.current; if (!box) return;
    const kids = box.children, f = new Set<string>();
    for (let i = 0; i < kids.length; i++) {
      const r = kids[i] as HTMLElement;
      if (ro && !watched.current.has(r)) { watched.current.add(r); ro.observe(r); }
      if (!r.hasAttribute('data-skim')) f.add(r.getAttribute('data-id') || '');
    }
    full.current = f;
  });

  const onScroll = useCallback(() => {
    const el = scrollRef.current; if (!el) return;
    const jump = Math.abs(el.scrollTop - lastTop.current) > el.clientHeight;
    lastTop.current = el.scrollTop;
    if (jump) {
      if (!skimRef.current) { skimRef.current = true; setSkim(true); }
      clearTimeout(skimT.current);
      skimT.current = setTimeout(() => { skimRef.current = false; setSkim(false); }, 140);
    }
    let atB = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
    if (pin.current) { if (atB) pin.current = false; else atB = true; }
    bottom.current = atB;
    setAway(!atB);
    if (atB) seenN.current = Infinity;
    // never more than the window: an unstyled or unbounded scroller reports the whole thread's height
    const h = DOM && innerHeight > 0 ? Math.min(el.clientHeight, innerHeight) : el.clientHeight;
    setVp(v => (Math.abs(v.top - el.scrollTop) < 1 && v.h === h) ? v : { top: el.scrollTop, h });
  }, []);
  useIsoLayoutEffect(() => {
    const el = scrollRef.current; if (!el) return;
    const rs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { if (bottom.current) el.scrollTop = el.scrollHeight; onScroll(); }) : null;
    rs && rs.observe(el);
    // the reader taking over ends a jump to the end
    const mine = () => { pin.current = false; };
    el.addEventListener('wheel', mine, { passive: true }); el.addEventListener('touchstart', mine, { passive: true }); el.addEventListener('pointerdown', mine);
    el.scrollTop = el.scrollHeight; onScroll();
    return () => { rs && rs.disconnect(); el.removeEventListener('wheel', mine); el.removeEventListener('touchstart', mine); el.removeEventListener('pointerdown', mine); };
  }, []);
  useIsoLayoutEffect(() => { const el = scrollRef.current; if (el && bottom.current) el.scrollTop = el.scrollHeight; }, [messages, ver]);
  if (bottom.current) seenN.current = messages.length;
  const unseen = Math.max(0, messages.length - Math.min(seenN.current, messages.length));

  const scrollToIndex = useCallback((i: number, blockId?: string | null, smooth?: boolean) => {
    const el = scrollRef.current; if (!el) return;
    el.scrollTo({ top: Math.max(0, off[i]! - 24), behavior: smooth && !reducedMotion() ? 'smooth' : 'auto' });
    if (blockId) setTimeout(() => {
      const n = el.querySelector<HTMLElement>(`[data-block="${CSS.escape(blockId)}"]`);
      if (!n) return;
      const r = n.getBoundingClientRect(), r0 = el.getBoundingClientRect();
      el.scrollTop += r.top - r0.top - 24;
      // a short tint on the block it took you to; no outline
      if (!reducedMotion() && typeof n.animate === 'function') n.animate([{ backgroundColor: 'var(--captain-accent-tint)' }, { backgroundColor: 'transparent' }], { duration: 1100, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
      n.focus({ preventScroll: true });
    }, smooth ? 420 : 60);
  }, [off]);
  const scrollToBlock = useCallback((id: string, smooth = true) => {
    const i = messages.findIndex(m => m.id === id || (m.role === 'captain' && (m.blocks || []).some(b => b.id === id)));
    if (i >= 0) scrollToIndex(i, messages[i]!.id === id ? null : id, smooth);
  }, [messages, scrollToIndex]);
  const scrollToEnd = useCallback((smooth = true) => {
    const el = scrollRef.current; if (!el) return;
    bottom.current = true; pin.current = true;
    // smooth only over a short distance; across thousands of rows it would chase heights that are still settling
    const far = el.scrollHeight - el.scrollTop - el.clientHeight > el.clientHeight * 3;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth && !far && !reducedMotion() ? 'smooth' : 'auto' });
    setAway(false);
  }, []);

  const waits = useMemo(() => waitingIn(messages), [messages]);
  const waitingBelow = waits.filter(([i]) => off[i]! > vp.top + vp.h - 80);
  const rows: ListRow[] = [];
  for (let i = a; i < z; i++) {
    const m = messages[i]!, sk = skim && !full.current.has(m.id);
    rows.push({ message: m, fresh: fresh.current.has(m.id), skim: sk, height: sk ? (measured.current.get(m.id) || estimate(m)) : undefined });
  }
  return { scrollRef, onScroll, rowsRef, padTop: off[a]!, padBottom: total! - off[z]!, start: a, rows, atBottom: !away, unseen, waitingBelow, scrollToIndex, scrollToBlock, scrollToEnd };
}

/* ---------- announcements for screen readers ---------- */
/**
 * Watches the thread and returns the latest sentence worth announcing: the Captain's state changes,
 * a block that starts waiting on you, a reply that finished streaming, and tests that finished.
 * Streaming words are never announced one by one; a reply is read once, when it is complete.
 */
/** One sentence for the live log. `id` never changes, so a list keyed by it only ever adds nodes. */
export interface Announcement { id: number; text: string }
export function useAnnouncements(messages: Message[], name = 'Captain'): Announcement[] {
  const seen = useRef(new Map<string, string>());
  const seq = useRef(0);
  const [log, setLog] = useState<Announcement[]>([]);
  const first = useRef(true);
  useEffect(() => {
    const out: string[] = [];
    // only the last few messages can change; looking at 6 keeps this O(1) on long threads
    for (let i = Math.max(0, messages.length - 6); i < messages.length; i++) {
      const m = messages[i]!;
      if (m.role !== 'captain') continue;
      const cm = m as CaptainMessage, st = cm.state || 'done', k = 'turn:' + cm.id, v = st;
      if (seen.current.get(k) !== v) { seen.current.set(k, v); if (st !== 'done' && st !== 'waiting') out.push(`${cm.name || name}: ${STATES[st]}.`); }
      for (const b of cm.blocks || []) {
        const bst: State = b.state || 'done';
        const sig = bst + (b.type === 'text' && (b as { streaming?: boolean }).streaming ? ':s' : '');
        const bk = 'b:' + b.id;
        if (seen.current.get(bk) === sig) continue;
        seen.current.set(bk, sig);
        if (b.type === 'text' && (b as { streaming?: boolean }).streaming) continue;
        if (bst === 'waiting' || bst === 'done') { const d = describe(b, bst, cm.name || name); if (d) out.push(d); }
      }
    }
    if (seen.current.size > 2000) seen.current = new Map([...seen.current].slice(-500));
    if (first.current) { first.current = false; return; } // don't read the whole history on mount
    if (out.length) { const add = out.map(text => ({ id: ++seq.current, text })); setLog(l => [...l, ...add].slice(-8)); }
  }, [messages, name]);
  return log;
}

/** Copy text to the clipboard; resolves false when the browser refuses. */
export async function copyText(s: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(s); return true; } catch { return false; }
}
