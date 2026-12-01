#!/usr/bin/env node
// Proves a page is shippable: screenshots at two widths, console and network errors, horizontal overflow,
// a keyboard pass, a dialog check, and axe when it is installed. Exits 1 on any FAIL.
//   node ship-check.mjs <url> [--out ./ship-out] [--widths 1440,390] [--max-tabs 60]
// Needs: npm i -D playwright (and optionally axe-core). Local file paths work too.
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.error("playwright is not installed. Run: npm i -D playwright && npx playwright install chromium");
  process.exit(2);
}
const argv = process.argv.slice(2);
const opt = (name, d) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : d);
const target = argv.find((a) => !a.startsWith("--") && ![opt("--out"), opt("--widths"), opt("--max-tabs")].includes(a));
if (!target) {
  console.error("usage: ship-check.mjs <url|file> [--out dir] [--widths 1440,390] [--max-tabs 60]");
  process.exit(2);
}
const url = /^https?:|^file:/.test(target) ? target : pathToFileURL(resolve(target)).href;
const out = resolve(opt("--out", "./ship-out"));
const widths = opt("--widths", "1440,390").split(",").map(Number);
const maxTabs = +opt("--max-tabs", 60);
mkdirSync(out, { recursive: true });

const findings = [];
const add = (level, id, msg, fix) => findings.push({ level, id, msg, fix });
const browser = await chromium.launch();

