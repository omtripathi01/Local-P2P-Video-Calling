import { useShallow } from 'zustand/react/shallow';

import { useBlockHardwareBack } from '@/features/call/hooks/useBlockHardwareBack';
import { useCallActions } from '@/features/call/hooks/useCallActions';
import type { MediaActions } from '@/features/call/hooks/useCallActions';
import { selectCallView } from '@/features/call/store/call.selectors';
import type { CallView } from '@/features/call/store/call.selectors';
import { useCallStore } from '@/features/call/store/call.store';

export interface CallScreenState {
  readonly view: CallView;
  readonly isAccepting: boolean;
  readonly isRejecting: boolean;
  readonly isEnding: boolean;
  readonly isPermissionBlocked: boolean;
}

export interface CallScreenActions {
  readonly accept: () => void;
  readonly reject: () => void;
  readonly end: () => void;
  readonly openSettings: () => void;
  readonly media: MediaActions;
}

export interface CallScreenModel {
  readonly state: CallScreenState;
  readonly actions: CallScreenActions;
}

/**
 * Everything the call screen needs.
 *
 * The screen is a mirror of the call state in Kotlin. It does not open or close
 * itself: the app layer shows it while a call is ongoing. The back button is off
 * for the same reason, so the only ways out are the buttons that end the call.
 */
export function useCallScreen(): CallScreenModel {
  useBlockHardwareBack();
  const view = useCallStore(useShallow(selectCallView));
  const { accept, reject, end, openSettings, media, ...flags } = useCallActions();

  return {
    state: { view, ...flags },
    actions: { accept, reject, end, openSettings, media },
  };
}
