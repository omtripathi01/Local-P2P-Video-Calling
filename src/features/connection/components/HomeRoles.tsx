import type { ReactElement } from 'react';

import { RoleCard } from '@/features/connection/components/RoleCard';
import { staggerDelay } from '@/features/connection/connection.motion';
import { STRINGS } from '@/shared/constants';
import { Appear, Stack } from '@/shared/ui';

export interface HomeRolesProps {
  readonly onOpenHost: () => void;
  readonly onOpenJoin: () => void;
}

/** The hero above has three parts that enter first. The cards follow them. */
const FIRST_CARD_POSITION = 3;

/** The two things this phone can do: host a call, or join one. */
export function HomeRoles({ onOpenHost, onOpenJoin }: HomeRolesProps): ReactElement {
  return (
    <Stack gap="md">
      <Appear delay={staggerDelay(FIRST_CARD_POSITION)}>
        <RoleCard
          icon="radio"
          title={STRINGS.home.hostTitle}
          description={STRINGS.home.hostDescription}
          testID="home-host"
          onPress={onOpenHost}
        />
      </Appear>
      <Appear delay={staggerDelay(FIRST_CARD_POSITION + 1)}>
        <RoleCard
          icon="search"
          title={STRINGS.home.joinTitle}
          description={STRINGS.home.joinDescription}
          testID="home-join"
          onPress={onOpenJoin}
        />
      </Appear>
    </Stack>
  );
}
