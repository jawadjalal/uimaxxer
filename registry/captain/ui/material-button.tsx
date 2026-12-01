"use client";
// uimaxxer · Material button, MIT. One idea: a button is an object with a pressed depth, and its material decides how it moves.
//   aqua    jelly. A five-stop OKLCH face, a gloss cap inset 3px, a screen rim light and a colour-burn rim. The press squashes it and the cap; it wobbles back once. Measured from heyclicky.com.
//   key     a keycap. The face sits on its own base and travels down into it.
//   rubber  squashes under the thumb and keeps its volume.
//   ink     the flat block. Sinks half a pixel. With colour="graphite" it is the page's own ink, so it follows light and dark.
// One spring drives all four. Colour is one base colour per button: the named ones are a hue and a chroma; accent, danger,
// graphite and paper read the --captain-* tokens. Every face, rim and base is derived from it with relative OKLCH, so a
// changed accent, a dark theme or a new radius reaches the button with no prop. Delight: the default button breathes.
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, type ButtonHTMLAttributes, type CSSProperties } from "react";

export type Material = "aqua" | "key" | "rubber" | "ink";
export type Colour = "sky" | "signal" | "moss" | "cobalt" | "graphite" | "accent" | "danger" | "paper";
export type Shape = "square" | "soft" | "pill";

export type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "color"> & {
  material?: Material;
  /** sky, signal, moss and cobalt are fixed hues. accent and danger follow your tokens; graphite is the page's ink; paper is its surface. */
  colour?: Colour;
  /** Defaults to the material's own: pill for aqua and rubber, soft for key, square for ink. Square and soft follow --captain-radius. */
  shape?: Shape;
  size?: "sm" | "md" | "lg";
  /** The default action of a screen: breathes slowly until pressed. */
  breathing?: boolean;
  /** A barber pole runs in the face and the button keeps its width while the label changes. */
  loading?: boolean;
};

/** OKLCH hue and chroma. For accent, danger, graphite and paper this only approximates a swatch: the button reads the live token. */
export const COLOURS: Record<Colour, [number, number]> = {
  sky: [250, 0.13], signal: [42, 0.19], moss: [138, 0.1], cobalt: [262, 0.23], graphite: [260, 0.012],
  accent: [42, 0.19], danger: [30, 0.17], paper: [90, 0.004],
};
const TOKEN: Partial<Record<Colour, string>> = { accent: "var(--captain-accent)", danger: "var(--captain-danger)" };
/** Light oranges read pink at aqua's lightness, so aqua runs warmer. */
const AQUA_HUE: Partial<Record<Colour, number>> = { signal: 60 };
const MATERIAL: Record<Material, { shape: Shape; face: number; k: number; c: number }> = {
  aqua: { shape: "pill", face: 0.82, k: 760, c: 15 },
  key: { shape: "soft", face: 0.55, k: 1500, c: 40 },
  rubber: { shape: "pill", face: 0.34, k: 520, c: 14 },
  ink: { shape: "square", face: 0.2, k: 1400, c: 44 },
};
const H = { sm: 32, md: 40, lg: 48 } as const;

