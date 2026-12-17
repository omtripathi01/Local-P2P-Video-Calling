/** Text of the call screen, in every stage of a call. */
export const CALL_STRINGS = {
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
} as const;
