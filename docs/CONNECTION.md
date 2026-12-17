# Connection handling

This document explains how the two phones connect, how the app notices that a connection broke, and how it recovers. What the app does around these events on the device (background, permissions, audio, release of resources) is in [Lifecycle](LIFECYCLE.md).

Contents:

1. [Two links, two state machines](#1-two-links-two-state-machines)
2. [The connection state machine](#2-the-connection-state-machine)
3. [Connection failures](#3-connection-failures)
4. [Left or lost](#4-left-or-lost)
5. [Reconnection of the signaling link](#5-reconnection-of-the-signaling-link)
6. [The call state machine](#6-the-call-state-machine)
7. [Reconnection of the media path](#7-reconnection-of-the-media-path)
8. [How the two state machines work together](#8-how-the-two-state-machines-work-together)
9. [Timeouts](#9-timeouts)
10. [Binding to the local network](#10-binding-to-the-local-network)
11. [Error codes](#11-error-codes)

## 1. Two links, two state machines

During a call the two phones are connected by two separate links:

| Link | Carries | Protocol | Owner in Kotlin |
|---|---|---|---|
| Signaling link | Small JSON messages: join, ring, accept, offer, answer, addresses, end | WebSocket over TCP, Host is the server | `ConnectionManager` (`core/connection/`) |
| Media path | Audio and video | WebRTC (UDP, encrypted with DTLS-SRTP), directly between the phones | `CallManager` and `CallRecovery` with `WebRtcMediaSession` (`core/call/`, `core/webrtc/`) |

They fail independently. The WebSocket can drop while audio and video still flow, and the media path can stop while the WebSocket is fine. For this reason the app has two state machines, one per link, and each has its own recovery.

Both state machines follow the same rules:

- The state is one immutable snapshot (`ConnectionSnapshot`, `CallSnapshot`) with a `status` enum and a `revision` number.
- The allowed changes of status are a table (`ConnectionTransitions`, `CallTransitions`). A change that is not in the table is refused and logged. It never throws, so a bug shows in the log but cannot crash a call.
- All state is read and changed on one thread, the call thread. Timers and network callbacks hand their work to that thread.
- JavaScript receives every new snapshot and only draws it.

## 2. The connection state machine

Statuses (`ConnectionStatus`) and roles (`ConnectionRole`: `NONE`, `HOST`, `CLIENT`):

| Status | Host | Client |
|---|---|---|
| `IDLE` | Not hosting | Not connected |
| `STARTING` | The server is starting | Not used |
| `LISTENING` | The room is open, nobody joined | Not used |
| `CONNECTING` | Not used | Opening the socket and waiting for the answer to `join` |
| `CONNECTED` | A Client is in the room | In the Host's room |
| `RECONNECTING` | The Client dropped; its place is kept | The link dropped; the Client tries to come back |
| `FAILED` | The server could not start or stopped with an error | The connection could not be made or was lost for good. `errorCode` says why. |

Host:

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> STARTING: startLocalServer
    STARTING --> LISTENING: server is up
    STARTING --> FAILED: server could not start
    LISTENING --> CONNECTED: Client joined
    CONNECTED --> LISTENING: Client left
    CONNECTED --> RECONNECTING: link lost
    RECONNECTING --> CONNECTED: same Client is back
    RECONNECTING --> LISTENING: waited 30 s
    FAILED --> STARTING: start again
```

Client:

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> CONNECTING: connectToHost
    CONNECTING --> CONNECTED: join_ack
    CONNECTING --> FAILED: no route, timeout or refused
    CONNECTED --> RECONNECTING: link lost
    RECONNECTING --> CONNECTED: rejoined
    RECONNECTING --> FAILED: tried for 30 s
    CONNECTED --> FAILED: Host closed the room
    FAILED --> CONNECTING: connect again
```

`stopLocalServer()` and `disconnectFromHost()` lead to `IDLE` from every status. A server that stops with an error leads to `FAILED` from every Host status. Both are left out of the diagrams to keep them readable.

The full table of allowed changes, as it is in `ConnectionTransitions.kt`:

| From | Allowed next status |
|---|---|
| `IDLE` | `STARTING`, `CONNECTING` |
| `STARTING` | `LISTENING`, `FAILED`, `IDLE` |
| `LISTENING` | `CONNECTED`, `FAILED`, `IDLE` |
| `CONNECTING` | `CONNECTED`, `FAILED`, `IDLE` |
| `CONNECTED` | `LISTENING`, `RECONNECTING`, `FAILED`, `IDLE` |
| `RECONNECTING` | `CONNECTED`, `LISTENING`, `FAILED`, `IDLE` |
| `FAILED` | `STARTING`, `CONNECTING`, `IDLE` |

What the commands check before they act (`ConnectionManager`):

| Situation | Result |
|---|---|
| `startLocalServer()` while already hosting, or `connectToHost()` while already connecting or connected | Rejected with `E_ALREADY_RUNNING` |
| A command of one role while the other role is active | Rejected with `E_INVALID_STATE` |
| `stopLocalServer()` while not hosting, `disconnectFromHost()` while hosting | Rejected with `E_INVALID_STATE` |
| A new start or connect from `FAILED` | Allowed. The failed session is released first. |
| `connectToHost()` with a bad address, port or room code | Rejected with `E_INVALID_ARGUMENT`. The address must be IPv4, the port 1 to 65535, the room code six valid characters. |

## 3. Connection failures

A failure that happens at once rejects the command's promise. A failure that happens later is published as the `FAILED` status with an `errorCode`. The screen shows the matching text from `src/shared/constants/errorMessages.ts` and offers to try again.

Host:

| Failure | Result |
|---|---|
| The phone has no address on a local network (no Wi-Fi, no hotspot) | `startLocalServer()` is rejected with `E_NO_NETWORK` |
| The port cannot be opened, or the server stops with an error | `FAILED` with `E_SERVER_START_FAILED` |

Client:

| Failure | Detected by | Result |
|---|---|---|
| Nothing answers at the address (wrong address, Host not on the network, client isolation) | Socket error, or no connection within 5 s | `FAILED` with `E_CONNECT_FAILED` or `E_CONNECT_TIMEOUT` |
| The socket opens but `join` gets no answer | Join timer, 5 s | `FAILED` with `E_CONNECT_TIMEOUT` |
| Wrong room code | `join_reject` `ROOM_NOT_FOUND` | `FAILED` with `E_ROOM_NOT_FOUND` |
| The room already has a Client | `join_reject` `ROOM_FULL` | `FAILED` with `E_ROOM_FULL` |
| The two apps speak different protocol versions | `join_reject` `VERSION_MISMATCH`, or a message with another version | `FAILED` with `E_VERSION_MISMATCH` |
| The Host stops hosting | `leave` from the Host | `FAILED` with `E_HOST_CLOSED` |
| The link drops and does not come back in 30 s | See section 5 | `FAILED` with `E_CONNECTION_LOST` |

A first connection attempt that fails is not retried. The user typed or picked the target, so a clear message is more useful than silent retries against a wrong address. Automatic retries start only after the Client was in the room.

## 4. Left or lost

Every end of a link is one of two kinds, and the app treats them differently:

| Kind | How it is recognised | What follows |
|---|---|---|
| **Left on purpose** | A `leave` message arrived before the socket closed | No recovery. The Host goes back to `LISTENING`. The Client goes to `FAILED` with `E_HOST_CLOSED`. |
| **Lost** | The socket closed without a `leave` | Recovery starts on both sides (section 5). |

A socket closes without `leave` when the network drops, a phone leaves Wi-Fi range, or the other app is killed. The keep-alive finds a silent drop: both sides send a WebSocket ping every 5 seconds and close a connection that stops answering, so a dead link is noticed in about 10 seconds (`Config.KEEP_ALIVE_INTERVAL_SECONDS`).

`leave` is sent by `stopLocalServer()`, by `disconnectFromHost()`, and when the app is swiped away.

## 5. Reconnection of the signaling link

Each side does its half. The Client reconnects, the Host keeps the place.

**Client (`ClientLink`).**

1. The status becomes `RECONNECTING`. A window timer of 30 s starts.
2. The Client opens a new socket and sends `join` with the **same `peerId`** as before.
3. Attempts are spaced 1 s, 2 s, then 3 s apart, and every later attempt also waits 3 s (`Config.RECONNECT_BACKOFF_MS`). A network that is coming back needs a moment. Each attempt has its own 5 s connect timeout.
4. An attempt that cannot get through (`E_CONNECT_FAILED`, `E_CONNECT_TIMEOUT`) leads to the next attempt.
5. An answer that waiting cannot change ends the recovery at once: `ROOM_NOT_FOUND`, `ROOM_FULL`, `VERSION_MISMATCH`, or a `leave` from the Host.
6. `join_ack` returns the status to `CONNECTED`.
7. When the window ends first, the status becomes `FAILED` with `E_CONNECTION_LOST`.

**Host (`HostSession`).**

1. The status becomes `RECONNECTING`. The Host remembers the `peerId` of the Client that dropped and starts a timer of 30 s.
2. A `join` with the same `peerId` gets `join_ack` with `resumed: true`. The status returns to `CONNECTED`.
3. A `join` from another phone during the wait is admitted as a new Client (`resumed: false`). The absent Client has lost its place. A call with the absent Client ends at this moment.
4. When the timer ends, the place is free and the status returns to `LISTENING`.

One more case is covered: the Client's network changes and the new socket arrives while the Host still believes the old one is alive. A `join` with the `peerId` of the current member replaces the old socket. The Host closes the old socket and answers `resumed: true`.

```mermaid
sequenceDiagram
    participant C as Client
    participant H as Host
    Note over C,H: both CONNECTED
    Note over C,H: Wi-Fi drops. Both sockets close without leave
    Note over C: RECONNECTING. Window of 30 s starts
    Note over H: RECONNECTING. Place kept for 30 s
    C--xH: attempt after 1 s, no network yet
    C--xH: attempt after 2 s more, no network yet
    Note over C,H: Wi-Fi returns
    C->>H: attempt after 3 s more, join with the same peerId
    H-->>C: join_ack, resumed true
    Note over C,H: both CONNECTED again
```

Two limits of this design are listed in [Limitations](LIMITATIONS.md): the Host's address must be the same after the drop, and a retry is started by a timer, not by a signal from Android that the network is back.

## 6. The call state machine

Statuses (`CallStatus`):

| Status | Meaning |
|---|---|
| `IDLE` | No call |
| `OUTGOING` | Client: ringing the Host. The camera is open and the user sees their own picture. |
| `INCOMING` | Host: a call is ringing. No camera or microphone is open yet. |
| `CONNECTING` | The call was answered. Offer, answer and addresses are exchanged, and ICE looks for a working path. |
| `ACTIVE` | Audio and video flow |
| `RECONNECTING` | The media path stopped during the call. The call is kept while the app tries to repair it. |
| `ENDED` | The call is over. `endReason` says why. This status is short: resources are released and `IDLE` follows at once. |

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> OUTGOING: startVideoCall, Client
    IDLE --> INCOMING: call_request arrives, Host
    OUTGOING --> CONNECTING: call_accept arrives
    INCOMING --> CONNECTING: acceptCall
    CONNECTING --> ACTIVE: media path connected
    ACTIVE --> RECONNECTING: media path stopped
    RECONNECTING --> ACTIVE: media path is back
    OUTGOING --> ENDED: declined, busy, no answer, cancel
    INCOMING --> ENDED: rejectCall, caller gave up
    CONNECTING --> ENDED: hang-up, no path in 15 s
    ACTIVE --> ENDED: hang-up
    RECONNECTING --> ENDED: no path in 30 s, hang-up
    ENDED --> IDLE: resources released
```

A signaling link that is gone for good also ends the call from every status (section 8). The diagram leaves these arrows out.

Every status has exactly one way out of a call: through `ENDED`. One function (`CallManager.finish`) cancels the timers, publishes `ENDED` with the reason, releases camera, microphone, peer connection and audio settings, and publishes `IDLE`. See [Lifecycle](LIFECYCLE.md#8-release-of-resources).

End reasons (`CallEndReason`), from the point of view of the phone that shows them:

| Reason | When |
|---|---|
| `LOCAL_HANGUP` | This phone ended the call. Also the caller cancelling while it rings. |
| `REMOTE_HANGUP` | `call_end` arrived during a call that was answered |
| `DECLINED` | Client: the Host declined |
| `REJECTED` | Host: the user declined |
| `BUSY` | Client: the Host already had a call |
| `NO_ANSWER` | Nobody answered within the ring time |
| `CANCELLED` | Host: the caller gave up while it rang here |
| `CONNECTION_LOST` | The link or the media path could not be recovered |
| `FAILED` | The media path never connected, or camera, microphone or peer connection could not be opened after the call was answered |

Commands that do not fit the current status are refused:

| Command | Requirement | Otherwise |
|---|---|---|
| `startVideoCall()` | Role `CLIENT`, no call, in the Host's room, camera and microphone permission, camera and microphone can be opened | `E_INVALID_STATE`, `E_NOT_CONNECTED`, `E_PERMISSION_DENIED`, `E_MEDIA_FAILED` |
| `acceptCall()` | Status `INCOMING`, camera and microphone permission | `E_INVALID_STATE`, `E_PERMISSION_DENIED` (the call keeps ringing) |
| `rejectCall()` | Status `INCOMING` | `E_INVALID_STATE` |
| `endCall()` | None. With no call it does nothing. On a ringing incoming call it declines. | |
| `toggleMicrophone()`, `toggleCamera()`, `switchCamera()` | Camera and microphone are open | `E_INVALID_STATE` |
| `sendReaction(emoji)` | Status `ACTIVE`, the emoji is one of the six allowed, the link is up | `E_INVALID_STATE`, `E_INVALID_ARGUMENT`, `E_NOT_CONNECTED` |

The chat does not depend on the call. `sendChatMessage(text)` needs a second phone in the room (connection status `CONNECTED` or `RECONNECTING`) and a text of 1 to 1000 characters. Otherwise it is refused with `E_NOT_CONNECTED` or `E_INVALID_ARGUMENT`. See [Signaling](SIGNALING.md#11-chat-and-reactions).

## 7. Reconnection of the media path

WebRTC reports the state of the media path. `PeerLink` passes three of the states on, and `CallRecovery` (the part of the call that keeps it through a loss) acts on them:

| WebRTC reports | Meaning | Action |
|---|---|---|
| `CONNECTED` | Packets flow | `ACTIVE`. Timers are cancelled. `media_state` is sent. |
| `DISCONNECTED` | Packets stopped a moment ago. WebRTC is still trying the known addresses. | `RECONNECTING`. Wait: a short gap often heals without any action. |
| `FAILED` | WebRTC gave up on the known addresses | `RECONNECTING`, and an ICE restart is requested at once |

Recovery steps (`CallRecovery.beginReconnecting`):

1. The status becomes `RECONNECTING`. Camera, microphone and the peer connection stay open.
2. Two timers start: the restart timer, 5 s (`Config.ICE_RESTART_DELAY_MS`), and the window timer, 30 s (`Config.RECONNECT_WINDOW_MS`).
3. If packets flow again by themselves, the status returns to `ACTIVE` and both timers are cancelled.
4. When the restart timer ends, or at once when WebRTC reports `FAILED`, the Client makes an **ICE restart**: a new `offer` and `answer` with new addresses for the same call. Video continues without reopening the camera.
5. When the window timer ends first, the call ends with `CONNECTION_LOST` and `call_end` is sent if the link allows it.

Rules for the ICE restart (`CallRecovery.restartMediaPath`, `PeerLink.restartIce`):

- **Only the Client restarts**, because the Client is always the side that makes the offer. See [Signaling](SIGNALING.md#8-negotiation-rules).
- **Only when the signaling link is up.** The new offer and answer travel over it. If the link is down too, the restart waits. As soon as the Client has rejoined the room, the restart is made and `media_state` is sent again.
- **Only in status `RECONNECTING`.** A link that drops and returns while the media path stayed healthy causes no restart.
- If an earlier offer is still without an answer, that same offer is sent again.

A full network drop therefore recovers in this order: both links stop, the signaling link is rejoined (section 5), the media path is renegotiated over it, and the call returns to `ACTIVE`.

## 8. How the two state machines work together

The call listens to the connection state (`CallRecovery.onConnectionChanged`). The call state never changes the connection state.

| Connection event | Call is ringing (`OUTGOING`, `INCOMING`) | Call was answered (`CONNECTING`, `ACTIVE`, `RECONNECTING`) |
|---|---|---|
| Link lost, status `RECONNECTING` | Ends with `CONNECTION_LOST`. Ringing cannot continue without the link. | The call goes on. Media does not need the socket. |
| Link is back, status `CONNECTED` | Not applicable | `media_state` is sent again. If the call is `RECONNECTING`, the Client makes an ICE restart. |
| Link gone for good: `FAILED`, back to `LISTENING`, or `IDLE` | Ends with `CONNECTION_LOST` | Ends with `CONNECTION_LOST` |

Two consequences:

- A WebSocket drop during a call does not interrupt audio or video. The link has 30 s to come back. In the test with a browser peer the link was cut during an active call; the call stayed `ACTIVE` and the Client rejoined in about 1 s.
- When the Host stops hosting or the Client disconnects during a call, the other phone receives `leave`, not `call_end`. Both calls end with `CONNECTION_LOST`.

## 9. Timeouts

Every wait has a limit. All values are in `core/common/Config.kt`.

| Wait | Value | Constant | When it ends |
|---|---|---|---|
| Socket connect | 5 s | `SOCKET_CONNECT_TIMEOUT_MS` | `E_CONNECT_TIMEOUT` |
| Answer to `join` | 5 s | `JOIN_TIMEOUT_MS` | `E_CONNECT_TIMEOUT` |
| Keep-alive ping | every 5 s | `KEEP_ALIVE_INTERVAL_SECONDS` | A silent link is closed after about 10 s and counts as lost |
| Ringing, caller | 30 s | `RING_TIMEOUT_MS` | The call ends with `NO_ANSWER`, `call_end` is sent |
| Ringing, Host | 33 s | `RING_TIMEOUT_MS` + `RING_TIMEOUT_GRACE_MS` | Backstop for a caller that vanished. The caller's timer normally ends first. |
| Media path after the call was answered | 15 s | `ICE_CONNECT_TIMEOUT_MS` | The call ends with `FAILED` |
| Wait before an ICE restart | 5 s | `ICE_RESTART_DELAY_MS` | The Client renegotiates the media path |
| Reconnect window, media path | 30 s | `RECONNECT_WINDOW_MS` | The call ends with `CONNECTION_LOST` |
| Reconnect window, signaling link (Client) | 30 s | `RECONNECT_WINDOW_MS` | `FAILED` with `E_CONNECTION_LOST` |
| Place kept for an absent Client (Host) | 30 s | `RECONNECT_WINDOW_MS` | The room returns to `LISTENING` |
| Waits between rejoin attempts | 1 s, 2 s, 3 s, then 3 s | `RECONNECT_BACKOFF_MS` | The next attempt starts |
| Resolve of a discovered Host | 3 attempts, 0.5 s apart | `NSD_RESOLVE_ATTEMPTS`, `NSD_RESOLVE_RETRY_DELAY_MS` | The Host is not listed |

Every timer is a job on the call thread that is stored and cancelled when its status is left (`CallTimers`, `ClientLink`, `HostSession`, `ClientSession`). A timer cannot fire into a call that has already ended.

## 10. Binding to the local network

**The problem.** Android sends an app's traffic through its "default" network. A Wi-Fi network without internet access is common in this app's use: a hotspot without mobile data, or a router that is not connected to the internet. When mobile data is on, Android then makes the mobile network the default. Packets for the other phone would leave through mobile data and be lost. The WebSocket could not connect, and WebRTC would find no working path.

**What the app does (`LocalNetworkBinder`).**

- It looks for the Wi-Fi or Ethernet network whose address range contains the other phone's address and binds the whole process to it (`ConnectivityManager.bindProcessToNetwork`). Every socket of the app then uses that network, including the sockets that WebRTC opens itself.
- Only Wi-Fi and Ethernet networks are candidates. A mobile network never leads to a phone in the same room.
- When no such network is found, any earlier binding is cleared. A binding to a network that Android has since put aside would block every new socket (this showed in a test as `socket failed: EACCES` after a network switch, and is fixed).
- The Client binds before every connection attempt. After Wi-Fi returns, Android has a new network object, so an old binding would be stale.
- The Host binds when a Client joins, and again on every rejoin. That is before any media socket is opened.
- The Host does **not** bind when hosting starts: the server socket must be created while the process is bound to no network. A socket created under a binding answers only through that network object. In a test on two phones the Host's Wi-Fi dropped and returned during a call, Android made a new network object, and the Client could no longer connect to the old server socket. A server socket without a binding answers on whichever network the request arrives.
- The binding is removed when hosting stops, when the Client disconnects, and when the connection fails.

**Hotspot provider.** The phone that provides a hotspot has no Android network object for the hotspot side. Nothing is bound there, and Android's own routing for hotspot clients applies.

The Host finds its own address in a similar way (`LocalAddressResolver`): it reads the network interfaces directly, skips loopback and mobile data interfaces, prefers Wi-Fi and hotspot interfaces, and takes the first private IPv4 address. Android's "active network" would be wrong on a hotspot provider, where the active network is mobile data.

The `ACCESS_NETWORK_STATE` permission is needed for this. It is a normal permission and needs no dialog.

## 11. Error codes

The codes are defined once in Kotlin (`core/common/ErrorCode.kt`) and mirrored in TypeScript (`src/shared/errors/errorCodes.ts`). Kotlin sends a code, never a sentence. The text for the user is looked up in `src/shared/constants/errorMessages.ts`.

| Code | Meaning | Arrives as |
|---|---|---|
| `E_INVALID_STATE` | The command does not fit the current state | Rejected promise |
| `E_INVALID_ARGUMENT` | Address, port or room code is not valid. Also: a chat message that is empty or too long, or an emoji that is not an allowed reaction. | Rejected promise |
| `E_NOT_CONNECTED` | A call was started without being in a room. Also: a chat message with no second phone in the room, or a reaction while the link is down. | Rejected promise |
| `E_ALREADY_RUNNING` | Hosting or connecting is already in progress | Rejected promise |
| `E_NO_NETWORK` | The phone has no address on a local network | Rejected promise |
| `E_PERMISSION_DENIED` | Camera or microphone permission is missing | Rejected promise |
| `E_MEDIA_FAILED` | Camera or microphone could not be opened | Rejected promise |
| `E_SERVER_START_FAILED` | The signaling server could not start or stopped with an error | Connection status `FAILED` |
| `E_CONNECT_FAILED` | The Host could not be reached | Connection status `FAILED` |
| `E_CONNECT_TIMEOUT` | The Host did not answer in time | Connection status `FAILED` |
| `E_ROOM_NOT_FOUND` | No room with this code at that address | Connection status `FAILED` |
| `E_ROOM_FULL` | The room already has a Client | Connection status `FAILED` |
| `E_VERSION_MISMATCH` | The two apps use different protocol versions | Connection status `FAILED` |
| `E_HOST_CLOSED` | The Host stopped hosting | Connection status `FAILED` |
| `E_CONNECTION_LOST` | The link dropped and did not come back within 30 s | Connection status `FAILED` |
| `E_UNKNOWN` | Anything unexpected. Also a discovery search that could not start. | Rejected promise, or `errorCode` of the discovery snapshot |

A failure of a call is not an error code. It is the `endReason` of the call (section 6).
