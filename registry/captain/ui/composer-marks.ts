// uimaxxer · Composer agent marks, MIT. 16x16 pixel silhouettes from composer-kit; "lit" is the part that shimmers while an agent works.
export const MARKS = {
  eye: { solid: "M6 3h4v1h-4zM3 4h10v1h-10zM2 5h4v1h-4zM10 5h4v1h-4zM1 6h4v1h-4zM7 6h2v1h-2zM11 6h4v1h-4zM0 7h4v1h-4zM6 7h4v1h-4zM12 7h4v1h-4zM0 8h4v1h-4zM6 8h4v1h-4zM12 8h4v1h-4zM1 9h4v1h-4zM7 9h2v1h-2zM11 9h4v1h-4zM2 10h4v1h-4zM10 10h4v1h-4z", lit: "M3 11h10v1h-10zM6 12h4v1h-4z" },
  nib: { solid: "M7 1h2v1h-2zM6 2h4v1h-4zM5 3h6v1h-6zM4 4h8v1h-8zM4 5h3v1h-3zM9 5h3v1h-3zM3 6h4v1h-4zM9 6h4v1h-4zM3 7h5v1h-5zM9 7h4v1h-4zM3 8h4v1h-4zM8 8h5v1h-5zM4 9h3v1h-3zM8 9h4v1h-4zM4 10h3v1h-3zM8 10h3v1h-3z", lit: "M5 11h6v1h-6zM5 12h6v1h-6zM5 13h6v1h-6z" },
  flask: { solid: "M5 1h6v1h-6zM6 2h4v1h-4zM6 3h4v1h-4zM6 4h4v1h-4zM5 5h6v1h-6zM4 6h3v1h-3zM9 6h3v1h-3zM3 7h3v1h-3zM10 7h3v1h-3zM2 8h3v1h-3zM11 8h3v1h-3zM2 9h2v1h-2zM12 9h2v1h-2zM1 10h3v1h-3zM12 10h3v1h-3zM1 11h2v1h-2zM13 11h2v1h-2zM1 12h14v1h-14z", lit: "M4 9h8v1h-8zM4 10h8v1h-8zM3 11h10v1h-10z" },
  bolt: { solid: "M9 1h4v1h-4zM8 2h4v1h-4zM7 3h4v1h-4zM6 4h4v1h-4zM5 5h4v1h-4zM4 6h10v1h-10zM3 7h10v1h-10zM8 8h4v1h-4zM7 9h4v1h-4z", lit: "M6 10h4v1h-4zM5 11h3v1h-3zM4 12h2v1h-2z" },
  lens: { solid: "M4 1h6v1h-6zM3 2h8v1h-8zM2 3h3v1h-3zM9 3h3v1h-3zM2 4h2v1h-2zM10 4h2v1h-2zM2 5h2v1h-2zM10 5h2v1h-2zM2 6h2v1h-2zM10 6h2v1h-2zM2 7h3v1h-3zM9 7h3v1h-3zM3 8h8v1h-8zM4 9h7v1h-7zM9 10h3v1h-3zM10 11h3v1h-3zM11 12h3v1h-3zM12 13h2v1h-2z", lit: "M5 3h4v1h-4zM4 4h6v1h-6zM4 5h6v1h-6zM4 6h6v1h-6zM5 7h4v1h-4z" },
  shield: { solid: "M2 1h12v1h-12zM2 2h2v1h-2zM10 2h4v1h-4zM2 3h2v1h-2zM10 3h4v1h-4zM2 4h2v1h-2zM10 4h4v1h-4zM2 5h2v1h-2zM10 5h4v1h-4zM2 6h3v1h-3zM10 6h4v1h-4zM3 7h2v1h-2zM10 7h3v1h-3zM3 8h3v1h-3zM10 8h3v1h-3zM4 9h2v1h-2zM10 9h2v1h-2zM5 10h2v1h-2zM9 10h2v1h-2zM6 11h4v1h-4zM7 12h2v1h-2z", lit: "M4 2h6v1h-6zM4 3h6v1h-6zM4 4h6v1h-6zM4 5h6v1h-6zM5 6h5v1h-5zM5 7h5v1h-5zM6 8h4v1h-4zM6 9h4v1h-4zM7 10h2v1h-2z" },
  leaf: { solid: "M12 1h2v1h-2zM9 2h5v1h-5zM6 3h8v1h-8zM4 4h10v1h-10zM3 5h3v1h-3zM8 5h6v1h-6zM2 6h3v1h-3zM7 6h7v1h-7zM2 7h2v1h-2zM6 7h7v1h-7zM2 8h2v1h-2zM5 8h7v1h-7zM2 9h1v1h-1zM4 9h6v1h-6zM1 10h1v1h-1zM4 10h4v1h-4zM0 11h1v1h-1z", lit: "M6 5h2v1h-2zM5 6h2v1h-2zM4 7h2v1h-2zM4 8h1v1h-1z" },
  cube: { solid: "M2 6h2v1h-2zM12 6h2v1h-2zM2 7h4v1h-4zM10 7h4v1h-4zM2 8h6v1h-6zM9 8h6v1h-6zM2 9h6v1h-6zM9 9h6v1h-6zM2 10h6v1h-6zM9 10h6v1h-6zM2 11h6v1h-6zM9 11h6v1h-6zM3 12h5v1h-5zM9 12h5v1h-5zM5 13h3v1h-3zM9 13h3v1h-3z", lit: "M7 2h2v1h-2zM5 3h6v1h-6zM3 4h10v1h-10zM2 5h12v1h-12zM4 6h8v1h-8zM6 7h4v1h-4z" },
  captain: { solid: "M7 0h2v1h-2zM7 1h2v1h-2zM2 2h1v1h-1zM7 2h2v1h-2zM13 2h1v1h-1zM3 3h1v1h-1zM7 3h2v1h-2zM12 3h1v1h-1zM4 4h1v1h-1zM6 4h4v1h-4zM11 4h1v1h-1zM5 5h6v1h-6zM4 6h3v1h-3zM9 6h3v1h-3zM0 7h7v1h-7zM9 7h7v1h-7zM0 8h7v1h-7zM9 8h7v1h-7zM4 9h3v1h-3zM9 9h3v1h-3zM5 10h6v1h-6zM4 11h1v1h-1zM6 11h4v1h-4zM11 11h1v1h-1zM3 12h1v1h-1zM7 12h2v1h-2zM12 12h1v1h-1zM2 13h1v1h-1zM7 13h2v1h-2zM13 13h1v1h-1zM7 14h2v1h-2zM7 15h2v1h-2z", lit: "M7 6h2v1h-2zM7 7h2v1h-2zM7 8h2v1h-2zM7 9h2v1h-2z" },
  person: { solid: "M6 1h4v1h-4zM5 2h6v1h-6zM5 3h6v1h-6zM5 4h6v1h-6zM6 5h4v1h-4zM3 7h10v1h-10zM2 8h12v1h-12zM2 9h4v1h-4zM10 9h4v1h-4zM2 10h3v1h-3zM11 10h3v1h-3zM2 11h2v1h-2zM12 11h2v1h-2zM2 12h12v1h-12z", lit: "M6 9h4v1h-4zM5 10h6v1h-6zM4 11h8v1h-8z" },
} as const;

export type MarkName = keyof typeof MARKS;

/** Which mark an agent type uses. */
export const TYPE_MARK: Record<string, MarkName> = { captain: "captain", review: "eye", design: "nib", tests: "flask", ship: "bolt", research: "lens", security: "shield", docs: "leaf", build: "cube" };

/** Each agent type's colour, readable on the surface in both themes. Override with `--captain-type-<type>`. */
export const TYPE_COLOR: Record<string, string> = {
  captain: "var(--captain-type-captain, var(--captain-ink))",
  build: "var(--captain-type-build, light-dark(#0E7C86, #3CC4CF))",
  design: "var(--captain-type-design, light-dark(#C2410C, #FF8A57))",
  tests: "var(--captain-type-tests, light-dark(#1E8A4C, #4FCB83))",
  review: "var(--captain-type-review, light-dark(#2E5BFF, #7D9BFF))",
  docs: "var(--captain-type-docs, light-dark(#8A6A12, #E0B94A))",
  research: "var(--captain-type-research, light-dark(#4E5BA6, #9AA6EE))",
  security: "var(--captain-type-security, light-dark(#A63A9C, #E77EDC))",
  ship: "var(--captain-type-ship, light-dark(#A86F00, #F0B53E))",
};
