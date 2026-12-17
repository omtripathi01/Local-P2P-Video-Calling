export const sizes = {
  /** Android's minimum comfortable touch size. */
  touchTarget: 48,
  callControl: 64,
  icon: 24,
} as const;

export type SizeToken = keyof typeof sizes;
