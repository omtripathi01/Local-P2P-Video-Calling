import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/shared/theme';
import type { TypographyVariant } from '@/shared/theme';
import { Text } from '@/shared/ui';

export type VideoPlaceholderSize = 'full' | 'compact';

export interface VideoPlaceholderProps {
  readonly label: string;
  /** 'compact' is for the small preview, where normal text does not fit. */
  readonly size?: VideoPlaceholderSize;
}

const LABEL_VARIANT = {
  full: 'body',
  compact: 'caption',
} as const satisfies Record<VideoPlaceholderSize, TypographyVariant>;

/** Stands in for a video while its camera is off. It fills the space the video would take. */
export function VideoPlaceholder({ label, size = 'full' }: VideoPlaceholderProps): ReactElement {
  return (
    <View style={styles.placeholder}>
      <Text variant={LABEL_VARIANT[size]} color="textSecondary" align="center">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    flex: 1,
    justifyContent: 'center',
    padding: spacing.sm,
  },
});
