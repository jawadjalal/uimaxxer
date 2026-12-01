"use client";
import { useEffect, useRef, useState } from "react";
import { cx } from "@/registry/captain/ui/captain";
import { AGENT_STATES as STATES, AgentStatus, type AgentState } from "@/registry/captain/ui/agent-status";
import { useReducedMotion } from "motion/react";

// A small fleet, one agent per state, the way a sidebar or a run list shows them.
type Agent = { id: string; title: string; secs: number; says: Record<AgentState, string>; state: AgentState };
const SAYS = (a: string, b: string, c: string, d: string, e: string): Agent["says"] => ({ idle: "Queued", thinking: a, working: b, waiting: c, done: d, failed: e });
const AGENTS: Agent[] = [
  { id: "a", title: "Fix invoice rounding", secs: 84, state: "working", says: SAYS("Reading the failing test", "Editing billing/invoice.ts", "Wants to run pnpm db:reset", "Merged #482 into main", "Tests failed: 2 of 41") },
  { id: "b", title: "Migrate users table", secs: 312, state: "waiting", says: SAYS("Planning the migration", "Writing 0042_users.sql", "Wants to run pnpm db:reset", "Applied to staging", "Migration stopped halfway") },
  { id: "c", title: "Update the docs", secs: 151, state: "done", says: SAYS("Reading the changelog", "Editing docs/api.md", "Needs a screenshot", "Opened #490", "Build failed") },
  { id: "d", title: "Bump dependencies", secs: 47, state: "failed", says: SAYS("Checking the lockfile", "Updating 14 packages", "Major version: ok to bump?", "Merged #488", "Health check timed out") },
  { id: "e", title: "Refactor auth middleware", secs: 9, state: "thinking", says: SAYS("Mapping the callers", "Editing api/auth.ts", "Wants to rotate a secret", "Merged #491", "Typecheck failed") },
  { id: "f", title: "Nightly triage", secs: 0, state: "idle", says: SAYS("Reading new issues", "Labelling 12 issues", "Needs a priority call", "Triaged 12 issues", "Rate limited") },
];

const clock = (s: number) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
const RUNNING: AgentState[] = ["thinking", "working", "waiting"];
const next = (s: AgentState) => STATES[(STATES.indexOf(s) + 1) % STATES.length]!;

export default function AgentStatusDemo() {
  const reduce = useReducedMotion();
  const [agents, setAgents] = useState(AGENTS);
  const touched = useRef(false);
  const bump = (id: string) => setAgents((all) => all.map((a) => (a.id === id ? { ...a, state: next(a.state) } : a)));
  // One second clock: a run's elapsed time counts while it is thinking, working or waiting on you, and stops where it ended.
  useEffect(() => {
    const t = window.setInterval(() => setAgents((all) => all.map((a) => (RUNNING.includes(a.state) ? { ...a, secs: a.secs + 1 } : a))), 1000);
    return () => window.clearInterval(t);
  }, []);
  // Until someone touches it, an agent changes state every few seconds, so a visitor sees each glyph travel to the next.
  useEffect(() => {
    if (reduce) return;
    let k = 0;
    const t = window.setInterval(() => {
      if (touched.current) return;
      bump(AGENTS[k++ % AGENTS.length]!.id);
    }, 2600);
    return () => window.clearInterval(t);
  }, [reduce]);

  return (
    <ul className="mx-auto flex w-full max-w-[460px] flex-col rounded-shell border border-rim bg-surface p-1.5">
      {agents.map((a) => (
        <li key={a.id}>
          <button
            type="button"
            onClick={() => {
              touched.current = true;
              bump(a.id);
            }}
            className="group flex min-h-14 w-full items-center gap-3.5 rounded-inner px-3 text-start transition-colors hover:bg-hover active:bg-press"
          >
            <AgentStatus state={a.state} size={20} label={null} className="shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-medium text-ink">{a.title}</span>
              <span className="block truncate text-[12.5px] text-ink-3">{a.says[a.state]}</span>
            </span>
            {a.state === "waiting" ? (
              <span className="shrink-0 rounded-inner border border-rim px-2.5 py-1 text-[12.5px] font-medium text-ink transition-colors group-hover:bg-surface">Review</span>
            ) : null}
            <span className={cx("tnum w-10 shrink-0 text-end font-mono text-[12.5px]", RUNNING.includes(a.state) ? "text-ink-2" : "text-ink-3", a.state === "idle" && "opacity-0")}>{clock(a.secs)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
