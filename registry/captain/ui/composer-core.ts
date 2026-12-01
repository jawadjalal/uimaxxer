// uimaxxer · Composer core, MIT. The headless composer: state, keyboard, menus, attachments, the queue, announcements and the swarm plan.
import { startTransition, useCallback, useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type ClipboardEvent, type DragEvent, type KeyboardEvent, type MouseEvent, type SyntheticEvent } from 'react';
import type {
  Attachment, CaptainSettings, ComposerMessage, ComposerOptions, ComposerStatus, MenuState, Mention, MentionItem,
  ModelOption, QueuedMessage, TriggerConfig,
} from './composer-types';

/** A value that is controlled when `value` is given and uncontrolled otherwise. */
export function useControllable<T>(value: T | undefined, initial: T, onChange?: (v: T) => void): [T, (v: T) => void] {
  const [inner, setInner] = useState<T>(initial);
  const controlled = value !== undefined;
  const current = controlled ? (value as T) : inner;
  const set = useCallback((v: T) => { if (!controlled) setInner(v); onChange?.(v); }, [controlled, onChange]);
  return [current, set];
}

export const DEFAULT_CAPTAIN: CaptainSettings = { enabled: true, size: 12, autonomy: 'risk', budget: 2, types: ['build', 'design', 'tests', 'review', 'docs'] };

/** One agent in a planned swarm. */
export interface SwarmAgent { type: string; model?: ModelOption }
/** What a Captain run will look like: who leads, the agents by type, the model they run on and the rough cost. */
export interface SwarmPlan {
  lead?: ModelOption;
  crew?: ModelOption;
  agents: SwarmAgent[];
  /** Lead plus every agent, when the models carry a `usd`. */
  usd?: number;
  /** True when `usd` is past the budget: the run will stop and ask there. */
  over: boolean;
}

/** Plan a swarm from the settings: agents dealt across the allowed types in turn, grouped by type, with the cost. */
export function planSwarm(s: CaptainSettings, models: ModelOption[], leadId?: string): SwarmPlan {
  const lead = models.find(m => m.id === leadId) ?? models[0];
  const priced = models.filter(m => m.usd != null).sort((a, b) => (a.usd ?? 0) - (b.usd ?? 0));
  const crew = models.find(m => m.id === s.crew) ?? priced[0] ?? lead;
  const types = s.types.length ? s.types : ['build'];
  const counts = types.map((_, i) => Math.floor(s.size / types.length) + (i < s.size % types.length ? 1 : 0));
  const agents: SwarmAgent[] = types.flatMap((type, i) => Array.from({ length: counts[i] ?? 0 }, () => ({ type, model: crew })));
  const usd = lead?.usd != null && crew?.usd != null ? lead.usd + crew.usd * s.size : undefined;
  return { lead, crew, agents, usd, over: usd != null && usd > s.budget };
}

const busyOf = (s: ComposerStatus) => s === 'submitted' || s === 'streaming';
let seq = 0;
const nextId = (p: string) => `${p}-${(++seq).toString(36)}`;
const raf = (f: () => void) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(f) : setTimeout(f, 0));
const fmtBytes = (b: number) => (b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);

/** Where a trigger character starts before the caret, if the caret is inside a mention being typed. */
export function findTrigger(value: string, caret: number, triggers: TriggerConfig[]): { trigger: TriggerConfig; start: number; query: string } | null {
  const before = value.slice(0, caret);
  for (const trigger of triggers) {
    const i = before.lastIndexOf(trigger.char);
    if (i < 0) continue;
    if (trigger.startOnly ? before.slice(0, i).trim() !== '' : i > 0 && !/\s/.test(before[i - 1] ?? '')) continue;
    const query = before.slice(i + 1);
    if (/\s/.test(query) || query.length > 40) continue;
    return { trigger, start: i, query };
  }
  return null;
}

