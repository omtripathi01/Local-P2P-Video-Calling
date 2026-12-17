import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/shared/theme';
import { IconButton, Text } from '@/shared/ui';
import type { IconButtonVariant, IconName } from '@/shared/ui';

export interface CallActionButtonProps {
  readonly icon: IconName;
  /** Shown under the button, and read by a screen reader for the button. */
  readonly label: string;
  readonly variant: IconButtonVariant;
  readonly loading?: boolean;
  readonly disabled?: boolean;
  readonly onPress: () => void;
}

/**
 * One of the large round buttons that answer, decline or cancel a call, with
 * its name under it. The icon is fast to find, the word removes any doubt.
 */
export function CallActionButton({
  icon,
  label,
  variant,
  loading = false,
  disabled = false,
  onPress,
}: CallActionButtonProps): ReactElement {
  const isBlocked = loading || disabled;

  return (
    <View style={styles.action}>
      <IconButton
        icon={icon}
        accessibilityLabel={label}
        variant={variant}
        size="xl"
        loading={loading}
        disabled={disabled}
        onPress={onPress}
      />
      {/*
        A tap on the word works like a tap on the button. The word is hidden from
        screen readers: the button above already carries the same label.
      */}
      <Text
        variant="label"
        color="onVideo"
        align="center"
        accessible={false}
        importantForAccessibility="no"
        suppressHighlighting
        onPress={isBlocked ? undefined : onPress}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  action: {
    alignItems: 'center',
    gap: spacing.sm,
  },
});
