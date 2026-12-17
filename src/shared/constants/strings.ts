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
    subtitle: 'Video calls between two phones on the same Wi-Fi or hotspot. No internet needed.',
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
    addressLabel: 'Host address',
    portLabel: 'Port',
    waitingHint:
      'On the other phone, choose "Join a call". This room appears in its list. If it does not, enter these details there.',
    connectedHint: 'The other phone is in the room.',
    waitingForCallHint: 'Waiting for the other phone to start a video call.',
    busyAsClient: 'This phone has joined a room. Disconnect from it before you host.',
  },
  clientConnect: {
    title: 'Join a call',
    intro:
      'Choose the host phone from the list, or enter the details it shows. Both phones must be on the same Wi-Fi or hotspot.',
    hostsHeading: 'Hosts on this network',
    searching: 'Searching for hosts…',
    searchFailed: 'This phone could not search the network. Enter the details below.',
    join: 'Join',
    manualHeading: 'Or enter the details',
    ipLabel: 'Host address',
    ipPlaceholder: '192.168.1.10',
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
  call: {
    incomingTitle: 'Incoming video call',
    incomingSubtitle: 'The other phone in the room is calling you.',
    accept: 'Accept',
    decline: 'Decline',
    outgoingTitle: 'Calling…',
    outgoingSubtitle: 'Waiting for the other phone to answer.',
    cancel: 'Cancel',
    end: 'End call',
    status: {
      connecting: 'Connecting…',
      reconnecting: 'Reconnecting…',
      reconnectingDetail: 'The connection was interrupted. Trying to restore the call.',
    },
    /** Read by a screen reader before the time, for example "Call time 02:15". */
    durationLabel: 'Call time',
    localCameraOff: 'Your camera is off',
    localMicrophoneOff: 'You are muted',
    remoteCameraOff: 'The other camera is off',
    remoteMicrophoneOff: 'The other phone is muted',
    controls: {
      mute: 'Mute',
      unmute: 'Unmute',
      cameraOff: 'Camera off',
      cameraOn: 'Camera on',
      switchCamera: 'Flip',
    },
    endReasons: {
      remoteHangup: 'The other phone ended the call.',
      declined: 'The other phone declined the call.',
      busy: 'The other phone is busy.',
      noAnswer: 'The call was not answered.',
      cancelled: 'The caller cancelled the call.',
      connectionLost: 'The call ended because the connection was lost.',
      failed: 'The call could not be completed.',
    },
  },
  permissions: {
    denied: 'Calls need camera and microphone access.',
    blocked:
      'Camera and microphone access is turned off for LocalCall. Allow both in Settings to make calls.',
    openSettings: 'Open settings',
  },
  common: {
    sameNetworkHint: 'Both phones must be on the same Wi-Fi or hotspot.',
    retry: 'Try again',
    back: 'Back',
    notAvailable: 'Not available',
  },
  errorBoundary: {
    title: 'Something went wrong',
    message: 'The screen could not be shown. Try again.',
  },
} as const;
