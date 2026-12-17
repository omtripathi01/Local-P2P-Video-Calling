import type { ReactElement } from 'react';

import { LogoMark } from '@/features/connection/components/LogoMark';
import { staggerDelay } from '@/features/connection/connection.motion';
import { STRINGS } from '@/shared/constants';
import { Appear, Stack, Text } from '@/shared/ui';

export interface HomeHeroProps {
  /** True while the home screen is the one the user sees. */
  readonly isActive: boolean;
}

/** The top of the home screen: the mark, the name of the app, and what it does. */
export function HomeHero({ isActive }: HomeHeroProps): ReactElement {
  return (
    <Stack gap="sm" align="center">
      <Appear from="none">
        <LogoMark active={isActive} />
      </Appear>
      <Appear delay={staggerDelay(1)}>
        <Text variant="title" align="center" accessibilityRole="header">
          {STRINGS.home.title}
        </Text>
      </Appear>
      <Appear delay={staggerDelay(2)}>
        <Text color="textSecondary" align="center">
          {STRINGS.home.subtitle}
        </Text>
      </Appear>
    </Stack>
  );
}
