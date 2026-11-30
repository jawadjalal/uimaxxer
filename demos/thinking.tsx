"use client";
import { useEffect, useState } from "react";
import { Thinking } from "@/registry/captain/ui/thinking";

const ASK = "checkout.spec.ts is flaky again. Can you find out why?";

const REASONING = `The flaky test is checkout.spec.ts > "applies the discount once". It fails 1 run in 6.

Two requests race: applyDiscount() and refreshCart() both write cart.total. When refreshCart lands second, it overwrites the discounted total with the stale one.

Fix: make refreshCart read the server's total instead of recomputing it, and await applyDiscount before the refresh in the test. Then run the spec 50 times to be sure.`;

const ANSWER = "Found it: two requests race to write the cart total, and the refresh wins one run in six. I’ll make the refresh read the server’s total and rerun the spec 50 times.";

export default function ThinkingDemo() {
  const [n, setN] = useState(0);
  const done = n >= REASONING.length;
  useEffect(() => {
    if (done) {
      // Rest on the answer, then think again.
      const t = setTimeout(() => setN(0), 6000);
      return () => clearTimeout(t);
    }
    // Tokens arrive in uneven bursts, like a real stream.
    const t = setTimeout(() => setN((v) => Math.min(REASONING.length, v + 3 + Math.floor(Math.random() * 14))), 40 + Math.random() * 120);
    return () => clearTimeout(t);
  }, [n, done]);

  return (
    <div className="raised mx-auto flex w-full max-w-[600px] flex-col gap-4 rounded-shell p-6">
      <p className="ml-auto max-w-[80%] rounded-[10px] bg-band px-3.5 py-2.5 text-[15px] leading-[1.5] text-ink">{ASK}</p>
      <div className="flex flex-col gap-2">
        <Thinking active={!done} openWhileActive>
          {REASONING.slice(0, n)}
        </Thinking>
        <p className={`text-[15.5px] leading-[1.6] text-ink transition-opacity duration-300 ${done ? "opacity-100" : "opacity-0"}`} aria-hidden={!done}>
          {ANSWER}
        </p>
      </div>
    </div>
  );
}
