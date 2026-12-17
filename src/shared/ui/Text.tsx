import type { ReactElement } from 'react';
import { Text as NativeText } from 'react-native';
import type { TextProps as NativeTextProps, TextStyle } from 'react-native';

import { colors, typography } from '@/shared/theme';
import type { ColorToken, TypographyVariant } from '@/shared/theme';

export type TextAlign = 'left' | 'center' | 'right';

export interface TextProps extends NativeTextProps {
  readonly variant?: TypographyVariant;
  readonly color?: ColorToken;
  readonly align?: TextAlign;
}

/** All text in the app goes through this component, so it always uses the type scale. */
export function Text({
  variant = 'body',
  color = 'textPrimary',
  align,
  style,
  ...rest
}: TextProps): ReactElement {
  const tokenStyle: TextStyle = { color: colors[color], textAlign: align };

  return <NativeText style={[typography[variant], tokenStyle, style]} {...rest} />;
}
