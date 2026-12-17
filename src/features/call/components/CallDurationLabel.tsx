import type { ReactElement } from 'react';

import { CallStatusLabel } from '@/features/call/components/CallStatusLabel';
import { useCallDuration } from '@/features/call/hooks/useCallDuration';
import { STRINGS } from '@/shared/constants';
import { formatDuration } from '@/shared/utils';

export interface CallDurationLabelProps {
  /** True from the moment the call is up. It stays true while the call reconnects. */
  readonly isRunning: boolean;
}

/**
 * How long the call has lasted, as "mm:ss". Nothing is shown before the call is up.
 *
 * The timer lives in this small component and not in the screen hook, so the tick
 * each second re-renders one label and not the whole call screen.
 */
export function CallDurationLabel({ isRunning }: CallDurationLabelProps): ReactElement | null {
  const seconds = useCallDuration(isRunning);

  if (seconds === null) {
    return null;
  }
  const duration = formatDuration(seconds);

  return (
    <CallStatusLabel
      label={duration}
      accessibilityLabel={`${STRINGS.call.durationLabel} ${duration}`}
      announceChanges={false}
    />
  );
}
