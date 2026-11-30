// uimaxxer · Transcript types, MIT. The message and block shapes, shared with captain-transcript (github.com/jawadjalal/transcript).
import type { CSSProperties, ReactNode } from 'react';

/** What the Captain, or one block, is doing right now. */
export type State = 'thinking' | 'planning' | 'delegating' | 'working' | 'waiting' | 'reviewing' | 'done';
/** The agent kinds shared with the composer and the sidebar. Any other string gets a stable mark and colour. */
export type AgentType = 'review' | 'tests' | 'build' | 'research' | 'security' | 'docs' | 'design' | 'ship' | (string & {});
export interface AgentRef { id: string; type: AgentType }
export type AgentState = 'queued' | 'working' | 'needs' | 'failed' | 'done';

export interface BlockBase {
  id: string;
  /** Leave it out, or 'done', for a finished block. */
  state?: State;
  /** When this state began (ms since epoch). Live states show a timer. */
  since?: number;
  /** A title for the block's header. Each kind has a default. */
  title?: string;
  /** The agent that made it, shown in the header. */
  by?: AgentRef | AgentRef[] | null;
  /** While delegating: who it is being handed to. */
  to?: AgentRef | AgentRef[];
  /** Start folded to its header. */
  folded?: boolean;
}
export interface TextBlock extends BlockBase { type: 'text'; text: string; streaming?: boolean }
export interface ThinkingBlock extends BlockBase { type: 'thinking'; text: string; ms?: number }
export interface PlanStep { id: string; title: string; type: AgentType; agents?: number }
export interface PlanBlock extends BlockBase { type: 'plan'; steps: PlanStep[] }
export interface SwarmAgent extends AgentRef { state: AgentState; step?: string; ms?: number }
export interface SwarmLane { id: string; title: string; agents: SwarmAgent[] }
export interface SwarmAsk { from: AgentRef; text: string; options: string[] }
export interface SwarmBlock extends BlockBase { type: 'swarm'; lanes: SwarmLane[]; ask?: SwarmAsk | null }
export type DiffLine = [' ' | '+' | '-', string];
export interface DiffHunk { at?: [number, number]; skip?: number; lines: DiffLine[] }
export interface DiffFile { path: string; add?: number; del?: number; by?: AgentRef; hunks: DiffHunk[] }
export interface DiffNote { line: number; by: AgentRef; text: string }
export interface DiffBlock extends BlockBase { type: 'diff'; files: DiffFile[]; note?: DiffNote }
export interface FilesBlock extends BlockBase { type: 'files'; files: Array<Pick<DiffFile, 'path' | 'add' | 'del' | 'by'>> }
export interface TerminalBlock extends BlockBase { type: 'terminal'; cmd: string; lines?: string[]; exit?: number | null; ms?: number | null }
export interface PreviewBlock extends BlockBase {
  type: 'preview';
  url?: string;
  /** An image URL or any React node. With both, a slider sits between them. */
  before?: string | ReactNode;
  after?: string | ReactNode;
  /** 0 to 1: where the slider starts. Controlled when it changes. */
  split?: number;
  /** CSS aspect-ratio of the shot. Default '16 / 10'. */
  ratio?: string;
}
export interface TestFailure { name: string; at?: string; message?: string }
export interface TestsBlock extends BlockBase {
  type: 'tests';
  passed?: number; failed?: number; skipped?: number; ms?: number | null;
  /** One letter per test: p passed, f failed, s skipped, r not run yet. */
  cases?: string;
  failures?: TestFailure[];
}
export interface TimelineSpan { t0: number; t1: number; label?: string; state?: 'failed' | 'waiting' | 'idle' }
export interface TimelineBlock extends BlockBase { type: 'timeline'; ms: number; now?: number; lanes: Array<{ agent: AgentRef; spans: TimelineSpan[] }> }
export interface ConflictSide { agent: AgentRef; title: string; code?: string; lang?: string }
export interface ConflictBlock extends BlockBase { type: 'conflict'; question: string; a: ConflictSide; b: ConflictSide; options?: string[]; picked?: 'a' | 'b' | (string & {}) | null }
export interface ChoiceOption { id: string; label: string; detail?: string; cost?: string }
export interface ChoiceBlock extends BlockBase { type: 'choice'; question?: string; options: ChoiceOption[]; picked?: string | null }
export interface CostBlock extends BlockBase { type: 'cost'; spent?: number; cap?: number; tokens?: number; agents?: number; items: Array<{ type: AgentType; cost: number }> }
export interface DiagramNode { id: string; label: string; x: number; y: number; kind?: 'you' | 'new' }
export interface DiagramEdge { from: string; to: string; label?: string; hot?: boolean | number }
/** Nodes on a 0 to 100 grid. */
export interface DiagramBlock extends BlockBase { type: 'diagram'; h?: number; nodes: DiagramNode[]; edges: DiagramEdge[] }
/** A tool call drawn as its arguments and result, with the JSON unfolding as it streams. */
export interface ToolBlock extends BlockBase { type: 'tool'; name: string; args?: unknown; result?: unknown; error?: string; ms?: number | null }
/** Your own block kind: render it with the `blocks` prop. */
export interface CustomBlock extends BlockBase { type: `x-${string}`; [key: string]: unknown }

