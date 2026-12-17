# Lifecycle management

This document explains what the app does when something outside the call changes: the network, the screen, permissions, other apps that want audio or the camera, and the end of a call. How a link is detected as lost and how it is repaired is in [Connection handling](CONNECTION.md).

Which of these behaviours were tested, and how, is in [Testing](TESTING.md).

Contents:

1. [The requirements and where they are handled](#1-the-requirements-and-where-they-are-handled)
2. [Network disconnection during a call](#2-network-disconnection-during-a-call)
3. [Call termination from either device](#3-call-termination-from-either-device)
4. [Background and foreground](#4-background-and-foreground)
5. [Permission denial and recovery](#5-permission-denial-and-recovery)
6. [Audio interruptions](#6-audio-interruptions)
7. [Camera trouble](#7-camera-trouble)
8. [Release of resources](#8-release-of-resources)
9. [No duplicate listeners, no leaks](#9-no-duplicate-listeners-no-leaks)

## 1. The requirements and where they are handled

| Requirement of the assignment | Section | Main classes |
|---|---|---|
| Handle network disconnection during calls | 2 | `CallRecovery`, `ClientLink`, `HostSession`, `PeerLink` |
| Handle call termination from either device | 3 | `CallManager`, `CallForegroundService` |
| Handle app background and foreground transitions | 4 | `CallForegroundService`, `CallServiceController`, `AppVisibilityMonitor`, `LocalMediaControls` |
| Handle camera and microphone permission denial | 5 | `permissions.service.ts`, `useMediaCommand`, `MediaPermissionChecker` |
| Handle audio interruptions | 6 | `AudioRouter`, `LocalMediaControls` |
| Release camera, audio and WebRTC resources properly | 8 | `CallManager.finish`, `WebRtcMediaSession`, `LocalMedia`, `PeerLink`, `AudioRouter` |
| Prevent duplicate event listeners and resource leaks | 9 | `P2PCallModule`, `eventBridge.ts`, `bootstrap.ts`, `CallTimers` |

One design choice supports all of them: the call lives in Kotlin objects that are created once per process ([Architecture](ARCHITECTURE.md#5-object-lifetimes-and-dependency-injection)), and all of its state is handled on one thread ([Architecture](ARCHITECTURE.md#9-threading-the-call-thread)). The screen only draws state, so no screen event can break a call.

## 2. Network disconnection during a call

A call uses two links, and each has its own recovery. The details, the state tables and the timeouts are in [Connection handling](CONNECTION.md). In short:

| What happens | What the user sees | What the app does |
|---|---|---|
| Wi-Fi drops for a moment | "Reconnecting…" on the call screen. The call screen stays. | The call goes to `RECONNECTING`. Camera, microphone and peer connection stay open. |
| The network returns within 30 s | Video and audio continue | The Client rejoins the Host's room with the same peer ID, then negotiates a new media path (ICE restart). The call returns to `ACTIVE`. |
| The network does not return within 30 s | The call screen closes with "The call ended because the connection was lost." | The call ends with `CONNECTION_LOST`. Everything is released. |
| Only the WebSocket drops; media still flows | Nothing changes in the call | The call stays `ACTIVE`. The link has 30 s to come back. |
| The other app is killed | "Reconnecting…", then the call ends after the window | The same path as a lost network. The app cannot tell the two apart. |

A clear ending after 30 seconds was chosen over retrying forever. An endless "Reconnecting…" screen keeps the camera, the microphone and the battery in use for a call that will not come back.

## 3. Call termination from either device

**Ways a call ends.**

| Trigger | Phone that triggers | Other phone |
|---|---|---|
| "End call" during a call | Sends `call_end`, ends with `LOCAL_HANGUP` | Receives `call_end`, ends with `REMOTE_HANGUP` |
| "Cancel" while it rings (caller) | Sends `call_end`, ends with `LOCAL_HANGUP` | Incoming call screen closes, `CANCELLED` |
| "Decline" (Host) | Sends `call_reject`, ends with `REJECTED` | Ends with `DECLINED` |
| "End call" in the notification | The same as "End call" on the screen | |
| Nobody answers for 30 s | The caller sends `call_end`, ends with `NO_ANSWER` | Incoming call screen closes |
| The app is swiped away during a call | Sends `call_end` and `leave`, then the process ends | Receives both. The call ends with `REMOTE_HANGUP` and the connection ends too. |
| A link cannot be recovered | Ends with `CONNECTION_LOST` | The same, by its own timer |

Both phones use the same code for ending: every path calls `CallManager.finish`, which releases everything (section 8). The two phones do not need to agree on anything for cleanup to happen. Each cleans up by itself, also when the `call_end` message never arrives.

**Edge cases.**

- **Both press "End call" at the same moment.** Each phone ends its own call and then receives a `call_end` for a call that no longer exists. The message carries a `callId` that is not the current one and is dropped.
- **A button is pressed twice.** `endCall()` with no call does nothing. A second `acceptCall()` is refused with `E_INVALID_STATE`, because the call is no longer ringing.
- **A late message from an earlier call.** It carries the old `callId` and is dropped.
- **The Android back button on the call screen** is switched off (`useBlockHardwareBack`). A call screen closes only when the call is over, so a running call cannot be hidden by accident.
- **The other phone vanishes without a message** (battery empty, app killed). Its silence is found by the keep-alive and by WebRTC, and the call ends after the reconnect window with `CONNECTION_LOST`.

**The app is swiped away.** While a call has the camera or microphone open, the foreground service is running, and Android tells it when the user removes the app from the recent apps list (`CallForegroundService.onTaskRemoved`). The service ends the call (`call_end`), closes the connection (`leave`), and the process ends. The other phone learns at once that the call is over.

Without a running call there is no service, so a Host that is only waiting, or whose call is only ringing, cannot say goodbye when it is swiped away. The Client then sees a lost link and gives up after 30 seconds. See [Limitations](LIMITATIONS.md).

**Process death.** If Android kills the process or the app crashes, the call is gone. The service is declared `START_NOT_STICKY`: Android does not start it again, because a "Call in progress" notification without a call would be a lie. The other phone ends its call through the reconnect window.

## 4. Background and foreground

**The call does not depend on the screen.** Call state and call logic are in Kotlin objects with the lifetime of the process. React Native may pause JavaScript in the background or create the bridge module again. Neither ends a call.

**Foreground service.** Android stops the work of an app soon after it leaves the screen, and it closes camera and microphone for apps in the background. A foreground service tells Android, and the user, that the app is doing something the user asked for.

| Property | Value |
|---|---|
| Class | `service/CallForegroundService.kt`, started and stopped by `CallServiceController` |
| Runs while the call status is | `OUTGOING`, `CONNECTING`, `ACTIVE`, `RECONNECTING`: the statuses with camera or microphone open |
| Service types | `camera` and `microphone` |
| Notification | "Call in progress", silent, cannot be dismissed. A tap opens the app. One action: "End call". |
| Stops | When the call ends. The stop request goes through the service itself. |

- The service holds no call logic. `CallServiceController` only listens to the call state and starts or stops the service. `CallManager` does not know that a service exists.
- The service starts only after a button press ("Start video call" or "Accept"), when the app is on screen and the permissions are granted. Android requires both for a service of these types.
- If Android refuses to start the service, the failure is logged and the call goes on for as long as the app stays on screen.
- On Android 13 and later the notification is visible only if the user allowed notifications. The app asks for this in the same run of dialogs as camera and microphone. The answer does not matter for the call: the service and the call work without a visible notification.

**What happens to media when the app leaves the screen.** `AppVisibilityMonitor` counts the started activities of the app. When none is started (Home button, another app, screen locked), the app counts as not visible.

| Media | In the background | Back in the foreground |
|---|---|---|
| Microphone and received audio | Continue. The call can go on as an audio call. | No change |
| Camera | Closed. The other phone is told with `media_state` and shows "The other camera is off". | Opened again if the user had it on. The other phone is told. |
| Received video | Still received. Nothing is drawn while the screen is not shown. | Drawn again |

The camera is closed for two reasons: the user cannot see what the camera would send, and a closed camera saves battery. The other phone shows a placeholder and not a frozen last frame.

The user's own choice is kept apart from this temporary reason (`LocalMediaControls`). If the user had switched the camera off before leaving, it stays off after the return. If it was on, it comes back.

**Return to the foreground.** The JavaScript stores were kept current by snapshot events while the app was away, or they are filled by the next event. The screen shows the real state. The permission status is read again (section 5).

**JavaScript reload during a call** (development builds only). The start-up routine subscribes to the events and then asks Kotlin for the current snapshots. The call route opens again for the running call.

**Screen.** The activity is locked to portrait, so turning the phone does not recreate the activity or the video surfaces. While a call is shown the video view keeps the display on (`keepScreenOn`), so the screen does not time out and close the camera in the middle of a call. If the user switches the screen off with the power button, the app counts as not visible and the camera closes as described above. Outside a call the display follows the system timeout. See [Limitations](LIMITATIONS.md).

**Limits.** The Host must have the app on screen to see an incoming call: there is no service and no notification while the Host only waits. See [Limitations](LIMITATIONS.md).

## 5. Permission denial and recovery

A call needs the camera and the microphone. Both are runtime permissions.

**When the app asks.** At the moment the permission is needed, not at app start: when the Client presses "Start video call" and when the Host presses "Accept". A user who is asked in context understands the request.

**The three states** (`src/features/permissions/`):

| State | Meaning | What the app does |
|---|---|---|
| `GRANTED` | Both are allowed | The command is sent to Kotlin |
| `DENIED` | Not allowed, and Android will ask again | The command is not sent. A short message says that calls need camera and microphone access. The next press asks again. |
| `BLOCKED` | The user refused for good. Android no longer shows the dialog. | The screen shows a notice with an "Open settings" button that opens the app's page in the system Settings. |

**Recovery.** The permission status is a query that runs again every time the app returns to the foreground. After the user has allowed the permissions in Settings and comes back, the notice disappears without any further step, and the next press starts the call.

Android answers a silent check only with "granted" or "not granted". Only the answer to a request can say "blocked". The query therefore keeps `BLOCKED` until a check says `GRANTED`, so the notice does not vanish while it is still needed.

**Checked twice.** JavaScript asks the user. Kotlin checks again before it opens the camera or the microphone (`MediaPermissionChecker`) and refuses the command with `E_PERMISSION_DENIED` when a permission is missing. The core does not trust its caller, and opening a camera without permission would crash.

**Cases.**

| Case | Result |
|---|---|
| The Client denies | No call is created. Nothing was sent to the Host. |
| The Host denies while a call rings | The call keeps ringing. The Host can allow and accept, decline, or let the caller's 30 s timer end it. |
| The caller gives up while the Host's dialog is open | The accept is skipped: the app checks that the call still rings before it sends the command. |
| Permission is granted but the camera or microphone cannot be opened | Client: `startVideoCall()` is rejected with `E_MEDIA_FAILED` and no call is created. Host, after accept: the call ends with `FAILED`. |
| The user removes a permission in Settings during a call | Android ends the app's process. This is system behaviour. The other phone ends the call through the reconnect window. |

## 6. Audio interruptions

Audio is handled in one class, `core/audio/AudioRouter.kt`, with Android's `AudioManager`.

**During a call** (`AudioRouter.activate`, called when the call is answered and connecting):

| Step | What | Why |
|---|---|---|
| Audio focus | Requests focus for voice communication | Android's way for apps to take turns with audio. Music from another app stops. |
| Audio mode | `MODE_IN_COMMUNICATION`. The mode before the call is remembered. | Turns on the phone's echo canceller path |
| Route | A headset if one is connected (wired, USB or Bluetooth), the loudspeaker otherwise | In a video call the phone is held in front of the face, not at the ear |

WebRTC's audio module is created with the hardware echo canceller and noise suppressor switched on (`WebRtcEngine`).

**When another app takes the audio** (an incoming phone call, an alarm):

1. Android reports a loss of audio focus. The callback only posts the event to the call thread.
2. The microphone is closed. The other phone is told with `media_state` and shows "The other phone is muted".
3. The call stays connected. Video continues.
4. When focus returns, the audio mode and the route are set again, because the other app may have changed them. The microphone returns to what the user had chosen.

- The user's choice is kept apart from the interruption, as with the camera in section 4. A user who had muted before the interruption stays muted after it.
- A request to be quieter for a moment ("duck", for example a notification sound) is ignored. A call keeps going.
- An interruption that belongs to one call does not carry into the next (`LocalMediaControls.reset`).

**At the end of a call** (`AudioRouter.deactivate`): the route is reset, the mode from before the call is restored, and audio focus is given back. Each step is the mirror of a step in `activate`, in the same class.

Limits of the audio handling are in [Limitations](LIMITATIONS.md): the route is chosen when call audio starts and when focus returns, there is no button to choose it, there is no ringtone, and the local Mute button does not show an interruption.

## 7. Camera trouble

A problem with the camera never ends a call. Audio and the other phone's video are not affected by it.

| Event | Handling |
|---|---|
| The camera reports an error | The camera is shown as off (`cameraEnabled: false`), capture is stopped, the other phone is told and shows "The other camera is off". "Camera on" tries again. |
| Another app takes the camera | The same |
| The camera delivers no frames for some seconds | Only logged. Frames normally return by themselves. If they do not, "Camera off" and "Camera on" opens the camera again. |
| Switching the camera fails | Logged. The camera that was in use stays. |
| The camera cannot be opened when the call starts | The Client's call is not created (`E_MEDIA_FAILED`). On the Host the answered call ends with `FAILED`. |

**"Camera off" really closes the camera.** `LocalMedia.setCameraEnabled(false)` stops capture, so the camera indicator of the phone goes out. Disabling only the video track would keep the camera open and send black frames. While the camera is off, "Flip" is disabled on the screen.

## 8. Release of resources

A call holds things the phone has only one of: the camera, the microphone, the audio mode, audio focus. If one is not given back, the camera stays busy for other apps, the indicator stays on, or the next call fails.

**Rules.**

- **One way out.** Every end of a call, from any status and for any reason, goes through `CallManager.finish`. There is no second cleanup path that could be forgotten.
- **`release()` can be called twice.** A second call does nothing (`Releasable`). Cleanup can start from several directions at once, for example when the user hangs up while the network drops.
- **`release()` never throws.** Each step runs in a wrapper (`safely`) that logs a failure and continues, so one failing step does not leave the other resources held.
- **Reverse order of creation.** Users of a resource are removed before the resource.

**The order at the end of a call**, as it is in the code:

| # | Step | Where |
|---|---|---|
| 1 | All timers are cancelled: ring, connect, ICE restart, reconnect window | `CallTimers.cancelAll` |
| 2 | `ENDED` with the reason is published. JavaScript closes the call screen. The foreground service is asked to stop. | `CallStateStore`, `CallServiceController` |
| 3 | The remote video track is taken from its views, then the local one | `VideoRouter.setTrack(…, null)` |
| 4 | The peer connection is disposed. Queued candidates are dropped. | `PeerLink.release` |
| 5 | The camera is stopped, then disposed | `LocalMedia.release` |
| 6 | The video track and the audio track are disposed | `LocalMedia.release` |
| 7 | The video source and the audio source are disposed. The microphone is free. | `LocalMedia.release` |
| 8 | The capture thread is disposed | `LocalMedia.release` |
| 9 | Audio: the route is reset, the earlier audio mode is restored, audio focus is given back | `AudioRouter.deactivate` |
| 10 | `IDLE` is published. A new call can start. | `CallStateStore` |

The video views release their own drawing surface when they leave the screen (`RtcVideoLayout.onDetachedFromWindow`).

**What stays alive.** The WebRTC factory and its graphics context (`WebRtcEngine`) are created on first use and kept for the life of the process. They are expensive to build and hold neither the camera nor the microphone. The signaling link and the room also stay: after a call the two phones are still connected and can call again.

**The connection has the same discipline.** `stopLocalServer()`, `disconnectFromHost()` and a failed connection all go through `ConnectionManager.releaseSessions`: a `leave` message is sent when the phone is in a room, the socket or the server is closed, timers are cancelled, and the binding to the local network is removed.

**How release was checked.** Each step writes a log line ("Media released", "Call audio off", "Call service stopped"). In the tests these lines appeared after each ended call, and a new call could be started right after. See [Testing](TESTING.md).

## 9. No duplicate listeners, no leaks

**One subscription to native events in JavaScript.**

- `src/native/eventBridge.ts` is the only file that subscribes to native events. Components never do. They read stores.
- `src/app/bootstrap.ts` connects the events to the stores once and returns one cleanup function. The root component runs the cleanup when it unmounts (`useBootstrap`). A reload during development removes the old subscriptions before new ones are added.
- The routine subscribes first and asks for the current snapshot second, so a change between the two steps is not lost. Each snapshot has a revision number, and a store ignores a snapshot that is not newer than the one it holds (`createSnapshotStore`).

**One emitter in Kotlin.**

- `P2PCallModule` is the only class that emits events. It adds one listener to each state store when it is created.
- React Native calls `invalidate()` before it creates the module again. There the listeners are removed and a running search for Hosts is stopped. A reload does not leave an old module emitting a second copy of every event.

This was checked on an emulator: after a JavaScript reload while hosting, the state was shown again and every change produced exactly one event.

**Register and unregister are a pair.**

- A component that registers a listener in an effect removes it in the cleanup of the same effect (app state, back button, keyboard).
- In Kotlin, the audio focus request (`AudioRouter`), the NSD registration (`ServiceAdvertiser`) and the NSD search (`HostBrowser`) are each started and stopped in the same class. `AppVisibilityMonitor` registers once and lives as long as the process.
- Every timer is a stored job, cancelled when its status is left. All timers of a call are cancelled in one call (`CallTimers.cancelAll`).
- Every coroutine runs in the scope of the call thread. Nothing uses a global scope.

**Tied to the screen that needs it.** The search for Hosts runs only while the Join screen is open and the phone is not connected (`useHostDiscovery`). It stops when the screen closes.

**No reference to a screen.** The core holds the application context, never an activity. Holding an activity would keep a destroyed screen in memory. A video view registers with `VideoRouter` when it enters the window and removes itself when it leaves, so the router never keeps a dead view.
