import { APP_CONFIG } from '@/shared/constants/config';

/** Text of the Join screen. */
export const CLIENT_CONNECT_STRINGS = {
  title: 'Join a call',
  intro:
    'Choose the host phone from the list, or enter the details it shows. Both phones must be on the same Wi-Fi or hotspot.',
  addressNeeded:
    'No host with this room code was found yet. Enter the host address shown on the other phone too.',
  hostsHeading: 'Hosts on this network',
  searching: 'Searching for hosts…',
  searchingHint: 'Start hosting on the other phone. Its room appears here by itself.',
  searchFailed: 'This phone could not search the network. Enter the details below.',
  join: 'Join',
  manualHeading: 'Or enter the details',
  ipLabel: 'Host address',
  ipPlaceholder: 'For example 192.168.1.10',
  portLabel: 'Port',
  roomIdLabel: 'Room code',
  connect: 'Connect',
  cancel: 'Cancel',
  disconnect: 'Disconnect',
  connecting: 'Connecting to the host…',
  connectedHint: 'You are in the room.',
  startCall: 'Start video call',
  busyAsHost: 'This phone is hosting a room. Stop hosting before you join another one.',
  errors: {
    ip: 'Enter an address like 192.168.1.10.',
    port: 'Enter a port from 1 to 65535.',
    roomId: `Enter the ${APP_CONFIG.roomIdLength}-character room code.`,
  },
} as const;
