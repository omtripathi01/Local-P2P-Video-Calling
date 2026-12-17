export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 20,
  xl: 28,
  /** Fully rounded ends for a shape that is wider than it is high. */
  pill: 999,
  /** A circle, when width and height are equal. */
  full: 999,
} as const;

export type RadiusToken = keyof typeof radius;
