import { APP_CONFIG } from '@/shared/constants/config';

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
    title: 'Host a call',
    intro: 'Start a room on this phone. The other phone joins it with the room code.',
    start: 'Start hosting',
    stop: 'Stop hosting',
    starting: 'Starting the room…',
    roomCodeLabel: 'Room code',
    addressLabel: 'Address',
    portLabel: 'Port',
    waitingHint: 'On the other phone, choose "Join a call" and enter these details.',
    connectedHint: 'The other phone is in the room.',
    busyAsClient: 'This phone has joined a room. Disconnect from it before you host.',
  },
  clientConnect: {
    title: 'Join a call',
    intro: 'Enter the details shown on the host phone. Both phones must be on the same Wi-Fi.',
    ipLabel: 'Host address',
    ipPlaceholder: '192.168.1.10',
    portLabel: 'Port',
    roomIdLabel: 'Room code',
    connect: 'Connect',
    cancel: 'Cancel',
    disconnect: 'Disconnect',
    connecting: 'Connecting to the host…',
    connectedHint: 'You are in the room.',
    busyAsHost: 'This phone is hosting a room. Stop hosting before you join another one.',
    errors: {
      ip: 'Enter an address like 192.168.1.10.',
      port: 'Enter a port from 1 to 65535.',
      roomId: `Enter the ${APP_CONFIG.roomIdLength}-character room code.`,
    },
  },
  connectionStatus: {
    idle: 'Not connected',
    starting: 'Starting',
    listening: 'Waiting for the other phone',
    connecting: 'Connecting',
    connected: 'Connected',
    reconnecting: 'Reconnecting',
    failed: 'Failed',
  },
  common: {
    retry: 'Try again',
    back: 'Back',
    notAvailable: 'Not available',
  },
  errorBoundary: {
    title: 'Something went wrong',
    message: 'The screen could not be shown. Try again.',
  },
} as const;
