import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme';
import { Text } from '@/shared/ui';

export interface CallStatusLabelProps {
  readonly label: string;
  /** A second, quieter line under the label. */
  readonly detail?: string;
}

/**
 * What the call is doing right now, as text above the video. The dark backing
 * keeps the text readable on any picture.
 */
export function CallStatusLabel({ label, detail }: CallStatusLabelProps): ReactElement {
  return (
    <View style={styles.label} accessibilityRole="text" accessibilityLiveRegion="polite">
      <Text variant="label">{label}</Text>
      {detail !== undefined ? (
        <Text variant="caption" color="textSecondary">
          {detail}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    alignSelf: 'flex-start',
    backgroundColor: colors.overlay,
    borderRadius: radius.md,
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
});
