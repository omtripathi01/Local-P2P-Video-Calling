import type { ReactElement } from 'react';

import { CallStatusLabel } from '@/features/call/components/CallStatusLabel';
import type { InCallPhase } from '@/features/call/store/call.selectors';
import { STRINGS } from '@/shared/constants';
import { assertNever } from '@/shared/utils';

export interface CallPhaseStatusProps {
  readonly phase: InCallPhase;
}

/**
 * What the link is doing while the call is not simply running: still connecting,
 * or trying to come back after a loss. A call that runs normally needs no words.
 */
export function CallPhaseStatus({ phase }: CallPhaseStatusProps): ReactElement | null {
  const { status } = STRINGS.call;

  switch (phase) {
    case 'connecting':
      return <CallStatusLabel label={status.connecting} isBusy />;
    case 'reconnecting':
      return (
        <CallStatusLabel
          label={status.reconnecting}
          detail={status.reconnectingDetail}
          tone="warning"
          isBusy
        />
      );
    case 'active':
      return null;
    default:
      return assertNever(phase);
  }
}
