import { toCallSnapshot } from '@/native/call.mapper';
import type { CallSnapshot } from '@/native/call.types';
import { toConnectionSnapshot } from '@/native/connection.mapper';
import type { ConnectionSnapshot } from '@/native/connection.types';
import NativeP2PCall from '@/native/specs/NativeP2PCall';
import type { Unsubscribe } from '@/shared/types';

/**
 * Events from the native module.
 *
 * This is the only file that subscribes to native events. A listener receives the
 * domain shape, already checked by the mapper. Every subscribe function returns
 * its own unsubscribe function, so a listener cannot be left behind.
 */

export type ConnectionSnapshotListener = (snapshot: ConnectionSnapshot) => void;

export function subscribeToConnectionSnapshots(listener: ConnectionSnapshotListener): Unsubscribe {
  const subscription = NativeP2PCall.onConnectionSnapshot(wire => {
    listener(toConnectionSnapshot(wire));
  });

  return () => subscription.remove();
}

export type CallSnapshotListener = (snapshot: CallSnapshot) => void;

export function subscribeToCallSnapshots(listener: CallSnapshotListener): Unsubscribe {
  const subscription = NativeP2PCall.onCallSnapshot(wire => {
    listener(toCallSnapshot(wire));
  });

  return () => subscription.remove();
}
