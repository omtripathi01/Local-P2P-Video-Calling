import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme';
import type { SpacingToken } from '@/shared/theme';

export interface SurfaceProps {
  readonly children?: ReactNode;
  readonly padding?: SpacingToken;
  readonly style?: StyleProp<ViewStyle>;
}

/** A raised panel that groups related content. */
export function Surface({ children, padding = 'lg', style }: SurfaceProps): ReactElement {
  const paddingStyle: ViewStyle = { padding: spacing[padding] };

  return <View style={[styles.surface, paddingStyle, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  surface: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
