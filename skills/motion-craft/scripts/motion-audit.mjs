#!/usr/bin/env node
// Static motion audit for CSS, HTML, JSX, TSX, Vue and Svelte. No dependencies.
//   node motion-audit.mjs <file-or-dir>... [--json]
// Reads every transition and animation it can find and checks duration, easing, animated properties and reduced-motion handling.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const args = process.argv.slice(2);
const json = args.includes("--json");
const files = [];
const walk = (p) => {
  if (statSync(p).isDirectory()) {
    for (const f of readdirSync(p)) if (!["node_modules", ".git", ".next", "dist", "build"].includes(f)) walk(join(p, f));
  } else if ([".css", ".html", ".htm", ".jsx", ".tsx", ".vue", ".svelte", ".js", ".mjs", ".ts"].includes(extname(p))) files.push(p);
};
args.filter((a) => !a.startsWith("--")).forEach(walk);
if (!files.length) {
  console.error("usage: motion-audit.mjs <file-or-dir>... [--json]");
  process.exit(2);
}

const LAYOUT = /^(width|height|top|left|right|bottom|margin(-\w+)?|padding(-\w+)?|font-size|line-height|border(-\w+)?-width|max-height|min-height|gap|flex(-basis)?)$/;
const findings = [];
const durations = [];
const props = new Map();
let anyMotion = false, anyReduced = false, wills = 0;

