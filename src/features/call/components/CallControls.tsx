import type { ReactElement } from 'react';

import { Button, Stack } from '@/shared/ui';

export interface CallControlsProps {
  /** "End call" during a call, "Cancel" while it still rings. */
  readonly endLabel: string;
  readonly isEnding: boolean;
  readonly onEnd: () => void;
}

/**
 * The row of call controls at the bottom of the call screen.
 *
 * It is a centred row with even gaps, so a further control (microphone, camera,
 * switch camera) is added as one more child and the layout stays the same.
 */
export function CallControls({ endLabel, isEnding, onEnd }: CallControlsProps): ReactElement {
  return (
    <Stack direction="row" gap="lg" align="center" justify="center">
      <Button label={endLabel} variant="danger" size="large" loading={isEnding} onPress={onEnd} />
    </Stack>
  );
}
