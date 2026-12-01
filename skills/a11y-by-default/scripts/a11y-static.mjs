#!/usr/bin/env node
// Static accessibility scan for HTML, JSX, TSX, Vue and Svelte plus CSS. No dependencies.
//   node a11y-static.mjs <file-or-dir>... [--json]
// It finds the failures that are visible in source. It cannot see computed contrast or focus order, so pair it with the browser checks in SKILL.md.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const args = process.argv.slice(2);
const json = args.includes("--json");
const targets = args.filter((a) => !a.startsWith("--"));
const MARKUP = new Set([".html", ".htm", ".jsx", ".tsx", ".vue", ".svelte", ".astro"]);
const files = [];
const walk = (p) => {
  const s = statSync(p);
  if (s.isDirectory()) {
    for (const f of readdirSync(p)) if (!["node_modules", ".git", ".next", "dist", "build"].includes(f)) walk(join(p, f));
  } else if (MARKUP.has(extname(p)) || extname(p) === ".css") files.push(p);
};
targets.forEach(walk);
if (!files.length) {
  console.error("usage: a11y-static.mjs <file-or-dir>... [--json]");
  process.exit(2);
}

const findings = [];
for (const file of files) {
  const raw = readFileSync(file, "utf8");
  const text = raw.replace(/=>/g, "==");
  const line = (i) => raw.slice(0, i).split("\n").length;
  const add = (id, level, i, msg, fix) => findings.push({ file, line: line(i), id, level, msg, fix });
  const attrs = (s, n) => new RegExp("(?:^|\\s)" + n + "\\s*(?:=|$|\\s)", "i").test(s);
  const val = (s, n) => s.match(new RegExp("(?:^|\\s)" + n + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|\\{([^}]*)\\})", "i"))?.slice(1).find((x) => x !== undefined);

  if (extname(file) === ".css") {
    for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (/outline\s*:\s*(none|0)\b/.test(m[2]) && !/box-shadow|border|background|text-decoration/.test(m[2]) && !/:focus-visible/.test(m[1]))
        add("focus-removed", "FAIL", m.index, `outline removed on "${m[1].trim().slice(0, 40)}" with no replacement`, "Keep the outline or add a visible :focus-visible style (2px ring, 3:1 against its neighbours).");
    }
    continue;
  }
  if (/<html\b/i.test(text)) {
    const m = text.match(/<html\b([^>]*)>/i);
    if (m && !attrs(m[1], "lang")) add("html-lang", "FAIL", m.index, "<html> has no lang attribute", 'Add lang="en" (or the page language).');
  }
  if (/<head\b/i.test(text) && !/<title\b/i.test(text)) add("page-title", "FAIL", 0, "document has no <title>", "Add a unique <title>.");
  for (const m of text.matchAll(/<meta\b[^>]*name=["']viewport["'][^>]*>/gi))
    if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/i.test(m[0])) add("zoom-disabled", "FAIL", m.index, "viewport blocks pinch zoom", "Remove user-scalable=no and maximum-scale.");
  for (const m of text.matchAll(/<img\b([^>]*?)\/?>/gis)) {
    const a = m[1];
    if (!attrs(a, "alt") && !/\{\.\.\./.test(a)) add("img-alt", "FAIL", m.index, "<img> has no alt", 'Describe the image, or alt="" if it is decoration.');
    const alt = val(a, "alt");
    if (alt && (/\.(png|jpe?g|gif|svg|webp)$/i.test(alt) || /^(image|img|photo|picture|graphic)[\d_-]*$/i.test(alt))) add("img-alt-junk", "FAIL", m.index, `alt "${alt}" is a filename or placeholder`, "Say what the image shows or why it is there.");
  }
  for (const m of text.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)) {
    const inner = m[2].replace(/<svg[\s\S]*?<\/svg>/gi, "").replace(/<[^>]+>/g, "").replace(/\{[^}]*\}/g, "x").trim();
    if (!inner && !attrs(m[1], "aria-label") && !attrs(m[1], "aria-labelledby") && !attrs(m[1], "title")) add("button-name", "FAIL", m.index, "button has no accessible name", 'Add visible text or aria-label="Close" style label.');
  }
  for (const m of text.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const inner = m[2].replace(/<svg[\s\S]*?<\/svg>/gi, "").replace(/<img\b[^>]*alt=["'][^"']+["'][^>]*>/gi, "x").replace(/<[^>]+>/g, "").replace(/\{[^}]*\}/g, "x").trim();
    if (!inner && !attrs(m[1], "aria-label") && !attrs(m[1], "aria-labelledby")) add("link-name", "FAIL", m.index, "link has no accessible name", "Add link text or aria-label.");
    if (/^(click here|here|read more|more|learn more|link)$/i.test(inner)) add("link-vague", "WARN", m.index, `link text "${inner}" says nothing out of context`, "Name the destination: 'Pricing details'.");
  }
  const labelFor = new Set([...text.matchAll(/<label\b[^>]*\bfor=["']([^"']+)["']/gi)].map((m) => m[1]));
  for (const m of text.matchAll(/<(input|select|textarea)\b([^>]*?)\/?>/gis)) {
    const a = m[2], type = val(a, "type") ?? "text";
    if (["hidden", "submit", "button", "reset", "image"].includes(type)) continue;
    const id = val(a, "id");
    const wrapped = [...text.matchAll(/<label\b[^>]*>([\s\S]*?)<\/label>/gi)].some((l) => l[1].includes(m[0]));
    if (!(id && labelFor.has(id)) && !wrapped && !attrs(a, "aria-label") && !attrs(a, "aria-labelledby"))
      add("input-label", "FAIL", m.index, `<${m[1]}${attrs(a, "placeholder") ? " (placeholder only)" : ""}> has no label`, "Add a visible <label for> tied to the id. A placeholder is not a label.");
  }
  for (const m of text.matchAll(/\btabindex\s*=\s*["'{]?\s*([1-9]\d*)/gi)) add("tabindex-positive", "FAIL", m.index, `tabindex=${m[1]} forces a custom tab order`, "Use tabindex=0 or -1 and fix the DOM order.");
  for (const m of text.matchAll(/<(div|span|li|td|p|section)\b([^>]*)>/gi)) {
    if (/\bon[cC]lick\b/.test(m[2]) && !/\brole\s*=/.test(m[2]) && !attrs(m[2], "tabindex"))
      add("click-no-keyboard", "FAIL", m.index, `<${m[1]}> has a click handler but is not focusable and has no role`, "Use a <button>. If you cannot, add role, tabindex=0 and Enter/Space handlers.");
  }
  const heads = [...text.matchAll(/<h([1-6])\b/gi)].map((m) => ({ n: +m[1], i: m.index }));
  heads.forEach((h, k) => {
    if (k === 0 && h.n > 1) add("heading-start", "WARN", h.i, `first heading is h${h.n}, not h1`, "Start with one h1.");
    if (k > 0 && h.n - heads[k - 1].n > 1) add("heading-skip", "WARN", h.i, `heading jumps from h${heads[k - 1].n} to h${h.n}`, "Step down one level at a time.");
  });
  for (const m of text.matchAll(/<(div|section|aside)\b([^>]*\brole\s*=\s*["']dialog["'][^>]*)>/gi)) {
    if (!attrs(m[2], "aria-label") && !attrs(m[2], "aria-labelledby")) add("dialog-name", "FAIL", m.index, "role=dialog has no accessible name", "Add aria-labelledby pointing at its heading.");
    if (!/aria-modal|<dialog/i.test(m[2]) && !/Escape/.test(text)) add("dialog-escape", "FAIL", m.index, "dialog with no Escape handling found in this file", "Close on Escape, trap focus, return focus to the trigger.");
  }
  for (const m of text.matchAll(/<(video|audio)\b([^>]*)>/gi)) if (attrs(m[2], "autoplay") && !attrs(m[2], "muted")) add("autoplay", "FAIL", m.index, "media autoplays with sound", "Remove autoplay or mute it and give a pause control.");
  for (const m of text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi))
    for (const r of m[1].matchAll(/([^{}]+)\{([^{}]*)\}/g))
      if (/outline\s*:\s*(none|0)\b/.test(r[2]) && !/box-shadow|border|background|text-decoration/.test(r[2]) && !/:focus-visible/.test(r[1]))
        add("focus-removed", "FAIL", m.index, `outline removed on "${r[1].trim().slice(0, 40)}" with no replacement`, "Keep the outline or add a visible :focus-visible style.");
}

const order = { FAIL: 0, WARN: 1 };
findings.sort((a, b) => order[a.level] - order[b.level] || a.file.localeCompare(b.file) || a.line - b.line);
if (json) console.log(JSON.stringify(findings, null, 2));
else {
  for (const f of findings) console.log(`${f.level} ${f.file}:${f.line} [${f.id}] ${f.msg}\n     fix: ${f.fix}`);
  const fails = findings.filter((f) => f.level === "FAIL").length;
  console.log(`\n${fails} FAIL, ${findings.length - fails} WARN across ${files.length} file(s). Static scan only: run the browser checks for contrast, focus order and live regions.`);
}
process.exit(findings.some((f) => f.level === "FAIL") ? 1 : 0);
