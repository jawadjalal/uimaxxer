// A fake agent backend for exercising agent UIs. Runs in the browser (ES module) and in Node. No dependencies.
//   browser: import { play, scenario } from "./stream-fixture.mjs"; play("tool-fail", (e) => render(e), { speed: 1 });
//   node:    node stream-fixture.mjs <scenario> [--speed 4]     prints one JSON event per line with its timestamp
// Every scenario is built to break the usual UI: tokens that split a code fence, a tool that takes 12 seconds, an argument
// object that arrives in pieces, a connection that drops mid-sentence, a step that fails halfway through a long run.
// Event types: message.start, message.delta {text}, message.end, tool.start {id,name}, tool.args {id,delta}, tool.run {id},
// tool.result {id,ms,summary}, tool.error {id,ms,code,message,state}, approval.request {id,command,risk,effects},
// step {n,of,title,status}, run.error {message,state}, connection.lost, run.end.

const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

const TEXT = [
  "I found the failing test. ", "The rounding happens in `prorate()`, ", "which truncates before it multiplies.\n\n",
  "Here is the fix:\n\n", "`", "`", "`", "ts\n", "const cents = Math.round(", "amount * ratio", ");\n", "`", "``", "\n\n",
  "I will run the suite to confirm. ", "**Three** other tests exercise the same path, ", "so I will run those too.",
];

export function scenario(name, { seed = 7 } = {}) {
  const r = rng(seed);
  const out = [];
  let t = 0;
  const at = (ms, type, data = {}) => out.push({ at: (t += ms), type, ...data });
  const text = (parts) => {
    at(300, "message.start");
    for (const p of parts) at(40 + r() * 140, "message.delta", { text: p });
    at(80, "message.end");
  };
  switch (name) {
    case "happy":
      text(TEXT);
      at(400, "tool.start", { id: "t1", name: "run_tests" });
      for (const d of ['{"path":', '"src/billing"', ',"watch":false}']) at(120, "tool.args", { id: "t1", delta: d });
      at(200, "tool.run", { id: "t1" });
      at(2400, "tool.result", { id: "t1", ms: 2400, summary: "142 passed, 0 failed" });
      text(["All 142 tests pass. ", "The diff touches one file."]);
      at(200, "run.end");
      break;
    case "tool-fail":
      text(TEXT.slice(0, 6));
      at(300, "tool.start", { id: "t1", name: "run_tests" });
      at(100, "tool.args", { id: "t1", delta: '{"path":"src/billing"}' });
      at(100, "tool.run", { id: "t1" });
      at(1800, "tool.error", { id: "t1", ms: 1800, code: "EACCES", message: "Cannot write /var/run/test.lock", state: "No files were changed." });
      text(["The tests could not start because the lock file is read-only."]);
      at(100, "run.end");
      break;
    case "slow-tool":
      text(TEXT.slice(0, 3));
      at(200, "tool.start", { id: "t1", name: "install_dependencies" });
      at(100, "tool.run", { id: "t1" });
      for (let i = 1; i <= 6; i++) at(2000, "tool.progress", { id: "t1", line: `resolving package ${i * 41} of 246` });
      at(1000, "tool.result", { id: "t1", ms: 13000, summary: "246 packages installed" });
      at(100, "run.end");
      break;
    case "disconnect":
      text(TEXT.slice(0, 8));
      at(100, "message.delta", { text: "The cause is that the rounding" });
      at(500, "connection.lost");
      at(4000, "run.end", { resumed: false });
      break;
    case "approval-risky":
      text(["I need to force-push the branch to clear the bad merge."]);
      at(300, "approval.request", { id: "a1", command: "git push --force origin main", risk: "high", effects: ["Overwrites 7 commits on origin/main", "3 teammates have unpushed work on top of them", "Cannot be undone from this app"] });
      break;
    case "long-run": {
      const steps = ["Clone repo", "Install dependencies", "Read failing tests", "Locate cause", "Edit proration.ts", "Edit invoice.ts", "Run unit tests", "Run lint", "Run integration tests", "Update snapshots", "Write changelog", "Commit", "Push branch", "Open pull request"];
      steps.forEach((title, i) => {
        at(800, "step", { n: i + 1, of: steps.length, title, status: "running" });
        if (i + 1 === 9) at(1500, "step", { n: 9, of: steps.length, title, status: "failed" }), at(100, "run.error", { message: "Integration tests need DATABASE_URL, which is not set in this workspace.", state: "Steps 1 to 8 are done. 2 files edited, nothing committed." });
        else at(1200, "step", { n: i + 1, of: steps.length, title, status: "done" });
      });
      break;
    }
    default:
      throw new Error("unknown scenario: " + name + ". Try happy, tool-fail, slow-tool, disconnect, approval-risky, long-run.");
  }
  return out;
}

export function play(name, onEvent, { speed = 1, seed } = {}) {
  const timers = scenario(name, { seed }).map((e) => setTimeout(() => onEvent(e), e.at / speed));
  return () => timers.forEach(clearTimeout);
}

if (typeof process !== "undefined" && import.meta.url === `file://${process.argv[1]}`) {
  const name = process.argv[2];
  const speed = process.argv.includes("--speed") ? +process.argv[process.argv.indexOf("--speed") + 1] : 1;
  if (!name) { console.error("usage: stream-fixture.mjs <scenario> [--speed 4]"); process.exit(2); }
  const start = Date.now();
  play(name, (e) => console.log(JSON.stringify({ ms: Date.now() - start, ...e })), { speed });
}
