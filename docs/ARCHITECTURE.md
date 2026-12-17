# Architecture

> **Status.** The design described here is final. Implementation proceeds by milestone (see the status table in the [README](../README.md)). Parts that are not built yet are described as designed, not as working.

## 1. Overview

LocalCall lets two Android phones on the same local network hold a one-to-one video call.

- One phone is the **Host**. It runs a small signaling server inside the app and waits for a call.
- The other phone is the **Client**. It connects to the Host, joins its room and starts the call.
- After signaling, audio and video travel **directly** between the two phones with WebRTC.

The constraint that shapes the design: **no cloud backend, no hosted signaling service, no STUN server and no TURN server.** Everything runs on the two phones.

The app is a React Native app with a native Android core written in Kotlin. React Native draws the screens. Kotlin owns the call.

## 2. The four layers

```mermaid
flowchart TD
    UI["UI layer: screens and components (TypeScript, React)"]
    APP["App layer: stores, hooks, services (TypeScript)"]
    BRIDGE["Bridge layer: P2PCallModule and RTCVideoView (TypeScript spec and Kotlin)"]
    CORE["Core layer: CallManager and subsystems (Kotlin, no React Native imports)"]
    UI --> APP
    APP --> BRIDGE
    BRIDGE --> CORE
```

| Layer | Job | Location |
|---|---|---|
| UI | Shows state and reports user taps. | `src/features/*/screens`, `src/features/*/components`, `src/shared/ui` |
| App | Stores that mirror native state, hooks, services. The only JavaScript that talks to the bridge. | `src/features/*/hooks`, `src/features/*/store`, `src/native`, `src/app` |
| Bridge | Translates types between JavaScript and Kotlin. Contains no decisions. | `src/native/specs`, Kotlin `bridge/` |
| Core | Signaling, WebRTC, discovery, connection handling, foreground service, all state. | Kotlin `core/` |

A layer may know only the layer directly below it. The core knows nothing about React Native. The UI knows nothing about the bridge.

### Why the call logic lives in Kotlin

We considered three options: call logic in JavaScript with a thin native toolbox, call logic in Kotlin with JavaScript drawing screens, and a split with signaling in JavaScript and media in Kotlin. We chose the second.

- **Lifetime.** The JavaScript engine can pause in the background and is discarded on reload. Kotlin code held alive by a foreground service keeps running.
- **One owner.** If both sides held parts of the call state, they would have to be kept in sync.
- **Fewer crossings.** SDP and ICE messages never cross between the two languages.

The cost is more Kotlin code, and Kotlin changes need a rebuild.

## 3. Inside the core

```mermaid
flowchart TD
    CM["CallManager: the only coordinator"]
    SIG["signaling: socket and messages"]
    RTC["webrtc: peer connection, camera, audio"]
    DISC["discovery: NSD advertise and browse"]
    CONN["connection: network monitor and retry policy"]
    SVC["service: foreground service and notification"]
    CM --- SIG
    CM --- RTC
    CM --- DISC
    CM --- CONN
    CM --- SVC
```

- Each subsystem does one job and does not know the others exist. `signaling` does not import `webrtc`. It only reports "a message arrived".
- `CallManager` listens to all of them and decides what happens next. Example: signaling reports an offer, `CallManager` asks webrtc for an answer, then asks signaling to send it.
- `CallManager` is a facade (one entry point for the bridge) and a mediator (parts talk through it, not to each other).
- `CallManager` and the subsystems are created once in `AppContainer` and live as long as the app process. The bridge module only holds a reference, because React Native can recreate a module on reload.

```mermaid
flowchart TD
    APPL["Application: process lifetime"]
    CONT["AppContainer"]
    CMG["CallManager"]
    MOD["P2PCallModule: may be recreated"]
    VIEW["RTCVideoView: created and destroyed with screens"]
    FGS["CallForegroundService: alive during a call"]
    APPL --> CONT
    CONT --> CMG
    MOD --> CMG
    VIEW --> CMG
    FGS --> CMG
```

