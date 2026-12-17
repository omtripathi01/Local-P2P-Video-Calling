import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { colors, elevation, radius, spacing } from '@/shared/theme';
import type { SpacingToken } from '@/shared/theme';

/**
 * outlined: a panel with a thin border. The default.
 * flat:     a panel with no border, for content inside another panel.
 * raised:   a lighter panel that floats above the page.
 */
export type SurfaceVariant = 'flat' | 'raised' | 'outlined';

export interface SurfaceProps {
  readonly children?: ReactNode;
  readonly padding?: SpacingToken;
  readonly variant?: SurfaceVariant;
  readonly style?: StyleProp<ViewStyle>;
}

/** A panel that groups related content. */
export function Surface({
  children,
  padding = 'lg',
  variant = 'outlined',
  style,
}: SurfaceProps): ReactElement {
  const paddingStyle: ViewStyle = { padding: spacing[padding] };

  return (
    <View style={[styles.surface, VARIANT_STYLE[variant], paddingStyle, style]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  surface: {
    borderRadius: radius.lg,
  },
  flat: {
    backgroundColor: colors.surface,
  },
  raised: {
    backgroundColor: colors.surfaceRaised,
    elevation: elevation.raised,
  },
  outlined: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
  },
});

const VARIANT_STYLE = {
  flat: styles.flat,
  raised: styles.raised,
  outlined: styles.outlined,
} satisfies Record<SurfaceVariant, ViewStyle>;
