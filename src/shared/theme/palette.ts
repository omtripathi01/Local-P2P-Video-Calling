/**
 * Raw colours. Only files inside the theme folder read these.
 * Everything else uses the semantic tokens in colors.ts.
 *
 * A name ending in "AlphaNN" is the same colour at NN percent opacity.
 */
export const palette = {
  gray950: '#0B0F14',
  gray900: '#151B23',
  gray850: '#1D2530',
  gray800: '#263040',
  gray700: '#364152',
  gray400: '#9AA7B4',
  gray50: '#F2F5F8',
  white: '#FFFFFF',
  blue500: '#4F8CFF',
  blue600: '#3A74E6',
  green500: '#2FBF71',
  red500: '#F04452',
  amber500: '#F5A524',
  blueAlpha16: 'rgba(79,140,255,0.16)',
  greenAlpha16: 'rgba(47,191,113,0.16)',
  redAlpha16: 'rgba(240,68,82,0.16)',
  amberAlpha16: 'rgba(245,165,36,0.16)',
  whiteAlpha08: 'rgba(255,255,255,0.08)',
  whiteAlpha16: 'rgba(255,255,255,0.16)',
  whiteAlpha72: 'rgba(255,255,255,0.72)',
  inkAlpha56: 'rgba(11,15,20,0.56)',
  inkAlpha80: 'rgba(11,15,20,0.8)',
  blackAlpha60: 'rgba(0,0,0,0.6)',
} as const;
