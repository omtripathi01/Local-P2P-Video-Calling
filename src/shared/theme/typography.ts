/** Each variant is a complete text style: size, line height and weight together. */
export const typography = {
  /** A code the user reads out to someone: large, with space between the characters. */
  code: { fontSize: 36, lineHeight: 44, fontWeight: '700', letterSpacing: 6 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  label: { fontSize: 14, lineHeight: 18, fontWeight: '600' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
} as const;

export type TypographyVariant = keyof typeof typography;