/** Filter and rank a fixed list: prefix matches first, then anything containing the query. */
export function filterItems(items: MentionItem[], query: string, limit = 8): MentionItem[] {
  const q = query.toLowerCase();
  if (!q) return items.slice(0, limit);
  const starts: MentionItem[] = [], has: MentionItem[] = [];
  for (const it of items) {
    const l = it.label.toLowerCase(), id = it.id.toLowerCase();
    if (l.startsWith(q) || id.startsWith(q)) starts.push(it);
    else if (l.includes(q) || id.includes(q) || (it.description || '').toLowerCase().includes(q)) has.push(it);
  }
  return starts.concat(has).slice(0, limit);
}

/** The mentions whose text is still in the message. */
export function mentionsIn(text: string, picked: Mention[]): Mention[] {
  const seen = new Set<string>();
  return picked.filter(m => {
    const k = m.trigger + m.id;
    if (seen.has(k) || !text.includes(m.trigger + m.label)) return false;
    seen.add(k); return true;
  });
}

/** The mentions already in a starting text, matched against the fixed trigger lists. */
export function seedMentions(text: string, triggers: TriggerConfig[]): Mention[] {
  const out: Mention[] = [];
  for (const t of triggers) {
    if (!Array.isArray(t.items)) continue;
    for (const it of t.items) {
      const tok = t.char + it.label;
      for (let i = text.indexOf(tok); i >= 0; i = text.indexOf(tok, i + 1)) {
        if (/\s/.test(text[i - 1] ?? ' ') && /[\s.,;:!?]/.test(text[i + tok.length] ?? ' ')) {
          out.push({ id: it.id, label: it.label, kind: it.kind ?? (t.char === '/' ? 'skill' : 'agent'), trigger: t.char });
          break;
        }
      }
    }
  }
  return out;
}

/**
 * The headless composer: state, keyboard, menus, attachments, the queue and announcements.
 * It renders nothing. `Composer.Root` calls it and shares the result through context; call it yourself to build
 * your own markup, and spread the prop getters onto your elements.
 */
