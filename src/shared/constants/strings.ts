/**
 * Every piece of user-facing text, grouped by area.
 * Changing wording or translating the app touches this file only.
 */
export const STRINGS = {
  app: {
    name: 'LocalCall',
  },
  home: {
    title: 'LocalCall',
    subtitle: 'Video calls between two phones on the same Wi-Fi. No internet needed.',
    hostTitle: 'Host a call',
    hostDescription: 'Start a room on this phone and wait for the other phone to join.',
    joinTitle: 'Join a call',
    joinDescription: 'Find a host on this network or enter its address.',
  },
  hostLobby: {
    title: 'Host',
    placeholder: 'The host room will appear here.',
  },
  clientConnect: {
    title: 'Join',
    placeholder: 'Hosts on this network will appear here.',
  },
  common: {
    retry: 'Try again',
    back: 'Back',
  },
  errorBoundary: {
    title: 'Something went wrong',
    message: 'The screen could not be shown. Try again.',
  },
} as const;
