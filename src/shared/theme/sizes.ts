export const sizes = {
  /** Android's minimum comfortable touch size. */
  touchTarget: 48,
  callControl: 64,
  icon: 24,

  iconSm: 18,
  iconMd: 24,
  iconLg: 32,
  iconXl: 40,

  /** Round controls: a normal action, a call control, and accept or decline. */
  controlMd: 48,
  controlLg: 56,
  controlXl: 72,

  avatarSm: 40,
  avatarMd: 56,
  avatarLg: 88,
  avatarXl: 120,

  badge: 20,
  dot: 8,
  dotSm: 6,
  /** The lowest height of a chip. */
  chip: 32,
  /** The short bar on top of a sheet that shows it can be closed. */
  sheetHandleWidth: 40,
  sheetHandleHeight: 4,

  /** The small picture of this phone's own camera during a call. Portrait, 3:4. */
  localPreviewWidth: 108,
  localPreviewHeight: 144,
} as const;

export type SizeToken = keyof typeof sizes;
