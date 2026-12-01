"use client";
import { useState } from "react";
import { Button, COLOURS, type Colour, type Material, type Shape } from "@/registry/captain/ui/material-button";

const MATERIALS: Material[] = ["aqua", "key", "rubber", "ink"];
const DEFAULT_SHAPE: Record<Material, Shape> = { aqua: "pill", key: "soft", rubber: "pill", ink: "square" };
type State = "rest" | "breathing" | "loading" | "disabled";
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[72px_1fr] items-center gap-3">
      <span className="text-[13px] text-ink-3">{label}</span>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">{children}</div>
    </div>
  );
}

function Opt({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-7 text-[15px] transition-colors pointer-coarse:min-h-11 ${on ? "font-medium text-ink" : "text-ink-3 hover:text-ink-2"}`}
    >
      {children}
    </button>
  );
}

// The whole button as knobs. The line under it is the exact call for what you see.
export default function MaterialButtonDemo() {
  const [material, setMaterial] = useState<Material>("aqua");
  const [colour, setColour] = useState<Colour>("sky");
  const [shape, setShape] = useState<Shape>("pill");
  const [size, setSize] = useState<"sm" | "md" | "lg">("md");
  const [state, setState] = useState<State>("breathing");
  const call =
    `<Button material="${material}" colour="${colour}"` +
    (shape !== DEFAULT_SHAPE[material] ? ` shape="${shape}"` : "") +
    (size !== "md" ? ` size="${size}"` : "") +
    (state === "rest" ? "" : ` ${state}`) +
    `>Deploy the shop</Button>`;
  return (
    <div className="mx-auto w-full max-w-[520px]">
      <div className="well grid h-[220px] place-items-center rounded-shell">
        <Button material={material} colour={colour} shape={shape} size={size} breathing={state === "breathing"} loading={state === "loading"} disabled={state === "disabled"}>
          {state === "loading" ? "Deploying" : "Deploy the shop"}
        </Button>
      </div>
      <div className="mt-5 grid gap-3">
        <Row label="Material">
          {MATERIALS.map((m) => (
            <Opt key={m} on={material === m} onClick={() => { setMaterial(m); setShape(DEFAULT_SHAPE[m]); }}>{cap(m)}</Opt>
          ))}
        </Row>
        <Row label="Colour">
          <div className="flex gap-1 pointer-coarse:gap-0">
            {(Object.keys(COLOURS) as Colour[]).map((c) => {
              const [h, ch] = COLOURS[c];
              return (
                <button key={c} type="button" aria-label={c} aria-pressed={colour === c} onClick={() => setColour(c)} className="grid size-7 place-items-center pointer-coarse:size-11">
                  <i
                    className={`block size-5 rounded-chip transition-transform duration-150 ${colour === c ? "scale-[1.2] shadow-[0_0_0_2px_var(--captain-surface),0_0_0_3.5px_var(--captain-ink)]" : "hover:scale-110"}`}
                    style={{ background: `oklch(.62 ${ch} ${h})` }}
                  />
                </button>
              );
            })}
          </div>
        </Row>
        <Row label="Shape">
          {(["square", "soft", "pill"] as Shape[]).map((s) => <Opt key={s} on={shape === s} onClick={() => setShape(s)}>{cap(s)}</Opt>)}
        </Row>
        <Row label="Size">
          {(["sm", "md", "lg"] as const).map((s) => <Opt key={s} on={size === s} onClick={() => setSize(s)}>{s.toUpperCase()}</Opt>)}
        </Row>
        <Row label="State">
          {(["rest", "breathing", "loading", "disabled"] as State[]).map((s) => <Opt key={s} on={state === s} onClick={() => setState(s)}>{cap(s)}</Opt>)}
        </Row>
      </div>
      <p className="mt-6 font-mono text-[12px] leading-[18px] break-all text-ink-3">{call}</p>
    </div>
  );
}
