// uimaxxer core, MIT. Shared motion constants and helpers for every component.
import { useEffect, useLayoutEffect } from "react";

/** Emil's snap curve: strong ease-out. Use for anything under 300ms. */
export const EASE = [0.23, 1, 0.32, 1] as const;
/** The iOS sheet curve (Vaul). Steep start, gentle settle. */
export const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;

/** Default spring: settles in about 250ms with no visible bounce. */
export const SPRING = { type: "spring", stiffness: 560, damping: 44, mass: 0.9 } as const;
/** Spring for the end of a drag: a little bounce, because the finger applied force. */
export const SPRING_RELEASE = { type: "spring", stiffness: 420, damping: 32, mass: 0.9 } as const;
/** Layout spring for indicators and shared elements. */
export const SPRING_LAYOUT = { type: "spring", stiffness: 640, damping: 48, mass: 0.8 } as const;

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Rubber-band past an edge: the further you pull, the less it moves. */
export function rubber(overshoot: number, dimension: number, k = 0.55) {
  const sign = Math.sign(overshoot);
  const x = Math.abs(overshoot);
  return sign * (1 - 1 / ((x * k) / dimension + 1)) * dimension;
}

/** Project where a flick would come to rest, iOS deceleration rate. */
export function project(velocity: number, rate = 0.998) {
  return ((velocity / 1000) * rate) / (1 - rate);
}
