/**
 * How far a surface floats above the page. Android draws the shadow from this
 * number, so a higher value also draws on top of a lower one.
 */
export const elevation = {
  none: 0,
  raised: 2,
  floating: 6,
  overlay: 12,
} as const;

export type ElevationToken = keyof typeof elevation;
