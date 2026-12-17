import type { CodegenTypes, TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

/**
 * The contract between JavaScript and Kotlin.
 *
 * Codegen reads this file at build time and generates the Kotlin base class
 * `NativeP2PCallSpec`. A method or field that exists on one side only is a build error.
 *
 * Codegen supports simple types only, so values that are unions in our own code
 * (role, status, error code) cross the bridge as strings. They are validated and
 * converted in `connection.mapper.ts`.
 */

/**
 * Connection state as it crosses the bridge.
 *
 * role:      'NONE' | 'HOST' | 'CLIENT'
 * status:    'IDLE' | 'STARTING' | 'LISTENING' | 'CONNECTING' | 'CONNECTED' |
 *            'RECONNECTING' | 'FAILED'
 * errorCode: an error code such as 'E_ROOM_FULL'. Set only while status is 'FAILED'.
 */
export interface ConnectionSnapshotWire {
  /** Grows by one with every change. A lower number is an older state. */
  revision: number;
  role: string;
  status: string;
  roomId: string | null;
  /** Host role: this phone's address on the local network. Client role: the Host's address. */
  hostAddress: string | null;
  port: number | null;
  /** True while the other phone is in the room. */
  peerConnected: boolean;
  errorCode: string | null;
}

/**
 * Call state as it crosses the bridge.
 *
 * status:    'IDLE' | 'OUTGOING' | 'INCOMING' | 'CONNECTING' | 'ACTIVE' | 'RECONNECTING' | 'ENDED'
 * endReason: 'LOCAL_HANGUP' | 'REMOTE_HANGUP' | 'DECLINED' | 'REJECTED' | 'BUSY' | 'NO_ANSWER' |
 *            'CANCELLED' | 'CONNECTION_LOST' | 'FAILED'. Set only while status is 'ENDED'.
 *
 * 'ENDED' is short-lived: Kotlin publishes it with the reason, releases the call's
 * resources, and then publishes 'IDLE'.
 */
export interface CallSnapshotWire {
  /** Grows by one with every change. A lower number is an older state. */
  revision: number;
  status: string;
  callId: string | null;
  endReason: string | null;
  microphoneEnabled: boolean;
  cameraEnabled: boolean;
  /** True while the front camera is the one in use. */
  frontCamera: boolean;
  remoteMicrophoneEnabled: boolean;
  remoteCameraEnabled: boolean;
}

/** One Host that was found on the local network. */
export interface DiscoveredHostWire {
  /** The name the Host advertises. Unique on the network, so it serves as the list key. */
  name: string;
  roomId: string;
  address: string;
  port: number;
}

/**
 * What the search for Hosts on the local network has found so far.
 *
 * The Host side needs no command: Kotlin advertises the room by itself while this
 * phone hosts, and stops when hosting stops.
 */
export interface DiscoverySnapshotWire {
  /** Grows by one with every change. A lower number is an older state. */
  revision: number;
  /** True while this phone is searching. */
  searching: boolean;
  hosts: DiscoveredHostWire[];
  /** Set when the search could not start or stopped with an error. */
  errorCode: string | null;
}

export interface Spec extends TurboModule {
  /** The current state. Called once at start-up, after the event subscription is in place. */
  getConnectionSnapshot(): Promise<ConnectionSnapshotWire>;

  /**
   * Commands. The promise resolves when Kotlin has accepted the command, not when the
   * work is finished. Progress and later failures arrive as snapshots.
   * A refused command rejects with an error code.
   */
  startLocalServer(): Promise<void>;
  stopLocalServer(): Promise<void>;
  connectToHost(ip: string, port: number, roomId: string): Promise<void>;
  disconnectFromHost(): Promise<void>;

  /** The current call state. Called once at start-up, like `getConnectionSnapshot`. */
  getCallSnapshot(): Promise<CallSnapshotWire>;

  /** Client only: rings the Host. Needs camera and microphone permission. */
  startVideoCall(): Promise<void>;
  /** Host only: answers the ringing call. Needs camera and microphone permission. */
  acceptCall(): Promise<void>;
  /** Host only: declines the ringing call. */
  rejectCall(): Promise<void>;
  /** Either side: ends the call, or cancels it while it rings. */
  endCall(): Promise<void>;

  /** Mutes or unmutes this phone. The result arrives as `microphoneEnabled` in the next snapshot. */
  toggleMicrophone(): Promise<void>;
  /** Closes or opens this phone's camera. The result arrives as `cameraEnabled`. */
  toggleCamera(): Promise<void>;
  /** Changes between front and back camera. The result arrives as `frontCamera`. */
  switchCamera(): Promise<void>;

  /** The current result of the search. Called once at start-up, like the other snapshots. */
  getDiscoverySnapshot(): Promise<DiscoverySnapshotWire>;
  /** Starts the search for Hosts on the local network. Safe to call while it runs. */
  startDiscovery(): Promise<void>;
  /** Stops the search and empties the list. Safe to call when no search runs. */
  stopDiscovery(): Promise<void>;

  /** Emitted after every change of the connection state. */
  readonly onConnectionSnapshot: CodegenTypes.EventEmitter<ConnectionSnapshotWire>;
  /** Emitted after every change of the call state. */
  readonly onCallSnapshot: CodegenTypes.EventEmitter<CallSnapshotWire>;
  /** Emitted after every change of the search result. */
  readonly onDiscoverySnapshot: CodegenTypes.EventEmitter<DiscoverySnapshotWire>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('P2PCall');
