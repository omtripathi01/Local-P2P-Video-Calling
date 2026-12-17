import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { STRINGS } from '@/shared/constants';
import { spacing } from '@/shared/theme';
import { Appear, Icon, Text } from '@/shared/ui';

/**
 * A quiet line above the input that says why nothing can be sent right now.
 * It is not an error: the other phone has left, or has not joined yet. A screen
 * reader announces it when it appears.
 */
export function ChatUnavailableNotice(): ReactElement {
  return (
    <View accessibilityLiveRegion="polite">
      <Appear from="none" style={styles.notice}>
        <Icon name="info" size="sm" color="textSecondary" />
        <Text variant="caption" color="textSecondary" style={styles.text}>
          {STRINGS.chat.unavailable}
        </Text>
      </Appear>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  text: {
    flex: 1,
  },
});
