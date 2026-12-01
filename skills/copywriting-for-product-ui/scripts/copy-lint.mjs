#!/usr/bin/env node
// Lints product copy for the patterns that make UI text read as generated or dishonest. No dependencies.
//   node copy-lint.mjs <file>... [--json] [--column N]   (N checks only that column of Markdown tables)
// Works on Markdown, text, JSON, HTML, JSX and TSX. Tags and code are stripped before checking.
import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const json = args.includes("--json");
const col = args.includes("--column") ? +args[args.indexOf("--column") + 1] : 0;
const files = args.filter((a, i) => !a.startsWith("--") && !(col && args[i - 1] === "--column"));
if (!files.length) {
  console.error("usage: copy-lint.mjs <file>... [--json]");
  process.exit(2);
}

const RULES = [
  ["hype", "FAIL", /\b(unleash|supercharge|revolutioni[sz]e|game-?chang\w*|cutting-edge|next-gen\w*|world-class|best-in-class|blazing(ly)?[- ]fast|lightning[- ]fast|seamless(ly)?|effortless(ly)?|empower\w*|elevate|unlock the power|the future of|10x)\b/i, "Hype word. Say what the product does."],
  ["filler-error", "FAIL", /\b(oops|uh[- ]oh|whoops|something went wrong|an error (has )?occurred|please try again later|an unexpected error)\b/i, "Error with no cause or next step. Say what failed, what state things are in, what to do."],
  ["click-here", "FAIL", /\bclick here\b/i, "Link text names the destination."],
  ["fake-stat", "FAIL", /\b\d{1,3}(,\d{3})+\+?\s+(users|developers|teams|customers|companies|engineers)\b|\b\d+(\.\d+)?x\s+(faster|more|better)\b|\b\d{2,3}%\s+(faster|more|less|fewer|cheaper)\b|\btrusted by\b|\b99\.9+%\s+uptime\b|\b(loved|used) by (thousands|millions|teams|developers)\b/i, "Invented or unsourced statistic. Cut it unless you can link the source."],
  ["testimonial", "FAIL", /["\u201c][^"\u201d]{20,}["\u201d]\s*(-|\u2014|\u2013)\s*[A-Z][a-z]+/, "Testimonial-shaped text. Only quote real, attributed people."],
  ["em-dash", "FAIL", /[\u2014\u2013]/, "Dash used as punctuation. Use a period or comma."],
  ["negative-parallel", "WARN", /\b(it'?s|this is|that'?s) not just\b|\bnot only\b[^.]{0,60}\bbut also\b|\bisn'?t just\b/i, "'Not just X, but Y' framing. State the point."],
  ["inflation", "WARN", /\b(pivotal|testament|landscape|tapestry|delve|crucial|vibrant|robust|comprehensive|holistic|streamline|leverage|utili[sz]e)\b/i, "AI vocabulary. Use the plain word."],
  ["please", "WARN", /\bplease\b/i, "'Please' in UI text adds words and no meaning. Cut it unless it softens a real inconvenience."],
  ["successfully", "WARN", /\bsuccessfully\b/i, "Cut 'successfully'. The result is the message."],
  ["vague-button", "WARN", /^\s*(submit|ok|okay|yes|no|continue|done|go|click|confirm|next|proceed)\s*[.!]?\s*$/i, "Bare button label. Verb plus object: 'Delete run', 'Save changes'."],
  ["no-data", "WARN", /^\s*(no data|nothing here|no results|empty)\.?\s*$/i, "Empty state with no reason and no next step."],
  ["curly", "WARN", /[\u2018\u2019\u201c\u201d]/, "Curly quotes. Use straight quotes in source strings."],
];

const out = [];
let exclaims = 0, total = 0;
for (const file of files) {
  const raw = readFileSync(file, "utf8");
  const stripped = raw.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/```[\s\S]*?```/g, " ").replace(/<[^>]+>/g, " ");
  let ledger = false;
  stripped.split("\n").forEach((ln, i) => {
    if (/^#+\s.*ledger/i.test(ln) || (/\bclaim\b/i.test(ln) && /\bsource\b/i.test(ln) && ln.includes("|"))) ledger = true;
    else if (ledger && !ln.includes("|") && ln.trim() && !/^#+\s.*ledger/i.test(ln)) ledger = /^#+\s/.test(ln) ? false : ledger;
    if (ledger) return;
    let cells = ln.includes("|") ? ln.split("|").map((c) => c.trim()).filter(Boolean) : [ln];
    if (col) cells = ln.includes("|") && cells[col - 1] ? [cells[col - 1]] : [];
    for (const cell of cells) {
      const s = cell.replace(/^[#>*\-\d.\s]+/, "").replace(/\*\*/g, "").trim();
      if (s.length < 2 || /^-+$/.test(s)) continue;
      total++;
      for (const [id, level, re, fix] of RULES) if (re.test(s)) out.push({ file, line: i + 1, id, level, text: s.slice(0, 90), fix });
      if (/!/.test(s) && !/!=|!\w/.test(s)) { exclaims++; out.push({ file, line: i + 1, id: "exclamation", level: "WARN", text: s.slice(0, 90), fix: "Exclamation marks read as marketing. Use a period." }); }
      if (s.split(/\s+/).length > 28) out.push({ file, line: i + 1, id: "long-sentence", level: "WARN", text: s.slice(0, 90) + "...", fix: "Over 28 words. Split it." });
    }
  });
}
if (exclaims > 2) out.push({ file: "(all)", line: 0, id: "exclamation-density", level: "FAIL", text: `${exclaims} exclamation marks`, fix: "Keep at most two in a whole product, usually none." });
out.sort((a, b) => (a.level === "FAIL" ? 0 : 1) - (b.level === "FAIL" ? 0 : 1));
const fails = out.filter((f) => f.level === "FAIL").length;
if (json) console.log(JSON.stringify({ checked: total, fails, warns: out.length - fails, findings: out }, null, 2));
else {
  for (const f of out) console.log(`${f.level} ${f.file}:${f.line} [${f.id}] "${f.text}"\n     fix: ${f.fix}`);
  console.log(`\n${total} strings checked: ${fails} FAIL, ${out.length - fails} WARN`);
}
process.exit(fails ? 1 : 0);
