// uimaxxer · Transcript for the Vercel AI SDK, MIT. Vercel AI SDK adapter. Turns useChat's UIMessage[] into transcript messages, and draws tool calls as blocks.
// It has no dependency on `ai`: the types below are the structural shape of UIMessage parts (AI SDK 5 and later).
import type { ActionEvent, Block, BuiltinBlockType, CaptainMessage, Message, State } from "@/registry/captain/ui/transcript-types";

export interface UIPartLike {
  type: string;
  text?: string;
  state?: string;
  toolCallId?: string;
  toolName?: string;
  input?: unknown;
  output?: unknown;
  errorText?: string;
  id?: string;
  data?: unknown;
  /** A streamed, not-yet-final tool output (an async generator execute). */
  preliminary?: boolean;
}
export interface UIMessageLike { id: string; role: 'user' | 'assistant' | 'system' | (string & {}); parts?: UIPartLike[] }
export type ChatStatus = 'submitted' | 'streaming' | 'ready' | 'error' | (string & {});

/** A tool call, as the adapter hands it to your own mapping. */
export interface ToolCall { id: string; name: string; state: string; input: unknown; output: unknown; errorText?: string; preliminary?: boolean }
export interface FromUIMessagesOptions {
  /** useChat's status, so the last turn shows Thinking, Agents working or Done. */
  status?: ChatStatus;
  /** The Captain's name on its turns. */
  name?: string;
  /**
   * Draw a tool call your own way. Return a block, several, or null to hide it. Tools named after a built-in
   * block (plan, swarm, diff, files, terminal, preview, tests, timeline, conflict, choice, cost, diagram)
   * need no mapping: their input is the block, and their output is merged over it.
   */
  tools?: Record<string, (call: ToolCall) => Block | Block[] | null>;
  /** Tools that wait on a person (no execute on the server) and so read as 'waiting' until answered. Default: plan, choice, conflict. */
  interactive?: string[];
  /** How a tool with no mapping is drawn: 'tool' shows its arguments and result as JSON that unfolds while it streams; 'terminal' shows a one-line call and its output, as captain-transcript 1.0 did. Default 'tool'. */
  generic?: 'tool' | 'terminal';
}

const BUILTIN = new Set<string>(['plan', 'swarm', 'diff', 'files', 'terminal', 'preview', 'tests', 'timeline', 'conflict', 'choice', 'cost', 'diagram']);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const json = (v: unknown): string => { try { return typeof v === 'string' ? v : JSON.stringify(v, null, 2) ?? ''; } catch { return String(v); } };

function toolCall(p: UIPartLike): ToolCall | null {
  if (p.type === 'dynamic-tool') return { id: p.toolCallId || '', name: p.toolName || 'tool', state: p.state || '', input: p.input, output: p.output, errorText: p.errorText, preliminary: p.preliminary };
  if (p.type.startsWith('tool-')) return { id: p.toolCallId || '', name: p.type.slice(5), state: p.state || '', input: p.input, output: p.output, errorText: p.errorText, preliminary: p.preliminary };
  return null;
}

/** The block state for a tool call's state. */
export function toolState(state: string, interactive: boolean, preliminary?: boolean): State {
  if (preliminary) return 'working';
  if (state === 'input-streaming') return 'thinking';
  if (state === 'approval-responded') return 'working';
  if (state === 'input-available') return interactive ? 'waiting' : 'working';
  if (state === 'approval-requested') return 'waiting';
  return 'done';
}

