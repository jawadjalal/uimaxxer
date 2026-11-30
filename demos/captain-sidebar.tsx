"use client";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EASE } from "@/registry/captain/ui/captain";
import { Icon } from "@/registry/captain/ui/icons";
import { CaptainSidebar, Helm, STATES, type QueueItem } from "@/registry/captain/ui/captain-sidebar";
import { createSim } from "./captain-sidebar-fixtures.js";

// One scripted Captain (no model is called and no agent runs). Three questions are waiting, so the deck is the first thing you see.
function makeSim() {
  const sim = createSim({ seed: 7, ask: 0.05, spent: 8.4 });
  sim.advance(9000);
  sim.ask("tests");
  sim.ask("review");
  sim.ask("research");
  return sim;
}

type Said = { id: string; who: "you" | "captain"; text: string };

export default function CaptainSidebarDemo() {
  const [sim] = useState(makeSim);
  const snap = useSyncExternalStore(sim.subscribe, sim.get, sim.get);
  const [said, setSaid] = useState<Said[]>([]);
  const [brief, setBrief] = useState("");
  const reduce = useReducedMotion();
  const thread = useRef<HTMLDivElement>(null);

  useEffect(() => {
    sim.start();
    return () => sim.stop();
  }, [sim]);
  useEffect(() => {
    thread.current?.scrollTo({ top: thread.current.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [said.length, reduce]);

  const first = snap.missions[0];
  const lanes = useMemo(() => (first ? [...new Set(first.agents.map((a) => a.type))] : []), [first]);

  const answer = (q: QueueItem, a: string) => {
    sim.resolve(q, a);
    const words = q.kind === "approval" ? (a === "approve" ? "Approved" : "Denied") : q.kind === "conflict" ? `Keep ${a === "a" ? q.from?.id : q.vs?.id}` : a;
    setSaid((s) => [...s, { id: q.id, who: "you", text: `${q.from?.id ?? "Captain"}: ${words}` }]);
  };
  const send = () => {
    const t = brief.trim();
    if (!t) return;
    sim.addMission(t, { size: 8 });
    setSaid((s) => [...s, { id: "b" + s.length, who: "you", text: t }, { id: "c" + s.length, who: "captain", text: "On it. Reading the brief, then I will split it into lanes." }]);
    setBrief("");
  };

  return (
    <div className="lifted flex h-[440px] w-full overflow-hidden rounded-shell max-sm:h-[600px]">
      <CaptainSidebar
        {...snap}
        width={276}
        contained
        layout="panel"
        hotkeys={false}
        selected="captain"
        defaultOpen={[]}
        workspace={{ name: "Passkeys", color: "#1E45D8" }}
        workspaces={[{ name: "Passkeys", color: "#1E45D8" }, { name: "Pricing", color: "#1A7A43" }]}
        onResolve={answer}
        onMissionAction={(id, a) => sim.action(id, a)}
        onAutonomyChange={(a) => sim.setAutonomy(a)}
        onBudgetChange={(v) => sim.setCap(v)}
        className="max-sm:!w-full"
      />
      <section aria-label="Conversation with the Captain" className="hidden min-w-0 flex-1 flex-col bg-surface sm:flex">
        <header className="flex h-12 flex-none items-center gap-2 px-5">
          <h3 className="text-[13.5px] font-medium text-ink">Captain</h3>
          <span className="text-[12.5px] text-ink-3">{STATES[snap.captain.state]}</span>
        </header>
        <div ref={thread} className="min-h-0 flex-1 overflow-y-auto px-5 pb-3 [scrollbar-width:thin]">
          <div className="flex flex-col gap-4 pt-1">
            <p className="ml-auto max-w-[86%] rounded-[10px] bg-band px-3 py-2 text-[13.5px] leading-[1.5] text-ink">
              Move sign-in to passkeys. Keep the old session cookie working until the iOS app ships.
            </p>
            <div className="flex gap-2.5">
              <span className="mt-0.5"><Helm s="done" size={18} /></span>
              <p className="text-[13.5px] leading-[1.55] text-ink">
                {first ? `${first.agents.length} agents in ${lanes.length} lanes: ${lanes.join(", ")}.` : "Planning the lanes."} I will ask before anything touches main or the shared database.
              </p>
            </div>
            <AnimatePresence initial={false}>
              {said.map((m) => (
                <motion.p
                  key={m.id}
                  initial={{ opacity: 0, y: reduce ? 0 : 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: EASE }}
                  className={m.who === "you" ? "ml-auto max-w-[86%] rounded-[10px] bg-band px-3 py-2 text-[13.5px] leading-[1.5] text-ink" : "text-[13.5px] leading-[1.55] text-ink"}
                >
                  {m.text}
                </motion.p>
              ))}
            </AnimatePresence>
            <div className="flex items-center gap-2.5 text-[13px] text-ink-2">
              <Helm s={snap.captain.state} size={18} />
              <span className="min-w-0 truncate">{snap.captain.line}</span>
            </div>
          </div>
        </div>
        <form
          className="flex-none px-4 pb-4"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <label className="well flex h-11 items-center gap-2 rounded-[10px] pr-1.5 pl-3.5">
            <span className="sr-only">Tell the Captain what you need</span>
            <input
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="Tell the Captain what you need"
              className="min-w-0 flex-1 bg-transparent text-[13.5px] text-ink outline-none placeholder:text-ink-3"
            />
            <button
              type="submit"
              aria-label="Send to the Captain"
              disabled={!brief.trim()}
              className="pressable grid size-8 flex-none place-items-center rounded-[7px] bg-primary text-primary-ink outline-none focus-visible:bg-accent disabled:opacity-40"
            >
              <Icon name="enter" size={16} />
            </button>
          </label>
        </form>
      </section>
    </div>
  );
}
