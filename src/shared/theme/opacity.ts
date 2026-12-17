/** How much a control fades for a state. One scale, so every control reacts the same way. */
export const opacity = {
  pressed: 0.8,
  disabled: 0.5,
} as const;

export type OpacityToken = keyof typeof opacity;
