import type { ReactElement } from 'react';

import { CallBody } from '@/features/call/components/CallBody';
import { useCallScreen } from '@/features/call/hooks/useCallScreen';
import { Screen } from '@/shared/ui';

/**
 * The one screen for every stage of a call: ringing, calling, connecting and
 * talking. It is not padded, so the video reaches the edges of the safe area.
 */
export function CallScreen(): ReactElement {
  const { state, actions } = useCallScreen();

  return (
    <Screen padded={false}>
      <CallBody state={state} actions={actions} />
    </Screen>
  );
}
