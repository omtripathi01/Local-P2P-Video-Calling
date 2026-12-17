import type { ReactElement } from 'react';

import { HomeHero } from '@/features/connection/components/HomeHero';
import { HomeRoles } from '@/features/connection/components/HomeRoles';
import { staggerDelay } from '@/features/connection/connection.motion';
import { useHomeScreen } from '@/features/connection/hooks/useHomeScreen';
import { STRINGS } from '@/shared/constants';
import { Appear, Chip, Screen, Stack } from '@/shared/ui';

/** The hero has three parts and there are two cards. The chip enters after all of them. */
const CHIP_POSITION = 5;

/** First screen: choose to host a call or to join one. */
export function HomeScreen(): ReactElement {
  const { state, actions } = useHomeScreen();

  return (
    <Screen scroll>
      <Stack flex={1} gap="xl">
        {/* The hero and the cards sit in the middle of the space the chip leaves free. */}
        <Stack flex={1} gap="xl" justify="center">
          <HomeHero isActive={state.isFocused} />
          <HomeRoles onOpenHost={actions.openHost} onOpenJoin={actions.openJoin} />
        </Stack>
        <Appear delay={staggerDelay(CHIP_POSITION)} from="none">
          {/* A chip keeps its own width. The row puts it in the middle. */}
          <Stack direction="row" justify="center">
            <Chip icon="wifi" label={STRINGS.common.sameNetworkShort} />
          </Stack>
        </Appear>
      </Stack>
    </Screen>
  );
}
