export {
  CONNECTION_ROLE,
  CONNECTION_STATUS,
  INITIAL_CONNECTION_SNAPSHOT,
} from '@/native/connection.types';
export type {
  ConnectionRole,
  ConnectionSnapshot,
  ConnectionStatus,
  HostTarget,
} from '@/native/connection.types';
export { subscribeToConnectionSnapshots } from '@/native/eventBridge';
export type { ConnectionSnapshotListener } from '@/native/eventBridge';
export {
  connectToHost,
  disconnectFromHost,
  getConnectionSnapshot,
  startLocalServer,
  stopLocalServer,
} from '@/native/p2pCall.service';
export { useNativeCommand } from '@/native/useNativeCommand';
export type { NativeCommand, NativeCommandHandle } from '@/native/useNativeCommand';
