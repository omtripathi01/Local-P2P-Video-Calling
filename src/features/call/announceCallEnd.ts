import { CALL_END_REASON } from '@/native';
import type { CallEndReason } from '@/native';
import { STRINGS } from '@/shared/constants';
import { showToast } from '@/shared/ui';

/**
 * What the user is told when a call ends, per reason. `null` means nothing is
 * said: the user ended or declined the call on this phone and already knows.
 *
 * `satisfies Record<CallEndReason, ...>` makes the table complete: a new reason
 * without an entry is a compile error here.
 */
const END_REASON_MESSAGE = {
  LOCAL_HANGUP: null,
  REMOTE_HANGUP: STRINGS.call.endReasons.remoteHangup,
  DECLINED: STRINGS.call.endReasons.declined,
  REJECTED: null,
  BUSY: STRINGS.call.endReasons.busy,
  NO_ANSWER: STRINGS.call.endReasons.noAnswer,
  CANCELLED: STRINGS.call.endReasons.cancelled,
  CONNECTION_LOST: STRINGS.call.endReasons.connectionLost,
  FAILED: STRINGS.call.endReasons.failed,
} as const satisfies Record<CallEndReason, string | null>;

/** Reasons that are a fault, not a choice made by one of the two users. */
const FAILURE_REASONS: ReadonlySet<CallEndReason> = new Set([
  CALL_END_REASON.CONNECTION_LOST,
  CALL_END_REASON.FAILED,
]);

/** Tells the user why a call ended, when there is something to tell. */
export function announceCallEnd(reason: CallEndReason): void {
  const message = END_REASON_MESSAGE[reason];

  if (message === null) {
    return;
  }
  showToast(message, FAILURE_REASONS.has(reason) ? 'danger' : 'neutral');
}
