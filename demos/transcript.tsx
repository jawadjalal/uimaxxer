"use client";
import { useEffect, useRef, useState } from "react";
import { CaptainTranscript, type Message } from "@/registry/captain/ui/transcript";
import { createSim, type Sim } from "@/registry/captain/ui/transcript-fixtures";
import { StreamingText } from "@/registry/pro/ui/streaming-text";
import { ToolCall } from "@/registry/pro/ui/tool-call";
import { DiffReview } from "@/registry/pro/ui/diff-review";

// The site demo dresses the free transcript in the Pro pieces; installed on its own it uses the plain renderers.
const RENDERERS = { tool: ToolCall, diff: DiffReview, stream: StreamingText };

// The passkeys run, opening on the plan with its crews. Drag a crew to resize it or a step to reorder (each edit gives you six more seconds), or let it start; that exact swarm runs.
export default function TranscriptDemo() {
  const sim = useRef<Sim | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  useEffect(() => {
    // one run per mount, so a remount (StrictMode, a tab coming back) never doubles the thread
    const s = createSim({ from: "plan", hold: 6000 });
    sim.current = s;
    const off = s.subscribe(setMessages);
    s.start();
    return () => { off(); s.stop(); };
  }, []);
  return (
    <div className="mx-auto h-[440px] w-full max-w-[680px] overflow-hidden rounded-shell bg-surface shadow-float">
      <CaptainTranscript messages={messages} onAction={(e) => sim.current?.act(e)} width={640} renderers={RENDERERS} />
    </div>
  );
}