export function useComposer(o: ComposerOptions = {}) {
  const uid = useId();
  const ids = useMemo(() => ({ input: `${uid}-input`, menu: `${uid}-menu`, live: `${uid}-live`, option: (i: number) => `${uid}-opt-${i}` }), [uid]);
  const status: ComposerStatus = o.status ?? 'ready';
  // a send whose onSubmit promise has not settled (files still encoding, request in flight) counts as busy
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const busy = busyOf(status) || pending;
  const triggers = o.triggers ?? [];
  const maxFileSize = o.maxFileSize ?? 25e6;
  const agent = o.agentLabel ?? 'Agent';

  const [value, setValue] = useControllable(o.value, o.defaultValue ?? '', o.onValueChange);
  const [modelState, setModel] = useControllable(o.model, o.defaultModel ?? o.models?.[0]?.id ?? '', o.onModelChange);
  // models can arrive after mount; then the first one is both shown and sent
  const model = modelState || o.models?.[0]?.id || '';
  const [captain, setCaptain] = useControllable<CaptainSettings | undefined>(o.captain, o.defaultCaptain, o.onCaptainChange as ((s: CaptainSettings | undefined) => void) | undefined);
  const [attachments, setAttachments] = useState<Attachment[]>(() => o.defaultAttachments ?? []);
  const [queue, setQueueState] = useState<QueuedMessage[]>([]);
  const queueRef = useRef<QueuedMessage[]>([]);
  const setQueue = useCallback((q: QueuedMessage[]) => { queueRef.current = q; setQueueState(q); }, []);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  // a restored draft keeps its mentions marked: whole tokens that match a fixed trigger list count as picked
  const [seeded] = useState(() => seedMentions(o.value ?? o.defaultValue ?? '', o.triggers ?? []));
  const picked = useRef<Mention[]>(seeded);
  const lastSent = useRef('');
  const lastPicked = useRef<Mention[]>([]);
  const pendingRef = useRef(false);
  const stoppedRef = useRef(false);
  const statusRef = useRef(status); statusRef.current = status;
  const dismissed = useRef<number | null>(null);
  const objectUrls = useRef(new Set<string>());
  const req = useRef(0);
  const latest = useRef(o); latest.current = o;

  const say = useCallback((t: string) => { setAnnouncement(''); raf(() => setAnnouncement(t)); }, []);

  /* ---- the trigger menu ---- */
  const syncMenu = useCallback((text: string, caret: number) => {
    const hit = findTrigger(text, caret, triggers);
    if (!hit || dismissed.current === hit.start) { if (!hit) dismissed.current = null; setMenu(null); return; }
    const { trigger, start, query } = hit, limit = trigger.limit ?? 8;
    const show = (items: MentionItem[]) => setMenu(m => ({ trigger, query, start, items, active: m && m.start === start ? Math.min(m.active, Math.max(0, items.length - 1)) : 0 }));
    if (Array.isArray(trigger.items)) { show(filterItems(trigger.items, query, limit)); return; }
    const my = ++req.current, r = trigger.items(query);
    if (r instanceof Promise) r.then(items => { if (my === req.current) show(items.slice(0, limit)); }).catch(() => {});
    else show(r.slice(0, limit));
  }, [triggers]);

  const pick = useCallback((item: MentionItem) => {
    const el = inputRef.current;
    if (!menu) return;
    const caret = el ? el.selectionStart ?? value.length : value.length;
    const insert = `${menu.trigger.char}${item.label} `;
    const next = value.slice(0, menu.start) + insert + value.slice(caret);
    picked.current.push({ id: item.id, label: item.label, kind: item.kind ?? (menu.trigger.char === '/' ? 'skill' : 'agent'), trigger: menu.trigger.char });
    setValue(next); setMenu(null);
    const at = menu.start + insert.length;
    raf(() => { const e = inputRef.current; if (e) { e.focus(); e.setSelectionRange(at, at); } });
  }, [menu, value, setValue]);

  /* ---- attachments ---- */
  /** Revoke the object URLs this composer made for these attachments. */
  const release = useCallback((atts: Attachment[]) => {
    for (const a of atts) if (a.url && objectUrls.current.has(a.url)) { URL.revokeObjectURL(a.url); objectUrls.current.delete(a.url); }
  }, []);

  const addFiles = useCallback((files: FileList | File[]) => {
    if (latest.current.disabled) return;
    const list = Array.from(files), max = latest.current.maxAttachments ?? Infinity;
    const room = Math.max(0, max - attachments.length);
    const take = list.slice(0, room);
    if (list.length > room) say(`Only ${max} files fit. ${list.length - room} left out.`);
    const made: Attachment[] = take.map(file => {
      const tooBig = file.size > maxFileSize;
      let url: string | undefined;
      if (!tooBig && file.type.startsWith('image/') && typeof URL !== 'undefined' && URL.createObjectURL) { url = URL.createObjectURL(file); objectUrls.current.add(url); }
      return { id: nextId('att'), name: file.name, size: file.size, type: file.type, file, url,
        status: tooBig ? 'error' : latest.current.upload ? 'uploading' : 'ready',
        error: tooBig ? `Too large: ${fmtBytes(file.size)}, the limit is ${fmtBytes(maxFileSize)}` : undefined };
    });
    if (!made.length) return;
    setAttachments(a => a.concat(made));
    say(made.length === 1 ? `Attached ${made[0]?.name}` : `Attached ${made.length} files`);
    const up = latest.current.upload;
    if (up) made.filter(a => a.status === 'uploading').forEach(a => {
      up(a.file as File).then(({ url }) => { release([a]); setAttachments(xs => xs.map(x => x.id === a.id ? { ...x, url, status: 'ready' } : x)); },
        (err: unknown) => setAttachments(xs => xs.map(x => x.id === a.id ? { ...x, status: 'error', error: err instanceof Error ? err.message : 'Upload failed' } : x)));
    });
  }, [attachments.length, maxFileSize, say, release]);

  const removeAttachment = useCallback((id: string) => {
    const a = attachments.find(x => x.id === id);
    if (!a) return;
    release([a]);
    setAttachments(xs => xs.filter(x => x.id !== id));
    say(`Removed ${a.name}`);
  }, [attachments, say, release]);

  useEffect(() => () => { objectUrls.current.forEach(u => URL.revokeObjectURL(u)); objectUrls.current.clear(); }, []);

  /* ---- send, queue and stop ---- */
  const uploading = attachments.some(a => a.status === 'uploading');
  const ready = attachments.filter(a => a.status === 'ready');
  const hasText = value.trim().length > 0;
  const canSend = !o.disabled && !uploading && (hasText || ready.length > 0);

  // send the next queued message once nothing is running, unless the person pressed Stop
  const drainRef = useRef<() => void>(() => {});
  const deliver = useCallback((message: ComposerMessage, draft: string) => {
    let r: void | Promise<void>;
    try { r = latest.current.onSubmit?.(message); } catch (err) { r = Promise.reject(err); }
    if (!r || typeof (r as Promise<void>).then !== 'function') { release(message.attachments); return; }
    pendingRef.current = true; setPending(true);
    (r as Promise<void>).then(
      () => release(message.attachments),
      () => {
        // nothing was sent: put the message back if the field is still empty
        if (!inputRef.current || inputRef.current.value === '') { setValue(draft); setAttachments(xs => message.attachments.concat(xs)); }
        say('Not sent. The message is back in the field.');
      },
    ).finally(() => { pendingRef.current = false; setPending(false); drainRef.current(); });
  }, [release, say, setValue]);

  drainRef.current = () => {
    if (pendingRef.current || busyOf(statusRef.current)) return;
    if (stoppedRef.current) {
      stoppedRef.current = false;
      const n = queueRef.current.length;
      if (n) say(`Stopped. ${n} still queued.`);
      return;
    }
    const [head, ...rest] = queueRef.current;
    if (!head) return;
    const { id: _id, ...msg } = head;
    setQueue(rest);
    deliver({ ...msg, queued: true }, msg.text);
  };

  const submit = useCallback(() => {
    if (!canSend) { if (uploading) say('Waiting for uploads to finish'); return false; }
    if (busy && latest.current.queue === false) { say(`${agent} is still working.`); return false; }
    const text = value.trim();
    const message: ComposerMessage = { text, mentions: mentionsIn(text, picked.current), attachments: ready, model: model || undefined, captain: captain?.enabled ? captain : undefined };
    lastSent.current = value; lastPicked.current = picked.current;
    picked.current = []; dismissed.current = null;
    // The field clears in the same frame as the press; everything the send sets off (the attachment row, the
    // send key turning to stop, the parent's own state) renders as a transition, so a send never holds a frame.
    setValue(''); setMenu(null);
    if (busy) {
      const n = queueRef.current.concat({ ...message, id: nextId('q') });
      startTransition(() => { setAttachments(xs => xs.filter(a => a.status === 'error')); setQueue(n); });
      say(`Queued. ${n.length} waiting.`);
      return true;
    }
    stoppedRef.current = false;
    // the count goes up in the press frame, while the attachments are still on screen, so a send animation can
    // take a copy of what is leaving
    setSent(n => n + 1);
    startTransition(() => {
      setAttachments(xs => xs.filter(a => a.status === 'error'));
      deliver(message, value);
    });
    return true;
  }, [canSend, uploading, value, ready, model, captain, busy, agent, setValue, setQueue, say, deliver]);

  const stop = useCallback(() => { if (!busy) return; stoppedRef.current = true; latest.current.onStop?.(); say('Stopped'); }, [busy, say]);
  const removeQueued = useCallback((id: string) => {
    const m = queueRef.current.find(x => x.id === id);
    if (m) release(m.attachments);
    setQueue(queueRef.current.filter(x => x.id !== id));
  }, [setQueue, release]);
  const editQueued = useCallback((id: string) => {
    const m = queueRef.current.find(x => x.id === id);
    if (!m) return;
    setQueue(queueRef.current.filter(x => x.id !== id)); setValue(m.text);
    picked.current = m.mentions.slice(); setAttachments(xs => m.attachments.concat(xs));
    inputRef.current?.focus();
  }, [setQueue, setValue]);

  // announce the turn, and send the next queued message when a turn ends
  const prev = useRef(status);
  useEffect(() => {
    const was = prev.current; prev.current = status;
    if (was === status) return;
    if (status === 'submitted') say(`Sent. ${agent} is thinking.`);
    else if (status === 'streaming' && was !== 'streaming') say(`${agent} is responding.`);
    else if (status === 'error') {
      // the queue waits after an error; it goes out after the next turn ends
      const n = queueRef.current.length;
      say(`${agent} hit an error.${n ? ` ${n} still queued.` : ''}`);
    }
    else if (status === 'ready' && busyOf(was)) {
      if (!stoppedRef.current && !queueRef.current.length) say(`${agent} finished.`);
      drainRef.current();
    }
  }, [status, agent, say]);

  /* ---- keyboard ---- */
  const onKeyDown = useCallback((e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (menu && menu.items.length) {
      const n = menu.items.length;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const d = e.key === 'ArrowDown' ? 1 : -1; setMenu({ ...menu, active: (menu.active + d + n) % n }); return; }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); const it = menu.items[menu.active]; if (it) pick(it); return; }
      if (e.key === 'Escape') { e.preventDefault(); dismissed.current = menu.start; setMenu(null); return; }
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.altKey) { e.preventDefault(); submit(); return; }
    // Backspace right after a mention removes the whole mention, as one token
    if (e.key === 'Backspace' && !e.altKey && !e.metaKey && !e.ctrlKey) {
      const t = e.currentTarget, c = t.selectionStart;
      if (c === t.selectionEnd && c > 0) {
        const m = picked.current.find(x => {
          const tok = x.trigger + x.label, a = c - tok.length;
          return a >= 0 && value.slice(a, c) === tok && (a === 0 || /\s/.test(value[a - 1] ?? '')) && (c === value.length || /\s/.test(value[c] ?? ''));
        });
        if (m) {
          e.preventDefault();
          const a = c - m.trigger.length - m.label.length;
          const next = value.slice(0, a) + value.slice(c);
          if (!next.includes(m.trigger + m.label)) picked.current = picked.current.filter(x => x !== m);
          // delete through the editor so Cmd+Z brings the mention back; fall back to setting the value
          let native = false;
          try { t.setSelectionRange(a, c); native = !!t.ownerDocument.execCommand?.('delete'); } catch { native = false; }
          if (!native) { setValue(next); raf(() => t.setSelectionRange(a, a)); }
          setMenu(null);
          say(`Removed ${m.trigger}${m.label}`);
          return;
        }
      }
    }
    if (e.key === 'Escape' && busy) { e.preventDefault(); stop(); return; }
    if (e.key === 'ArrowUp' && value === '' && lastSent.current) { e.preventDefault(); setValue(lastSent.current); picked.current = lastPicked.current.slice(); }
  }, [menu, pick, submit, busy, stop, value, setValue, say]);

  const onChange = useCallback((e: ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value); syncMenu(e.target.value, e.target.selectionStart ?? e.target.value.length);
  }, [setValue, syncMenu]);
  const onSelect = useCallback((e: SyntheticEvent<HTMLTextAreaElement>) => {
    const t = e.currentTarget; syncMenu(t.value, t.selectionStart ?? t.value.length);
  }, [syncMenu]);
  const onPaste = useCallback((e: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = e.clipboardData?.files;
    if (files && files.length && !e.clipboardData.getData('text/plain')) { e.preventDefault(); addFiles(files); }
  }, [addFiles]);
  const onBlur = useCallback(() => setMenu(null), []);

  /* ---- prop getters ---- */
  const getInputProps = useCallback(() => ({
    ref: inputRef,
    id: ids.input,
    value,
    onChange, onKeyDown, onSelect, onPaste, onBlur,
    disabled: o.disabled,
    rows: 1,
    'aria-autocomplete': 'list' as const,
    'aria-controls': menu ? ids.menu : undefined,
    'aria-activedescendant': menu && menu.items.length ? ids.option(menu.active) : undefined,
    'aria-describedby': ids.live,
  }), [ids, value, onChange, onKeyDown, onSelect, onPaste, onBlur, o.disabled, menu]);

  const getMenuProps = useCallback(() => ({
    id: ids.menu,
    role: 'listbox' as const,
    'aria-label': menu?.trigger.char === '/' ? 'Commands' : 'Mentions',
  }), [ids, menu]);

  const getOptionProps = useCallback((i: number) => ({
    id: ids.option(i),
    role: 'option' as const,
    'aria-selected': !!menu && menu.active === i,
    onMouseDown: (e: MouseEvent) => e.preventDefault(),
    onMouseMove: () => setMenu(m => (m && m.active !== i ? { ...m, active: i } : m)),
    onClick: () => { const it = menu?.items[i]; if (it) pick(it); },
  }), [ids, menu, pick]);

  const sendMode: 'send' | 'queue' | 'stop' = busy ? ((hasText || ready.length) && o.queue !== false ? 'queue' : 'stop') : 'send';
  const getSendProps = useCallback(() => ({
    type: 'button' as const,
    'aria-label': sendMode === 'stop' ? 'Stop' : sendMode === 'queue' ? 'Queue message' : 'Send',
    disabled: sendMode === 'stop' ? false : !canSend,
    onClick: () => (sendMode === 'stop' ? stop() : submit()),
  }), [sendMode, canSend, stop, submit]);

  const isFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types || []).includes('Files');
  const getDropProps = useCallback(() => ({
    'data-dragging': dragging || undefined,
    onDragEnter: (e: DragEvent) => { if (!latest.current.disabled && isFiles(e)) { dragDepth.current++; setDragging(true); } },
    onDragLeave: (e: DragEvent) => { if (isFiles(e) && --dragDepth.current <= 0) { dragDepth.current = 0; setDragging(false); } },
    onDragOver: (e: DragEvent) => { if (!latest.current.disabled && isFiles(e)) e.preventDefault(); },
    // the depth always resets; the files are only taken when your onDrop didn't call preventDefault
    onDrop: (e: DragEvent) => { dragDepth.current = 0; setDragging(false); if (!e.defaultPrevented && e.dataTransfer?.files?.length) { e.preventDefault(); addFiles(e.dataTransfer.files); } },
  }), [addFiles, dragging]);

  return {
    ids, status, busy, disabled: !!o.disabled, disabledReason: o.disabledReason, value, setValue, models: o.models ?? [], accept: o.accept, model, setModel, captain, setCaptain,
    attachments, addFiles, removeAttachment, queue, removeQueued, editQueued,
    menu, pick, closeMenu: () => setMenu(null), announcement, say,
    /** The mentions picked from the menu that are in the text now. */
    mentions: picked.current as readonly Mention[],
    canSend, sendMode, submit, stop, inputRef,
    /** How many messages this composer has sent; parts key a send animation on it. */
    sent,
    getInputProps, getMenuProps, getOptionProps, getSendProps, getDropProps,
    focus: () => inputRef.current?.focus(),
  };
}

export type ComposerApi = ReturnType<typeof useComposer>;