// The rules sit in the components layer, so a utility class (mt-5, w-full) on the button still wins. --b is the base colour. Every face is oklch(from var(--b) L calc(c*k) h): the lightness is the material's, the hue and chroma are the colour's.
const CSS = `@layer components{
.umb{--press:0;--umb-light:#fff;--umb-dark:#101012;appearance:none;border:0;margin:0;padding:0 16px;cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;
  position:relative;isolation:isolate;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:max(var(--h),var(--umb-tap,0px));font:500 14px/20px var(--captain-font,ui-sans-serif,system-ui);
  letter-spacing:-.006em;white-space:nowrap;will-change:transform;outline:none;color:var(--label)}
@media (pointer:coarse){.umb{--umb-tap:44px}}
.umb[data-size=lg]:not([data-material=aqua]){font-size:16px}
.umb[data-shape=square]{border-radius:var(--captain-radius,4px)}.umb[data-shape=soft]{border-radius:calc(var(--captain-radius,4px)*2.5)}.umb[data-shape=pill]{border-radius:999px}
.umb>i{position:absolute;pointer-events:none;border-radius:inherit}
.umb>.umb-l{position:relative;z-index:2;display:inline-flex;align-items:center;gap:6px}
.umb:disabled{cursor:not-allowed}.umb[aria-busy=true]{cursor:progress}
@property --umb-breath{syntax:'<number>';inherits:true;initial-value:0}
.umb[data-material=aqua]{--al:.82;--rim:.32;--deep:calc(var(--press)*.06 + var(--umb-breath)*.045);height:max(calc(var(--h) + 4px),var(--umb-tap,0px));font-size:calc(var(--h)*.45);letter-spacing:-.03em;
  padding:0 calc(var(--h)*.55) 1px calc(var(--h)*.5);color:#000;text-shadow:0 2px 2px rgba(255,255,255,.8);overflow:hidden;transition:--umb-breath .2s;
  background:linear-gradient(oklch(from var(--b) calc(var(--al) + .145) calc(c*.15) h) 0%,oklch(from var(--b) calc(var(--al) + .105) calc(c*.35) h) 18%,
    oklch(from var(--b) calc(var(--al) - var(--deep)) calc(c*(.75 + var(--umb-breath)*.3)) h) 50%,oklch(from var(--b) calc(var(--al) - .01 - var(--deep)) calc(c*(.7 + var(--umb-breath)*.3)) h) 80%,
    oklch(from var(--b) calc(var(--al) + .02) calc(c*.62) h) 100%);
  box-shadow:inset 0 0 0 1px oklch(from var(--b) var(--rim) calc(c*1.4 + .02) h),0 calc(10px - var(--press)*6px) calc(24px - var(--press)*12px) rgba(0,0,0,.12)}
.umb[data-material=aqua][data-colour=paper]{--al:.955;--rim:.8}
.umb[data-material=aqua]::before{content:"";position:absolute;inset:0;border-radius:inherit;mix-blend-mode:screen;box-shadow:inset 0 -15px 2px -12px rgba(255,255,255,.25)}
.umb[data-material=aqua]::after{content:"";position:absolute;inset:0;border-radius:inherit;mix-blend-mode:color-burn;box-shadow:inset 0 -8px 0 4px #B3B3B3;opacity:.5}
.umb[data-material=aqua]>.umb-cap{left:calc(var(--h)*.3);right:calc(var(--h)*.3);top:3px;height:calc(var(--h)*.3 - var(--press)*4px);border-radius:999px;z-index:1;
  background:linear-gradient(rgba(255,255,255,.95),rgba(255,255,255,.35));opacity:calc(1 - var(--press)*.25)}
.umb[data-material=aqua][data-shape=square]>.umb-cap{border-radius:2px}.umb[data-material=aqua][data-shape=soft]>.umb-cap{border-radius:8px}
.umb[data-material=aqua][data-breathing]{animation:umb-breathe 2.2s ease-in-out infinite}
.umb[data-breathing]:not([data-material=aqua]){animation:umb-breathe-f 2.2s ease-in-out infinite}
@keyframes umb-breathe{50%{--umb-breath:1}}@keyframes umb-breathe-f{50%{filter:brightness(1.1)}}
.umb>.umb-pole{inset:0 -30px;border-radius:0;background:repeating-linear-gradient(106deg,color-mix(in srgb,currentColor 12%,transparent) 0 6px,transparent 6px 14px);animation:umb-pole .62s linear infinite}
.umb[data-material=aqua]>.umb-pole{background:repeating-linear-gradient(106deg,oklch(from var(--b) .6 calc(c*1.1) h/.38) 0 6px,transparent 6px 14px)}
@keyframes umb-pole{to{transform:translateX(14.56px)}}
.umb[data-material=aqua]:disabled{--b:oklch(.7 .008 260)!important;color:rgba(0,0,0,.42);text-shadow:0 1px 0 rgba(255,255,255,.7);box-shadow:inset 0 0 0 1px oklch(.62 0 0),0 2px 6px rgba(0,0,0,.06)}
.umb:not([data-material=aqua]):disabled{opacity:.42}
.umb[data-material=key]{--depth:7px;background:transparent;transform:translateY(calc(var(--depth)*-.5))}
.umb[data-material=key]>.umb-base{inset:var(--depth) 0 calc(var(--depth)*-1) 0;background:oklch(from var(--b) .42 calc(c*.9) h);z-index:-2;box-shadow:0 calc(var(--depth)*.5) 10px rgba(0,0,0,.14)}
.umb[data-material=key]>.umb-cap{inset:0;z-index:-1;background:linear-gradient(oklch(from var(--b) calc(var(--face-l) + .04) c h),oklch(from var(--b) var(--face-l) c h));
  box-shadow:inset 0 1px 0 rgba(255,255,255,.35),inset 0 -1px 0 rgba(0,0,0,.12)}
.umb[data-material=key]>.umb-cap,.umb[data-material=key]>.umb-l{will-change:transform}
.umb[data-material=key]>.umb-pole{z-index:0}
.umb[data-material=rubber]{background:radial-gradient(120% 90% at 50% 0%,oklch(from var(--b) calc(var(--face-l) + .07) c h),oklch(from var(--b) var(--face-l) c h) 60%);
  box-shadow:inset 0 1.5px 1px rgba(255,255,255,.28),inset 0 -2px 3px rgba(0,0,0,.22),0 2px 6px rgba(0,0,0,.16)}
.umb[data-material=ink]:not([data-colour=graphite]){filter:brightness(calc(1 - var(--press)*.12))}
.umb[data-material=ink]{background:oklch(from var(--b) var(--face-l) c h);box-shadow:inset 0 1px 0 rgba(255,255,255,.14),inset 0 0 0 .5px rgba(255,255,255,.08)}
.umb[data-material=ink][data-colour=graphite]{background:color-mix(in srgb,var(--captain-primary) calc(100% - var(--press)*16%),var(--captain-primary-ink));box-shadow:inset 0 1px 0 color-mix(in srgb,var(--captain-primary-ink) 22%,transparent),0 1px 2px rgba(0,0,0,.18)}
.umb[data-colour=paper]:not([data-material=aqua]){--face:var(--captain-surface)}
.umb[data-colour=paper][data-material=ink]{background:var(--face);box-shadow:inset 0 1px 0 var(--captain-highlight),inset 0 0 0 1px var(--captain-rim-strong),0 1px 2px rgba(17,18,20,.06)}
.umb[data-colour=paper][data-material=rubber]{background:var(--face);box-shadow:inset 0 1px 0 var(--captain-highlight),inset 0 -2px 3px var(--captain-rim-soft),inset 0 0 0 1px var(--captain-rim),0 1px 2px rgba(17,18,20,.06)}
.umb[data-colour=paper][data-material=key]>.umb-cap{background:var(--face);box-shadow:inset 0 1px 0 var(--captain-highlight)}
.umb[data-colour=paper][data-material=key]>.umb-base{background:var(--captain-edge)}
.umb[data-material=rubber]>.umb-cap,.umb[data-material=ink]>.umb-cap{display:none}
@media (hover:hover) and (pointer:fine){
  .umb[data-material=aqua]:hover:not(:disabled){--umb-breath:.5}
  .umb[data-material=ink][data-colour=graphite]:hover:not(:disabled){background:color-mix(in oklab,var(--captain-primary) 86%,var(--captain-primary-ink))}
  .umb[data-material=ink]:not([data-colour=graphite]):not([data-colour=paper]):hover:not(:disabled),.umb[data-material=rubber]:not([data-colour=paper]):hover:not(:disabled),.umb[data-material=key]:hover:not(:disabled)>.umb-cap{filter:brightness(1.08)}
  .umb[data-colour=paper]:not([data-material=aqua]):not([data-material=key]):hover:not(:disabled){background:color-mix(in oklab,var(--captain-surface) 92%,var(--captain-ink))}
}
.umb[data-material=ink],.umb[data-material=rubber]{overflow:hidden}
@media (prefers-reduced-motion:reduce){.umb[data-breathing],.umb>.umb-pole{animation:none!important}.umb[data-material=aqua]{transition:none}}
}
.umb:focus-visible{outline:2px solid var(--captain-ink,currentColor);outline-offset:2px}`;