let axeSource = null;
try { axeSource = (await import("node:fs")).readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8"); } catch {}

for (const width of widths) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 600 ? 844 : 900 }, hasTouch: width < 600 });
  const page = await ctx.newPage();
  const consoleErrors = [], bad = [];
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
  page.on("pageerror", (e) => consoleErrors.push("uncaught: " + e.message));
  page.on("requestfailed", (r) => bad.push(`${r.url()} (${r.failure()?.errorText})`));
  page.on("response", (r) => r.status() >= 400 && bad.push(`${r.url()} (${r.status()})`));
  let res;
  try {
    res = await page.goto(url, { waitUntil: "networkidle", timeout: 20000 });
  } catch (e) {
    add("FAIL", "unreachable", `could not load ${url}: ${e.message.split("\n")[0]}`, "Start the server or fix the URL, then rerun.");
    await ctx.close();
    break;
  }
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/${width}.png`, fullPage: true });
  const tag = `@${width}`;
  if (res && res.status() >= 400) add("FAIL", "http-status", `${tag} page returned ${res.status()}`, "Fix the route.");
  consoleErrors.forEach((e) => add("FAIL", "console-error", `${tag} ${e.slice(0, 140)}`, "Open the console, fix the cause. A page that ships errors is not done."));
  [...new Set(bad)].forEach((b) => add("FAIL", "failed-request", `${tag} ${b.slice(0, 140)}`, "Fix the URL or remove the reference."));
  const m = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    text: document.body.innerText.trim().length,
    lang: document.documentElement.lang,
    title: document.title,
    brokenImgs: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute("src")),
    wide: [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth + 1).slice(0, 3).map((e) => e.tagName.toLowerCase() + (e.className ? "." + String(e.className).split(" ")[0] : "")),
  }));
  if (m.overflow > 0) add("FAIL", "overflow-x", `${tag} page scrolls sideways by ${m.overflow}px. Widest: ${m.wide.join(", ")}`, "Find the element wider than the viewport and let it wrap, shrink or scroll inside its own container.");
  if (m.text < 20) add("FAIL", "blank-page", `${tag} page renders almost no text (${m.text} chars)`, "Something threw before render. Check the console findings.");
  if (width === widths[0]) {
    if (!m.lang) add("FAIL", "html-lang", "no lang attribute on <html>", 'Add lang="en".');
    if (!m.title) add("FAIL", "title", "document has no title", "Add a <title>.");
  }
  m.brokenImgs.forEach((s) => add("FAIL", "broken-image", `${tag} image did not load: ${s}`, "Fix the path or remove the image."));

  if (width === widths[0]) {
    if (axeSource) {
      await page.evaluate(axeSource);
      const ax = await page.evaluate(() => axe.run(document, { resultTypes: ["violations"] }));
      for (const v of ax.violations.filter((v) => ["serious", "critical"].includes(v.impact)))
        add("FAIL", "axe-" + v.id, `${tag} ${v.help} (${v.nodes.length} element${v.nodes.length > 1 ? "s" : ""}, ${v.impact})`, v.helpUrl);
    }
    const mouseOnly = await page.evaluate(() =>
      [...document.querySelectorAll("div,span,li,td,p,img,svg")]
        .filter((e) => getComputedStyle(e).cursor === "pointer" && !e.closest("a,button,[role=button],[role=link],[role=tab],[role=menuitem],input,select,label,summary") && !e.hasAttribute("tabindex"))
        .map((e) => (e.textContent.trim().slice(0, 24) || e.tagName.toLowerCase())).slice(0, 5));
    mouseOnly.forEach((t) => add("FAIL", "mouse-only-control", `"${t}" looks clickable but cannot be reached by keyboard`, "Make it a <button>."));

    await page.keyboard.press("Tab");
    const stops = [];
    for (let i = 0; i < maxTabs; i++) {
      const s = await page.evaluate(() => {
        const e = document.activeElement;
        if (!e || e === document.body) return null;
        const cs = getComputedStyle(e), r = e.getBoundingClientRect();
        return { tag: e.tagName.toLowerCase(), name: (e.getAttribute("aria-label") || e.textContent || e.value || e.id || "").trim().slice(0, 30), sig: [cs.outlineStyle, cs.outlineWidth, cs.boxShadow, cs.backgroundColor, cs.borderTopColor, cs.color, cs.textDecorationLine].join("|"), outline: cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0, visible: r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight };
      });
      if (!s) break;
      if (stops.length && stops.at(-1).key === s.tag + s.name) break;
      const unfocused = await page.evaluate(() => { const e = document.activeElement; e.blur(); const cs = getComputedStyle(e); const sig = [cs.outlineStyle, cs.outlineWidth, cs.boxShadow, cs.backgroundColor, cs.borderTopColor, cs.color, cs.textDecorationLine].join("|"); e.focus(); return sig; });
      stops.push({ ...s, key: s.tag + s.name, ringless: unfocused === s.sig });
      await page.keyboard.press("Tab");
    }
    writeFileSync(`${out}/tab-order.json`, JSON.stringify(stops.map(({ tag, name, ringless }) => ({ tag, name, ringless })), null, 2));
    if (!stops.length) add("FAIL", "no-tab-stops", "Tab never lands on anything", "Interactive elements must be reachable by keyboard.");
    stops.filter((s) => s.ringless).slice(0, 4).forEach((s) => add("FAIL", "focus-invisible", `focus on <${s.tag}> "${s.name}" changes nothing visible`, "Add :focus-visible { outline: 2px solid; outline-offset: 2px }."));

    const buttons = await page.locator("button:visible, [role=button]:visible, a[role=button]:visible").evaluateAll((els) => els.slice(0, 8).map((e, i) => (e.dataset.shipIdx = i, e.textContent.trim().slice(0, 24))));
    for (let i = 0; i < buttons.length; i++) {
      await page.goto(url, { waitUntil: "load" });
      const b = page.locator("button:visible, [role=button]:visible, a[role=button]:visible").nth(i);
      await b.focus();
      await page.keyboard.press("Enter").catch(() => {});
      await page.waitForTimeout(250);
      const dlg = page.locator("[role=dialog]:visible, [role=alertdialog]:visible, dialog[open], [aria-modal=true]:visible").first();
      if (!(await dlg.count())) continue;
      const inside = await page.evaluate(() => !!document.activeElement?.closest("[role=dialog],[role=alertdialog],dialog,[aria-modal=true]"));
      if (!inside) add("FAIL", "dialog-focus", `opening "${buttons[i]}" did not move focus into the dialog`, "Focus the first control or the heading when it opens.");
      await page.keyboard.press("Escape");
      await page.waitForTimeout(250);
      if (await dlg.isVisible().catch(() => false)) add("FAIL", "dialog-escape", `dialog opened by "${buttons[i]}" ignores Escape`, "Close on Escape and return focus to the trigger.");
      else {
        const back = await page.evaluate(() => document.activeElement?.textContent?.trim().slice(0, 24));
        if (back !== buttons[i]) add("WARN", "dialog-return-focus", `after Escape focus is on "${back}", not the trigger "${buttons[i]}"`, "Return focus to the element that opened it.");
      }
    }
  }
  await ctx.close();
}
await browser.close();

const fails = findings.filter((f) => f.level === "FAIL");
const body = ["# ship-check " + url, "", fails.length ? `## FAIL (${fails.length})` : "## PASS", ...findings.map((f, i) => `${i + 1}. ${f.level} [${f.id}] ${f.msg}\n   fix: ${f.fix}`), "", `Screenshots: ${widths.map((w) => out + "/" + w + ".png").join(", ")}`, "Next: show the screenshots to a fresh agent with no context and run the blind-judge questions in SKILL.md."].join("\n");
writeFileSync(`${out}/report.md`, body + "\n");
writeFileSync(`${out}/result.json`, JSON.stringify({ url, verdict: fails.length ? "FAIL" : "PASS", findings }, null, 2));
console.log(body);
process.exit(fails.length ? 1 : 0);
