# Architecture

Contents:

1. [Overview](#1-overview)
2. [The four layers](#2-the-four-layers)
3. [Why the call logic lives in Kotlin](#3-why-the-call-logic-lives-in-kotlin)
4. [Inside the core](#4-inside-the-core)
5. [Object lifetimes and dependency injection](#5-object-lifetimes-and-dependency-injection)
6. [Who owns which state](#6-who-owns-which-state)
7. [Data flow: commands down, snapshots up](#7-data-flow-commands-down-snapshots-up)
8. [The bridge: native methods and events](#8-the-bridge-native-methods-and-events)
9. [Threading: the call thread](#9-threading-the-call-thread)
10. [The JavaScript side](#10-the-javascript-side)
11. [Related documents](#11-related-documents)

## 1. Overview

LocalCall lets two Android phones on the same local network hold a one-to-one video call.

- One phone is the **Host**. It runs a small signaling server inside the app, shows a room code, and waits for a call.
- The other phone is the **Client**. It finds the Host on the network or takes its address from the user, joins the room and starts the call.
- After signaling, audio and video travel **directly** between the two phones with WebRTC.

The constraint that shapes the design: **no cloud backend, no hosted signaling service, no STUN server and no TURN server.** Everything runs on the two phones.

The app is a React Native app (TypeScript, New Architecture) with a native Android core written in Kotlin. React Native draws the screens. Kotlin owns the connection and the call.

## 2. The four layers

```mermaid
flowchart TD
    subgraph JS["JavaScript, TypeScript"]
        UI["UI layer<br/>screens and components"]
        APP["App layer<br/>screen hooks, stores, selectors, native service"]
    end
    subgraph BR["Bridge layer, TypeScript specs and Kotlin"]
        VIEW["RTCVideoView<br/>Fabric Native Component: draws video"]
        MOD["P2PCallModule<br/>Turbo Native Module: commands and events"]
    end
    subgraph AND["Android components"]
        FGS["CallForegroundService"]
        VIS["AppVisibilityMonitor"]
    end
    subgraph CORE["Core layer, Kotlin, no React Native imports"]
        DISC["DiscoveryManager<br/>NSD advertise and search"]
        CONN["ConnectionManager<br/>signaling link, room, reconnection"]
        CALL["CallManager<br/>call state machine, timers"]
        AUDIO["AudioRouter<br/>audio mode, focus, route"]
        MEDIA["WebRtcMediaSession and VideoRouter<br/>peer connection, camera, microphone, video tracks"]
    end
    PEER(["The other phone"])
    UI --> APP
    UI --> VIEW
    APP -- "commands" --> MOD
    MOD -- "snapshot events" --> APP
    MOD --> DISC
    MOD --> CONN
    MOD --> CALL
    FGS --> CALL
    VIS --> CALL
    CALL --> CONN
    CALL --> AUDIO
    CALL --> MEDIA
    VIEW --> MEDIA
    DISC -. "NSD" .- PEER
    CONN -- "WebSocket: JSON signaling" --- PEER
    MEDIA == "WebRTC: audio and video" === PEER
```

| Layer | Job | Location |
|---|---|---|
| UI | Shows state and reports user taps. Holds no logic. | `src/features/*/screens`, `src/features/*/components`, `src/shared/ui` |
| App | Screen hooks, stores that mirror native state, selectors, and the one service that talks to the bridge. | `src/features/*/hooks`, `src/features/*/store`, `src/native`, `src/app` |
| Bridge | Translates between JavaScript and Kotlin. Contains no decisions. | `src/native/specs`, Kotlin `bridge/` |
| Core | Signaling, connection handling, call state, WebRTC, audio, discovery. All state lives here. | Kotlin `core/`, plus `service/` for the Android service |

A layer knows only the layer directly below it. The core has no React Native import (the only Kotlin files that import React Native are in `bridge/`, plus `MainActivity` and `MainApplication`). The UI does not import the bridge.

## 3. Why the call logic lives in Kotlin

Three designs were considered:

| Design | Description | Decision |
|---|---|---|
| JavaScript-heavy | Call logic in TypeScript on top of a ready-made WebRTC library for React Native | Not chosen |
| Split | Signaling in JavaScript, media in Kotlin | Not chosen |
| **Native-heavy** | Connection, signaling, call state and media in Kotlin. JavaScript draws screens and sends commands. | **Chosen** |

Reasons:

- **Lifetime.** The JavaScript runtime can be paused in the background and is thrown away on a reload. Kotlin objects that a foreground service keeps alive continue to run. A call must not depend on the screen.
- **One owner.** If JavaScript and Kotlin each held a part of the call state, the two parts would have to be kept in step, and two writers of one fact will disagree at some point.
- **Fewer crossings.** Offers, answers and candidates never cross between the two languages. Only user commands and state snapshots do.
- **The assignment.** It asks for native Android integration in Kotlin for camera, audio and video, and for native methods and events exposed to React Native. In this design that is the natural shape of the code, not an add-on.

The cost: more Kotlin code, and a Kotlin change needs a rebuild of the app.

## 4. Inside the core

Kotlin sources are in `android/app/src/main/java/com/localcall/`.

| Package | Main classes | Job |
|---|---|---|
| `core/common` | `CallThread`, `SnapshotStore`, `Config`, `ErrorCode`, `AppError`, `Logger`, `Releasable` | The shared base: one thread, one state holder, every number, every error code, one way to log |
| `core/signaling` | `SignalingServer`, `SignalingClient`, `SignalingCodec`, `SignalingMessage` | The WebSocket and the JSON messages. Reports "a message arrived". Makes no decisions. |
| `core/connection` | `ConnectionManager`, `HostSession`, `ClientLink`, `ClientSession`, `ConnectionTransitions`, `LocalNetworkBinder`, `LocalAddressResolver`, `RoomIdPolicy`, `HostTargetParser`, `PeerChannel` | The signaling link: Host and Client roles, the room, the connection state machine, reconnection |
| `core/call` | `CallManager`, `CallRecovery`, `CallTransitions`, `CallTimers`, `CallNegotiation`, `LocalMediaControls`, `MediaPermissionChecker` | The call: its state machine, timers, and what each message and each media event means |
| `core/webrtc` | `WebRtcEngine`, `WebRtcMediaSession`, `PeerLink`, `LocalMedia`, `VideoRouter`, `MediaSession` | WebRTC: factory, peer connection, camera and microphone, and the routing of video tracks to views |
| `core/audio` | `AudioRouter` | Android audio mode, audio focus and the output route |
| `core/discovery` | `DiscoveryManager`, `ServiceAdvertiser`, `HostBrowser`, `ServiceNaming` | Android NSD: the Host advertises its room, the Client searches |
| `core/lifecycle` | `AppVisibilityMonitor` | Reports when the app leaves the screen and when it returns |
| `service` | `CallForegroundService`, `CallServiceController` | Keeps the process, camera and microphone alive during a call |
| `bridge` | `P2PCallModule`, `P2PCallPackage`, three snapshot mappers, `video/RTCVideoViewManager`, `video/RtcVideoLayout` | The Turbo Native Module and the native video view |
| `di` | `AppContainer` | Builds every core object once |

How the parts are connected:

- **Two coordinators, one direction.** `ConnectionManager` owns the signaling link. `CallManager` owns the call and hands the part after set-up (a lost media path, a lost signaling link, camera trouble) to `CallRecovery`. Both use the connection through a small interface, `PeerChannel` (send a call message, receive call messages, read the connection state). The connection layer knows nothing about calls.
- **Interfaces at the seams.** `CallManager` talks to media through the interface `MediaSession`, and no WebRTC type crosses it. It does not know whether the phone is the Host or the Client beyond the role in the connection snapshot.
- **Subsystems do not know each other.** `signaling` does not import `webrtc`. `webrtc` does not import `signaling`. `CallNegotiation` is the one small class that turns a media event into a signaling message and back.
- **Followers listen to state.** `DiscoveryManager` listens to the connection state and advertises the room while the phone hosts. `CallServiceController` listens to the call state and runs the foreground service while a call has the camera or microphone open. Neither is called by the managers.

## 5. Object lifetimes and dependency injection

```mermaid
flowchart TD
    APPL["MainApplication<br/>lives as long as the process"]
    CONT["AppContainer<br/>builds every core object once"]
    CORE["CallThread, ConnectionManager, CallManager,<br/>DiscoveryManager, VideoRouter, WebRtcEngine"]
    MOD["P2PCallModule<br/>React Native may create it again on a reload"]
    VIEW["RTCVideoView<br/>created and destroyed with its screen"]
    FGS["CallForegroundService<br/>runs while a call has media open"]
    SESS["WebRtcMediaSession<br/>one per call"]
    APPL --> CONT
    CONT --> CORE
    MOD -. "holds a reference" .-> CORE
    VIEW -. "holds a reference" .-> CORE
    FGS -. "holds a reference" .-> CORE
    CORE --> SESS
```

- **Dependency injection is manual.** `AppContainer` (`di/AppContainer.kt`) is the composition root: the only place where core objects are constructed. Every class receives what it needs through its constructor. With about fifteen classes and one lifetime, a framework such as Hilt would add build risk and no benefit.
- **The core has application lifetime.** `MainApplication` holds the container. The bridge module, the video views and the service only hold references to it. This is why a JavaScript reload, a screen change or a destroyed activity does not end a call.
- **The WebRTC engine is created on first use and kept.** `WebRtcEngine` holds the EGL context and the `PeerConnectionFactory`. It is expensive to build and holds no camera and no microphone, so it stays for the life of the process.
- **Media objects live for one call.** `WebRtcMediaSession` (camera, microphone, peer connection) is created when a call starts or is answered and released when it ends.
- **The core holds the application `Context`, never an activity.** A reference to an activity would keep a destroyed screen in memory.

## 6. Who owns which state

"Owner" means the only place that may change the state. Everyone else holds a read-only copy.

| State | Owner | Reason |
|---|---|---|
| Connection state (role, status, room code, address, error) | Kotlin, `ConnectionManager` | Tied to sockets and timers |
| Call state (status, call ID, end reason) | Kotlin, `CallManager` | Tied to the peer connection. Must survive the background. |
| Media state (microphone, camera, front or rear, and the same for the other phone) | Kotlin, `CallManager` | The truth is the track and the camera |
| Discovered Hosts | Kotlin, `DiscoveryManager` | Comes from Android NSD callbacks |
| Camera and microphone permission status | Android. JavaScript keeps it as a query result. | Android is the only source |
| Which screen is showing | JavaScript | A UI concern. The call screen follows the call state. |
| Text typed into a form | JavaScript | Not real until it is submitted |

Each Kotlin state is one immutable snapshot (`ConnectionSnapshot`, `CallSnapshot`, `DiscoverySnapshot`) held in a `SnapshotStore`. The store gives every new snapshot the next revision number and tells its listeners.

## 7. Data flow: commands down, snapshots up

Data moves in one loop, always in the same direction. The mute button is the simplest example.

```mermaid
sequenceDiagram
    actor User
    participant UI as Call screen
    participant Hook as useCallActions and useNativeCommand
    participant Mod as P2PCallModule
    participant Core as CallManager on the call thread
    participant Store as Call store
    User->>UI: taps Mute
    UI->>Hook: media.toggleMicrophone
    Hook->>Mod: toggleMicrophone, returns a promise
    Mod->>Core: posted to the call thread
    Core->>Core: closes the microphone, publishes a new snapshot
    Mod-->>Hook: promise resolves, the command was accepted
    Core-->>Mod: listener receives the snapshot
    Mod-->>Store: onCallSnapshot event, revision 42
    Store-->>UI: re-render, the button shows Unmute
    Core->>Core: sends media_state to the other phone
```

- **The UI does not flip its own button.** It waits for the state from Kotlin. If the command failed, the button does not lie.
- **Snapshots, not deltas.** Every event carries the full current state. JavaScript replaces its copy. A missed event is corrected by the next one.
- **Revision numbers.** Kotlin numbers every snapshot. A JavaScript store ignores a snapshot whose revision is not higher than the one it holds (`createSnapshotStore`), so the order of arrival does not matter.
- **Re-sync.** At start-up JavaScript first subscribes to the events and then asks for the current snapshot (`getConnectionSnapshot`, `getCallSnapshot`, `getDiscoverySnapshot`). After a JavaScript reload the UI shows the real state, even during a call.
- **What a command's promise means.** It resolves when Kotlin has accepted the command, not when the work is finished. Progress is read from state. A refused command rejects with an error code.
- **Navigation follows state.** One hook (`useCallRouteSync`) opens the call screen when a call exists and closes it when the call is over. No button handler navigates to or from the call screen. The incoming call screen on the Host opens this way.

Across the bridge this is the MVI pattern: a command is the intent, the Kotlin snapshot is the model, and the React components are the view. On the JavaScript side a screen and its screen hook form a view and a view model.

### How errors travel

| Kind | Example | Path |
|---|---|---|
| Command refused | `startVideoCall()` while not connected | The promise rejects with an error code (`E_NOT_CONNECTED`). One global handler logs it and shows the text. |
| Failure over time | The network is lost, the other phone is gone | It becomes state: connection `FAILED` with an `errorCode`, or call `ENDED` with an `endReason`. |
| Unexpected exception | A bug | Caught at the boundary (`P2PCallModule.runCommand`, every task on the call thread), logged, and reported as `E_UNKNOWN`. It cannot crash the app from the call thread. |

Errors are codes, not sentences. One TypeScript file (`src/shared/constants/errorMessages.ts`) maps each code to the text the user sees. The list of codes is in [Connection handling](CONNECTION.md#11-error-codes).

## 8. The bridge: native methods and events

React Native's New Architecture offers two kinds of connection to native code. The app uses both.

| Part | Kind | Purpose |
|---|---|---|
| `P2PCall` (`P2PCallModule`) | Turbo Native Module | Commands from JavaScript and state events to JavaScript |
| `RTCVideoView` (`RTCVideoViewManager`) | Fabric Native Component | A native view that draws the local or the remote video |

One TypeScript spec file exists for each (`src/native/specs/NativeP2PCall.ts`, `src/native/specs/RTCVideoViewNativeComponent.ts`). Codegen reads the spec at build time and produces a Kotlin base class that the Kotlin class must implement. If the two sides disagree about a name or a type, the build fails.

### Methods

The assignment lists example methods. Every one of them exists with the same name:

| Assignment | Method in the spec | What Kotlin does |
|---|---|---|
| `startLocalServer()` | `startLocalServer()` | Finds the phone's local address, creates a room code, starts the WebSocket server on port 8765. The room is advertised over NSD by itself. |
| `stopLocalServer()` | `stopLocalServer()` | Sends `leave` to the Client, stops the server, returns to `IDLE` |
| `connectToHost(ip, port)` | `connectToHost(ip, port, roomId)` | Validates the three values, opens the socket, sends `join`. The room code is the third argument, so a Client cannot join the wrong hosting session. |
| `startVideoCall()` | `startVideoCall()` | Client: checks permissions, opens camera and microphone, sends `call_request` |
| `acceptCall()` | `acceptCall()` | Host: checks permissions, opens camera, microphone and peer connection, sends `call_accept` |
| `rejectCall()` | `rejectCall()` | Host: sends `call_reject` with `DECLINED` |
| `switchCamera()` | `switchCamera()` | Switches between the front and the rear camera |
| `toggleMicrophone()` | `toggleMicrophone()` | Mutes or unmutes, sends `media_state` |
| `toggleCamera()` | `toggleCamera()` | Closes or opens the camera, sends `media_state` |
| `endCall()` | `endCall()` | Ends the call from any status: sends `call_end` (or `call_reject` while it rings on the Host) and releases everything |

Methods added beyond the list:

| Method | Purpose |
|---|---|
| `disconnectFromHost()` | Client: sends `leave` and closes the link |
| `startDiscovery()`, `stopDiscovery()` | Client: search for Hosts on the network |
| `getConnectionSnapshot()`, `getCallSnapshot()`, `getDiscoverySnapshot()` | The current state, for start-up and after a reload |

### Events

| Event | Payload | Sent when |
|---|---|---|
| `onConnectionSnapshot` | `revision`, `role`, `status`, `roomId`, `hostAddress`, `port`, `peerConnected`, `errorCode` | The connection state changed |
| `onCallSnapshot` | `revision`, `status`, `callId`, `endReason`, `microphoneEnabled`, `cameraEnabled`, `frontCamera`, `remoteMicrophoneEnabled`, `remoteCameraEnabled` | The call or media state changed |
| `onDiscoverySnapshot` | `revision`, `searching`, `hosts` (each with `name`, `roomId`, `address`, `port`), `errorCode` | The list of Hosts or the search state changed |

There are three events, not one per happening ("incoming call", "call ended", "peer muted"). An incoming call is the call snapshot with status `INCOMING`. This keeps one rule for everything: the screen draws the latest snapshot.

The events are declared in the spec as typed events (`CodegenTypes.EventEmitter<Payload>`), so the event name and the payload shape are checked by the compiler on both sides.

### Rules of the bridge

- **It holds no state and makes no decisions.** `P2PCallModule` posts each command to the call thread, settles the promise, and converts Kotlin snapshots to JavaScript objects (`bridge/*SnapshotMapper.kt`).
- **One emitter.** `P2PCallModule` is the only place that emits events. It adds one listener per state store when it is created and removes them in `invalidate()`, which React Native calls before it creates the module again. Without this, every reload would add a listener and every event would arrive twice.
- **One receiver.** On the JavaScript side `src/native/eventBridge.ts` is the only file that subscribes to native events, and `src/native/p2pCall.service.ts` is the only file that calls native methods.
- **Loose data stops at one door.** Codegen supports a limited set of types, so the spec uses plain strings and numbers ("wire" types). A mapper per snapshot (`src/native/*.mapper.ts`) converts them to strict TypeScript types and rejects an unknown value.

### Video

A video frame is megabytes of pixels, thirty times a second. It cannot be sent to JavaScript. Frames are drawn natively onto a surface by `RtcVideoLayout`, which wraps WebRTC's `SurfaceViewRenderer`. JavaScript only places the view and sets four props:

| Prop | Values | Purpose |
|---|---|---|
| `streamType` | `local`, `remote` | Which video the view shows |
| `mirror` | boolean | Mirrors the picture. Used for the front camera preview. |
| `objectFit` | `cover`, `contain` | How the picture fills the view |
| `overlay` | boolean | Puts the surface above another video surface. Used for the small own picture. |

`VideoRouter` joins tracks and views. A view can appear before its track exists and a track before its view. The router remembers both and connects them when both are present, so the order does not matter.

## 9. Threading: the call thread

All connection, call and discovery state is read and changed on **one dedicated thread**, the call thread (`core/common/CallThread.kt`).

- Callbacks arrive on many threads: WebRTC's signaling thread, the WebSocket library's threads, Android's main thread, binder threads. Each callback does one thing only: it posts a task to the call thread. No callback touches state.
- Commands from JavaScript are posted to the same thread.
- Because every event is handled on one thread, two events cannot interleave. There are no locks in the core, so there are no data races and no deadlocks.
- Timers are coroutine jobs that run on the call thread (`CallThread.postDelayed`). Each job is stored and cancelled when its status is left, so a timer cannot fire into a call that has already ended.
- A task that throws is caught and logged by the call thread. One failed task does not stop the thread.
- State classes check the thread (`CallThread.checkOnThread`), so a call from a wrong thread fails at once and cannot corrupt state silently.

## 10. The JavaScript side

JavaScript is organised by feature, with one-way imports: `app` may import `features`, `native` and `shared`; `features` may import `native` and `shared`; `native` may import `shared`; `shared` imports nothing above it.

| Folder | Content |
|---|---|
| `src/app` | Root component, providers, navigation, and `bootstrap`, which connects native events to the stores once and returns one cleanup function |
| `src/features/connection` | Home, Host and Join screens, the connect form, the Host list, the connection and discovery stores |
| `src/features/call` | The call screen (incoming, outgoing, in call), the call controls, the call store |
| `src/features/permissions` | Camera and microphone permission: status query, request, the way to Settings |
| `src/native` | Codegen specs, the native service, the event bridge, mappers, `RTCVideoView`, `useNativeCommand` |
| `src/shared` | Theme tokens, UI primitives, constants and texts, error types, the store factory, the logger |

Inside a feature, the roles are fixed: a **screen** only arranges components, one **screen hook** gives it state and actions, **components** only draw props, a **store** mirrors one native snapshot, and **selectors** derive values from it. State that comes from Kotlin lives in Zustand stores. Promise state (commands and the permission status) is handled by TanStack Query. The rules are in [Conventions](CONVENTIONS.md), the reasons in [Decisions](DECISIONS.md).

## 11. Related documents

| Document | Content |
|---|---|
| [Signaling](SIGNALING.md) | The message format, every message, the signaling flow diagram, ICE without STUN or TURN |
| [Connection handling](CONNECTION.md) | The two state machines, failures, reconnection, timeouts, network binding, error codes |
| [Lifecycle](LIFECYCLE.md) | Background and foreground, permissions, audio interruptions, camera trouble, release of resources |
| [Limitations](LIMITATIONS.md) | What the app does not do, and open points |
| [Testing](TESTING.md) | What was tested, with which result, and what was not |
| [Conventions](CONVENTIONS.md) | The rules the code follows |
| [Decisions](DECISIONS.md) | Each decision with the alternatives and the reason |
