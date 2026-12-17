import type { ReactElement } from 'react';
import { Animated, StyleSheet } from 'react-native';
import type { ViewStyle } from 'react-native';

import { usePop } from '@/shared/motion';
import { colors, radius, sizes, spacing } from '@/shared/theme';
import { Text } from '@/shared/ui/Text';

export type BadgeTone = 'danger' | 'primary';

export interface BadgeProps {
  /** Nothing is shown for zero or less. */
  readonly count: number;
  /** A higher count is shown as this number followed by a plus sign. */
  readonly max?: number;
  readonly tone?: BadgeTone;
}

const DEFAULT_MAX = 99;
const OVERFLOW_MARK = '+';

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    borderColor: colors.background,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    height: sizes.badge,
    justifyContent: 'center',
    minWidth: sizes.badge,
    paddingHorizontal: spacing.xs,
  },
  danger: {
    backgroundColor: colors.danger,
  },
  primary: {
    backgroundColor: colors.primary,
  },
});

const TONE_STYLE = {
  danger: styles.danger,
  primary: styles.primary,
} as const satisfies Record<BadgeTone, ViewStyle>;

/**
 * A small count, for example unread messages. It pops every time the number
 * changes, so a new message is noticed without reading the number.
 */
export function Badge({
  count,
  max = DEFAULT_MAX,
  tone = 'danger',
}: BadgeProps): ReactElement | null {
  const scale = usePop(count);

  if (count <= 0) {
    return null;
  }
  const label = count > max ? `${max}${OVERFLOW_MARK}` : `${count}`;
  const popStyle = { transform: [{ scale }] };

  return (
    <Animated.View style={[styles.badge, TONE_STYLE[tone], popStyle]}>
      <Text variant="caption" color="textInverse">
        {label}
      </Text>
    </Animated.View>
  );
}