/** One tool call as blocks: your mapping, a built-in block, or a terminal-style card showing the call and its result. */
export function toolToBlocks(c: ToolCall, o: FromUIMessagesOptions = {}): Block[] {
  const own = o.tools && o.tools[c.name];
  if (own) { const r = own(c); return r == null ? [] : Array.isArray(r) ? r : [r]; }
  const inter = (o.interactive || ['plan', 'choice', 'conflict']).includes(c.name);
  const st = toolState(c.state, inter, c.preliminary);
  if (BUILTIN.has(c.name)) {
    const out0 = obj(c.output), { action, value, ...rest } = out0;
    const b = { ...obj(c.input), ...rest, id: c.id, type: c.name as BuiltinBlockType, state: st } as Record<string, unknown>;
    // an answer from toolOutputFor: fold it back into the block
    if (action !== undefined) {
      if (c.name === 'plan' && Array.isArray(value)) b.steps = value;
      if ((c.name === 'choice' || c.name === 'conflict') && value !== undefined) b.picked = value;
    }
    fill(b);
    const out: Block[] = [b as unknown as Block];
    if (c.state === 'output-error') out.push({ id: c.id + ':err', type: 'text', text: `**${c.name} failed:** ${c.errorText || 'unknown error'}` });
    return out;
  }
  const err = c.state === 'output-error';
  if ((o.generic ?? 'tool') === 'tool') return [{
    id: c.id, type: 'tool', name: c.name, title: c.name, state: st === 'thinking' ? 'working' : st,
    args: c.input, result: c.state === 'output-denied' ? 'denied' : c.output, error: err ? c.errorText || 'error' : undefined,
  }];
  return [{
    id: c.id, type: 'terminal', title: c.name, state: st === 'thinking' ? 'working' : st,
    cmd: `${c.name}(${c.input === undefined ? '' : json(c.input).replace(/\s*\n\s*/g, ' ')})`,
    lines: err ? [c.errorText || 'error'] : c.state === 'output-denied' ? ['denied'] : c.output === undefined ? [] : json(c.output).split('\n').slice(0, 200),
    // exit 0 only once the tool has really finished; a denied call is not a success
    exit: c.state === 'output-available' && !c.preliminary ? 0 : err || c.state === 'output-denied' ? 1 : null,
  }];
}
/* a half-streamed tool input can miss arrays the bodies map over. It fills copies: the arrays and their items
   still belong to useChat's message, which is sent back to the model and may be saved */
function fill(b: Record<string, unknown>) {
  const arr = (k: string) => { b[k] = Array.isArray(b[k]) ? (b[k] as unknown[]).map(x => (x && typeof x === 'object' && !Array.isArray(x) ? { ...x } : x)) : []; };
  switch (b.type) {
    case 'plan': arr('steps'); (b.steps as Array<Record<string, unknown>>).forEach((s, i) => { s.id ??= 's' + i; s.type ??= 'build'; s.title ??= ''; }); break;
    case 'swarm': arr('lanes'); (b.lanes as Array<Record<string, unknown>>).forEach((l, i) => { l.id ??= 'l' + i; if (!Array.isArray(l.agents)) l.agents = []; }); break;
    case 'diff': arr('files'); (b.files as Array<Record<string, unknown>>).forEach(f => { if (!Array.isArray(f.hunks)) f.hunks = []; }); break;
    case 'files': arr('files'); break;
    case 'terminal': b.cmd ??= ''; break;
    case 'timeline': arr('lanes'); b.ms ??= 1; break;
    case 'choice': arr('options'); (b.options as Array<Record<string, unknown>>).forEach((x, i) => { x.id ??= String(i); x.label ??= ''; }); break;
    case 'cost': arr('items'); break;
    case 'diagram': arr('nodes'); arr('edges'); break;
    case 'conflict': { const side = (k: string) => { const s = { ...obj(b[k]) }; s.agent = { id: '?', type: 'build', ...obj(s.agent) }; s.title ??= ''; b[k] = s; }; side('a'); side('b'); b.question ??= ''; break; }
  }
}

/**
 * useChat's messages as transcript messages. User messages become your turns; assistant messages become Captain
 * turns: text → text, reasoning → thinking, tool calls → blocks, and data-<block type> parts → that block.
 */
