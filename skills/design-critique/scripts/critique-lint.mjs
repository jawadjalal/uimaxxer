#!/usr/bin/env node
// Checks that a critique has the shape that makes it useful. usage: node critique-lint.mjs <critique.md>
// It checks structure only. A critique can pass this and still be wrong, so the precision gate in SKILL.md still applies.
import { readFileSync } from "node:fs";

const file = process.argv[2];
if (!file) { console.error("usage: critique-lint.mjs <critique.md>"); process.exit(2); }
const text = readFileSync(file, "utf8");
const problems = [];
const words = text.split(/\s+/).filter(Boolean).length;
if (words > 600) problems.push(`${words} words. Aim for 450 or fewer. Cut the lowest rows into one 'Also' line.`);

const rows = text.split("\n").filter((l) => /^\|\s*\d+\s*\|/.test(l));
if (!rows.length) problems.push("no findings table. Use | # | Sev | Where | Evidence | Fix |.");
if (rows.length > 10) problems.push(`${rows.length} findings. Keep 10, move the rest into one 'Also' line.`);
const sevs = [];
for (const r of rows) {
  const cells = r.split("|").map((c) => c.trim());
  const sev = cells[2];
  if (!/^[0-4]$/.test(sev)) problems.push(`row ${cells[1]} has no 0 to 4 severity (got "${sev}")`);
  else sevs.push(+sev);
  if (!/\d|["\u201c]/.test(cells[4] ?? "")) problems.push(`row ${cells[1]} has no number or quote as evidence`);
  if (/\b(improve|enhance|consider|better|optimi[sz]e|polish)\b/i.test(cells[5] ?? "") && !/\d|#|px|rem|%|"/.test(cells[5] ?? "")) problems.push(`row ${cells[1]} fix is vague: "${(cells[5] ?? "").slice(0, 50)}"`);
}
for (let i = 1; i < sevs.length; i++) if (sevs[i] > sevs[i - 1]) { problems.push("findings are not ranked worst first"); break; }
if (sevs.length >= 5 && new Set(sevs).size === 1) problems.push("every finding has the same severity. Rank them.");
if (!/\btaste\b/i.test(text)) problems.push("no Taste section. Separate opinion from defects.");
if (!/not assessed/i.test(text)) problems.push("no 'Not assessed' line. Say what you could not see.");
if (!/\bverdict\b|\bhold\b|\bship\b/i.test(text)) problems.push("no verdict line (Hold or Ship).");
if (/\b(might|perhaps|maybe|could potentially|seems to)\b/i.test(text)) problems.push("hedging words found (might, perhaps, maybe, seems to). State it or cut it.");
if (/[\u2014\u2013]/.test(text)) problems.push("dash used as punctuation");

if (problems.length) { for (const p of problems) console.log("FAIL " + p); process.exit(1); }
console.log(`ok: ${rows.length} findings, ${words} words`);
