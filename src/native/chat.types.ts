import type { Revisioned } from '@/shared/state';

/**
 * The conversation and the reactions as the app uses them (the "domain" shape).
 *
 * The bridge delivers plain strings (see `ChatSnapshotWire` in the spec).
 * `chat.mapper.ts` checks them and produces these exact types.
 */
export const CHAT_MESSAGE_STATUS = {
  /** Written on this phone, not yet confirmed by the other phone. */
  PENDING: 'PENDING',
  /** The other phone has it. A message from the other phone always has this status. */
  DELIVERED: 'DELIVERED',
} as const;

export type ChatMessageStatus = (typeof CHAT_MESSAGE_STATUS)[keyof typeof CHAT_MESSAGE_STATUS];

const KNOWN_STATUSES: ReadonlySet<string> = new Set(Object.values(CHAT_MESSAGE_STATUS));

export function isChatMessageStatus(value: unknown): value is ChatMessageStatus {
  return typeof value === 'string' && KNOWN_STATUSES.has(value);
}

export interface ChatMessage {
  /** The same on both phones, so it serves as the list key. */
  readonly id: string;
  readonly text: string;
  /** When the sender wrote it, in milliseconds since 1970 (the sender's clock). */
  readonly sentAt: number;
  /** True for a message written on this phone. */
  readonly mine: boolean;
  readonly status: ChatMessageStatus;
}

export interface ChatSnapshot extends Revisioned {
  /** Oldest message first. */
  readonly messages: readonly ChatMessage[];
  /** Messages from the other phone that arrived while the chat was not open. */
  readonly unreadCount: number;
  /**
   * True while a second phone is in the room, so a message can be written. Kotlin
   * decides this, with the same rule it uses to accept or refuse a message.
   */
  readonly available: boolean;
}

/** What the store holds before Kotlin has sent anything. Revision 0 is older than any real one. */
export const INITIAL_CHAT_SNAPSHOT: ChatSnapshot = {
  revision: 0,
  messages: [],
  unreadCount: 0,
  available: false,
};

/** One emoji sent during a call. It is an event, not state: it is shown once and forgotten. */
export interface Reaction {
  /** Unique per reaction, so two equal emojis are two items on screen. */
  readonly id: string;
  readonly emoji: string;
  /** True for a reaction sent from this phone. */
  readonly mine: boolean;
}
