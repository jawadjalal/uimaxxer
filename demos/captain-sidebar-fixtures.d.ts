import type { Autonomy, AgentType, Captain, Mission, QueueItem, HistoryItem, Budget, Answer, MissionAction } from '@/registry/captain/ui/captain-sidebar';

export interface Snapshot {
  captain: Captain;
  missions: Mission[];
  queue: QueueItem[];
  history: HistoryItem[];
  budget: Budget;
  autonomy: Autonomy;
  roster?: AgentType[];
}
export interface SimOptions {
  seed?: number;
  /** Missions kept running; finished ones move to history and new ones start. Default 3. */
  missions?: number;
  /** Agents per mission (default: the scripted lane list for each mission). */
  agents?: number;
  /** false: generated titles instead of the scripted story. */
  story?: boolean;
  /** Chance that an agent stops to ask you. Default 0.16. */
  ask?: number;
  /** Answer any queue item left this many ms with its first option (keeps an unattended demo moving). */
  autoAnswer?: number;
  autonomy?: Autonomy;
  cap?: number;
  spent?: number;
  /** Past missions in history. Default 36. */
  history?: number;
  /** How far into its life each starting mission is, in ms. */
  ages?: number[];
  speed?: number;
  name?: string;
}
export interface Sim {
  get(): Snapshot;
  subscribe(fn: (s: Snapshot) => void): () => void;
  /** Advance the simulation by ms (for frame-by-frame recordings). */
  step(ms: number): void;
  advance(ms: number, dt?: number): void;
  /** A new mission from a brief, at the top; its words pick the lanes. Returns its id. */
  addMission(brief: string, options?: { size?: number; types?: string[]; dur?: number; spread?: number }): string;
  start(): void;
  stop(): void;
  readonly running: boolean;
  setSpeed(x: number): void;
  resolve(item: QueueItem, answer: Answer): void;
  action(missionId: string | '*', action: MissionAction): void;
  setAutonomy(a: Autonomy): void;
  setCap(cap: number): void;
  setRoster(r: AgentType[]): void;
  /** Make a working agent stop and ask you (for scripted demos). */
  ask(type?: AgentType | null, missionId?: string): void;
}
/** A deterministic, scripted simulation. No model is called and no agent runs. */
export function createSim(options?: SimOptions): Sim;
export const FIXTURES: string[];
/** Every state as a plain snapshot: 'thinking', 'asking', 'over budget', 'swarm of 1,000', … */
export function fixture(name: string): Snapshot;
