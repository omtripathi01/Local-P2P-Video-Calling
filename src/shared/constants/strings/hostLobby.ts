/** The details of an open room, as text. A missing value is already replaced by a fallback. */
interface RoomShareDetails {
  readonly roomId: string;
  readonly address: string;
  readonly port: string;
}

/** Text of the Host screen. */
export const HOST_LOBBY_STRINGS = {
  title: 'Host a call',
  intro: 'Start a room on this phone. The other phone joins it with the room code.',
  start: 'Start hosting',
  stop: 'Stop hosting',
  starting: 'Starting the room…',
  roomCodeLabel: 'Room code',
  addressLabel: 'Host address',
  portLabel: 'Port',
  waitingHint:
    'On the other phone, choose "Join a call". This room appears in its list. If it does not, enter these details there.',
  connectedHint: 'The other phone is in the room.',
  waitingForCallHint: 'Waiting for the other phone to start a video call.',
  busyAsClient: 'This phone has joined a room. Disconnect from it before you host.',
  /** Read by a screen reader for the share button. */
  share: 'Share the room details',
  /** The message the share sheet of Android sends, for example to a messenger. */
  shareMessage: ({ roomId, address, port }: RoomShareDetails): string =>
    [
      'Join my LocalCall room.',
      `Room code: ${roomId}`,
      `Host address: ${address}`,
      `Port: ${port}`,
      'Both phones must be on the same Wi-Fi or hotspot.',
    ].join('\n'),
} as const;
