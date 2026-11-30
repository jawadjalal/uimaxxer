"use client";
// uimaxxer · Loaders, MIT. Thirty-five loading states on one shared clock, so a page full of them never drifts: mount one late, scroll one away, and it still lands on the beat. Delight: drag the clock and all thirty-five scrub together, backwards too.
import { useEffect, useRef, useSyncExternalStore, type CSSProperties, type ReactElement } from "react";
import { mount, pageClock, sizeOf, type Instance, type LoaderClock, type LoaderDef, type LoaderProps } from "@/registry/captain/ui/loaders-core";
import * as D from "@/registry/captain/ui/loaders-defs";

export { createLoaderClock, pageClock, type LoaderClock, type LoaderProps, type LoaderDef, type Easing, type Motion } from "@/registry/captain/ui/loaders-core";

export interface LoaderComponentProps extends LoaderProps {
  /** Show the label as visible text beside the loader. It is always there for screen readers. */
  showLabel?: boolean;
  className?: string;
  style?: CSSProperties;
  id?: string;
}

const SR: CSSProperties = { position: "absolute", width: 1, height: 1, margin: -1, padding: 0, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };

/** Turns any loader definition into a component. The server renders a sized, labelled box; the motion mounts on the client, so nothing shifts. */
export function makeLoader<S>(def: LoaderDef<S>) {
  function Loader(props: LoaderComponentProps): ReactElement {
    const { className, style, id, showLabel, ...rest } = props;
    const art = useRef<HTMLSpanElement>(null);
    const inst = useRef<Instance | null>(null);
    const latest = useRef<LoaderProps>(rest);
    latest.current = rest;

    useEffect(() => {
      const el = art.current;
      if (!el) return;
      const i = mount(el, def, latest.current);
      inst.current = i;
      return () => { i.destroy(); inst.current = null; };
    }, []);

    const { clock, ...plain } = rest;
    const key = JSON.stringify(plain);
    useEffect(() => { inst.current?.update(latest.current); }, [key, clock]);

    const { w, h, text } = sizeOf(def, rest);
    const label = (rest.done && rest.doneLabel) || rest.label || def.label || "Loading";
    const words = rest.text == null ? label : Array.isArray(rest.text) ? rest.text.reduce((a, b) => (b.length > a.length ? b : a), "") : rest.text;
    const box: CSSProperties = text
      ? { display: "inline-block", fontSize: h / 2, lineHeight: 1, minWidth: `${words.length * 0.62}em`, minHeight: "1em" }
      : { display: "inline-block", width: w, height: h, flex: "none" };

    return (
      <span role="status" aria-live="polite" id={id} className={className ? `cl ${className}` : "cl"}
        style={{ display: "inline-flex", alignItems: "center", gap: ".5em", position: "relative", verticalAlign: "middle", ...style }}>
        <span ref={art} aria-hidden="true" className="cl-art" style={{ position: "relative", ...box }} />
        {showLabel ? <span className="cl-label">{label}</span> : <span style={SR}>{label}</span>}
      </span>
    );
  }
  Loader.displayName = def.name.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase());
  return Loader;
}

/** The clock's time and state, for your own controls. Re-renders on play, pause and set, not every frame. */
export function useLoaderClock(clock: LoaderClock = pageClock) {
  const playing = useSyncExternalStore(clock.subscribe, () => clock.playing, () => true);
  return { clock, playing };
}

