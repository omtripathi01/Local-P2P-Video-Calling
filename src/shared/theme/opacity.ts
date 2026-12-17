/** How much a control fades for a state. One scale, so every control reacts the same way. */
export const opacity = {
  pressed: 0.8,
  disabled: 0.5,
  /** A pulse ring at the moment it leaves the core. It fades to nothing from here. */
  ring: 0.35,
  /** A loading dot at rest, between two bounces. */
  dotRest: 0.4,
} as const;

export type OpacityToken = keyof typeof opacity;
