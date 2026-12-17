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
- While both phones are in the room they can **chat**, and during a call they can send **emoji reactions**. Both use the signaling link.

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
        FGS["SessionServiceController and SessionForegroundService<br/>keep the session alive, notifications, ringing"]
        MSG["MessageNotifier<br/>notification for a chat message"]
        ACT["MainActivity<br/>answer from the notification, lock screen"]
        VIS["AppVisibilityMonitor"]
    end
    subgraph CORE["Core layer, Kotlin, no React Native imports"]
        DISC["DiscoveryManager<br/>NSD advertise and search"]
        CONN["ConnectionManager<br/>signaling link, room, reconnection"]
        CALL["CallManager<br/>call state machine, timers, reactions"]
        CHAT["ChatManager<br/>conversation, delivery, unread count"]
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
    MOD --> CHAT
    FGS --> CALL
    FGS --> CONN
    MSG --> CHAT
    ACT --> CALL
    VIS --> CALL
    VIS --> FGS
    VIS --> MSG
    CALL --> CONN
    CHAT --> CONN
    CALL --> AUDIO
    CALL --> MEDIA
    VIEW --> MEDIA
    DISC -. "NSD" .- PEER
    CONN -- "WebSocket: JSON signaling, chat, reactions" --- PEER
    MEDIA == "WebRTC: audio and video" === PEER
