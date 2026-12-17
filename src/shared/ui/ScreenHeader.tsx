import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/shared/theme';
import { Button } from '@/shared/ui/Button';
import { Text } from '@/shared/ui/Text';

export interface ScreenHeaderProps {
  readonly title: string;
  /** The back action is shown only when both the label and the handler are given. */
  readonly backLabel?: string;
  readonly onBack?: () => void;
}

/**
 * Title of a screen with an optional back action. The navigator's own header is
 * hidden, so every screen shows its title the same way through this component.
 */
export function ScreenHeader({ title, backLabel, onBack }: ScreenHeaderProps): ReactElement {
  return (
    <View style={styles.header}>
      {backLabel !== undefined && onBack !== undefined ? (
        <Button label={backLabel} variant="secondary" onPress={onBack} />
      ) : null}
      <Text variant="heading" accessibilityRole="header">
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'flex-start',
    gap: spacing.md,
  },
});
