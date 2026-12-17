import type { ReactElement } from 'react';

import { Appear, LoadingDots, Stack, Text } from '@/shared/ui';

export interface ProgressNoticeProps {
  readonly message: string;
}

/**
 * The "in progress" state of a screen: moving dots and what the app is doing.
 * The wait has no known length here, so dots fit better than a spinner.
 */
export function ProgressNotice({ message }: ProgressNoticeProps): ReactElement {
  return (
    <Appear from="none">
      <Stack gap="md" align="center" padding="xl">
        <LoadingDots color="primary" accessibilityLabel={message} />
        <Text color="textSecondary" align="center">
          {message}
        </Text>
      </Stack>
    </Appear>
  );
}
