import type { ReactElement } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { useAppear } from '@/shared/motion';
import { colors, motion, radius, spacing, tones } from '@/shared/theme';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import type { IconName } from '@/shared/ui/Icon';
import { Text } from '@/shared/ui/Text';

export type BannerTone = 'neutral' | 'success' | 'warning' | 'danger';

export interface BannerProps {
  readonly tone: BannerTone;
  readonly message: string;
  /** The action is shown only when both the label and the handler are given. */
  readonly actionLabel?: string;
  readonly onAction?: () => void;
}

/** The icon repeats what the colour says, for people who cannot tell the colours apart. */
const TONE_ICON = {
  neutral: 'info',
  success: 'check',
  warning: 'alert',
  danger: 'alert',
} as const satisfies Record<BannerTone, IconName>;

/**
 * A message that stays on the screen, with an optional action. It is used for a state
 * of the screen (failed, connected). A toast is for a passing event.
 */
export function Banner({ tone, message, actionLabel, onAction }: BannerProps): ReactElement {
  const { foreground, muted } = tones[tone];
  const toneStyle: ViewStyle = { backgroundColor: colors[muted] };
  const appearStyle = useAppear({ from: 'top', distance: motion.distance.sm });

  return (
    <Animated.View style={[styles.banner, toneStyle, appearStyle]} accessibilityRole="alert">
      <View style={styles.message}>
        <Icon name={TONE_ICON[tone]} size="sm" color={foreground} />
        <Text style={styles.text}>{message}</Text>
      </View>
      {actionLabel !== undefined && onAction !== undefined ? (
        <View style={styles.action}>
          <Button label={actionLabel} variant="secondary" onPress={onAction} />
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderRadius: radius.md,
    gap: spacing.md,
    padding: spacing.md,
  },
  message: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  text: {
    flex: 1,
  },
  action: {
    alignItems: 'flex-start',
  },
});