All call state is read and changed on one dedicated thread, the call thread. Callbacks from WebRTC, the socket library and Android hand their work to that thread. See [Lifecycle](LIFECYCLE.md#9-threading-model).

## 4. Who owns which state

"Owner" means the only place allowed to change the state. Everyone else holds a read-only copy.

| State | Owner | Reason |
|---|---|---|
| Connection state (listening, connected, reconnecting) | Kotlin core | Tied to sockets and network callbacks. |
| Call state (ringing, active, ended) | Kotlin core | Tied to the peer connection. Must survive the background. |
| Media state (mic muted, camera off, front or rear camera) | Kotlin core | The truth is the track and the capturer. |
| Discovered hosts | Kotlin core | Comes from Android NSD callbacks. |
| Which screen is showing | JavaScript | A UI concern. |
| Text typed in a form | JavaScript | Not real until submitted. |
| Theme | JavaScript | A UI concern. |

## 5. Data flow: commands down, snapshots up

Data moves in one loop, always in the same direction. The mute button is the simplest example.

```mermaid
sequenceDiagram
    actor User
    participant UI as UI component
    participant Hook as Feature hook and service
    participant Bridge as Bridge module
    participant Core as CallManager
    participant Store as Call store
    User->>UI: taps mute
    UI->>Hook: toggleMicrophone
    Hook->>Bridge: command, returns a promise
    Bridge->>Core: toggleMicrophone
    Core->>Core: disable audio track and update state
    Bridge-->>Hook: promise resolves, command accepted
    Core-->>Bridge: new state
    Bridge-->>Store: snapshot event
    Store-->>UI: re-render, icon shows muted
```

- **The UI does not flip its own icon.** It waits for the state from Kotlin. If the mute failed, the icon does not lie.
- **Snapshots, not deltas.** Every event carries the full current state. JavaScript replaces its copy. A missed event is corrected by the next one.
- **Revision numbers.** Kotlin numbers every snapshot. A store ignores a snapshot that is older than the one it holds, so the order of arrival does not matter.
- **Re-sync.** The bridge offers a snapshot method per state (`getConnectionSnapshot()` for the connection). JavaScript calls it once on startup, after it has subscribed to events. After a JavaScript reload the UI shows the real state, even during a call.
- **What a command's promise means.** It resolves when Kotlin has accepted the command, not when the work is finished. Progress is read from state. A refused command rejects with a typed error code.
- **Navigation follows state.** The root navigator reads the call state and decides which screens exist. There is no imperative navigation for calls.

Across the bridge this is the MVI pattern: a command is the intent, the Kotlin snapshot is the model, and React components are the view. On the JavaScript side a screen and its screen hook form a view and a view model.

### How errors travel

| Kind | Example | Path |
|---|---|---|
| Command refused | `startVideoCall()` while not connected | The promise rejects with a typed error code. |
| Failure over time | Network lost, ICE failed, peer gone | It becomes state: `ENDED` with a reason. |
| Programming error | Unexpected exception | Caught at the layer boundary, logged with its tag, converted to a safe state. |

Errors are codes, not sentences. One TypeScript file maps each code to the text the user sees.

## 6. The bridge

React Native's New Architecture offers two kinds of connection, and we use both.

| Part | Kind | Purpose |
|---|---|---|
| `P2PCallModule` | Turbo Native Module | Commands from JavaScript and state events to JavaScript. |
| `RTCVideoView` | Fabric Native Component | A native view that draws the local or remote video. |

- We write one TypeScript spec file for each. Codegen reads the spec and produces a Kotlin base class that our Kotlin class must implement. If the two sides disagree, the build fails.
- The bridge contains no decisions. It posts each command to the core's call thread, settles the promise, and converts Kotlin objects to JavaScript objects. A promise resolves when the core has accepted the command; progress and later failures arrive as snapshots.
- **Why video needs a native view.** A video frame is megabytes of pixels, thirty times a second. It cannot be sent to JavaScript. Frames are drawn natively onto a surface. JavaScript only decides where the view sits and which stream it shows (`local` or `remote`).

Command surface. The spec file `src/native/specs/NativeP2PCall.ts` is the source of truth. The Host and Client rows exist today; the Call and Media rows are added to the spec with their milestones.

| Group | Commands |
|---|---|
| Host | `startLocalServer()`, `stopLocalServer()` |
| Client | `connectToHost(ip, port, roomId)`, `disconnectFromHost()`. Commands to start and stop discovery are added with milestone M6. |
| Call | `startVideoCall()`, `acceptCall()`, `rejectCall()`, `endCall()` |
| Media | `toggleMicrophone()`, `toggleCamera()`, `switchCamera()` |
| Sync | `getConnectionSnapshot()`. A matching call snapshot method is added with the call in milestone M2. |

Events: connection snapshot changed, call snapshot changed, discovered hosts changed.

Events are declared in the module spec as typed events (`CodegenTypes.EventEmitter<Payload>`), so the event name and the payload shape are checked by the compiler on both sides. JavaScript receives them through one file, `src/native/eventBridge.ts`.

## 7. Signaling

WebRTC sends media directly, but before two devices can connect, each must learn two things about the other: a session description (SDP offer and answer) and network addresses (ICE candidates). WebRTC does not define how these travel. The channel that carries them is called signaling. Here it is a WebSocket connection from the Client to a server inside the Host app. Only small text messages pass through it. Audio and video never do.

### The message envelope

```json
{ "v": 1, "type": "offer", "callId": "c-7f3a", "payload": { "sdp": "..." } }
```

| Field | Purpose |
|---|---|
| `v` | Protocol version. The Host refuses a join from a different version with a clear reason. |
| `type` | The kind of message. |
| `callId` | Present on every call message. A message for a different call is dropped. |
| `payload` | Data specific to the type. |

The format is JSON text so that messages are readable in the log. One codec builds and parses every message.

### Message catalogue

Session messages:

| Type | Direction | Payload | Meaning |
|---|---|---|---|
| `join` | Client to Host | `roomId`, `peerId`, `deviceName` | Ask to enter the room. |
| `join_ack` | Host to Client | `hostName`, `resumed` | Accepted. `resumed` is true when the Client rejoins after a drop. |
| `join_reject` | Host to Client | `reason` | `ROOM_NOT_FOUND`, `ROOM_FULL` or `VERSION_MISMATCH`. |
| `leave` | both | `reason` | Leaving on purpose. The other side must not try to reconnect. |

Call messages (all carry `callId`):

| Type | Direction | Payload | Meaning |
|---|---|---|---|
| `call_request` | Client to Host | none | The Client is calling. |
| `call_accept` | Host to Client | none | The Host accepted. |
| `call_reject` | Host to Client | `reason` | `DECLINED` or `BUSY`. |
| `offer` | Client to Host | `sdp` | SDP offer. Also used for an ICE restart. |
| `answer` | Host to Client | `sdp` | SDP answer. |
| `ice_candidate` | both | `candidate`, `sdpMid`, `sdpMLineIndex` | One network address to try. |
| `media_state` | both | `micEnabled`, `cameraEnabled` | Lets the other side show "camera off" in place of a black picture. |
| `call_end` | both | `reason` | Hang-up, cancel or failure. |

Keep-alive uses WebSocket ping and pong frames, not an app message. A TCP connection does not notice a Wi-Fi drop by itself, so a ping with a deadline detects a dead link in about ten seconds.

### Rooms and identity

- **Room ID.** Six characters, created by the Host when the server starts, from an alphabet without look-alike characters. It identifies this hosting session. A Client that reaches an old address or another app on the same port is refused.
- **Not a password.** Signaling is unencrypted on the local network. The consent step is the Host pressing Accept.
- **Discovery.** The Host advertises the room ID over Android NSD, so the Client can join with one tap. In manual mode the user types the IP address, port and room ID.
- **Room size.** Two: the Host and one Client. A second Client receives `ROOM_FULL`.
- **`peerId`.** A random ID the Client creates once per session. The Host uses it to recognise the same device returning after a network drop.

## 8. Call setup

```mermaid
sequenceDiagram
    participant C as Client
    participant H as Host
    Note over H: Server started, room K7M2QX
    C->>H: WebSocket connect
    C->>H: join with roomId and peerId
    Note over H: Checks version, room and capacity
    H-->>C: join_ack
    C->>H: call_request with callId
    Note over C: Shows Calling
    Note over H: Shows incoming call screen
    H-->>C: call_accept
    C->>H: offer with SDP
    H-->>C: answer with SDP
    C->>H: ice_candidate
    H->>C: ice_candidate
    Note over C,H: Audio and video flow directly between the phones, not through the socket
    C->>H: call_end with reason
    Note over C,H: Either side can send call_end
```

- **The Client creates the offer, after `call_accept`.** Media resources are created only after the Host has agreed, and one fixed side always makes offers. With a fixed offerer, two offers can never collide (glare). The same rule covers ICE restarts.
- **Trickle ICE.** Candidates are sent one by one as they are found, so the call connects sooner.
- **Candidates before the description.** ICE candidates that arrive before the remote description is applied are queued and added right after it.

## 9. State machines

State lives in two state machines, because the signaling link and the call fail independently. A transition that is not listed is illegal. It is refused and logged.

### Connection state machine

| State | Host meaning | Client meaning |
|---|---|---|
| `IDLE` | Server off | Not connected |
| `STARTING` | Server starting | not used |
| `LISTENING` | Server up, nobody joined | not used |
| `CONNECTING` | not used | Opening the socket and joining |
| `CONNECTED` | A Client is in the room | Joined the room |
| `RECONNECTING` | Client dropped, waiting for it to return | Link lost, retrying |
| `FAILED` | Could not start (port busy, no network) | Gave up, with a reason |

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> STARTING: Host starts server
    STARTING --> LISTENING: server is up
    STARTING --> FAILED: port busy or no network
    LISTENING --> CONNECTED: Client joined
    CONNECTED --> LISTENING: Client left
    IDLE --> CONNECTING: Client connects
    CONNECTING --> CONNECTED: join_ack
    CONNECTING --> FAILED: refused or retries used up
    CONNECTED --> RECONNECTING: link lost
    RECONNECTING --> CONNECTED: link restored
    RECONNECTING --> LISTENING: Host stops waiting
    RECONNECTING --> FAILED: Client gives up
    FAILED --> IDLE: user stops or disconnects
```

From any state, stopping the server or disconnecting returns to `IDLE`.

### Call state machine

| From | Event | To |
|---|---|---|
| `IDLE` or `ENDED` | Client: `startVideoCall()` while connected | `OUTGOING` |
| `IDLE` or `ENDED` | Host: `call_request` arrives | `INCOMING` |
| `OUTGOING` | `call_accept` arrives | `CONNECTING` |
| `OUTGOING` | `call_reject` arrives | `ENDED` (declined or busy) |
| `OUTGOING` | 30 seconds with no answer | `ENDED` (no answer) |
| `OUTGOING` | `endCall()` | `ENDED` (cancelled) |
| `INCOMING` | `acceptCall()` | `CONNECTING` |
| `INCOMING` | `rejectCall()` | `ENDED` (declined) |
| `INCOMING` | `call_end` arrives (caller cancelled) | `ENDED` (cancelled) |
| `CONNECTING` | ICE connected | `ACTIVE` |
| `CONNECTING` | 15 seconds without ICE | `ENDED` (cannot reach peer) |
| `ACTIVE` | Media path lost | `RECONNECTING` |
| `RECONNECTING` | Media path restored | `ACTIVE` |
| `RECONNECTING` | 30 seconds without recovery | `ENDED` (network lost) |
| any in-call state | `endCall()` | `ENDED` (local hang-up) |
| any in-call state | `call_end` arrives | `ENDED` (remote hang-up) |

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> OUTGOING: Client starts call
    IDLE --> INCOMING: Host receives call_request
    OUTGOING --> CONNECTING: call_accept
    OUTGOING --> ENDED: reject, no answer or cancel
    INCOMING --> CONNECTING: acceptCall
    INCOMING --> ENDED: rejectCall or caller cancels
    CONNECTING --> ACTIVE: ICE connected
    CONNECTING --> ENDED: ICE timeout or hang-up
    ACTIVE --> RECONNECTING: media path lost
    RECONNECTING --> ACTIVE: media path restored
    RECONNECTING --> ENDED: window expired or hang-up
    ACTIVE --> ENDED: hang-up
    ENDED --> OUTGOING: Client starts call
    ENDED --> INCOMING: Host receives call_request
```

`ENDED` keeps the reason so the UI can show it. Every path into `ENDED` runs the same cleanup function.

In Kotlin the state is a `sealed interface` of immutable `data class`es, and the table above is one pure function: current state and event in, next state out, or `null` when the event is not allowed.

## 10. Reconnection

Two different things can break, and they are repaired differently.

**Layer 1: the signaling socket.**

- Detected by a socket error or a missing pong reply.
- The Client reconnects with exponential backoff. When Android reports that the network is back, the Client retries at once.
- On success the Client sends `join` again with the same `peerId`. The Host answers `join_ack` with `resumed: true`.
- The Host does not reconnect to anyone. It keeps the room open and waits.

**Layer 2: the media path (ICE).**

- Detected by WebRTC reporting the ICE connection as disconnected or failed.
- A short loss often heals by itself, so the app first waits and shows "Reconnecting".
- If it does not heal, or the network changed, the Client performs an ICE restart: a new offer that makes both sides find fresh addresses. The peer connection, camera and tracks stay alive.

**The deadline.** A call needs both layers. If either is still broken after the reconnect window, the call ends with the reason "network lost".

**What is retried.**

| Failure | Retry | Reason |
|---|---|---|
| Timeout, connection refused, socket dropped | Yes | The network may come back. |
| `ROOM_NOT_FOUND`, `ROOM_FULL`, `VERSION_MISMATCH` | No | Trying again gives the same answer. |
| `leave` received | No | It was deliberate. |
| The user pressed Disconnect | No | It was deliberate. |

### Timeouts

| Setting | Value | Reason |
|---|---|---|
| Socket connect timeout | 5 s | A local network answers in milliseconds. |
| Join reply timeout | 5 s | Same. |
| Ring timeout | 30 s | Long enough to notice and pick up. |
| ICE connect timeout | 15 s | On a LAN it takes about a second. Fifteen means the devices cannot reach each other. |
| Reconnect window | 30 s | Covers a Wi-Fi toggle or a router hiccup. |
| Backoff | 1, 2, 4, 8, 8 s | Fast first retry, gentle later. |
| Keep-alive ping | 5 s | A dead link is noticed in about 10 s. |

All of them are constants in one Kotlin `Config` object.

## 11. ICE without STUN or TURN

ICE can find three kinds of address: **host** (the device's own address on the local network), **server reflexive** (the public address learned from a STUN server) and **relay** (an address on a TURN server).

We give WebRTC an empty server list, so only host candidates exist. Each phone offers its own LAN address and the other phone connects straight to it.

- **Works when** both phones are on the same Wi-Fi network or hotspot and the network lets devices talk to each other.
- **Does not work when** the router isolates clients from each other, the phones are on different subnets with no route between them, a VPN on either phone sends traffic away from the local network, or either phone is on mobile data.

None of these can be solved without a relay server. They are listed in [Limitations](LIMITATIONS.md).

## 12. Security note

- Media is always encrypted. WebRTC does this by default with DTLS-SRTP.
- Signaling is plain `ws://` with no authentication. Anyone on the same network could read or alter the messages, and in theory place themselves between the two phones.
- For a local-network demonstration this is accepted and documented. A production app would use an encrypted socket (`wss://`) and a pairing code checked on both screens.