```

| Layer | Job | Location |
|---|---|---|
| UI | Shows state and reports user taps. Holds no logic. | `src/features/*/screens`, `src/features/*/components`, `src/shared/ui` |
| App | Screen hooks, stores that mirror native state, selectors, and the one service that talks to the bridge. | `src/features/*/hooks`, `src/features/*/store`, `src/native`, `src/app` |
| Bridge | Translates between JavaScript and Kotlin. Contains no decisions. | `src/native/specs`, Kotlin `bridge/` |
| Core | Signaling, connection handling, call state, chat, WebRTC, audio, discovery. All state lives here. | Kotlin `core/`, plus `service/` for the Android service and its notifications |

A layer knows only the layer directly below it. The core has no React Native import (the only Kotlin files that import React Native are in `bridge/`, plus `MainActivity` and `MainApplication`). The UI does not import the bridge.

The "Android components" in the diagram are followers: they listen to the state of the core and turn it into something Android shows or does (a service, a notification, a ringtone, a window over the lock screen). The core does not know that they exist.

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
| `core/connection` | `ConnectionManager`, `HostSession`, `ClientLink`, `ClientSession`, `ConnectionTransitions`, `LocalNetworkBinder`, `LocalAddressResolver`, `RoomIdPolicy`, `HostTargetParser`, `PeerChannel` | The signaling link: Host and Client roles, the room, the connection state machine, reconnection. Passes call messages and chat messages on without reading them. |
| `core/call` | `CallManager`, `CallRecovery`, `CallReactions`, `CallTransitions`, `CallTimers`, `CallNegotiation`, `LocalMediaControls`, `MediaPermissionChecker` | The call: its state machine, timers, what each message and each media event means, and the emoji reactions of a call |
| `core/chat` | `ChatManager`, `ChatSnapshot`, `ChatMessage`, `ChatStatus` | The text chat of the room: the conversation, delivery with confirmation and re-send, the unread count |
| `core/webrtc` | `WebRtcEngine`, `WebRtcMediaSession`, `PeerLink`, `LocalMedia`, `VideoRouter`, `MediaSession` | WebRTC: factory, peer connection, camera and microphone, and the routing of video tracks to views |
| `core/audio` | `AudioRouter`, `IncomingCallAlert` | Android audio mode, audio focus and the output route. Ringtone and vibration while a call comes in. |
| `core/discovery` | `DiscoveryManager`, `ServiceAdvertiser`, `HostBrowser`, `ServiceNaming` | Android NSD: the Host advertises its room, the Client searches |
| `core/lifecycle` | `AppVisibilityMonitor` | Tells whether the app is on screen, and reports every change to any number of listeners |
| `service` | `SessionServiceController`, `SessionForegroundService`, `SessionMode`, `SessionView`, `SessionNotifications`, `SessionIntents`, `NotificationChannels`, `MessageNotifier` | One foreground service for the whole session: it keeps the process alive while a room is open, and camera and microphone during a call. The notifications of the room, of a call and of a chat message. |
| `bridge` | `P2PCallModule`, `P2PCallPackage`, four snapshot mappers, `ReactionMapper`, `video/RTCVideoViewManager`, `video/RtcVideoLayout` | The Turbo Native Module and the native video view |
| `di` | `AppContainer` | Builds every core object once |

How the parts are connected:

- **Two coordinators, one direction.** `ConnectionManager` owns the signaling link. `CallManager` owns the call and hands the part after set-up (a lost media path, a lost signaling link, camera trouble) to `CallRecovery`. It uses the connection through a small interface, `PeerChannel` (send a message, receive messages, read the connection state). The connection layer knows nothing about calls.
- **Chat is a second user of the same link.** `ChatManager` owns the conversation and uses `PeerChannel` too. `PeerChannel` has one handler for call messages and one for chat messages, and the connection layer picks the handler by the type of the message. `ChatManager` and `CallManager` do not know each other: the chat works with or without a call.
- **Reactions are a small part of the call.** `CallManager` decides whether there is an active call to react to. `CallReactions` does the rest: it checks the emoji, limits how fast one phone can send, and reports each reaction (own and received) to its listeners. This keeps `CallManager` under its size limit.
- **Interfaces at the seams.** `CallManager` talks to media through the interface `MediaSession`, and no WebRTC type crosses it. It does not know whether the phone is the Host or the Client beyond the role in the connection snapshot.
- **Subsystems do not know each other.** `signaling` does not import `webrtc`. `webrtc` does not import `signaling`. `CallNegotiation` is the one small class that turns a media event into a signaling message and back.
- **Followers listen to state.** `DiscoveryManager` listens to the connection state and advertises the room while the phone hosts. `SessionServiceController` listens to the connection state and the call state, works out one mode from the two (`SessionMode`: none, room, incoming call, in a call), and runs the foreground service, its notification and the ringtone to match. `MessageNotifier` listens to the chat state and shows a notification for a message that arrives while the app is not on screen. None of them is called by the managers.

The classes of `service/` have one job each:

| Class | Job |
|---|---|
| `SessionServiceController` | Listens to connection, call and visibility. Decides the mode. Starts and stops the service and the ringing. The only link between the core and the service. |
| `SessionMode`, `SessionView` | The mode, and everything the service needs to draw. The controller works the view out on the call thread and sends it inside the start request, so the service never reads core state itself. |
| `SessionForegroundService` | The Android service. Shows the view it was sent, with the foreground service types that fit the mode. Receives the taps on Decline, Hang up and Leave room and posts them to the call thread. |
| `SessionNotifications` | Builds the notification for a mode: room, incoming call, call in progress |
| `SessionIntents` | The actions a notification can start: open the app, answer, decline, hang up, leave the room |
| `NotificationChannels` | The three channels the user sees in Android's settings: room and call status, incoming calls, messages |
| `MessageNotifier` | The notification for a chat message |

How these behave when the app leaves the screen is in [Lifecycle](LIFECYCLE.md#4-background-and-foreground).

## 5. Object lifetimes and dependency injection

```mermaid
flowchart TD
    APPL["MainApplication<br/>lives as long as the process"]
    CONT["AppContainer<br/>builds every core object once"]
    CORE["CallThread, ConnectionManager, CallManager, ChatManager,<br/>DiscoveryManager, VideoRouter, WebRtcEngine"]
    FOLLOW["SessionServiceController, MessageNotifier,<br/>IncomingCallAlert, AppVisibilityMonitor"]
    MOD["P2PCallModule<br/>React Native may create it again on a reload"]
    VIEW["RTCVideoView<br/>created and destroyed with its screen"]
    FGS["SessionForegroundService<br/>runs while a room is open or a call exists"]
    SESS["WebRtcMediaSession<br/>one per call"]
    APPL --> CONT
    CONT --> CORE
    CONT --> FOLLOW
    FOLLOW -. "listen to" .-> CORE
    FOLLOW -- "starts and stops" --> FGS
    MOD -. "holds a reference" .-> CORE
    VIEW -. "holds a reference" .-> CORE
    FGS -. "holds a reference" .-> CORE
    CORE --> SESS
