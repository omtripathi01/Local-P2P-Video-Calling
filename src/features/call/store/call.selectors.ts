import type { CallState } from '@/features/call/store/call.store';
import { CALL_STATUS } from '@/native';
import type { CallSnapshot } from '@/native';
import { assertNever } from '@/shared/utils';

/**
 * What the call screen shows, calculated from the snapshot.
 *
 * `kind` says which case it is, and each case carries only the data it draws:
 * a ringing phone shows no video, a caller sees only its own camera, and a
 * running call needs the flags of both phones.
 *
 * The views are flat objects, so the hook can wrap the selector in `useShallow`
 * and re-render only when a value really changed.
 */

interface LocalMediaFlags {
  readonly isMicrophoneEnabled: boolean;
  readonly isCameraEnabled: boolean;
  readonly isFrontCamera: boolean;
}

interface RemoteMediaFlags {
  readonly isRemoteMicrophoneEnabled: boolean;
  readonly isRemoteCameraEnabled: boolean;
}

/** The three stages of a call that both phones have agreed to. */
export type InCallPhase = 'connecting' | 'active' | 'reconnecting';

export interface OutgoingCallView extends LocalMediaFlags {
  readonly kind: 'outgoing';
}

export interface InCallView extends LocalMediaFlags, RemoteMediaFlags {
  readonly kind: InCallPhase;
}

export type CallView =
  | { readonly kind: 'none' }
  | { readonly kind: 'incoming' }
  | OutgoingCallView
  | InCallView;

function toLocalMediaFlags(snapshot: CallSnapshot): LocalMediaFlags {
  return {
    isMicrophoneEnabled: snapshot.microphoneEnabled,
    isCameraEnabled: snapshot.cameraEnabled,
    isFrontCamera: snapshot.frontCamera,
  };
}

function toInCallView(kind: InCallPhase, snapshot: CallSnapshot): InCallView {
  return {
    kind,
    ...toLocalMediaFlags(snapshot),
    isRemoteMicrophoneEnabled: snapshot.remoteMicrophoneEnabled,
    isRemoteCameraEnabled: snapshot.remoteCameraEnabled,
  };
}

export function selectCallView(state: CallState): CallView {
  const { snapshot } = state;

  switch (snapshot.status) {
    // ENDED is treated like IDLE: it lasts for a moment only, and the call screen
    // is already closing.
    case CALL_STATUS.IDLE:
    case CALL_STATUS.ENDED:
      return { kind: 'none' };
    case CALL_STATUS.INCOMING:
      return { kind: 'incoming' };
    case CALL_STATUS.OUTGOING:
      return { kind: 'outgoing', ...toLocalMediaFlags(snapshot) };
    case CALL_STATUS.CONNECTING:
      return toInCallView('connecting', snapshot);
    case CALL_STATUS.ACTIVE:
      return toInCallView('active', snapshot);
    case CALL_STATUS.RECONNECTING:
      return toInCallView('reconnecting', snapshot);
    default:
      return assertNever(snapshot.status);
  }
}

/** True from the first ring until the call is over, on both phones. */
export function selectIsCallOngoing(state: CallState): boolean {
  const { status } = state.snapshot;

  return status !== CALL_STATUS.IDLE && status !== CALL_STATUS.ENDED;
}
