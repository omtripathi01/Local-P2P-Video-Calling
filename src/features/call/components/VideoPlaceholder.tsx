import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/shared/theme';
import type { TypographyVariant } from '@/shared/theme';
import { Avatar, Text } from '@/shared/ui';
import type { AvatarSize } from '@/shared/ui';

export type VideoPlaceholderSize = 'full' | 'compact';

export interface VideoPlaceholderProps {
  readonly label: string;
  /** 'compact' is for the small preview, where normal text does not fit. */
  readonly size?: VideoPlaceholderSize;
}

const AVATAR_SIZE = {
  full: 'xl',
  compact: 'sm',
} as const satisfies Record<VideoPlaceholderSize, AvatarSize>;

const LABEL_VARIANT = {
  full: 'body',
  compact: 'caption',
} as const satisfies Record<VideoPlaceholderSize, TypographyVariant>;

/**
 * Stands in for a video while its camera is off: a crossed camera and a line of
 * text, in the middle of the space the video would take.
 */
export function VideoPlaceholder({ label, size = 'full' }: VideoPlaceholderProps): ReactElement {
  return (
    <View style={styles.placeholder}>
      <Avatar icon="videoOff" size={AVATAR_SIZE[size]} tone="neutral" />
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
    gap: spacing.sm,
    justifyContent: 'center',
    padding: spacing.sm,
  },
});