/** Shared by every material button on the page; React 19 hoists and dedupes it. */
export function MaterialButtonStyles() {
  return (
    <style href="uimaxxer-material-button" precedence="medium">
      {CSS}
    </style>
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { material = "aqua", colour = "sky", shape, size = "md", breathing, loading, disabled, children, style, className, onPointerDown, onPointerUp, onPointerCancel, onKeyDown, onKeyUp, ...rest },
  ref,
) {
  const el = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => el.current!, []);
  const m = MATERIAL[material];
  const [hue, chroma] = COLOURS[colour];
  const faceL = material === "ink" && colour !== "graphite" ? (colour === "accent" ? 0.6 : 0.5) : m.face;
  const vars = {
    "--h": `${H[size]}px`,
    "--b": TOKEN[colour] ?? `oklch(.62 ${chroma} ${material === "aqua" ? (AQUA_HUE[colour] ?? hue) : hue})`,
    "--face-l": faceL,
    "--label": colour === "paper" ? "var(--captain-ink)" : material === "ink" && colour === "graphite" ? "var(--captain-primary-ink)" : faceL > 0.66 ? "var(--umb-dark)" : "var(--umb-light)",
    ...style,
  } as CSSProperties;

  // One spring for the press; each material reads it differently. Drawn with transforms, never with React state.
  const s = useRef({ p: 0, v: 0, to: 0, raf: 0, last: 0 });
  const matRef = useRef(material);
  matRef.current = material;
  const paint = useCallback(() => {
    const b = el.current;
    if (!b) return;
    const { p } = s.current;
    const q = Math.max(0, Math.min(1.2, p));
    const mat = matRef.current;
    b.style.setProperty("--press", q.toFixed(3));
    const cap = b.querySelector<HTMLElement>(".umb-cap"), lbl = b.querySelector<HTMLElement>(".umb-l");
    if (mat === "key") {
      const y = `translateY(${(q * 6).toFixed(2)}px)`;
      if (cap) cap.style.transform = y;
      if (lbl) lbl.style.transform = y;
      b.style.transform = "";
    } else {
      b.style.transform =
        mat === "rubber" ? `scale(${(1 + 0.07 * p).toFixed(4)}, ${(1 - 0.11 * p).toFixed(4)})`
        : mat === "aqua" ? `translateY(${(1.2 * p).toFixed(3)}px) scale(${(1 + 0.014 * p).toFixed(4)}, ${(1 - 0.045 * p).toFixed(4)})`
        : `translateY(${(0.5 * p).toFixed(3)}px)`;
    }
  }, []);
  const tick = useCallback((now: number) => {
    const st = s.current;
    const dt = Math.min(0.032, (now - st.last) / 1000);
    st.last = now;
    const { k, c } = MATERIAL[matRef.current];
    for (let i = 0; i < 4; i++) {
      const a = -k * (st.p - st.to) - c * st.v;
      st.v += (a * dt) / 4;
      st.p += (st.v * dt) / 4;
    }
    paint();
    if (Math.abs(st.v) < 0.01 && Math.abs(st.p - st.to) < 0.002) {
      st.p = st.to; st.v = 0; paint(); st.raf = 0;
      return;
    }
    st.raf = requestAnimationFrame(tick);
  }, [paint]);
  const go = useCallback(() => {
    const st = s.current;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { st.p = st.to; paint(); return; }
    if (!st.raf) { st.last = performance.now(); st.raf = requestAnimationFrame(tick); }
  }, [paint, tick]);
  const inert = disabled || loading;
  const down = () => { if (inert) return; s.current.to = 1; go(); };
  const up = () => { const st = s.current; if (st.to === 0) return; st.to = 0; st.v -= matRef.current === "rubber" ? 2 : 4; go(); };
  useEffect(() => () => cancelAnimationFrame(s.current.raf), []);
  useLayoutEffect(() => { s.current.p = 0; paint(); }, [material, paint]);

  // Loading keeps the width the label had, so a shorter label never makes the button jump.
  const width = useRef<number | null>(null);
  useLayoutEffect(() => {
    const b = el.current;
    if (!b) return;
    if (loading && width.current === null) { width.current = b.offsetWidth; b.style.minWidth = `${width.current}px`; }
    if (!loading) { width.current = null; b.style.minWidth = ""; }
  }, [loading]);

  return (
    <>
      <MaterialButtonStyles />
      <button
        ref={el}
        type="button"
        {...rest}
        disabled={disabled}
        aria-busy={loading || undefined}
        aria-disabled={loading || undefined}
        data-material={material}
        data-colour={colour}
        data-shape={shape ?? m.shape}
        data-size={size}
        data-breathing={breathing && !inert ? "" : undefined}
        className={["umb", className].filter(Boolean).join(" ")}
        style={vars}
        onPointerDown={(e) => { onPointerDown?.(e); if (e.button === 0) { e.currentTarget.setPointerCapture(e.pointerId); down(); } }}
        onPointerUp={(e) => { onPointerUp?.(e); up(); }}
        onPointerCancel={(e) => { onPointerCancel?.(e); up(); }}
        onLostPointerCapture={up}
        onKeyDown={(e) => { onKeyDown?.(e); if ((e.key === "Enter" || e.key === " ") && !e.repeat) down(); }}
        onKeyUp={(e) => { onKeyUp?.(e); if (e.key === "Enter" || e.key === " ") up(); }}
        onClick={(e) => { if (loading) { e.preventDefault(); return; } rest.onClick?.(e); }}
      >
        {material === "key" ? <i className="umb-base" aria-hidden="true" /> : null}
        {loading ? <i className="umb-pole" aria-hidden="true" /> : null}
        {material === "aqua" || material === "key" ? <i className="umb-cap" aria-hidden="true" /> : null}
        <span className="umb-l">{children}</span>
      </button>
    </>
  );
});
