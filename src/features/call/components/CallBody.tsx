import type { ReactElement } from 'react';

import { IncomingCallPanel } from '@/features/call/components/IncomingCallPanel';
import { InCallPanel } from '@/features/call/components/InCallPanel';
import { OutgoingCallPanel } from '@/features/call/components/OutgoingCallPanel';
import type { CallScreenActions, CallScreenState } from '@/features/call/hooks/useCallScreen';
import { assertNever } from '@/shared/utils';

export interface CallBodyProps {
  readonly state: CallScreenState;
  readonly actions: CallScreenActions;
}

/** One block of content per state of the call. */
export function CallBody({ state, actions }: CallBodyProps): ReactElement | null {
  const { view } = state;

  switch (view.kind) {
    case 'none':
      // The call is over and the screen is closing. Only the background shows.
      return null;
    case 'incoming':
      return (
        <IncomingCallPanel
          isAccepting={state.isAccepting}
          isRejecting={state.isRejecting}
          isPermissionBlocked={state.isPermissionBlocked}
          onAccept={actions.accept}
          onReject={actions.reject}
          onOpenSettings={actions.openSettings}
        />
      );
    case 'outgoing':
      return (
        <OutgoingCallPanel
          view={view}
          isCancelling={state.isEnding}
          media={actions.media}
          onCancel={actions.end}
        />
      );
    case 'connecting':
    case 'active':
    case 'reconnecting':
      return (
        <InCallPanel
          view={view}
          isEnding={state.isEnding}
          media={actions.media}
          onEnd={actions.end}
        />
      );
    default:
      return assertNever(view);
  }
}
