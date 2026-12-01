#!/usr/bin/env node
// Audits a CSS token system. No dependencies.
//   node token-audit.mjs --tokens tokens.css [more-token-files...] --components app.css [more...] [--json]
// Token files define custom properties (:root, themes). Component files consume them.
// Checks: hardcoded values in components, undefined var() references, primitives used by components,
// theme parity, unused tokens, !important, and WCAG contrast of foreground/background token pairs in every theme.
import { readFileSync } from "node:fs";

const argv = process.argv.slice(2);
const json = argv.includes("--json");
const groups = { tokens: [], components: [] };
let cur = null;
for (const a of argv) {
  if (a === "--tokens") cur = "tokens";
  else if (a === "--components") cur = "components";
  else if (!a.startsWith("--") && cur) groups[cur].push(a);
}
if (!groups.tokens.length) {
  console.error("usage: token-audit.mjs --tokens tokens.css [...] --components app.css [...] [--json]");
  process.exit(2);
}
const read = (f) => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
const findings = [];
const add = (id, level, msg, fix, where = "") => findings.push({ id, level, msg, fix, where });

const rules = (css) => {
  const out = [];
  const re = /([^{}@]+|@[^{};]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) out.push({ sel: m[1].trim().replace(/\s+/g, " "), body: m[2], index: m.index });
  return out;
};
const lineOf = (css, i) => css.slice(0, i).split("\n").length;

const scopes = {};
const tokenCss = groups.tokens.map((f) => [f, read(f)]);
for (const [f, css] of tokenCss)
  for (const r of rules(css)) {
    for (const d of r.body.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)) {
      const scope = /^(:root|html|:host)$/.test(r.sel) ? ":root" : r.sel;
      (scopes[scope] ??= {})[d[1]] = d[2].trim();
    }
  }
const rootTokens = scopes[":root"] ?? {};
const themeNames = Object.keys(scopes).filter((s) => s !== ":root");

