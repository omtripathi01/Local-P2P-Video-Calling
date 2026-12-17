/** Text of the chat, on its own screen and on top of a call. */
export const CHAT_STRINGS = {
  title: 'Chat',
  open: 'Open chat',
  close: 'Close chat',
  inputPlaceholder: 'Message',
  send: 'Send',
  emptyTitle: 'No messages yet',
  emptyDescription:
    'Say hello. Messages stay on these two phones and are gone when the room is closed.',
  pending: 'Sending',
  delivered: 'Delivered',
  /** Read by a screen reader before the text of a message, so it is clear who wrote it. */
  sentByMe: 'You',
  sentByThem: 'Other phone',
  unavailable: 'Chat is available while both phones are in the room.',
} as const;
