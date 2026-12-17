import type { ReactElement, ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { spacing } from '@/shared/theme';
import type { Tone } from '@/shared/theme';
import { Appear } from '@/shared/ui/Appear';
import { Avatar } from '@/shared/ui/Avatar';
import type { IconName } from '@/shared/ui/Icon';
import { Text } from '@/shared/ui/Text';

export interface EmptyStateProps {
  readonly icon: IconName;
  readonly title: string;
  /** Says what the user can do now. An empty screen must not be a dead end. */
  readonly description?: string;
  readonly tone?: Tone;
  /** The way forward, usually one `Button`. */
  readonly action?: ReactNode;
  readonly testID?: string;
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
});

/** Fills a place that has no content yet: no messages, no host found, an error. */
export function EmptyState({
  icon,
  title,
  description,
  tone = 'neutral',
  action,
  testID,
}: EmptyStateProps): ReactElement {
  return (
    <Appear style={styles.container} testID={testID}>
      <Avatar icon={icon} size="lg" tone={tone} />
      <Text variant="heading" align="center">
        {title}
      </Text>
      {description === undefined ? null : (
        <Text variant="body" color="textSecondary" align="center">
          {description}
        </Text>
      )}
      {action}
    </Appear>
  );
}