/** A spark walking a lattice, lighting what it touches. */
export const Thinking = /*#__PURE__*/ makeLoader(D.thinking);
/** Lines of a page, read word by word. */
export const Reading = /*#__PURE__*/ makeLoader(D.reading);
/** A lens drifting over a field of dots. */
export const Searching = /*#__PURE__*/ makeLoader(D.searching);
/** A tree grows its options, then picks a route. */
export const Planning = /*#__PURE__*/ makeLoader(D.planning);
/** Work fans out to a ring of agents and comes back. */
export const Delegating = /*#__PURE__*/ makeLoader(D.delegating);
/** Two eyes look around, blink, then look at you. */
export const Waiting = /*#__PURE__*/ makeLoader(D.waiting);
/** Letters decode from glyphs, left to right. */
export const Scramble = /*#__PURE__*/ makeLoader(D.scramble);
/** Types, pauses like a person, backspaces, types the next. */
export const Typewriter = /*#__PURE__*/ makeLoader(D.typewriter);
/** A wave passes through the letters, one at a time. */
export const Shimmer = /*#__PURE__*/ makeLoader(D.shimmer);
/** The word shuffles itself and finds its way back. */
export const Anagram = /*#__PURE__*/ makeLoader(D.anagram);
/** Odometer digits rolling up in bursts. */
export const Counter = /*#__PURE__*/ makeLoader(D.counter);
/** A worm of braille dots for inline text. */
export const Braille = /*#__PURE__*/ makeLoader(D.braille);
/** Two ripples crossing a grid of dots. */
export const Dotfield = /*#__PURE__*/ makeLoader(D.dotfield);
/** Three tilted orbits with comet tails, in depth. */
export const Orbit = /*#__PURE__*/ makeLoader(D.orbit);
/** Squares that breathe and turn on a slow noise. */
export const Breathe = /*#__PURE__*/ makeLoader(D.breathe);
/** A halftone screen with two lights moving under it. */
export const Halftone = /*#__PURE__*/ makeLoader(D.halftone);
/** Interference drawn in characters. */
export const Ascii = /*#__PURE__*/ makeLoader(D.ascii);
/** Particles riding a turning current. */
export const Flow = /*#__PURE__*/ makeLoader(D.flow);
/** A tiny swarm following one bright leader. */
export const Flock = /*#__PURE__*/ makeLoader(D.flock);
/** A pulse of light, ordered-dithered to pixels. */
export const Dither = /*#__PURE__*/ makeLoader(D.dither);
/** A sunflower of dots, pulsing outward. */
export const Bloom = /*#__PURE__*/ makeLoader(D.bloom);
/** A vessel filling, sloshing, draining. */
export const Liquid = /*#__PURE__*/ makeLoader(D.liquid);
/** Fifteen pendulums drifting in and out of phase. */
export const Pendulum = /*#__PURE__*/ makeLoader(D.pendulum);
/** Three glass beads bouncing, squashing on landing. */
export const Beads = /*#__PURE__*/ makeLoader(D.beads);
/** A sheet folding in half, in half again, and open. */
export const Fold = /*#__PURE__*/ makeLoader(D.fold);
/** Drops of ink spreading in water. */
export const Ink = /*#__PURE__*/ makeLoader(D.ink);
/** One shape morphing from circle to squircle to flower. */
export const Squircle = /*#__PURE__*/ makeLoader(D.squircle);
/** Nested polygons stepping round, one vertex at a time. */
export const Polygon = /*#__PURE__*/ makeLoader(D.polygon);
/** A line drawing itself, then letting go. */
export const Draw = /*#__PURE__*/ makeLoader(D.draw);
/** An indeterminate bar that moves like it means it. */
export const Inchworm = /*#__PURE__*/ makeLoader(D.inchworm);
/** A card skeleton breathing in reading order. */
export const Skeleton = /*#__PURE__*/ makeLoader(D.skeleton);
/** A comet of lit ticks around a dial. */
export const Ticks = /*#__PURE__*/ makeLoader(D.ticks);
/** A 4×4 mesh of squares the palette flows across, one beat per diagonal. */
export const Mesh = /*#__PURE__*/ makeLoader(D.mesh);
/** A wobbling glass drop bending the stripes behind it. */
export const Glass = /*#__PURE__*/ makeLoader(D.glass);
/** A lit sphere made of film grain. */
export const Grain = /*#__PURE__*/ makeLoader(D.grain);

export type Group = "Agents" | "Text" | "Generative" | "Physical" | "Shapes" | "Progress" | "Shaders";
export type Knob = "palette" | "density" | "stroke" | "easing" | "text" | "progress";
export interface CatalogEntry { name: keyof typeof D.DEFS; title: string; group: Group; blurb: string; knobs: Knob[]; hero?: boolean; Component: ReturnType<typeof makeLoader> }

