#!/usr/bin/env node
// Measures a page so a critique can cite numbers instead of impressions.
//   node measure.mjs <url|file> [--widths 1440,390] [--shots ./shots]
// Reports per width: horizontal overflow, distinct font sizes, smallest text, text contrast failures with the element, tap targets under 24px
// and 44px, measure (characters per line) of long paragraphs, heading outline, images without alt, and unnamed controls.
// Needs: npm i -D playwright
import { mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

let chromium;
try { ({ chromium } = await import("playwright")); } catch { console.error("playwright is not installed. Run: npm i -D playwright && npx playwright install chromium"); process.exit(2); }
const argv = process.argv.slice(2);
const opt = (n, d) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : d);
const target = argv.find((a) => !a.startsWith("--") && a !== opt("--widths") && a !== opt("--shots"));
if (!target) { console.error("usage: measure.mjs <url|file> [--widths 1440,390] [--shots dir]"); process.exit(2); }
const url = /^(https?|file):/.test(target) ? target : pathToFileURL(resolve(target)).href;
const shots = opt("--shots");
if (shots) mkdirSync(shots, { recursive: true });
const browser = await chromium.launch();
const report = {};
for (const width of opt("--widths", "1440,390").split(",").map(Number)) {
  const page = await browser.newPage({ viewport: { width, height: width < 600 ? 844 : 900 } });
  await page.goto(url, { waitUntil: "networkidle" });
  if (shots) await page.screenshot({ path: `${shots}/${width}.png`, fullPage: true });
  report[width] = await page.evaluate(() => {
    const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; };
    const lum = ({ r, g, b }) => [r, g, b].map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    const bgOf = (el) => { let bg = { r: 255, g: 255, b: 255 }; const chain = []; for (let e = el; e; e = e.parentElement) chain.push(e); for (const e of chain.reverse()) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) bg = { r: Math.round(c.r * c.a + bg.r * (1 - c.a)), g: Math.round(c.g * c.a + bg.g * (1 - c.a)), b: Math.round(c.b * c.a + bg.b * (1 - c.a)) }; } return bg; };
    const label = (e) => e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (e.className && typeof e.className === "string" ? "." + e.className.split(" ")[0] : "") + ' "' + (e.textContent || "").trim().slice(0, 24) + '"';
    const texts = [...document.querySelectorAll("body *")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.offsetParent !== null);
    const sizes = {}, low = [];
    for (const e of texts) {
      const cs = getComputedStyle(e), size = parseFloat(cs.fontSize);
      sizes[size] = (sizes[size] ?? 0) + 1;
      const fg = parse(cs.color);
      if (!fg) continue;
      const bg = bgOf(e), eff = { r: Math.round(fg.r * fg.a + bg.r * (1 - fg.a)), g: Math.round(fg.g * fg.a + bg.g * (1 - fg.a)), b: Math.round(fg.b * fg.a + bg.b * (1 - fg.a)) };
      const r = ratio(eff, bg), large = size >= 24 || (size >= 18.66 && +cs.fontWeight >= 700);
      if (r < (large ? 3 : 4.5)) low.push({ el: label(e), ratio: +r.toFixed(2), size });
    }
    const targets = [...document.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea,[role=button],[tabindex]")].filter((e) => e.offsetParent !== null).map((e) => ({ e, r: e.getBoundingClientRect() }));
    const small = (n) => targets.filter(({ r }) => r.width < n || r.height < n).map(({ e, r }) => label(e) + ` ${Math.round(r.width)}x${Math.round(r.height)}`);
    const measure = [...document.querySelectorAll("p,li")].filter((e) => e.textContent.trim().length > 120).map((e) => { const cs = getComputedStyle(e), ch = e.getBoundingClientRect().width / (parseFloat(cs.fontSize) * 0.5); return Math.round(ch); });
    return {
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      fontSizes: sizes, smallestText: Math.min(...Object.keys(sizes).map(Number)),
      lowContrast: low.slice(0, 12), lowContrastCount: low.length,
      tapUnder24: small(24).slice(0, 10), tapUnder44: small(44).length,
      measureChars: measure.length ? { min: Math.min(...measure), max: Math.max(...measure) } : null,
      headings: [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map((h) => h.tagName + " " + h.textContent.trim().slice(0, 40)),
      imagesNoAlt: [...document.images].filter((i) => !i.hasAttribute("alt")).length,
      unnamedControls: [...document.querySelectorAll("button,a[href],input:not([type=hidden])")].filter((e) => !(e.getAttribute("aria-label") || e.textContent.trim() || e.labels?.length || e.title)).length,
    };
  });
  await page.close();
}
await browser.close();
console.log(JSON.stringify(report, null, 2));