const CACHE = new WeakMap<UIMessageLike, { k: string; o: FromUIMessagesOptions['tools']; m: Message | null; last: boolean | null }>();
export function fromUIMessages(ui: UIMessageLike[], o: FromUIMessagesOptions = {}): Message[] {
  const out: Message[] = [];
  const live = o.status === 'submitted' || o.status === 'streaming';
  let lastDep = false;
  ui.forEach((m, mi) => {
    // useChat keeps finished messages as the same objects: map each once, so unchanged turns keep their identity
    const isLast = mi === ui.length - 1;
    const k = `${isLast && live}|${o.name || ''}|${(o.interactive || []).join()}|${o.generic || ''}`, hit = CACHE.get(m);
    // a turn whose state hung on being last (a stopped run reads as working until another turn follows) is mapped again when that changes
    if (hit && hit.k === k && hit.o === o.tools && (hit.last === null || hit.last === isLast)) { if (hit.m) out.push(hit.m); return; }
    const before = out.length;
    lastDep = false;
    one(m, mi);
    CACHE.set(m, { k, o: o.tools, m: out.length > before ? out[out.length - 1]! : null, last: lastDep ? isLast : null });
  });
  function one(m: UIMessageLike, mi: number) {
    const parts = m.parts || [];
    if (m.role === 'user') { out.push({ id: m.id, role: 'you', text: parts.filter(p => p.type === 'text').map(p => p.text || '').join('\n\n') }); return; }
    if (m.role !== 'assistant') return;
    const blocks: Block[] = [];
    parts.forEach((p, i) => {
      const id = `${m.id}:${i}`;
      if (p.type === 'text') { if (p.text) blocks.push({ id, type: 'text', text: p.text, streaming: p.state === 'streaming' }); return; }
      if (p.type === 'reasoning') { if (p.text) blocks.push({ id, type: 'thinking', text: p.text, state: p.state === 'streaming' ? 'working' : 'done' }); return; }
      const c = toolCall(p);
      if (c) { blocks.push(...toolToBlocks({ ...c, id: c.id || id }, o)); return; }
      if (p.type.startsWith('data-') && BUILTIN.has(p.type.slice(5)) && p.data) {
        const b = { state: 'done', ...obj(p.data), id: p.id || id, type: p.type.slice(5) } as Record<string, unknown>;
        fill(b); blocks.push(b as unknown as Block);
      }
    });
    const last = mi === ui.length - 1;
    const waiting = blocks.some(b => b.state === 'waiting');
    const working = blocks.some(b => b.state && b.state !== 'done' && b.state !== 'waiting');
    const state: State = waiting ? 'waiting' : last && live ? (blocks.length ? 'working' : 'thinking') : working && last ? 'working' : 'done';
    if (!waiting && working) lastDep = true;
    const turn: CaptainMessage = { id: m.id, role: 'captain', state, blocks };
    if (o.name) turn.name = o.name;
    out.push(turn);
  }
  // sent, nothing back yet: show the Captain thinking
  if (o.status === 'submitted' && (!ui.length || ui[ui.length - 1]!.role === 'user')) out.push({ id: '__captain-pending', role: 'captain', state: 'thinking', blocks: [] });
  return out;
}

/** Actions that change a block while you work on it, and so answer nothing yet. */
export const DRAFT_ACTIONS = ['reorder', 'edit', 'split'];
/**
 * What to hand addToolOutput (or addToolResult on AI SDK 5) when someone acts on a waiting tool block.
 * Null if the block is not a tool call, or the action is a draft (reordering or editing a plan before approving it).
 */
export function toolOutputFor(e: ActionEvent, ui: UIMessageLike[]): { tool: string; toolCallId: string; output: { action: string; value?: unknown } } | null {
  if (DRAFT_ACTIONS.includes(e.action)) return null;
  for (let i = ui.length - 1; i >= 0; i--) for (const p of ui[i]!.parts || []) {
    const c = toolCall(p);
    if (c && c.id === e.block) return { tool: c.name, toolCallId: c.id, output: { action: e.action, ...(e.value !== undefined ? { value: e.value } : null) } };
  }
  return null;
}
