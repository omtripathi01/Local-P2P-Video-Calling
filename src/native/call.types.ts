import type { Revisioned } from '@/shared/state';

/**
 * Call state as the app uses it (the "domain" shape).
 *
 * The bridge delivers plain strings (see `CallSnapshotWire` in the spec).
 * `call.mapper.ts` checks them and produces these exact types.
 */

export const CALL_STATUS = {
  IDLE: 'IDLE',
  /** Client: this phone rings the Host and waits for an answer. */
  OUTGOING: 'OUTGOING',
  /** Host: the Client is calling and this phone rings. */
  INCOMING: 'INCOMING',
  /** The call was accepted and the media link is being set up. */
  CONNECTING: 'CONNECTING',
  /** Video and audio flow in both directions. */
  ACTIVE: 'ACTIVE',
  /** The media link dropped and is being restored. */
  RECONNECTING: 'RECONNECTING',
  /** Short-lived: `endReason` says why. Kotlin publishes IDLE right after it. */
  ENDED: 'ENDED',
} as const;

export type CallStatus = (typeof CALL_STATUS)[keyof typeof CALL_STATUS];

export const CALL_END_REASON = {
  /** This phone ended the call, or cancelled it while it rang on the other phone. */
  LOCAL_HANGUP: 'LOCAL_HANGUP',
  REMOTE_HANGUP: 'REMOTE_HANGUP',
  /** The other phone declined the call this phone started. */
  DECLINED: 'DECLINED',
  /** This phone declined the incoming call. */
  REJECTED: 'REJECTED',
  BUSY: 'BUSY',
  NO_ANSWER: 'NO_ANSWER',
  /** The caller gave up while the call rang on this phone. */
  CANCELLED: 'CANCELLED',
  CONNECTION_LOST: 'CONNECTION_LOST',
  FAILED: 'FAILED',
} as const;

export type CallEndReason = (typeof CALL_END_REASON)[keyof typeof CALL_END_REASON];

const KNOWN_STATUSES: ReadonlySet<string> = new Set(Object.values(CALL_STATUS));
const KNOWN_END_REASONS: ReadonlySet<string> = new Set(Object.values(CALL_END_REASON));

export function isCallStatus(value: unknown): value is CallStatus {
  return typeof value === 'string' && KNOWN_STATUSES.has(value);
}

export function isCallEndReason(value: unknown): value is CallEndReason {
  return typeof value === 'string' && KNOWN_END_REASONS.has(value);
}

export interface CallSnapshot extends Revisioned {
  readonly status: CallStatus;
  /** Identifies one call on both phones. Null while there is no call. */
  readonly callId: string | null;
  /** Set only while `status` is ENDED. */
  readonly endReason: CallEndReason | null;
  readonly microphoneEnabled: boolean;
  readonly cameraEnabled: boolean;
  /** True while the front camera is the one in use. */
  readonly frontCamera: boolean;
  readonly remoteMicrophoneEnabled: boolean;
  readonly remoteCameraEnabled: boolean;
}

/** What the store holds before Kotlin has sent anything. Revision 0 is older than any real one. */
export const INITIAL_CALL_SNAPSHOT: CallSnapshot = {
  revision: 0,
  status: CALL_STATUS.IDLE,
  callId: null,
  endReason: null,
  microphoneEnabled: true,
  cameraEnabled: true,
  frontCamera: true,
  remoteMicrophoneEnabled: true,
  remoteCameraEnabled: true,
};
