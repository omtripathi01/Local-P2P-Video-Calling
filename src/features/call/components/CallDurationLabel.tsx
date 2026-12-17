import type { ReactElement } from 'react';
import { View } from 'react-native';

import { useCallDuration } from '@/features/call/hooks/useCallDuration';
import { STRINGS } from '@/shared/constants';
import { Chip } from '@/shared/ui';
import { formatDuration } from '@/shared/utils';

/**
 * How long the call has lasted, as "mm:ss" in a chip on top of the video.
 *
 * Mount it when the call comes up and keep it mounted while the call reconnects:
 * the count starts when this component appears and goes on until it is removed.
 *
 * The timer lives in this small component and not in the screen hook, so the tick
 * each second re-renders one chip and not the whole call screen.
 */
export function CallDurationLabel(): ReactElement | null {
  const seconds = useCallDuration(true);

  if (seconds === null) {
    return null;
  }
  const duration = formatDuration(seconds);

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${STRINGS.call.durationLabel} ${duration}`}
      // The text changes every second. A screen reader must not read out each change.
      accessibilityLiveRegion="none"
    >
      <Chip variant="onVideo" icon="clock" label={duration} />
    </View>
  );
}