for (const file of files) {
  const raw = readFileSync(file, "utf8");
  const line = (i) => raw.slice(0, i).split("\n").length;
  const add = (id, level, i, msg, fix) => findings.push({ file, line: line(i), id, level, msg, fix });
  if (/prefers-reduced-motion/.test(raw)) anyReduced = true;
  if (/useReducedMotion|matchMedia\([^)]*reduced-motion/.test(raw)) anyReduced = true;

  for (const m of raw.matchAll(/(?:^|[;{\s])(transition|animation)(-property|-duration|-timing-function)?\s*:\s*([^;}]+)/g)) {
    const kind = m[1], sub = m[2] ?? "", val = m[3].trim();
    anyMotion = true;
    if (sub === "-property" || (kind === "transition" && !sub)) {
      for (const part of val.split(/,(?![^()]*\))/)) {
        const name = part.trim().split(/\s+/)[0];
        if (kind === "transition" && name === "all") add("transition-all", "FAIL", m.index, "transition: all animates every property, including layout", "List the properties: transition: transform 180ms ease-out, opacity 180ms ease-out.");
        else if (name && LAYOUT.test(name)) add("layout-prop", "FAIL", m.index, `animating ${name} forces layout every frame`, "Animate transform and opacity. For size changes use grid-template-rows 0fr to 1fr or a scale.");
        else if (/^grid-template-(rows|columns)$/.test(name)) add("grid-track", "WARN", m.index, `animating ${name} is the standard accordion technique (0fr to 1fr) but still lays out every frame`, "Fine for a single small panel. Do not use it on long lists.");
        else if (name === "box-shadow" || name === "filter" || name === "backdrop-filter") add("paint-prop", "WARN", m.index, `animating ${name} repaints every frame`, "Fade an overlay pseudo-element's opacity instead.");
        if (name && /^[a-z-]+$/.test(name) && !/^(ease|linear|infinite|none|forwards|both|alternate|normal|reverse)/.test(name) && kind === "transition") props.set(name, (props.get(name) ?? 0) + 1);
      }
    }
    for (const d of val.matchAll(/(?<![\w.-])(\d*\.?\d+)(ms|s)\b/g)) {
      const ms = d[2] === "s" ? +d[1] * 1000 : +d[1];
      if (ms === 0) continue;
      const isDelay = false;
      durations.push(ms);
      if (ms > 600 && !/infinite/.test(val)) add("too-slow", "FAIL", m.index, `${ms}ms is slow for UI motion`, "Use 100 to 300 ms (up to 500 for a full-screen move).");
      else if (ms > 400 && !/infinite/.test(val)) add("slow", "WARN", m.index, `${ms}ms is long for most UI motion`, "Under 300 ms unless it crosses the whole screen.");
      else if (ms < 80 && sub !== "-delay") add("too-fast", "WARN", m.index, `${ms}ms will not be perceived as motion`, "Use at least 100 ms or remove it.");
    }
    if (/\blinear\b/.test(val) && !/infinite/.test(val)) add("linear", "WARN", m.index, "linear easing on UI motion feels mechanical", "Use cubic-bezier(0.23, 1, 0.32, 1) for entrances, ease-in-out for moves.");
    if (/\bease-in\b(?!-out)/.test(val)) add("ease-in", "WARN", m.index, "ease-in starts slow, which makes entrances feel laggy", "Entrances ease out. Use ease-in only for things that leave.");
    if (/\binfinite\b/.test(val) && !/spin|pulse|skeleton|shimmer|loader|loading|blink|cursor/i.test(raw.slice(Math.max(0, m.index - 200), m.index + 200))) add("infinite", "WARN", m.index, "infinite animation that is not a loader", "Loop only while something is genuinely in progress, and stop it when done.");
    if (/bounce|elastic|cubic-bezier\([^)]*,\s*-?\d*\.?\d+\s*,\s*[^)]*(1\.[3-9]|[2-9]\.\d)/.test(val)) add("overshoot", "WARN", m.index, "overshoot easing on a utility surface", "Keep bounce for playful moments only.");
  }
  for (const m of raw.matchAll(/scroll-behavior\s*:\s*smooth/g)) add("smooth-scroll", "WARN", m.index, "smooth scrolling needs a reduced-motion guard", "Wrap in @media (prefers-reduced-motion: no-preference).");
  for (const m of raw.matchAll(/\.animate\(\s*[\[{][\s\S]*?duration\s*:\s*(\d+)/g)) {
    anyMotion = true;
    durations.push(+m[1]);
    if (+m[1] > 600) add("too-slow", "FAIL", m.index, `${m[1]}ms WAAPI animation`, "Use 100 to 300 ms.");
  }
  for (const m of raw.matchAll(/(?:animate|transition)=\{\{[\s\S]*?duration\s*:\s*([\d.]+)/g)) {
    anyMotion = true;
    const ms = +m[1] <= 5 ? +m[1] * 1000 : +m[1];
    durations.push(ms);
    if (ms > 600) add("too-slow", "FAIL", m.index, `${ms}ms motion transition`, "Use 0.1 to 0.3 s.");
  }
  wills += (raw.match(/will-change\s*:/g) ?? []).length;
  if (/@keyframes[^{]+\{[^}]*\{[^}]*(width|height|top|left|margin)[^}]*\}/s.test(raw)) {
    const i = raw.search(/@keyframes/);
    add("keyframes-layout", "FAIL", i, "@keyframes animates a layout property", "Animate transform and opacity.");
  }
}
if (anyMotion && !anyReduced) findings.push({ file: "(all)", line: 0, id: "no-reduced-motion", level: "FAIL", msg: "motion is present but no prefers-reduced-motion handling was found", fix: "Add @media (prefers-reduced-motion: reduce) that swaps movement for a quick fade or nothing, keeping the state change visible." });
if (wills > 3) findings.push({ file: "(all)", line: 0, id: "will-change", level: "WARN", msg: `${wills} will-change declarations`, fix: "Use will-change only on the one element animating right now." });

const order = { FAIL: 0, WARN: 1 };
findings.sort((a, b) => order[a.level] - order[b.level]);
const stats = { motions: durations.length, maxMs: Math.max(0, ...durations), medianMs: durations.sort((a, b) => a - b)[Math.floor(durations.length / 2)] ?? 0, reducedMotion: anyReduced, animatedProps: Object.fromEntries(props) };
if (json) console.log(JSON.stringify({ stats, findings }, null, 2));
else {
  for (const f of findings) console.log(`${f.level} ${f.file}:${f.line} [${f.id}] ${f.msg}\n     fix: ${f.fix}`);
  console.log(`\nstats: ${JSON.stringify(stats)}`);
  const fails = findings.filter((f) => f.level === "FAIL").length;
  console.log(`${fails} FAIL, ${findings.length - fails} WARN`);
}
process.exit(findings.some((f) => f.level === "FAIL") ? 1 : 0);
