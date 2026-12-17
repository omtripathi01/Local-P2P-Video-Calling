# Connection handling and lifecycle

> **Status.** This document describes the intended handling. Nothing here is confirmed on devices yet. Each section is confirmed and extended when its milestone lands: connection handling in M1, call termination in M2 and M3, reconnection in M4, background, permissions, audio and resource release in M5.

Contents:

1. [Connection handling and failure cases](#1-connection-handling-and-failure-cases)
2. [Reconnection](#2-reconnection)
3. [Call termination from either side](#3-call-termination-from-either-side)
4. [Background and foreground](#4-background-and-foreground)
5. [Permission denial and recovery](#5-permission-denial-and-recovery)
6. [Audio focus and interruptions](#6-audio-focus-and-interruptions)
7. [Resource release](#7-resource-release)
8. [Prevention of duplicate listeners and leaks](#8-prevention-of-duplicate-listeners-and-leaks)
9. [Threading model](#9-threading-model)

## 1. Connection handling and failure cases

The signaling link has its own state machine: `IDLE`, `STARTING`, `LISTENING`, `CONNECTING`, `CONNECTED`, `RECONNECTING`, `FAILED`. The current state is always visible on the connection screens. The full table is in [Architecture](ARCHITECTURE.md#9-state-machines).

- **Host.** Starting the server moves `IDLE` to `STARTING` and then `LISTENING`. If the port is busy or there is no network, the state becomes `FAILED` with a reason. Stopping the server returns to `IDLE` from any state.
- **Client.** Connecting opens the socket and sends `join`. A `join_ack` moves the state to `CONNECTED`. A refusal, an unreachable Host or a missing answer moves it to `FAILED` with a reason. Automatic retries are added in M4.
- **Keep-alive.** WebSocket ping and pong frames run on the open socket. A missing pong marks the link as dead, because a TCP connection does not notice a Wi-Fi drop by itself.

| Case | Handling |
|---|---|
| Wrong room ID | `join_reject (ROOM_NOT_FOUND)`. The Client goes to `FAILED` with that reason. No retry. |
| A second Client tries to join | `join_reject (ROOM_FULL)`. |
| Wrong IP, or the Host's server is not running | `FAILED` with `E_CONNECT_FAILED`, or `E_CONNECT_TIMEOUT` after 5 seconds. The form stays filled in, so the user can correct it and try again. |
| The Host accepts the socket but never answers `join` | `FAILED` with `E_CONNECT_TIMEOUT` after 5 seconds. |
| Different app versions | `join_reject (VERSION_MISMATCH)`. |
| Broken JSON or an unknown message type | Logged and ignored. The connection stays open. |
| The Host stops the server | The Host sends `leave` and closes. The Client shows `E_HOST_CLOSED` and does not retry. |
| The Client disconnects | The Client sends `leave` and closes. The Host returns to `LISTENING` and the room stays open. |
| The same Client joins again on a new socket | The Host recognises its `peerId`, closes the old socket and answers `join_ack` with `resumed: true`. |
| The link is lost without a goodbye | The socket closes or the ping fails. Today the Host returns to `LISTENING` and the Client goes to `FAILED` with `E_CONNECTION_LOST`. With M4 both sides first pass through `RECONNECTING` for the reconnection window. |

**Refused commands and later failures are two different things.** A command that is not valid in the current state (start hosting twice, connect while hosting) is refused at once: its promise rejects with a code and the user sees a short message. A failure that happens later (Host not found, link lost) is part of the state: the snapshot carries `FAILED` and an error code, and the screen shows it for as long as it is true.

**Confirmed in M1** on an emulator against a simulated peer: every row of the table above except the last, the state surviving a JavaScript reload, and one event per change after the reload (no duplicate listeners). Two real phones are checked together with M2.

Every wait has a timeout. The values are in one Kotlin `Config` object and are listed in [Architecture](ARCHITECTURE.md#timeouts).

## 2. Reconnection

Two layers can break, and each has its own repair.

**The signaling socket.**

- The Client retries with exponential backoff: 1, 2, 4, 8, 8 seconds.
- A network callback from Android triggers an immediate retry when the network returns.
- After reconnecting, the Client sends `join` with the same `peerId`. The Host recognises the device and answers `join_ack` with `resumed: true`.
- The Host keeps the room open and waits. It does not dial out.

**The media path.**

- When WebRTC reports the ICE connection as disconnected, the call state becomes `RECONNECTING` and the screen shows a banner. A short loss often heals by itself.
- If it does not heal, or the network changed, the Client performs an ICE restart. The peer connection, the camera and the tracks stay alive, so video resumes without rebuilding the call.
- Only the Client starts an ICE restart. A fixed offerer means two offers can never collide.

**The deadline.** If either layer is still broken after 30 seconds, the call ends with the reason "network lost". An endless "Reconnecting" screen is worse than a clear ending.

**What is not retried.** A refusal (`ROOM_NOT_FOUND`, `ROOM_FULL`, `VERSION_MISMATCH`), a `leave` from the other side, and a disconnect the user asked for.

**Known gap.** If the Host receives a new IP address after it rejoins the Wi-Fi network, the Client's retries go to the old address and fail. See [Limitations](LIMITATIONS.md).

## 3. Call termination from either side

- Either phone can end the call. `endCall()` moves the local state to `ENDED` and sends `call_end` with a reason. The other phone receives `call_end` and moves to `ENDED` too.
- The caller can cancel while ringing. The Host's incoming call screen closes.
- If the Host stops the server during a call, it sends `call_end` and `leave` and then closes. The Client ends the call and does not retry.
- A command pressed twice (for example Accept) is an illegal transition the second time. It is refused and logged.
- If nobody answers within 30 seconds, the Client ends the call with "no answer" and tells the Host.
- If both sides press End at the same moment, each receives a `call_end` while already in `ENDED`. The late message is ignored.
- A late message from an earlier call carries a different `callId`. It is dropped and logged.
- If the other app disappears without sending `call_end`, the reconnect window expires and the call ends with "network lost".
- `ENDED` keeps the reason, so the screen can say why the call ended.

**Every path into `ENDED` runs the same single cleanup function.** There is one way out of a call, so a resource cannot leak through a forgotten path. See [Resource release](#7-resource-release).

## 4. Background and foreground

- **The call does not depend on the JavaScript runtime.** All call state and all call logic live in the Kotlin core, which is created at application scope. React Native can pause JavaScript in the background or recreate the bridge module. Neither ends the call.
- **Foreground service.** During a call a foreground service with a notification tells Android that the process is doing work the user knows about. Android then does not stop the process or cut the camera and microphone while the app is in the background. The service starts when a call starts and stops when the call ends.
- **Going to the background during a call.** The call continues, because the core and the service keep running.
- **Returning to the foreground.** The stores were kept current by snapshot events, so the screen shows the real state. Permission status is read again (see section 5).
- **JavaScript reload during a call.** The startup routine subscribes to events and then asks Kotlin for the current snapshot. The call screen reappears for the live call.
- **Screen.** The screen stays awake during a call. The app is locked to portrait, so rotation does not recreate the activity or the video surfaces.

- **Video in the background.** Audio continues. Video capture is paused while the app is not visible, and resumes when it returns. The other side is told through `media_state`, so it shows a placeholder and not a frozen frame. Reason: the user cannot see what the camera is sending, and a paused camera saves battery.

**Limitation.** The Host must be in the foreground to receive a call. The foreground service runs during a call, not while the Host is idle. See [Limitations](LIMITATIONS.md).

## 5. Permission denial and recovery

A call needs the camera and the microphone. On Android 13 and later, showing the call notification also needs the notification permission.

- **Reading the status.** Permission status is a query. It is read when a screen that needs it opens, and read again every time the app returns to the foreground.
- **Asking.** JavaScript asks the user with React Native's built-in `PermissionsAndroid` API.
- **Denied.** The call does not start. The user sees why the permissions are needed.
- **Denied permanently.** Android no longer shows the prompt. The app shows a "permission blocked" view with a button that opens the app's page in system Settings.
- **Granted in Settings.** When the user returns, the app becomes active and the permission query runs again. The blocked view disappears without any extra step.
- **Checked twice.** JavaScript asks the user. Kotlin verifies the permission again before it touches the camera or the microphone, and refuses the command with `E_PERMISSION_DENIED` if it is missing. The core does not trust its caller.

- **When we ask.** At the moment the permission is needed, not at app start: when the Client starts a call, and when the Host accepts one. A user who is asked in context understands the request.
- **Host denies while a call is ringing.** The call cannot be accepted. The incoming call stays on screen until the Host grants the permissions, rejects the call, or the ring timeout ends it.

## 6. Audio focus and interruptions

Audio is handled in the Kotlin core with Android's `AudioManager`, in one class (`AudioController`).

- **Audio mode.** The audio mode is a resource the phone has only one of. It is set for the call and restored when the call ends.
- **Audio focus.** The app requests audio focus when a call starts and gives it back when the call ends.
- **Pairs.** The focus request and the mode change are made and undone in the same class. This follows the register and unregister rule in section 8.
- **Threading.** Audio focus changes arrive on an Android system thread. The callback hands the event to the call thread and returns.
- **Visible state.** Any change the app makes in response to an interruption (for example muting the microphone) is published as state, so the screen always shows what is true.

- **Audio route.** The call uses the communication audio mode and the loudspeaker by default, as is usual for a video call. Routing to a wired or Bluetooth headset is checked on devices in M5.
- **Interruption.** When another app or a phone call takes audio focus for a short time, the microphone is muted and the remote audio is silenced. When focus returns, the state from before the interruption is restored. The call itself stays connected.

## 7. Resource release

A call holds things the phone has only one of: the camera, the microphone, the audio mode, a network port. If one is not given back, the camera stays busy, the system indicator stays on, or the next call fails.

**Rules.**

- Every class that takes a resource implements `Releasable`.
- `release()` is **idempotent**. A second call does nothing. Cleanup can be triggered from several directions at once, for example when the user hangs up while the network drops.
- `release()` **never throws**. Each step runs in a wrapper that logs a failure and continues, so one failing step does not leave other resources held.
- Resources are released in the **reverse order** of their creation, because later ones depend on earlier ones.
- There is **one path**: `CallManager.releaseCall()`. Every route into `ENDED` goes through it.

**Intended order at the end of a call.**

1. Cancel timers and pending jobs (ring timeout, reconnect loop).
2. Detach the video views from the tracks.
3. Close the peer connection.
4. Stop and dispose the camera capturer.
5. Dispose the video and audio sources.
6. Restore the audio mode and give back audio focus.
7. Stop the foreground service.

The exact disposal order of the WebRTC objects is checked against the library's source when the call is implemented in M2. A wrong order can crash in native code, so this document is updated with the verified order at that point.

**What stays alive.** The WebRTC factory and its graphics context are created once and kept for the life of the app. They are expensive to build and hold neither the camera nor the microphone.

**How release is verified.**

- Each release step writes a log line.
- The system camera and microphone indicator turns off.
- `adb shell dumpsys media.camera` shows no client for the app.
- A second call can be started right after the first.

## 8. Prevention of duplicate listeners and leaks

**One subscription to native events.**

- JavaScript subscribes to native events in exactly one place: the startup routine `app/bootstrap.ts`. Components never subscribe to native events. They read stores.
- The routine returns a cleanup function, and the root component runs it when the app unmounts. In development React runs effects twice and reloads code often. Without cleanup every reload would add one more listener.
- The routine subscribes first and asks for the current snapshot second. Each snapshot carries a revision number, and a store ignores an older one, so the order of arrival does not matter.

**One emitter on the native side.**

- The bridge module is the only place that sends events to JavaScript. It observes the core's state flows and emits a snapshot when they change.
- Observation starts when the module is created and is cancelled when React Native invalidates the module. A reload does not leave an old observer emitting duplicates.

**Register and unregister are a pair.**

- Network callbacks, NSD listeners and audio focus requests are each registered and unregistered in the same class.
- Every timer is a coroutine job stored in a field and cancelled when its state is left.
- Every coroutine runs in a scope owned by `CallManager`. Nothing uses a global scope, so nothing outlives its owner.

**No references to screens.** The core holds the application context, never an activity. Holding an activity would keep a destroyed screen in memory.

## 9. Threading model

Native code is called from many threads: React Native threads for commands, the socket library's threads for messages, WebRTC's internal threads for callbacks, Android system threads for network and audio changes, and timers.

- **One thread owns the call.** All call state is read and changed on one dedicated thread, the call thread.
- **Callbacks only hand over work.** A callback from any other thread does nothing itself. It posts the work to the call thread and returns. This also keeps library callbacks short, which WebRTC requires.
- **Commands** from JavaScript switch to the call thread, are checked against the state machine, and return acceptance or a typed refusal.
- **No locks.** On a single thread events run one after another and cannot interleave, so the core needs no locks and cannot deadlock.