export type Block = TextBlock | ThinkingBlock | PlanBlock | SwarmBlock | DiffBlock | FilesBlock | TerminalBlock | PreviewBlock | TestsBlock | TimelineBlock | ConflictBlock | ChoiceBlock | CostBlock | DiagramBlock | ToolBlock | CustomBlock;
export type BlockType = Block['type'];
export type BuiltinBlockType = Exclude<BlockType, `x-${string}`>;

export interface YouMessage { id: string; role: 'you'; text: string; note?: string }
export interface CaptainMessage {
  id: string; role: 'captain';
  state?: State; since?: number; name?: string;
  blocks: Block[];
  /** For a finished turn: how long it took, how many agents, what it cost. */
  ms?: number | null; agents?: number; cost?: number;
}
export interface EventMessage { id: string; role: 'event'; text: string; tone?: 'bad' }
export type Message = YouMessage | CaptainMessage | EventMessage;

export interface ActionEvent {
  /** The block's id. */
  block: string;
  type: BlockType;
  /**
   * plan: approve, reorder, edit · swarm: answer · diff: accept, changes · terminal: run, always, deny ·
   * preview: ship, revert, split · tests: fix, ignore · conflict: pick · choice: pick · cost: raise, stop · diagram: approve, changes · tool: none
   */
  action: string;
  value?: unknown;
}

/** Props every block body gets. */
export interface BlockProps<B extends Block = Block> {
  block: B;
  /** The block's state, resolved (never undefined). */
  state: State;
  /** The state of the turn it sits in. */
  turn: State;
  act: (action: string, value?: unknown) => void;
}

export type Theme = 'light' | 'dark' | 'system';

export interface TranscriptProps {
  /** Controlled: the whole conversation. Give a message a new object only when it changes. */
  messages?: Message[];
  /** Uncontrolled: the first messages. Add more with the ref handle's append and update. */
  defaultMessages?: Message[];
  onAction?: (e: ActionEvent) => void;
  /** Leave it out to follow the page (.dark or [data-theme] on an ancestor). 'system' follows the OS. */
  theme?: Theme;
  /** Sets --captain-accent on this transcript. */
  accent?: string;
  /** The Captain's name in its turns. */
  name?: string;
  /** Reading column in px. Default 760. */
  width?: number;
  /** Extra px drawn above and below the screen. Default 800. */
  overscan?: number;
  /** Swap the pieces inside built-in blocks: tool calls, the diff you review, and streamed replies. Each defaults to a light rendering on the theme tokens. */
  renderers?: Renderers;
  /** Render your own block kinds, or replace a built-in one. */
  blocks?: Partial<Record<string, React.ComponentType<BlockProps<any>>>>;
  /** Called when someone copies a block's permalink. */
  onLink?: (blockId: string) => void;
  /** What to show with no messages. */
  empty?: ReactNode;
  /** Label for the conversation, read by screen readers. Default 'Conversation with the Captain'. */
  label?: string;
  dir?: 'ltr' | 'rtl';
  /** Kept for the captain-transcript package. uimaxxer styles with the theme's classes, so it does nothing here. */
  injectStyles?: boolean;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export interface TranscriptHandle {
  scrollToBlock(id: string, smooth?: boolean): void;
  scrollToEnd(smooth?: boolean): void;
  /** Uncontrolled only: add messages at the end. */
  append(...m: Message[]): void;
  /** Uncontrolled only: change one message by id. */
  update(id: string, patch: Partial<Message> | ((m: Message) => Message)): void;
  readonly messages: Message[];
  readonly element: HTMLDivElement | null;
}

/* ---------- renderers: swappable pieces inside the built-in blocks ---------- */
export type ToolStatus = 'running' | 'success' | 'error';
/** What the tool renderer gets for a `tool` block. */
export interface ToolRendererProps { name: string; title: ReactNode; status: ToolStatus; args?: unknown; result?: unknown; error?: ReactNode; startedAt?: number; duration?: number; className?: string }
export interface ReviewLine { type: 'add' | 'del' | 'ctx'; text: string; n?: number }
/** One hunk to accept or reject, flattened from a diff block's files. */
export interface ReviewHunk { id: string; file: string; header: string; lines: ReviewLine[] }
export type HunkVerdict = 'accepted' | 'rejected';
/** What the diff renderer gets while a diff waits on you. */
export interface DiffRendererProps { hunks: ReviewHunk[]; value?: Record<string, HunkVerdict | undefined>; onValueChange?: (v: Record<string, HunkVerdict | undefined>) => void; hint?: boolean; className?: string }
/** What the stream renderer gets for a reply that is streaming (and keeps once it ends). */
export interface StreamRendererProps { text: string; done?: boolean; className?: string }
export interface Renderers {
  tool?: React.ComponentType<ToolRendererProps>;
  diff?: React.ComponentType<DiffRendererProps>;
  stream?: React.ComponentType<StreamRendererProps>;
}
