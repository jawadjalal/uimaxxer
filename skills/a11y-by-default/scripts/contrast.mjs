#!/usr/bin/env node
// WCAG 2.2 contrast checker. No dependencies.
//   node contrast.mjs "#767676" "#ffffff"          one pair
//   node contrast.mjs --css styles.css              every rule that sets both a text colour and a background
// Exit 1 when any text pair is under 4.5:1 (3:1 for large text is reported, not assumed).
import { readFileSync } from "node:fs";

export function parseColor(s, over = [255, 255, 255]) {
  s = s.trim().toLowerCase();
  let m = s.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length <= 4) h = [...h].map((c) => c + c).join("");
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    const a = h.length === 8 ? n(6) / 255 : 1;
    return [0, 1, 2].map((i) => Math.round(n(i * 2) * a + over[i] * (1 - a)));
  }
  m = s.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    const p = m[1].split(/[ ,\/]+/).filter(Boolean).map((x) => (x.endsWith("%") ? (parseFloat(x) / 100) * 255 : parseFloat(x)));
    const a = p[3] === undefined ? 1 : p[3] > 1 ? p[3] / 255 : p[3];
    return [0, 1, 2].map((i) => Math.round(p[i] * a + over[i] * (1 - a)));
  }
  return null;
}
const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export function ratio(fg, bg) {
  const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}
const verdict = (r) => `${r.toFixed(2)}:1  text ${r >= 4.5 ? "pass" : "FAIL"}  large text ${r >= 3 ? "pass" : "FAIL"}  UI/graphics ${r >= 3 ? "pass" : "FAIL"}`;

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  if (args[0] === "--css") {
    const css = readFileSync(args[1], "utf8");
    const vars = {};
    for (const m of css.matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) vars[m[1]] ??= m[2].trim();
    const resolve = (v, d = 0) => (d > 5 ? v : v.replace(/var\((--[\w-]+)(?:,[^)]*)?\)/g, (_, n) => resolve(vars[n] ?? "", d + 1)));
    let bad = 0;
    for (const rule of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const body = rule[2];
      const fg = body.match(/(?:^|;)\s*color\s*:\s*([^;]+)/)?.[1];
      const bgv = body.match(/(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/)?.[1];
      if (!fg || !bgv) continue;
      const bg = parseColor(resolve(bgv)), f = parseColor(resolve(fg), bg ?? undefined);
      if (!f || !bg) continue;
      const r = ratio(f, bg);
      if (r < 4.5) bad++;
      console.log(`${r < 4.5 ? "FAIL" : "ok  "} ${verdict(r)}  ${rule[1].trim().replace(/\s+/g, " ")}`);
    }
    process.exit(bad ? 1 : 0);
  }
  const [fg, bg] = args.map((a) => parseColor(a));
  if (!fg || !bg) {
    console.error('usage: contrast.mjs "#fg" "#bg"  |  contrast.mjs --css file.css');
    process.exit(2);
  }
  const r = ratio(fg, bg);
  console.log(verdict(r));
  process.exit(r >= 4.5 ? 0 : 1);
}
