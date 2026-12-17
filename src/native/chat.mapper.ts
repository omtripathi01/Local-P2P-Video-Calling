import { CHAT_MESSAGE_STATUS, isChatMessageStatus } from '@/native/chat.types';
import type { ChatMessage, ChatSnapshot, Reaction } from '@/native/chat.types';
import type { ChatMessageWire, ChatSnapshotWire, ReactionWire } from '@/native/specs/NativeP2PCall';
import { createLogger } from '@/shared/utils';

const log = createLogger('Bridge');

function isFilledString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

/**
 * Checks one message. Without an id it cannot be a list item, and without text
 * there is nothing to show, so such a message is dropped. An unknown status
 * becomes PENDING: it is the careful answer, "not confirmed".
 */
function toChatMessage(wire: ChatMessageWire): ChatMessage | null {
  if (!isFilledString(wire.id) || !isFilledString(wire.text)) {
    log.warn('chat message from native is not valid', { id: wire.id });
    return null;
  }
  return {
    id: wire.id,
    text: wire.text,
    sentAt: typeof wire.sentAt === 'number' ? wire.sentAt : 0,
    mine: wire.mine === true,
    status: isChatMessageStatus(wire.status) ? wire.status : CHAT_MESSAGE_STATUS.PENDING,
  };
}

/**
 * One bad entry is dropped and the rest of the conversation is kept.
 *
 * `undefined` is accepted as well as null: a key that Kotlin leaves out of the map
 * arrives as `undefined`.
 */
function toChatMessages(wire: readonly ChatMessageWire[] | null | undefined): ChatMessage[] {
  const messages: ChatMessage[] = [];
  for (const entry of wire ?? []) {
    const message = toChatMessage(entry);
    if (message !== null) {
      messages.push(message);
    }
  }
  return messages;
}

/** Turns the wire shape into the domain shape. This is the only way in for chat state. */
export function toChatSnapshot(wire: ChatSnapshotWire): ChatSnapshot {
  return {
    revision: wire.revision,
    messages: toChatMessages(wire.messages),
    unreadCount: typeof wire.unreadCount === 'number' ? Math.max(0, wire.unreadCount) : 0,
    available: wire.available === true,
  };
}

/** A reaction without an id or an emoji cannot be shown, so it is dropped. */
export function toReaction(wire: ReactionWire): Reaction | null {
  if (!isFilledString(wire.id) || !isFilledString(wire.emoji)) {
    log.warn('reaction from native is not valid', { id: wire.id });
    return null;
  }
  return { id: wire.id, emoji: wire.emoji, mine: wire.mine === true };
}
