import type { ReactElement } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme';
import { Text } from '@/shared/ui';

export type CallStatusTone = 'neutral' | 'warning';

export interface CallStatusLabelProps {
  readonly label: string;
  /** A second, quieter line under the label. */
  readonly detail?: string;
  /** 'warning' adds a coloured edge, for a state the user should notice. */
  readonly tone?: CallStatusTone;
  /** Shows a spinner: the app is working on it. */
  readonly isBusy?: boolean;
  /** What a screen reader says for this label. The label itself is the default. */
  readonly accessibilityLabel?: string;
  /**
   * False for text that changes all the time (the call timer), so a screen reader
   * does not read out every change.
   */
  readonly announceChanges?: boolean;
}

const ACCENT_WIDTH = spacing.xs;

/**
 * A short piece of information about the call, as text above the video. The dark
 * backing keeps the text readable on any picture.
 */
export function CallStatusLabel({
  label,
  detail,
  tone = 'neutral',
  isBusy = false,
  accessibilityLabel,
  announceChanges = true,
}: CallStatusLabelProps): ReactElement {
  return (
    <View
      style={[styles.label, tone === 'warning' && styles.warning]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel}
      accessibilityLiveRegion={announceChanges ? 'polite' : 'none'}
    >
      {isBusy ? <ActivityIndicator color={colors.textPrimary} size="small" /> : null}
      <View style={styles.lines}>
        <Text variant="label" style={styles.steadyDigits}>
          {label}
        </Text>
        {detail !== undefined ? (
          <Text variant="caption" color="textSecondary">
            {detail}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.overlay,
    borderRadius: radius.md,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  warning: {
    borderLeftColor: colors.warning,
    borderLeftWidth: ACCENT_WIDTH,
  },
  lines: {
    flexShrink: 1,
    gap: spacing.xs,
  },
  // Every digit takes the same width, so a running timer does not shake.
  steadyDigits: {
    fontVariant: ['tabular-nums'],
  },
});
