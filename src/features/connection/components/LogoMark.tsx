import type { ReactElement } from 'react';

import { Avatar, PulseRings } from '@/shared/ui';

export interface LogoMarkProps {
  /** The rings move only while this is true. */
  readonly active: boolean;
}

/**
 * The mark of the app: a camera with rings that spread out from it, like a call
 * that goes out from this phone. It is the only thing on the home screen that
 * keeps moving, so the screen feels alive and stays calm.
 */
export function LogoMark({ active }: LogoMarkProps): ReactElement {
  return (
    <PulseRings size="lg" active={active}>
      <Avatar icon="video" size="lg" />
    </PulseRings>
  );
}
