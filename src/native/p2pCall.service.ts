import { toConnectionSnapshot } from '@/native/connection.mapper';
import type { ConnectionSnapshot, HostTarget } from '@/native/connection.types';
import NativeP2PCall from '@/native/specs/NativeP2PCall';
import { createLogger } from '@/shared/utils';

/**
 * Commands and queries for the native module.
 *
 * The rest of the app calls these functions and never the module itself, so the
 * native API can change in one place. A command resolves when Kotlin has accepted
 * it. Progress and later failures arrive as snapshots (see `eventBridge.ts`).
 * A refused command rejects with `{ code, message }`. Callers do not catch it:
 * it reaches the single error path of the query client.
 */

const log = createLogger('Bridge');

export async function getConnectionSnapshot(): Promise<ConnectionSnapshot> {
  const wire = await NativeP2PCall.getConnectionSnapshot();

  return toConnectionSnapshot(wire);
}

export function startLocalServer(): Promise<void> {
  log.debug('command: startLocalServer');

  return NativeP2PCall.startLocalServer();
}

export function stopLocalServer(): Promise<void> {
  log.debug('command: stopLocalServer');

  return NativeP2PCall.stopLocalServer();
}

export function connectToHost(target: HostTarget): Promise<void> {
  log.debug('command: connectToHost', { ...target });

  return NativeP2PCall.connectToHost(target.ip, target.port, target.roomId);
}

export function disconnectFromHost(): Promise<void> {
  log.debug('command: disconnectFromHost');

  return NativeP2PCall.disconnectFromHost();
}
