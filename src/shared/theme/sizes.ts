export const sizes = {
  /** Android's minimum comfortable touch size. */
  touchTarget: 48,
  callControl: 64,
  icon: 24,
  /** The small picture of this phone's own camera during a call. Portrait, 3:4. */
  localPreviewWidth: 108,
  localPreviewHeight: 144,
} as const;

export type SizeToken = keyof typeof sizes;
