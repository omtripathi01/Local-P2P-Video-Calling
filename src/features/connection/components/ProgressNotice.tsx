import type { ReactElement } from 'react';
import { ActivityIndicator } from 'react-native';

import { colors } from '@/shared/theme';
import { Stack, Text } from '@/shared/ui';

export interface ProgressNoticeProps {
  readonly message: string;
}

/** The "in progress" state of a screen: a spinner and what the app is doing. */
export function ProgressNotice({ message }: ProgressNoticeProps): ReactElement {
  return (
    <Stack direction="row" gap="md" align="center">
      <ActivityIndicator color={colors.primary} />
      <Text color="textSecondary">{message}</Text>
    </Stack>
  );
}
