export { CALL_END_REASON, CALL_STATUS, INITIAL_CALL_SNAPSHOT } from '@/native/call.types';
export type { CallEndReason, CallSnapshot, CallStatus } from '@/native/call.types';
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
export { INITIAL_DISCOVERY_SNAPSHOT } from '@/native/discovery.types';
export type { DiscoveredHost, DiscoverySnapshot } from '@/native/discovery.types';
export {
  subscribeToCallSnapshots,
  subscribeToConnectionSnapshots,
  subscribeToDiscoverySnapshots,
} from '@/native/eventBridge';
export type {
  CallSnapshotListener,
  ConnectionSnapshotListener,
  DiscoverySnapshotListener,
} from '@/native/eventBridge';
export {
  acceptCall,
  connectToHost,
  disconnectFromHost,
  endCall,
  getCallSnapshot,
  getConnectionSnapshot,
  getDiscoverySnapshot,
  rejectCall,
  startDiscovery,
  startLocalServer,
  startVideoCall,
  stopDiscovery,
  stopLocalServer,
  switchCamera,
  toggleCamera,
  toggleMicrophone,
} from '@/native/p2pCall.service';
export { RTCVideoView } from '@/native/RTCVideoView';
export type { RTCVideoViewProps, VideoObjectFit, VideoStreamType } from '@/native/RTCVideoView';
export { useNativeCommand } from '@/native/useNativeCommand';
export type { NativeCommand, NativeCommandHandle } from '@/native/useNativeCommand';
