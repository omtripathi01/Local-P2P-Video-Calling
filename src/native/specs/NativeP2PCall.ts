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

  /** Emitted after every change of the connection state. */
  readonly onConnectionSnapshot: CodegenTypes.EventEmitter<ConnectionSnapshotWire>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('P2PCall');
