import type { ReactElement } from 'react';

import { Appear, Avatar, PulseRings, Stack, Text } from '@/shared/ui';
import type { IconName } from '@/shared/ui';

export interface WaitingNoticeProps {
  readonly icon: IconName;
  /** What the user can do while the app waits. */
  readonly message: string;
  /** A smaller line under the message. */
  readonly hint?: string;
}

/**
 * The "waiting for the other phone" state: rings that pulse around an icon, and
 * what to do in the meantime. The rings show that the room is open and listens.
 */
export function WaitingNotice({ icon, message, hint }: WaitingNoticeProps): ReactElement {
  return (
    <Appear from="none">
      <Stack gap="sm" align="center">
        <PulseRings size="md">
          <Avatar icon={icon} />
        </PulseRings>
        <Text color="textSecondary" align="center">
          {message}
        </Text>
        {hint === undefined ? null : (
          <Text variant="caption" color="textSecondary" align="center">
            {hint}
          </Text>
        )}
      </Stack>
    </Appear>
  );
}
