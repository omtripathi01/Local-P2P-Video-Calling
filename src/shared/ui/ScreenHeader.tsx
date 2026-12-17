import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { sizes, spacing } from '@/shared/theme';
import { IconButton } from '@/shared/ui/IconButton';
import { Text } from '@/shared/ui/Text';

export interface ScreenHeaderProps {
  readonly title: string;
  /** A short line under the title. */
  readonly subtitle?: string;
  /**
   * The back action is shown only when both the label and the handler are given.
   * The label is not drawn. A screen reader reads it for the back button.
   */
  readonly backLabel?: string;
  readonly onBack?: () => void;
  /** Shown at the end of the header, for example an `IconButton` or a `StatusPill`. */
  readonly trailing?: ReactNode;
}

/**
 * Title of a screen with an optional back action. The navigator's own header is
 * hidden, so every screen shows its title the same way through this component.
 */
export function ScreenHeader({
  title,
  subtitle,
  backLabel,
  onBack,
  trailing,
}: ScreenHeaderProps): ReactElement {
  return (
    <View style={styles.header}>
      {backLabel !== undefined && onBack !== undefined ? (
        <IconButton icon="chevronLeft" accessibilityLabel={backLabel} onPress={onBack} />
      ) : null}
      <View style={styles.titles}>
        <Text variant="heading" accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
        {subtitle === undefined ? null : (
          <Text variant="caption" color="textSecondary" numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    // The same height with and without the back button, so titles line up across screens.
    minHeight: sizes.controlMd,
  },
  titles: {
    flex: 1,
    gap: spacing.xs / 2,
  },
});
