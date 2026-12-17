import { toCallSnapshot } from '@/native/call.mapper';
import type { CallSnapshot } from '@/native/call.types';
import { toChatSnapshot } from '@/native/chat.mapper';
import type { ChatSnapshot } from '@/native/chat.types';
import { toConnectionSnapshot } from '@/native/connection.mapper';
import type { ConnectionSnapshot, HostTarget } from '@/native/connection.types';
import { toDiscoverySnapshot } from '@/native/discovery.mapper';
import type { DiscoverySnapshot } from '@/native/discovery.types';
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

export async function getCallSnapshot(): Promise<CallSnapshot> {
  const wire = await NativeP2PCall.getCallSnapshot();

  return toCallSnapshot(wire);
}

/** Client only. Kotlin refuses it without camera and microphone permission, so ask first. */
export function startVideoCall(): Promise<void> {
  log.debug('command: startVideoCall');

  return NativeP2PCall.startVideoCall();
}

/** Host only. Kotlin refuses it without camera and microphone permission, so ask first. */
export function acceptCall(): Promise<void> {
  log.debug('command: acceptCall');

  return NativeP2PCall.acceptCall();
}

export function rejectCall(): Promise<void> {
  log.debug('command: rejectCall');

  return NativeP2PCall.rejectCall();
}

/** Ends the call, or cancels it while it still rings on the other phone. */
export function endCall(): Promise<void> {
  log.debug('command: endCall');

  return NativeP2PCall.endCall();
}

/**
 * The three media commands do not return the new value. Kotlin publishes it in the
 * next call snapshot, so the button shows what the phone really does, not what was
 * asked for.
 */
export function toggleMicrophone(): Promise<void> {
  log.debug('command: toggleMicrophone');

  return NativeP2PCall.toggleMicrophone();
}

export function toggleCamera(): Promise<void> {
  log.debug('command: toggleCamera');

  return NativeP2PCall.toggleCamera();
}

export function switchCamera(): Promise<void> {
  log.debug('command: switchCamera');

  return NativeP2PCall.switchCamera();
}

export async function getDiscoverySnapshot(): Promise<DiscoverySnapshot> {
  const wire = await NativeP2PCall.getDiscoverySnapshot();

  return toDiscoverySnapshot(wire);
}

/**
 * Starts the search for Hosts on the local network. What it finds arrives as
 * discovery snapshots. Safe to call while a search runs.
 */
export function startDiscovery(): Promise<void> {
  log.debug('command: startDiscovery');

  return NativeP2PCall.startDiscovery();
}

/** Stops the search and empties the list. Safe to call when no search runs. */
export function stopDiscovery(): Promise<void> {
  log.debug('command: stopDiscovery');

  return NativeP2PCall.stopDiscovery();
}

export async function getChatSnapshot(): Promise<ChatSnapshot> {
  const wire = await NativeP2PCall.getChatSnapshot();
  return toChatSnapshot(wire);
}

/**
 * Sends a text to the other phone. The message appears in the next chat snapshot,
 * first as PENDING and then as DELIVERED. The text is not logged: it is private.
 */
export function sendChatMessage(text: string): Promise<void> {
  log.debug('command: sendChatMessage', { length: text.length });
  return NativeP2PCall.sendChatMessage(text);
}

/** Tells Kotlin whether the chat is on screen, so it knows which messages are unread. */
export function setChatOpen(open: boolean): Promise<void> {
  log.debug('command: setChatOpen', { open });
  return NativeP2PCall.setChatOpen(open);
}

/** During a call. Kotlin sends it to the other phone and reports it back as a reaction event. */
export function sendReaction(emoji: string): Promise<void> {
  log.debug('command: sendReaction', { emoji });
  return NativeP2PCall.sendReaction(emoji);
}
