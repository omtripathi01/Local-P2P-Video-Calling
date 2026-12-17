/** One short label per connection status. */
export const CONNECTION_STATUS_STRINGS = {
  idle: 'Not connected',
  starting: 'Starting',
  listening: 'Waiting for the other phone',
  connecting: 'Connecting',
  connected: 'Connected',
  reconnecting: 'Reconnecting',
  failed: 'Failed',
} as const;
