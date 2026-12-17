import { CALL_END_REASON, CALL_STATUS, isCallEndReason, isCallStatus } from '@/native/call.types';
import type { CallEndReason, CallSnapshot, CallStatus } from '@/native/call.types';
import type { CallSnapshotWire } from '@/native/specs/NativeP2PCall';
import { createLogger } from '@/shared/utils';

const log = createLogger('Bridge');

/**
 * A status this app does not know becomes IDLE. IDLE shows no call screen, so a
 * mistake on the native side appears in the log and cannot hold the user on a
 * screen that has no way out.
 */
function toCallStatus(value: string): CallStatus {
  if (isCallStatus(value)) {
    return value;
  }
  log.warn('unknown call status from native', { status: value });

  return CALL_STATUS.IDLE;
}

/**
 * An ended call always has a reason, and no other status has one. A reason that
 * is missing or unknown becomes FAILED, so the user is still told the call ended.
 */
function toEndReason(status: CallStatus, value: string | null | undefined): CallEndReason | null {
  if (status !== CALL_STATUS.ENDED) {
    return null;
  }
  if (isCallEndReason(value)) {
    return value;
  }
  log.warn('unknown call end reason from native', { endReason: value });

  return CALL_END_REASON.FAILED;
}

/** Turns the wire shape into the domain shape. This is the only way in for call state. */
export function toCallSnapshot(wire: CallSnapshotWire): CallSnapshot {
  const status = toCallStatus(wire.status);

  return {
    revision: wire.revision,
    status,
    // A key that Kotlin leaves out of the map arrives as `undefined`.
    callId: wire.callId ?? null,
    endReason: toEndReason(status, wire.endReason),
    microphoneEnabled: wire.microphoneEnabled === true,
    cameraEnabled: wire.cameraEnabled === true,
    frontCamera: wire.frontCamera === true,
    remoteMicrophoneEnabled: wire.remoteMicrophoneEnabled === true,
    remoteCameraEnabled: wire.remoteCameraEnabled === true,
  };
}