const isLiteral = (v) => !/var\(/.test(v);
const isColor = (v) => /^(#[0-9a-f]{3,8}|rgba?\(|hsla?\(|oklch\(|color-mix\()/i.test(v);
const primitives = new Set(Object.entries(rootTokens).filter(([k, v]) => isLiteral(v) && /-(\d{2,3}|0)$/.test(k)).map(([k]) => k));

const compCss = groups.components.map((f) => [f, read(f)]);
const used = new Set();
const defined = new Set(Object.values(scopes).flatMap((o) => Object.keys(o)));
for (const [f, css] of [...tokenCss, ...compCss]) for (const m of css.matchAll(/var\((--[\w-]+)/g)) used.add(m[1]);

for (const [f, css] of compCss) {
  for (const r of rules(css)) {
    if (/^@(keyframes|font-face)/.test(r.sel)) continue;
    for (const d of r.body.matchAll(/([\w-]+)\s*:\s*([^;]+)/g)) {
      const prop = d[1], val = d[2].trim();
      if (prop.startsWith("--")) continue;
      const where = `${f}:${lineOf(css, r.index)} ${r.sel.slice(0, 40)}`;
      if (/!important/.test(val)) add("important", "FAIL", `!important on ${prop}`, "Fix specificity or the token layering instead.", where);
      for (const c of val.matchAll(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|oklch\([^)]*\)/gi)) {
        if (/var\(/.test(val) && /color-mix|rgba?\(\s*var/.test(val)) continue;
        add("hardcoded-color", "FAIL", `${prop}: ${c[0]}`, "Reference a semantic colour token.", where);
      }
      if (/^(padding|margin|gap|row-gap|column-gap|border-radius|font-size|top|left|right|bottom|width|height|min-width|max-width)/.test(prop) && !/var\(/.test(val) && /\b\d+(\.\d+)?(px|rem|em)\b/.test(val) && !/^(0|1px|100%)/.test(val.trim()) && !/^\s*(auto|0)\b/.test(val) && !/^(width|height|min-width|max-width|top|left|right|bottom)$/.test(prop))
        add("hardcoded-scale", "WARN", `${prop}: ${val}`, "Use a space, radius or type scale token.", where);
      if (/^(transition|animation)/.test(prop) && /\b\d+(\.\d+)?m?s\b/.test(val) && !/var\(/.test(val)) add("hardcoded-motion", "WARN", `${prop}: ${val}`, "Use a duration and easing token.", where);
      for (const v of val.matchAll(/var\((--[\w-]+)/g)) {
        if (!defined.has(v[1])) add("undefined-var", "FAIL", `${v[1]} is not defined in any token file`, "Define it or fix the name.", where);
        if (primitives.has(v[1])) add("primitive-in-component", "WARN", `${v[1]} is a primitive`, "Components use semantic tokens (--color-text, --color-surface). Primitives belong behind them.", where);
      }
    }
  }
}

for (const theme of themeNames)
  for (const k of Object.keys(scopes[theme])) {
    if (!(k in rootTokens)) add("theme-new-key", "FAIL", `${theme} defines ${k}, which :root does not`, "Every theme overrides keys that :root defines, so components never see a missing token.", theme);
    if (primitives.has(k) && !/prefers-contrast/.test(theme)) add("theme-overrides-primitive", "WARN", `${theme} overrides primitive ${k}`, "Override the semantic token that points at a different primitive instead.", theme);
  }
const semanticColors = Object.entries(rootTokens).filter(([k, v]) => !primitives.has(k) && /^(var\(|#|rgb|hsl|oklch)/i.test(v) && /(bg|surface|text|border|accent|danger|success|warning|info|on-)/.test(k)).map(([k]) => k);
for (const theme of themeNames.filter((t) => /dark|theme/i.test(t) && !/contrast/i.test(t))) {
  const unmatched = semanticColors.filter((k) => !(k in scopes[theme]));
  if (unmatched.length > semanticColors.length / 2) add("theme-sparse", "WARN", `${theme} overrides only ${semanticColors.length - unmatched.length} of ${semanticColors.length} semantic colours`, "A theme that leaves colour tokens at the light value usually has unreadable pairs.", theme);
}
for (const k of defined) if (!used.has(k) && !/^--(font|text|space|radius|dur|ease|shadow|z)/.test(k) && !primitives.has(k)) add("unused-token", "WARN", `${k} is defined and never referenced`, "Delete it or use it.", "");

const parse = (c) => {
  c = c.trim();
  let m = c.match(/^#([0-9a-f]{3,8})$/i);
  if (m) { let h = m[1]; if (h.length < 6) h = [...h].map((x) => x + x).join(""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); }
  m = c.match(/^rgb\(([^)]+)\)$/i);
  return m ? m[1].split(/[ ,]+/).slice(0, 3).map(Number) : null;
};
const lum = ([r, g, b]) => [r, g, b].map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
for (const theme of [":root", ...themeNames]) {
  const env = { ...rootTokens, ...(scopes[theme] ?? {}) };
  const resolve = (v, d = 0) => (d > 8 || v === undefined ? v : v.replace(/var\((--[\w-]+)\)/g, (_, n) => resolve(env[n], d + 1) ?? ""));
  const fgs = Object.keys(env).filter((k) => /(^--(color-)?(text|ink|fg|foreground))|on-/.test(k) && !/(^|-)(bg|surface)(-|$)/.test(k) && !primitives.has(k));
  const bgs = Object.keys(env).filter((k) => /(^--(color-)?(bg|background|surface|ground|canvas|panel))/.test(k) && !primitives.has(k));
  for (const f of fgs) {
    const pairs = /on-/.test(f) ? [f.replace("on-", "")] : bgs;
    for (const b of pairs) {
      if (!(b in env)) continue;
      const fc = parse(resolve(env[f]) ?? ""), bc = parse(resolve(env[b]) ?? "");
      if (!fc || !bc) continue;
      const r = ratio(fc, bc);
      const need = /muted|subtle|disabled|placeholder/.test(f) ? 4.5 : 4.5;
      if (r < need) add("contrast", "FAIL", `${f} on ${b} is ${r.toFixed(2)}:1 in ${theme}`, "Text needs 4.5:1. Adjust the semantic token in this theme.", theme);
    }
  }
}

const order = { FAIL: 0, WARN: 1 };
findings.sort((a, b) => order[a.level] - order[b.level]);
const stats = { themes: [":root", ...themeNames], tokens: defined.size, primitives: primitives.size, hardcodedColors: findings.filter((f) => f.id === "hardcoded-color").length, hardcodedScale: findings.filter((f) => f.id === "hardcoded-scale").length };
if (json) console.log(JSON.stringify({ stats, findings }, null, 2));
else {
  for (const f of findings) console.log(`${f.level} [${f.id}] ${f.msg}${f.where ? "  @ " + f.where : ""}\n     fix: ${f.fix}`);
  const fails = findings.filter((f) => f.level === "FAIL").length;
  console.log(`\n${JSON.stringify(stats)}\n${fails} FAIL, ${findings.length - fails} WARN`);
}
process.exit(findings.some((f) => f.level === "FAIL") ? 1 : 0);
