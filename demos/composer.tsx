"use client";
import { useEffect, useRef, useState } from "react";
import { CaptainComposer, DEFAULT_CAPTAIN, type Attachment, type CaptainSettings, type ComposerStatus } from "@/registry/captain/ui/composer";

const PROMPT =
  "/plan Move the Stripe webhook in @app/api/stripe/route.ts onto the job queue, retry failed events with backoff, and have @tests-02 write the failing test first.";

const MODELS = [
  { id: "opus", label: "Opus 5.5", usd: 0.6 },
  { id: "sonnet", label: "Sonnet 5.5", usd: 0.12 },
  { id: "haiku", label: "Haiku 5.5", usd: 0.03 },
];

const TRIGGERS = [
  {
    char: "@",
    items: [
      { id: "route", label: "app/api/stripe/route.ts", kind: "file" },
      { id: "queue", label: "lib/queue.ts", kind: "file" },
      { id: "build-01", label: "build-01", kind: "agent", type: "build", description: "Writes the change" },
      { id: "tests-02", label: "tests-02", kind: "agent", type: "tests", description: "Writes and runs tests" },
      { id: "review-03", label: "review-03", kind: "agent", type: "review", description: "Reads the diff" },
    ],
  },
  {
    char: "/",
    startOnly: true,
    items: [
      { id: "plan", label: "plan", kind: "skill", description: "Write a plan before any edit" },
      { id: "review", label: "review", kind: "skill", description: "Review the open diff" },
      { id: "ship", label: "ship", kind: "skill", description: "Open a pull request" },
    ],
  },
];

// The log the person dropped in: the last hour of 504s from the webhook route.
const EVENTS = ["invoice.paid", "customer.subscription.updated", "charge.refunded", "invoice.payment_failed"];
const LOG = Array.from({ length: 140 }, (_, i) => {
  const m = String(Math.floor(i / 3) % 60).padStart(2, "0");
  return `2026-11-30T09:${m}:${String((i * 17) % 60).padStart(2, "0")}Z POST /api/stripe 504 ${EVENTS[i % 4]} handler timed out after 10000ms`;
}).join("\n");

function attachments(): Attachment[] {
  const file = new File([LOG], "stripe-webhook-504s.log", { type: "text/plain" });
  return [{ id: "log", name: file.name, size: file.size, type: file.type, file, status: "ready" }];
}

export default function ComposerDemo() {
  const [run, setRun] = useState(0);
  const [value, setValue] = useState(PROMPT);
  const [status, setStatus] = useState<ComposerStatus>("ready");
  const [captain, setCaptain] = useState<CaptainSettings>({ ...DEFAULT_CAPTAIN, enabled: false });
  const [files] = useState(attachments);
  const box = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  // Frame 0 is the typed prompt for one agent. Once it is on screen, the crew dial pulls itself out to 12, once.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let t = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect();
      t = window.setTimeout(() => setCaptain((c) => ({ ...c, enabled: true })), 2400);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); window.clearTimeout(t); };
  }, []);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  // A send runs for a few seconds, then the demo puts the prompt back so it can be tried again.
  const reset = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    setStatus("ready");
    setValue(PROMPT);
    setRun((r) => r + 1);
  };
  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));

  return (
    <div ref={box} className="mx-auto flex h-[340px] w-full max-w-[600px] flex-col justify-end">
      <CaptainComposer
        key={run}
        value={value}
        onValueChange={setValue}
        status={status}
        captain={captain}
        onCaptainChange={setCaptain}
        models={MODELS}
        defaultModel="opus"
        triggers={TRIGGERS}
        defaultAttachments={run === 0 ? files : attachments()}
        onSubmit={() => {
          setStatus("submitted");
          later(700, () => setStatus("streaming"));
          later(4200, reset);
        }}
        onStop={reset}
      />
    </div>
  );
}