```

- **Dependency injection is manual.** `AppContainer` (`di/AppContainer.kt`) is the composition root: the only place where core objects are constructed. Every class receives what it needs through its constructor. With about fifteen classes and one lifetime, a framework such as Hilt would add build risk and no benefit.
- **The core has application lifetime.** `MainApplication` holds the container. The bridge module, the video views and the service only hold references to it. This is why a JavaScript reload, a screen change or a destroyed activity does not end a call, and does not empty the chat.
- **The followers are built in the same place.** `AppContainer` also creates `AppVisibilityMonitor`, `IncomingCallAlert`, `SessionServiceController` and `MessageNotifier`, and hands each one what it listens to. They register themselves as listeners, which keeps them alive for the life of the process.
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
| The conversation (messages, delivery status, unread count, whether the chat is available) | Kotlin, `ChatManager` | Delivery and re-send depend on the link. A message must also arrive, and be announced, while the app is not on screen and JavaScript may be paused. |
| Whether the chat is on screen | JavaScript tells Kotlin with `setChatOpen` | Only the screen knows it. Kotlin needs it to count unread messages. |
| Emoji reactions | Nobody. A reaction is an event from `CallReactions`. JavaScript keeps the ones that are on screen in a small store until their animation ends. | It is true for a moment only, so there is nothing to keep in step. |
| Camera and microphone permission status | Android. JavaScript keeps it as a query result. | Android is the only source |
| Which screen is showing | JavaScript | A UI concern. The call screen follows the call state. |
| Text typed into a form | JavaScript | Not real until it is submitted |

Each Kotlin state is one immutable snapshot (`ConnectionSnapshot`, `CallSnapshot`, `DiscoverySnapshot`, `ChatSnapshot`) held in a `SnapshotStore`. The store gives every new snapshot the next revision number and tells its listeners.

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
- **Re-sync.** At start-up JavaScript first subscribes to the events and then asks for the current snapshot (`getConnectionSnapshot`, `getCallSnapshot`, `getDiscoverySnapshot`, `getChatSnapshot`). After a JavaScript reload the UI shows the real state, even during a call, and the conversation is still there.
- **What a command's promise means.** It resolves when Kotlin has accepted the command, not when the work is finished. Progress is read from state. A refused command rejects with an error code.
- **Navigation follows state.** One hook (`useCallRouteSync`) opens the call screen when a call exists and closes it when the call is over. No button handler navigates to or from the call screen. The incoming call screen on the Host opens this way.

**Chat follows the same loop.** The composer sends `sendChatMessage(text)`. Kotlin adds the message to the conversation as `PENDING`, publishes a chat snapshot, and sends the message to the other phone. When the confirmation arrives, the next snapshot shows the message as `DELIVERED`. The screen never adds a bubble by itself: a message that Kotlin refused is not shown. Whether the composer is enabled is also read from the snapshot (`available`), so the chat feature needs nothing from the connection feature.

**One exception: reactions are events, not snapshots.** A reaction is not a state that stays true. Kotlin reports each one once (`onReaction`), for this phone's own reactions and for the other phone's. JavaScript puts it in a small store, plays the animation, and removes it. A missed reaction is simply not shown. That is acceptable for something that lives for about two seconds, and it would not be acceptable for call state.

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
| `getConnectionSnapshot()`, `getCallSnapshot()`, `getDiscoverySnapshot()`, `getChatSnapshot()` | The current state, for start-up and after a reload |
| `sendChatMessage(text)` | Adds a text to the conversation and sends it to the other phone. Needs a second phone in the room. |
| `setChatOpen(open)` | Tells Kotlin whether the chat is on screen. Opening it sets the unread count to zero. |
| `sendReaction(emoji)` | During an active call: sends one of the six allowed emojis to the other phone and reports it back as a reaction event |

### Events

| Event | Payload | Sent when |
|---|---|---|
| `onConnectionSnapshot` | `revision`, `role`, `status`, `roomId`, `hostAddress`, `port`, `peerConnected`, `errorCode` | The connection state changed |
| `onCallSnapshot` | `revision`, `status`, `callId`, `endReason`, `microphoneEnabled`, `cameraEnabled`, `frontCamera`, `remoteMicrophoneEnabled`, `remoteCameraEnabled` | The call or media state changed |
| `onDiscoverySnapshot` | `revision`, `searching`, `hosts` (each with `name`, `roomId`, `address`, `port`), `errorCode` | The list of Hosts or the search state changed |
| `onChatSnapshot` | `revision`, `messages` (each with `id`, `text`, `sentAt`, `mine`, `status`), `unreadCount`, `available` | A message was written, arrived or was confirmed, the chat was opened, or the room was entered or left |
| `onReaction` | `id`, `emoji`, `mine` | An emoji was sent from this phone or arrived from the other |

There are four snapshot events, not one event per happening ("incoming call", "call ended", "peer muted", "message arrived"). An incoming call is the call snapshot with status `INCOMING`. A new message is the chat snapshot with one more entry. This keeps one rule for state: the screen draws the latest snapshot. `onReaction` is the only event that is not a snapshot, because a reaction is not state (section 7).

The events are declared in the spec as typed events (`CodegenTypes.EventEmitter<Payload>`), so the event name and the payload shape are checked by the compiler on both sides.

### Rules of the bridge

- **It holds no state and makes no decisions.** `P2PCallModule` posts each command to the call thread, settles the promise, and converts Kotlin snapshots to JavaScript objects (`bridge/*SnapshotMapper.kt`).
- **One emitter.** `P2PCallModule` is the only place that emits events. It adds one listener per state store, and one for reactions, when it is created and removes them in `invalidate()`, which React Native calls before it creates the module again. Without this, every reload would add a listener and every event would arrive twice.
- **One receiver.** On the JavaScript side `src/native/eventBridge.ts` is the only file that subscribes to native events, and `src/native/p2pCall.service.ts` is the only file that calls native methods.
- **Loose data stops at one door.** Codegen supports a limited set of types, so the spec uses plain strings and numbers ("wire" types). A mapper per snapshot (`src/native/*.mapper.ts`) converts them to strict TypeScript types and rejects an unknown value. `chat.mapper.ts` drops a message without an ID or without text and keeps the rest of the conversation.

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
| `src/features/call` | The call screen (incoming, outgoing, in call), the call controls with auto-hide, the reaction picker and the floating reactions, the call store and the reaction store |
| `src/features/chat` | The chat screen, the chat sheet that the call screen opens on top of the video, the message list, the composer, the chat store |
| `src/features/permissions` | Camera and microphone permission: status query, request, the way to Settings |
| `src/native` | Codegen specs, the native service, the event bridge, mappers, `RTCVideoView`, `useNativeCommand` |
| `src/shared` | The design system (`theme`, `motion`, `ui`), constants and texts, error types, the store factory, the logger |

Features use each other only through their `index.ts`, and the arrows between them go one way:

| Feature | Uses from another feature | Why |
|---|---|---|
| `connection` | `chat`: the unread count. `call`: the start-call action. `permissions`: the blocked notice. | The room screens show the chat entry with its badge and the call button |
| `call` | `chat`: the chat sheet and the unread count. `permissions`: the permission flow. | The chat opens on top of a call |
| `chat` | Nothing. It imports only `native` and `shared`. | Whether the chat can be used is part of the chat snapshot (`available`), so the chat does not ask the connection feature. This keeps the two features free of an import cycle. |

### The design system

The look of the app is built in three steps inside `src/shared`. Each step uses only the one before it.

| Step | Folder | Content |
|---|---|---|
| Tokens | `shared/theme` | Named values: a palette and semantic colours on top of it, tones (a foreground colour and a tinted background per meaning), spacing, radius, typography, sizes for icons, controls and avatars, elevation, opacity, and `motion` (every duration, distance, scale, easing and spring) |
| Motion hooks | `shared/motion` | `useAppear` (fade and slide in on mount), `usePressScale` (a control shrinks a little under the finger), `useLoop` (a value that runs from 0 to 1 again and again), `usePop` (a spring when a value changes), `useFocusProgress`, `useReducedMotion`, `tapHaptic` |
| Components | `shared/ui` | Layout (`Screen`, `ScreenHeader`, `Stack`, `Surface`, `Divider`), text and input (`Text`, `TextField`), actions (`Button`, `IconButton`, `PressableScale`), status (`StatusPill`, `Badge`, `Chip`, `Banner`, `LoadingDots`, the toast), content (`Icon`, `Avatar`, `ListRow`, `EmptyState`), motion wrappers (`Appear`, `PulseRings`) and `BottomSheet` |

- **One file knows the icon library.** `shared/ui/Icon.tsx` holds a table from an icon name (`mic`, `phoneOff`, `send`) to a drawing of `lucide-react-native`, and it is the only file that imports that library. A screen writes `<Icon name="mic" />`. Replacing the library, or one icon, changes this file only. The compiler knows the list of names, so a name that does not exist does not compile.
- **One file knows the motion values.** A component that animates reads `motion.duration.base` or `motion.spring.pop`. It does not write a number. The whole app therefore moves with one rhythm, and a change is made in one place.
- **Animations run on the native side.** Every animation uses React Native's own `Animated` API with `useNativeDriver: true`, and changes only `transform` and `opacity`. These two can be animated without a new layout pass and without the JavaScript thread, so an animation stays smooth while JavaScript is busy with a snapshot.
- **Reduced motion is respected.** `useReducedMotion` follows the system setting "Remove animations". Loops (`useLoop`: the pulse rings, the loading dots) rest while it is on.
- **The video surface is never animated.** `RTCVideoView` is a native surface. A transform or an opacity change on a view that contains it does not behave like one on a normal view. Controls, chips, the reaction emojis and the chat sheet are separate views drawn on top of the video, and only they move.
- **Screens build on this, not beside it.** A feature component has no colour, size or duration of its own. It uses tokens and shared components. This is what makes the screens consistent: the same button, the same badge and the same entrance appear everywhere.

Inside a feature, the roles are fixed: a **screen** only arranges components, one **screen hook** gives it state and actions, **components** only draw props, a **store** mirrors one native snapshot, and **selectors** derive values from it. State that comes from Kotlin lives in Zustand stores. Promise state (commands and the permission status) is handled by TanStack Query. The rules are in [Conventions](CONVENTIONS.md), the reasons in [Decisions](DECISIONS.md).

## 11. Related documents

| Document | Content |
|---|---|
| [Signaling](SIGNALING.md) | The message format, every message, the signaling flow diagram, chat and reactions, ICE without STUN or TURN |
| [Connection handling](CONNECTION.md) | The two state machines, failures, reconnection, timeouts, network binding, error codes |
| [Lifecycle](LIFECYCLE.md) | Background and foreground, the session service and its notifications, ringing, the lock screen, permissions, audio interruptions, camera trouble, release of resources |
| [Limitations](LIMITATIONS.md) | What the app does not do, and open points |
| [Testing](TESTING.md) | What was tested, with which result, and what was not |
| [Conventions](CONVENTIONS.md) | The rules the code follows |
| [Decisions](DECISIONS.md) | Each decision with the alternatives and the reason |
