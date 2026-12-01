"use client";
// uimaxxer · Hold to confirm, MIT. A key you hold down until it bottoms out: its face sinks onto its base at the speed of time while the colour wipes through it, so depth and fill both are the progress. Let go early and it springs back up; bottom out and it lands with a small thunk. Delight: the fill reports its progress, so other parts (Approval's command, a strike through a name) draw with your hold.
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { forwardRef, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { EASE, cx } from "@/registry/captain/ui/captain";
import { Icon } from "@/registry/captain/ui/icons";

type HoldToConfirmProps = {
  /** The label, e.g. "Hold to delete". */
  children: ReactNode;
  onConfirm: () => void;
  /** How long to hold, in ms. */
  duration?: number;
  /** Shown once confirmed, e.g. "Deleted". Defaults to the label. */
  doneLabel?: ReactNode;
  /** ink: the primary colour. danger: the danger colour. */
  tone?: "ink" | "danger" | "solid";
  size?: "md" | "lg";
  /** A solid primary key, for the one action that matters most. The fill sweeps over it. */
  solid?: boolean;
  /** Return to idle this many ms after confirming. null keeps it pressed down. */
  resetAfter?: number | null;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
  /** Pass your own motion value to draw with the hold without re-rendering. The key writes 0 to 1 into it: linear while held, eased on the way back. */
  progress?: MotionValue<number>;
  /** Called when a hold starts (true) and when it ends, early or complete (false). */
  onHoldChange?: (holding: boolean) => void;
};

/** How far the face travels onto its base, in px, and where a plain press already sits. */
const LIP = 2;
const PRESS = 1;
const SPRING_BACK = { type: "spring", stiffness: 760, damping: 17, mass: 0.7 } as const;
const THUNK = { type: "spring", stiffness: 900, damping: 24, mass: 0.7 } as const;

const CSS = `
.htc{--h:44px;--lip:${LIP}px;--fill:var(--captain-primary);position:relative;display:inline-flex;vertical-align:top;height:calc(var(--h) + var(--lip));padding:0;border:0;background:none;color:var(--captain-ink);font-family:inherit;font-weight:500;font-size:15px;line-height:20px;isolation:isolate;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;cursor:pointer;outline:none}
.htc[data-size=lg]{--h:52px;font-size:16px}
.htc[data-tone=danger]{--fill:var(--captain-danger)}
.htc::before{content:"";position:absolute;inset:var(--lip) 0 0;border-radius:var(--captain-radius-inner,4px);background:var(--captain-edge);z-index:-1}
.htc:focus-visible::before{outline:2px solid var(--captain-accent);outline-offset:2px}
.htc:disabled{cursor:not-allowed;opacity:.45}
.htc-face{position:relative;display:grid;place-items:center;width:100%;height:var(--h);padding:0 20px;overflow:hidden;border-radius:var(--captain-radius-inner,4px);background:var(--captain-surface);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--captain-ink) 38%,transparent),inset 0 1px 0 var(--captain-highlight);will-change:transform;transition:background-color .18s,color .18s}
@media(hover:hover) and (pointer:fine){.htc[data-state=idle]:hover:not(:disabled):not([data-solid]) .htc-face{background:color-mix(in srgb,var(--captain-surface),var(--captain-ink) 4%)}}
.htc-cell{grid-area:1/1;position:relative;display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;transition:opacity .12s}
.htc-cell[data-off]{opacity:0;visibility:hidden}
.htc-fill{position:absolute;inset:0 auto 0 0;background:color-mix(in srgb,var(--fill) 30%,transparent)}
.htc[data-solid] .htc-face{background:var(--captain-primary);color:var(--captain-primary-ink);box-shadow:none}
.htc[data-solid] .htc-fill{background:color-mix(in srgb,var(--fill) 60%,transparent)}
.htc[data-state=done] .htc-face{background:var(--captain-primary);color:var(--captain-primary-ink);box-shadow:none}
.htc[data-state=done] .htc-fill{opacity:0}
@media(prefers-reduced-motion:reduce){.htc-face,.htc-cell{transition:none}}
`;

export const HoldToConfirm = forwardRef<HTMLButtonElement, HoldToConfirmProps>(function HoldToConfirm(
  { children, onConfirm, duration = 1200, doneLabel, tone = "danger", size = "md", solid, resetAfter = 2200, disabled, className, progress, onHoldChange, ...rest },
  ref,
) {
  const own = useMotionValue(0);
  const p = progress ?? own;
  const y = useMotionValue(0);
  const reduce = useReducedMotion();
  const width = useTransform(p, (v) => `${Math.min(1, Math.max(0, v)) * 100}%`);
  const [state, setState] = useState<"idle" | "holding" | "done">("idle");
  const stateRef = useRef(state);
  stateRef.current = state;
  const anim = useRef<AnimationPlaybackControls | null>(null);
  const confirmRef = useRef(onConfirm);
  confirmRef.current = onConfirm;
  const holdRef = useRef(onHoldChange);
  holdRef.current = onHoldChange;
  const reset = useRef<ReturnType<typeof setTimeout> | null>(null);
  const origin = useRef<DOMRect | null>(null);
  const descId = useId();

  // The face sinks with the hold. With reduced motion it stays put and only the colour moves.
  useMotionValueEvent(p, "change", (v) => {
    if (stateRef.current === "holding" && !reduce) y.set(PRESS + Math.min(1, Math.max(0, v)) * (LIP - PRESS));
  });

  useEffect(() => () => {
    anim.current?.stop();
    if (reset.current) clearTimeout(reset.current);
  }, []);

  const finish = () => {
    setState("done");
    holdRef.current?.(false);
    if (!reduce) {
      y.set(LIP + 1.4);
      animate(y, LIP, THUNK);
    }
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(12);
    confirmRef.current();
    if (resetAfter === null) return;
    reset.current = setTimeout(() => {
      setState("idle");
      animate(p, 0, { duration: reduce ? 0 : 0.2, ease: EASE });
      animate(y, 0, reduce ? { duration: 0 } : SPRING_BACK);
    }, resetAfter);
  };

  const start = () => {
    if (disabled || stateRef.current !== "idle") return;
    setState("holding");
    stateRef.current = "holding";
    holdRef.current?.(true);
    if (!reduce) y.set(PRESS);
    anim.current?.stop();
    // Time passes linearly, so the fill does too. Resume from wherever a snap-back left it.
    anim.current = animate(p, 1, { duration: ((1 - p.get()) * duration) / 1000, ease: "linear", onComplete: finish });
  };

  const cancel = () => {
    if (stateRef.current !== "holding") return;
    anim.current?.stop();
    setState("idle");
    stateRef.current = "idle";
    holdRef.current?.(false);
    // Deliberate going down, near-instant coming up: the face rebounds past rest.
    anim.current = animate(p, 0, { duration: reduce ? 0.08 : 0.2, ease: EASE });
    animate(y, 0, reduce ? { duration: 0 } : SPRING_BACK);
  };

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    origin.current = e.currentTarget.getBoundingClientRect();
    start();
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const r = origin.current;
    if (!r || stateRef.current !== "holding") return;
    const slop = 24;
    if (e.clientX < r.left - slop || e.clientX > r.right + slop || e.clientY < r.top - slop || e.clientY > r.bottom + slop) cancel();
  };
  const up = () => {
    origin.current = null;
    cancel();
  };
  const keyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (!e.repeat) start();
  };
  const keyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === " " || e.key === "Enter") cancel();
  };

  const done = state === "done";
  // Both labels share one grid cell, so the key never changes width when it lands.
  const label = (
    <>
      <span className="htc-cell" data-off={done ? "" : undefined}>{children}</span>
      <span className="htc-cell" data-off={done ? undefined : ""}>
        <Icon name="check" size={size === "lg" ? 18 : 16} />
        {doneLabel ?? children}
      </span>
    </>
  );

  return (
    <button
      ref={ref}
      type="button"
      disabled={disabled}
      aria-label={rest["aria-label"]}
      aria-describedby={descId}
      data-state={state}
      data-tone={tone === "solid" ? "danger" : tone}
      data-size={size}
      data-solid={solid || tone === "solid" ? "" : undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={keyDown}
      onKeyUp={keyUp}
      onBlur={cancel}
      onContextMenu={(e) => e.preventDefault()}
      className={cx("htc", className)}
    >
      <style href="uimaxxer-hold-to-confirm" precedence="medium">{CSS}</style>
      <motion.span className="htc-face" style={{ y }}>
        <motion.span aria-hidden="true" className="htc-fill" style={{ width }} />
        {label}
      </motion.span>
      <span id={descId} className="sr-only">{done ? "Done" : `Press and hold for ${(duration / 1000).toFixed(1)} seconds`}</span>
      <span className="sr-only" aria-live="polite">{done ? "Confirmed" : ""}</span>
    </button>
  );
});