/** All thirty-five, in gallery order, with what each one is and which props mean something for it. */
export const CATALOG: CatalogEntry[] = [
  { name: "thinking", title: "Thinking", group: "Agents", blurb: "A spark walking a lattice, lighting what it touches.", knobs: ["palette", "density", "stroke"], hero: true, Component: Thinking },
  { name: "reading", title: "Reading", group: "Agents", blurb: "Lines of a page, read word by word.", knobs: ["palette", "density", "easing"], Component: Reading },
  { name: "searching", title: "Searching", group: "Agents", blurb: "A lens drifting over a field of dots.", knobs: ["palette", "density", "stroke"], Component: Searching },
  { name: "planning", title: "Planning", group: "Agents", blurb: "A tree grows its options, then picks a route.", knobs: ["palette", "density", "stroke", "easing"], Component: Planning },
  { name: "delegating", title: "Delegating", group: "Agents", blurb: "Work fans out to a ring of agents and comes back.", knobs: ["palette", "density", "stroke", "easing"], Component: Delegating },
  { name: "waiting", title: "Waiting on you", group: "Agents", blurb: "Two eyes look around, blink, then look at you.", knobs: ["easing"], Component: Waiting },
  { name: "scramble", title: "Scramble", group: "Text", blurb: "Letters decode from glyphs, left to right.", knobs: ["palette", "text"], Component: Scramble },
  { name: "typewriter", title: "Typewriter", group: "Text", blurb: "Types, pauses like a person, backspaces, types the next.", knobs: ["palette", "text"], Component: Typewriter },
  { name: "shimmer", title: "Shimmer", group: "Text", blurb: "A wave passes through the letters, one at a time.", knobs: ["density", "text", "easing"], Component: Shimmer },
  { name: "anagram", title: "Anagram", group: "Text", blurb: "The word shuffles itself and finds its way back.", knobs: ["palette", "text", "easing"], Component: Anagram },
  { name: "counter", title: "Counter", group: "Text", blurb: "Odometer digits rolling up in bursts.", knobs: ["palette", "easing", "progress"], Component: Counter },
  { name: "braille", title: "Braille", group: "Text", blurb: "A worm of braille dots for inline text.", knobs: ["density", "text"], Component: Braille },
  { name: "dotfield", title: "Dot field", group: "Generative", blurb: "Two ripples crossing a grid of dots.", knobs: ["palette", "density"], Component: Dotfield },
  { name: "orbit", title: "Orbit", group: "Generative", blurb: "Three tilted orbits with comet tails, in depth.", knobs: ["palette", "density", "stroke"], hero: true, Component: Orbit },
  { name: "breathe", title: "Breathing grid", group: "Generative", blurb: "Squares that breathe and turn on a slow noise.", knobs: ["palette", "density"], Component: Breathe },
  { name: "halftone", title: "Halftone", group: "Generative", blurb: "A halftone screen with two lights moving under it.", knobs: ["palette", "density"], Component: Halftone },
  { name: "ascii", title: "ASCII", group: "Generative", blurb: "Interference drawn in characters.", knobs: ["density"], Component: Ascii },
  { name: "flow", title: "Flow field", group: "Generative", blurb: "Particles riding a turning current.", knobs: ["palette", "density", "stroke"], Component: Flow },
  { name: "flock", title: "Flock", group: "Generative", blurb: "A tiny swarm following one bright leader.", knobs: ["palette", "density"], Component: Flock },
  { name: "dither", title: "Dither", group: "Generative", blurb: "A pulse of light, ordered-dithered to pixels.", knobs: ["palette", "density"], Component: Dither },
  { name: "bloom", title: "Bloom", group: "Generative", blurb: "A sunflower of dots, pulsing outward.", knobs: ["palette", "density"], Component: Bloom },
  { name: "liquid", title: "Liquid", group: "Physical", blurb: "A vessel filling, sloshing, draining.", knobs: ["palette", "stroke", "easing", "progress"], Component: Liquid },
  { name: "pendulum", title: "Pendulum wave", group: "Physical", blurb: "Fifteen pendulums drifting in and out of phase.", knobs: ["palette", "density"], hero: true, Component: Pendulum },
  { name: "beads", title: "Glass beads", group: "Physical", blurb: "Three glass beads bouncing, squashing on landing.", knobs: ["palette", "easing"], Component: Beads },
  { name: "fold", title: "Paper fold", group: "Physical", blurb: "A sheet folding in half, in half again, and open.", knobs: ["palette", "easing"], Component: Fold },
  { name: "ink", title: "Ink", group: "Physical", blurb: "Drops of ink spreading in water.", knobs: ["palette", "density"], Component: Ink },
  { name: "squircle", title: "Squircle", group: "Shapes", blurb: "One shape morphing from circle to squircle to flower.", knobs: ["palette", "easing"], Component: Squircle },
  { name: "polygon", title: "Polygons", group: "Shapes", blurb: "Nested polygons stepping round, one vertex at a time.", knobs: ["palette", "density", "stroke", "easing"], Component: Polygon },
  { name: "draw", title: "Line", group: "Shapes", blurb: "A line drawing itself, then letting go.", knobs: ["palette", "stroke", "easing", "progress"], Component: Draw },
  { name: "inchworm", title: "Inchworm", group: "Progress", blurb: "An indeterminate bar that moves like it means it.", knobs: ["palette", "easing", "progress"], Component: Inchworm },
  { name: "skeleton", title: "Skeleton", group: "Progress", blurb: "A card skeleton breathing in reading order.", knobs: ["density"], Component: Skeleton },
  { name: "ticks", title: "Dial", group: "Progress", blurb: "A comet of lit ticks around a dial.", knobs: ["palette", "density", "stroke", "progress"], Component: Ticks },
  { name: "mesh", title: "Mesh", group: "Shapes", blurb: "A 4×4 mesh of squares the palette flows across, one beat per diagonal.", knobs: ["palette", "density", "easing"], hero: true, Component: Mesh },
  { name: "glass", title: "Glass", group: "Shaders", blurb: "A wobbling glass drop bending the stripes behind it.", knobs: ["palette", "density"], Component: Glass },
  { name: "grain", title: "Grain", group: "Shaders", blurb: "A lit sphere made of film grain.", knobs: ["palette", "density"], Component: Grain },
];
