import type { ReactElement } from 'react';

import { staggerDelay } from '@/features/connection/connection.motion';
import { STRINGS } from '@/shared/constants';
import { Appear, Avatar, Button, Chip, Stack, Text } from '@/shared/ui';

export interface HostIntroProps {
  /** True while Kotlin has not yet answered the command. */
  readonly isStarting: boolean;
  readonly onStart: () => void;
}

/** The Host screen before a room is open: what hosting means, and the button that starts it. */
export function HostIntro({ isStarting, onStart }: HostIntroProps): ReactElement {
  return (
    <Stack gap="xl">
      <Appear>
        <Stack gap="lg" align="center" padding="lg">
          <Avatar icon="radio" size="lg" />
          <Text color="textSecondary" align="center">
            {STRINGS.hostLobby.intro}
          </Text>
        </Stack>
      </Appear>
      <Appear delay={staggerDelay(1)}>
        <Button
          label={STRINGS.hostLobby.start}
          icon="radio"
          size="large"
          fullWidth
          loading={isStarting}
          onPress={onStart}
        />
      </Appear>
      <Appear delay={staggerDelay(2)} from="none">
        {/* A chip keeps its own width. The row puts it in the middle. */}
        <Stack direction="row" justify="center">
          <Chip icon="wifi" label={STRINGS.common.sameNetworkShort} />
        </Stack>
      </Appear>
    </Stack>
  );
}
