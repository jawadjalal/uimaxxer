import type { Meta } from "@/lib/types";

const meta: Meta = {
  slug: "material-button",
  title: "Material button",
  line: "One button, four materials, each with its own press: aqua jelly squashes and wobbles back, a keycap travels down into its base, rubber squeezes and keeps its volume, ink sinks half a pixel. Colour, shape and size are props.",
  aka: ["button", "aqua button", "keycap button", "3D button", "glossy button", "press button"],
  category: "Buttons & inputs",
  tier: "free",
  files: ["registry/captain/ui/material-button.tsx"],
  props: [
    { name: "material", type: '"aqua" | "key" | "rubber" | "ink"', default: '"aqua"', note: "The surface and its press physics." },
    { name: "colour", type: '"sky" | "signal" | "moss" | "cobalt" | "graphite"', default: '"sky"', note: "A hue and a chroma; every material builds its own face from it." },
    { name: "shape", type: '"square" | "soft" | "pill"', note: "Defaults to the material's own: pill for aqua and rubber, soft for key, square for ink." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', note: "32, 40 or 48 px tall. Aqua adds 4px for its lens: 36, 44 or 52." },
    { name: "breathing", type: "boolean", note: "The default action of a screen: it breathes slowly until pressed." },
    { name: "loading", type: "boolean", note: "A barber pole runs in the face, clicks are ignored and the width holds while the label changes." },
    { name: "...button props", type: "ButtonHTMLAttributes", note: "Everything a native button takes, including disabled and onClick." },
  ],
  keys: [["Enter or Space", "Press, with the material's own physics"]],
  a11y: [
    "A native button: it keeps its role, focus order and disabled state.",
    "Loading sets aria-busy and aria-disabled and ignores clicks, so a second submit can't happen.",
    "Keyboard focus brightens the face a little (on Aqua the highlight comes up), never an outline.",
    "With reduced motion the press is drawn without the spring, and the breathing and the barber pole stop.",
  ],
  usage: `import { Button } from "@/components/ui/material-button"

<Button material="aqua" colour="sky" breathing onClick={deploy}>
  Deploy the shop
</Button>

<Button material="key" colour="signal">Run</Button>
<Button material="rubber" colour="moss">Ship it</Button>
<Button material="ink" colour="graphite" loading>Saving</Button>`,
  ref: { name: "heyclicky.com download button (the aqua recipe)", url: "https://heyclicky.com" },
  stage: { height: 560 },
};

export default meta;
