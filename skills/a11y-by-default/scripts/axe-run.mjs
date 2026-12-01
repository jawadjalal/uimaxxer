#!/usr/bin/env node
// Runs axe on a page, then opens each dialog or menu trigger it finds and runs axe again; prints Tab order and focus visibility.
//   node axe-run.mjs <url|file> [--json]
// Needs: npm i -D playwright axe-core. Exit 1 on any serious or critical violation or invisible focus.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

let chromium;
try { ({ chromium } = await import("playwright")); } catch { console.error("playwright is not installed. Run: npm i -D playwright axe-core && npx playwright install chromium"); process.exit(2); }
let axeSrc;
try { axeSrc = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8"); } catch { console.error("axe-core is not installed. Run: npm i -D axe-core"); process.exit(2); }
const [target] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
if (!target) { console.error("usage: axe-run.mjs <url|file> [--json]"); process.exit(2); }
const url = /^(https?|file):/.test(target) ? target : pathToFileURL(resolve(target)).href;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto(url, { waitUntil: "networkidle" });
const report = { states: {}, tabOrder: [] };
const runAxe = async (label) => {
  await page.evaluate(axeSrc);
  const r = await page.evaluate(() => axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] } }));
  report.states[label] = r.violations.map((v) => ({ id: v.id, impact: v.impact, count: v.nodes.length, help: v.help, example: v.nodes[0]?.target?.join(" ") }));
};
await runAxe("initial");

const triggers = await page.locator("button:visible, [aria-haspopup]:visible, [aria-expanded]:visible").evaluateAll((els) => els.slice(0, 8).map((e) => e.textContent.trim().slice(0, 30) || e.getAttribute("aria-label") || e.tagName));
for (let i = 0; i < triggers.length; i++) {
  await page.goto(url, { waitUntil: "load" });
  const b = page.locator("button:visible, [aria-haspopup]:visible, [aria-expanded]:visible").nth(i);
  await b.focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(250);
  if (await page.locator("[role=dialog]:visible, dialog[open], [role=menu]:visible, [role=listbox]:visible").count()) await runAxe("after: " + triggers[i]);
}

await page.goto(url, { waitUntil: "load" });
await page.keyboard.press("Tab");
for (let i = 0; i < 80; i++) {
  const s = await page.evaluate(() => {
    const e = document.activeElement;
    if (!e || e === document.body) return null;
    const cs = getComputedStyle(e);
    return { name: (e.getAttribute("aria-label") || e.textContent || e.value || e.id || e.tagName).trim().slice(0, 28), tag: e.tagName.toLowerCase(), ring: (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none" };
  });
  if (!s || report.tabOrder.at(-1)?.name === s.name) break;
  report.tabOrder.push(s);
  await page.keyboard.press("Tab");
}
await browser.close();

const bad = Object.values(report.states).flat().filter((v) => ["serious", "critical"].includes(v.impact));
const noRing = report.tabOrder.filter((s) => !s.ring);
if (process.argv.includes("--json")) console.log(JSON.stringify(report, null, 2));
else {
  for (const [state, vs] of Object.entries(report.states)) {
    console.log(`\n[${state}] ${vs.length} violation(s)`);
    for (const v of vs) console.log(`  ${["serious", "critical"].includes(v.impact) ? "FAIL" : "WARN"} ${v.id} (${v.impact}, ${v.count}) ${v.help} @ ${v.example}`);
  }
  console.log(`\nTab order (${report.tabOrder.length} stops): ${report.tabOrder.map((s) => s.name).join(" > ")}`);
  for (const s of noRing) console.log(`  FAIL no visible focus style on <${s.tag}> "${s.name}"`);
  if (!report.tabOrder.length) console.log("  FAIL Tab reaches nothing");
}
process.exit(bad.length || noRing.length || !report.tabOrder.length ? 1 : 0);
