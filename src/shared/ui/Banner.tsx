import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme';
import type { ColorToken } from '@/shared/theme';
import { Button } from '@/shared/ui/Button';
import { Text } from '@/shared/ui/Text';

export type BannerTone = 'neutral' | 'success' | 'warning' | 'danger';

export interface BannerProps {
  readonly tone: BannerTone;
  readonly message: string;
  /** The action is shown only when both the label and the handler are given. */
  readonly actionLabel?: string;
  readonly onAction?: () => void;
}

const TONE_COLOR = {
  neutral: 'textSecondary',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
} as const satisfies Record<BannerTone, ColorToken>;

const ACCENT_WIDTH = spacing.xs;

/**
 * A message that stays on the screen, with an optional action. It is used for a state
 * of the screen (failed, connected). A toast is for a passing event.
 */
export function Banner({ tone, message, actionLabel, onAction }: BannerProps): ReactElement {
  const accentStyle: ViewStyle = { borderLeftColor: colors[TONE_COLOR[tone]] };

  return (
    <View style={[styles.banner, accentStyle]} accessibilityRole="alert">
      <Text>{message}</Text>
      {actionLabel !== undefined && onAction !== undefined ? (
        <View style={styles.action}>
          <Button label={actionLabel} variant="secondary" onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.surface,
    borderLeftWidth: ACCENT_WIDTH,
    borderRadius: radius.sm,
    gap: spacing.md,
    padding: spacing.md,
  },
  action: {
    alignItems: 'flex-start',
  },
});
