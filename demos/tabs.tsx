"use client";
import { Icon } from "@/registry/captain/ui/icons";
import { Tabs } from "@/registry/captain/ui/tabs";

const FILES = [
  { path: "app/api/webhooks/stripe/route.ts", add: 28, del: 11 },
  { path: "lib/billing/idempotency.ts", add: 9, del: 2 },
  { path: "tests/webhooks.test.ts", add: 5, del: 4 },
];

const CHECKS = [
  { name: "Typecheck", time: "41s", ok: true },
  { name: "Unit tests, 312 passed", time: "1m 58s", ok: true },
  { name: "Webhook replay, 2,000 events", time: "3m 04s", ok: true },
  { name: "Preview deploy", time: "52s", ok: true },
];

const LOG = [
  ["14:02", "Reproduced the double charge with a replayed invoice.paid event"],
  ["14:06", "Added an idempotency key per Stripe event id"],
  ["14:09", "Replayed 2,000 events from yesterday: no duplicates"],
  ["14:11", "Opened the pull request and asked for review"],
];

export default function TabsDemo() {
  return (
    <div className="lifted mx-auto w-full max-w-[660px] rounded-shell p-3 pb-6 sm:p-4 sm:pb-8">
      <Tabs
        size="lg"
        aria-label="Pull request"
        defaultValue="changes"
        panelClassName="min-h-[200px] px-2 pt-3 sm:px-3"
        items={[
          {
            value: "overview",
            label: "Overview",
            content: (
              <div className="pt-1">
                <p className="text-[20px] leading-snug font-medium text-ink">Stop duplicate charges on webhook retries</p>
                <p className="mt-2 max-w-[520px] text-[15px] leading-relaxed text-ink-2">
                  Stripe retries a webhook when we answer slowly, and each retry charged again. Events are now keyed by their id, so a retry is a no-op.
                </p>
                <p className="tnum mt-5 flex flex-wrap gap-x-6 gap-y-1 text-[15px] text-ink-2">
                  <span><span className="text-ink">3</span> files</span>
                  <span><span className="text-success">+42</span> <span className="text-danger">−17</span></span>
                  <span><span className="text-ink">$0.86</span> spent</span>
                  <span><span className="text-ink">9m</span> run</span>
                </p>
              </div>
            ),
          },
          {
            value: "changes",
            label: "Files",
            content: (
              <ul className="flex flex-col gap-0.5">
                {FILES.map((f) => (
                  <li key={f.path} className="flex items-center gap-4 py-2.5 text-[15px]">
                    <span className="min-w-0 flex-1 text-ink [overflow-wrap:anywhere]">{f.path}</span>
                    <span className="tnum text-success">+{f.add}</span>
                    <span className="tnum w-9 text-right text-danger">−{f.del}</span>
                  </li>
                ))}
              </ul>
            ),
          },
          {
            value: "checks",
            label: "Checks",
            content: (
              <ul className="flex flex-col">
                {CHECKS.map((c) => (
                  <li key={c.name} className="flex items-center gap-3 py-2.5 text-[15px]">
                    <Icon name="check" className="shrink-0 text-success" />
                    <span className="flex-1 text-ink">{c.name}</span>
                    <span className="tnum text-ink-3">{c.time}</span>
                  </li>
                ))}
              </ul>
            ),
          },
          {
            value: "activity",
            label: "Log",
            content: (
              <ol className="flex flex-col">
                {LOG.map(([t, line]) => (
                  <li key={t} className="flex gap-5 py-2.5 text-[15px]">
                    <span className="tnum shrink-0 text-ink-3">{t}</span>
                    <span className="text-ink">{line}</span>
                  </li>
                ))}
              </ol>
            ),
          },
        ]}
      />
    </div>
  );
}
