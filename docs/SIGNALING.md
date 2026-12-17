# Signaling

Contents:

1. [What signaling is](#1-what-signaling-is)
2. [Transport](#2-transport)
3. [The message envelope](#3-the-message-envelope)
4. [Message catalogue](#4-message-catalogue)
5. [Rooms, identity and discovery](#5-rooms-identity-and-discovery)
6. [The full flow](#6-the-full-flow)
7. [Variants: decline, busy, cancel, no answer](#7-variants-decline-busy-cancel-no-answer)
8. [Negotiation rules](#8-negotiation-rules)
9. [ICE without STUN or TURN](#9-ice-without-stun-or-turn)
10. [Bad input](#10-bad-input)
11. [Chat and reactions](#11-chat-and-reactions)

## 1. What signaling is

WebRTC sends audio and video directly between two devices. Before it can do that, each device must learn two things about the other:

- a **session description** (SDP): which audio and video it sends and with which codecs. One side makes an _offer_, the other an _answer_.
- **network addresses** (ICE candidates): where it can receive media.

WebRTC does not define how these travel. The channel that carries them is called signaling. In LocalCall the same channel also carries the call events (ring, accept, decline, end), the text chat and the emoji reactions (section 11).

Only small text messages pass through signaling. Audio and video never do.

## 2. Transport

| Property | Value | Where |
|---|---|---|
| Protocol | WebSocket, plain `ws://`, JSON text frames | `core/signaling/` |
| Server | Inside the Host app (`SignalingServer`, built on `Java-WebSocket`) | Started by `startLocalServer()` |
| Port | 8765 | `Config.DEFAULT_SIGNALING_PORT` |
| Client | `SignalingClient`, the same library | Opened by `connectToHost(ip, port, roomId)` |
| Socket connect timeout | 5 s | `Config.SOCKET_CONNECT_TIMEOUT_MS` |
| Keep-alive | WebSocket ping every 5 s on both sides | `Config.KEEP_ALIVE_INTERVAL_SECONDS` |

A TCP connection does not notice a Wi-Fi drop by itself. The library sends a ping every 5 seconds and closes a connection that stops answering, which takes about 10 seconds. A close without a `leave` message is what the rest of the app treats as "the link was lost" (see [Connection handling](CONNECTION.md#4-left-or-lost)).

There is no external server of any kind. The Host phone is the server.

## 3. The message envelope

Every message has the same shape:

```json
{ "v": 1, "type": "offer", "callId": "0b6c…", "payload": { "sdp": "…" } }
```

| Field | Purpose |
|---|---|
| `v` | Protocol version (`Config.PROTOCOL_VERSION`, now 1). It is checked on every message. |
| `type` | The kind of message. |
| `callId` | The call the message belongs to. `null` on session messages and chat messages, required on call messages. |
| `payload` | Data specific to the type. An empty object when the type needs none. |

One class, `SignalingCodec`, builds and parses every message. No other class knows the JSON format. In Kotlin a message is a value of the sealed interface `SignalingMessage`, so the compiler checks that every type is handled.

## 4. Message catalogue

Session messages (`callId` is `null`):

| Type | Direction | Payload | Meaning |
|---|---|---|---|
| `join` | Client to Host | `roomId`, `peerId` | Ask to enter the room. `peerId` stays the same when the Client comes back after a drop. |
| `join_ack` | Host to Client | `resumed` | The Client is in the room. `resumed` is `true` when the Host recognised a returning Client. |
| `join_reject` | Host to Client | `reason` | `ROOM_NOT_FOUND`, `ROOM_FULL` or `VERSION_MISMATCH`. The Host closes the socket after it. |
| `leave` | both | none | Leaving on purpose. The receiver does not try to reconnect. |

Call messages (all carry `callId`):

| Type | Direction | Payload | Meaning |
|---|---|---|---|
| `call_request` | Client to Host | none | The Client rings. The Client creates the `callId`. |
| `call_accept` | Host to Client | none | The Host answered. The Client now sends the offer. |
| `call_reject` | Host to Client | `reason` | `DECLINED` (the user declined) or `BUSY` (a call already exists). |
| `offer` | Client to Host | `sdp` | The Client's session description. Also used for an ICE restart. |
| `answer` | Host to Client | `sdp` | The Host's session description. |
| `ice_candidate` | both | `sdpMid`, `sdpMLineIndex`, `candidate` | One network address at which the sender can receive media. |
| `media_state` | both | `microphoneEnabled`, `cameraEnabled` | What the receiver can hear and see right now. The receiver shows "camera off" in place of a frozen picture. |
| `call_end` | both | none | Hang-up, cancel while ringing, or a timeout. |
| `reaction` | both | `emoji` | One emoji that both phones show for a moment during the call. See section 11. |

Chat messages (`callId` is `null`):

| Type | Direction | Payload | Meaning |
|---|---|---|---|
| `chat_message` | both | `id`, `text`, `sentAt` | One text message. The sender creates the `id` (a UUID). `sentAt` is the sender's clock in milliseconds since 1970. |
| `chat_ack` | both | `id` | The message with this `id` arrived. The sender marks it as delivered. |

The sub-types in Kotlin mirror these tables: `CallMessage` is every message with a `callId`, `NegotiationMessage` (`offer`, `answer`, `ice_candidate`) is the part that the call layer passes to the media session without reading it, and `ChatSignal` (`chat_message`, `chat_ack`) is the part that the connection layer passes to the chat layer without reading it.

## 5. Rooms, identity and discovery

- **Room code.** Six characters from the alphabet `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (no `I`, `L`, `O`, `0` or `1`, which look alike). The Host creates a new one with a secure random source every time hosting starts (`RoomIdPolicy`). It identifies one hosting session, so a Client that reaches an old address, or another app on the same port, is refused with `ROOM_NOT_FOUND`.
- **Not a password.** Signaling is not encrypted and the room code is advertised on the network. The consent step is the Host pressing Accept on each call.
- **Room size.** The Host and one Client. A second phone gets `ROOM_FULL`.
- **`peerId`.** A random UUID that the Client creates once per connection (`ClientLink`) and sends with every `join`. It is how the Host recognises the same phone after a drop.
- **`callId`.** A random UUID that the Client creates for each call. A call message with another `callId` than the current call is dropped, so a late message of an earlier call cannot touch the next one.
- **Discovery.** While it hosts, the Host registers an Android NSD service: type `_localcall._tcp.`, name `LocalCall-<room code>`, the signaling port, and a text attribute `room` with the room code. A Client that searches finds the service, resolves it to an IPv4 address and a port, and can join with one tap. The address, port and room code are also shown on the Host screen for manual entry.

## 6. The full flow

```mermaid
sequenceDiagram
    participant C as Client phone
    participant N as Local network, NSD
    participant H as Host phone
    Note over H: startLocalServer. WebSocket server on port 8765, new room code
    H->>N: register service LocalCall-ROOM, type _localcall._tcp, port 8765
    C->>N: startDiscovery, browse for _localcall._tcp
    N-->>C: service found and resolved, address, port and room code
    C->>H: WebSocket connect, connectToHost
    C->>H: join with roomId and peerId
    Note over H: checks version, room code and free place
    H-->>C: join_ack, resumed false
    Note over C,H: both phones show Connected
    C->>H: call_request with a new callId
    Note over C: OUTGOING. Camera opens, own picture shown
    Note over H: INCOMING. Incoming call screen opens
    H-->>C: call_accept
    Note over H: camera opens. CONNECTING
    Note over C: CONNECTING. Creates the offer
    C->>H: offer with SDP
    H-->>C: answer with SDP
    C->>H: ice_candidate, one message per address
    H-->>C: ice_candidate, one message per address
    Note over C,H: ICE finds a working pair of addresses. Audio and video flow directly between the phones, not through the socket. Both ACTIVE
    C->>H: media_state
    H-->>C: media_state
    Note over C,H: during the call, media_state again after every mute, camera or background change
    C->>H: call_end
    Note over C,H: either phone may send call_end. Both release camera, microphone and connection and return to IDLE
    C->>H: leave, when the Client disconnects
```

The Host side of discovery needs no command: the room is advertised while the connection state is `LISTENING`, `CONNECTED` or `RECONNECTING` and withdrawn when hosting stops. The Client searches while its Join screen is open and not connected.

## 7. Variants: decline, busy, cancel, no answer

| Case | Messages | Call ends on the Client with | Call ends on the Host with |
|---|---|---|---|
| The Host declines | `call_request`, then `call_reject` with `DECLINED` | `DECLINED` | `REJECTED` |
| The Host already has a call | `call_request`, then `call_reject` with `BUSY` | `BUSY` | The running call is not touched |
| The caller cancels while it rings | `call_request`, then `call_end` | `LOCAL_HANGUP` | `CANCELLED` |
| Nobody answers | After 30 s the Client sends `call_end` | `NO_ANSWER` | `CANCELLED` |
| Hang-up during the call | `call_end` from the phone that hangs up | `LOCAL_HANGUP` on the sender | `REMOTE_HANGUP` on the receiver |
| The media path never connects | 15 s after the call was answered, `call_end` from the phone whose timer ends first | `FAILED` on that phone | `REMOTE_HANGUP` on the other |
| The Host stops hosting, or the Client disconnects, during a call | `leave` only | `CONNECTION_LOST` | `CONNECTION_LOST` |

The Host has its own ring timer of 33 s (30 s plus `Config.RING_TIMEOUT_GRACE_MS`). It is a backstop for a caller that vanished. In the normal case the caller's 30 s timer ends first, so only one phone decides and the two never disagree.

The end reasons are the values of `CallEndReason` in `core/call/CallSnapshot.kt`. They are from the point of view of each phone, so the two phones can show different, matching texts ("You declined" is `REJECTED` on one phone and `DECLINED` on the other).

## 8. Negotiation rules

- **The Client always makes the offer, and only after `call_accept`.** The Client opens its camera when it rings, to show its own picture, but the peer connection is created only after the Host agreed. Nothing is negotiated or sent before consent. With one fixed side that offers, two offers can never cross (this problem is called glare), so no code is needed to resolve it. The same rule covers an ICE restart.
- **Trickle ICE.** Each address is sent in its own `ice_candidate` message as soon as it is found. The call connects sooner than when all addresses are collected first.
- **Candidates before the description.** WebRTC refuses a remote candidate until the remote description is set. `PeerLink` keeps such candidates in a list and adds them right after the description.
- **A description is sent after it is applied.** `PeerLink` sets the local description first and reports it for sending only when that succeeded.
- **ICE restart.** A new `offer` and `answer` for the same call and the same `callId`. The camera, the microphone and the peer connection stay. See [Connection handling](CONNECTION.md#7-reconnection-of-the-media-path).
- **An offer without an answer is sent again, not replaced.** If the last offer got no answer (most likely the link was down), the same offer is sent again.
- **An answer that is not expected is ignored.** When an offer was sent twice, the answer can arrive twice. Only the first is applied.
- **Only room members talk.** The Host passes on call messages and chat messages only from the socket that is in the room. The Client passes them on only after its `join` was confirmed.

## 9. ICE without STUN or TURN

ICE can find three kinds of address:

| Kind | What it is | Needs |
|---|---|---|
| host | The device's own address on its network | Nothing |
| server reflexive | The public address seen from outside | A STUN server |
| relay | An address on a relay server | A TURN server |

LocalCall gives WebRTC an **empty ICE server list** (`PeerLink.configuration()`), so only host candidates exist. Each phone offers its own local addresses and the other phone connects straight to them. No server is contacted. In the test runs every candidate that the app sent was of type `host`, and its session descriptions contained no STUN or TURN entry.

Settings that support this (`WebRtcEngine` and `PeerLink`):

| Setting | Value | Reason |
|---|---|---|
| ICE servers | Empty list | The project brief excludes STUN and TURN, and on one local network host addresses are enough. |
| Network monitor | Off (`disableNetworkMonitor`) | The monitor only knows networks that Android reports as connected. A phone that runs a hotspot does not report the hotspot interface, so its address would never be offered. Without the monitor WebRTC reads the interface list itself. |
| Ignored adapters | Loopback | The phone's address for talking to itself is of no use to the other phone. |
| Bundle policy | `MAXBUNDLE` | Audio and video share one transport, so one set of addresses is collected and tested. |
| Gathering | `GATHER_CONTINUALLY` | Addresses are still collected during the call, so a network that comes back is found. |
| SDP semantics | Unified Plan | The current standard. |

**Works when** both phones are on the same Wi-Fi network or hotspot and the network lets its devices talk to each other.

**Does not work when** the access point isolates clients from each other, the phones are on different subnets with no route between them, a VPN on either phone takes the traffic away from the local network, or either phone is only on mobile data. None of these can be solved without a relay server. They are listed in [Limitations](LIMITATIONS.md#1-local-network-only).

Media is encrypted even without any server: WebRTC always uses DTLS-SRTP. The signaling channel is not encrypted, and the chat travels on it as plain text (see [Limitations](LIMITATIONS.md#5-signaling-is-not-encrypted-and-not-authenticated)).

## 10. Bad input

Text from the network is not trusted. `SignalingCodec.decode` never throws:

| Input | Host | Client |
|---|---|---|
| Another protocol version | Answers `join_reject` with `VERSION_MISMATCH` and closes the socket | The connection fails with `E_VERSION_MISMATCH` |
| Not JSON, unknown type, missing field, call message without `callId` | Logged and ignored. The connection stays open. | The same |
| A message only the other role may send (`join` to a Client, `join_ack` to a Host) | Logged and ignored | The same |
| A call message or a chat message from a socket that is not in the room | Logged and ignored | Not applicable |
| A `chat_message` with an empty `id`, an `id` longer than 64 characters, no text, only spaces, or more than 1000 characters | Logged and ignored. No `chat_ack` is sent. | The same |
| A `chat_ack` with an empty or too long `id`, or for a message this phone does not wait for | Ignored | The same |
| A `reaction` whose emoji is not one of the six allowed | Logged and ignored | The same |
| A `reaction` with the `callId` of another call | Dropped, like every late call message | The same |

The limits are values of `Config` (`CHAT_MAX_LENGTH`, `CHAT_MAX_ID_LENGTH`, `REACTION_EMOJIS`). The codec refuses what the app would never send itself, so the screen cannot be made to show an over-long text or an arbitrary string as a "reaction".

## 11. Chat and reactions

Chat and reactions are three more message types on the signaling link. The envelope and the protocol version did not change, so every earlier message has the same format as before.

An app of version 1.0 does not know the three types. It logs and ignores them (section 10), so the two versions can still connect and call each other. A chat message sent to version 1.0 is never confirmed and stays marked as sending, and a reaction is not shown there.

### Why chat belongs to the room and a reaction to a call

| | Chat | Reaction |
|---|---|---|
| Messages | `chat_message`, `chat_ack` | `reaction` |
| `callId` | `null` | The current call |
| Works | While a second phone is in the room, with or without a call | Only while the call is `ACTIVE` |
| Kotlin class | `core/chat/ChatManager` | `core/call/CallReactions`, called by `CallManager` |
| Is it state? | Yes. The conversation is a snapshot (`ChatSnapshot`) with a revision number. | No. A reaction is an event. It is shown once and forgotten. |

- **Chat is room-level.** Two people want to write before a call, between two calls and during one. A chat message that carried a `callId` would be dropped as "late" the moment the call ended. So chat messages carry none, and the connection layer routes them by type to a second handler (`PeerChannel.setChatMessageHandler`), next to the one for call messages.
- **A reaction is call-level.** It is a comment on what is on screen now. It carries the `callId`, so a reaction that arrives after its call ended is dropped by the same rule as every other late call message.

### Chat: delivery

Delivery is **at-least-once**, with duplicates removed by the receiver:

1. The sender gives the message a new `id`, adds it to its conversation as `PENDING` and sends `chat_message`.
2. The receiver answers `chat_ack` with the same `id`. It answers every time, also for a copy.
3. The receiver adds the message to its conversation, unless a message with this `id` is already there.
4. The sender marks the message `DELIVERED` when the `chat_ack` arrives.
5. When the link returns after a drop (`peerConnected` goes from false to true), the sender sends every message that is still `PENDING` again, in the order in which they were written.

A message is therefore not lost by a short break, and it is not shown twice. The cost is one small confirmation per message.

```mermaid
sequenceDiagram
    participant A as Phone A, ChatManager
    participant B as Phone B, ChatManager
    Note over A,B: both phones are in the room
    A->>B: chat_message with id 1
    Note over A: message 1 is PENDING
    Note over B: message 1 added. Unread count plus one if the chat is not open.
    B-->>A: chat_ack with id 1
    Note over A: message 1 is DELIVERED
    Note over A,B: the network drops, and neither phone has noticed yet
    A-xB: chat_message with id 2 is lost on the way
    Note over A: message 2 stays PENDING
    Note over A,B: both phones notice the drop and show Reconnecting. The conversation stays.
    Note over A: the user writes message 3. Nothing is sent. It is PENDING and waits.
    Note over A,B: the Client rejoins the room within 30 s
    A->>B: chat_message with id 2, sent again
    A->>B: chat_message with id 3, sent for the first time
    B-->>A: chat_ack with id 2
    B-->>A: chat_ack with id 3
    Note over A: messages 2 and 3 are DELIVERED
    Note over A,B: another case. Message 4 arrived, but its chat_ack was lost in a drop.
    A->>B: chat_message with id 4, sent again after the rejoin
    Note over B: id 4 is already in the conversation. The copy is dropped.
    B-->>A: chat_ack with id 4, sent every time
    Note over A: message 4 is DELIVERED
```

Other rules of the chat (`ChatManager`):

| Rule | Value | Where |
|---|---|---|
| Longest message | 1000 characters, after spaces at both ends were removed | `Config.CHAT_MAX_LENGTH`. Checked on send and on receive. |
| Kept messages | The newest 200. Older ones are dropped. | `Config.CHAT_MAX_MESSAGES` |
| When writing is allowed | While the connection status is `CONNECTED` or `RECONNECTING`: a second phone is in the room. The snapshot says so in its field `available`. Otherwise `sendChatMessage()` is refused with `E_NOT_CONNECTED`. | `ChatManager.followRoom` |
| End of the conversation | When the room is left (any other connection status) the conversation is emptied on that phone. A short drop of the link does not empty it. | `ChatManager.followRoom` |
| Unread count | Plus one for each message from the other phone that arrives while the chat is not open. Opening the chat (`setChatOpen(true)`) sets it to zero. | `ChatManager.setOpen` |
| Storage | None. The conversation is in memory only. | |
| Logging | The text of a message is never written to the log, only its length. | `p2pCall.service.ts` |

There is no "read" confirmation. `DELIVERED` means the other phone has the message, not that a person saw it.

### Reactions

```mermaid
sequenceDiagram
    actor User
    participant A as Phone A, CallManager and CallReactions
    participant B as Phone B, CallManager and CallReactions
    Note over A,B: the call is ACTIVE
    User->>A: taps an emoji, sendReaction
    Note over A: checks that the call is ACTIVE, the emoji is one of the six, and 300 ms have passed since the last one
    A->>B: reaction with callId and emoji
    Note over A: onReaction event with mine true. The emoji floats up on this screen.
    Note over B: the codec checks the emoji, CallManager checks the callId
    Note over B: onReaction event with mine false. The emoji floats up on this screen.
    Note over A,B: no answer is sent. After about 2.6 s the emoji is gone on both screens.
```

| Rule | Value | Where |
|---|---|---|
| Allowed emojis | Six: thumbs up, red heart, tears of joy, open mouth, clapping hands, party popper | `Config.REACTION_EMOJIS` in Kotlin, `APP_CONFIG.reactionEmojis` in TypeScript. The two lists must stay equal. |
| When | Only while the call is `ACTIVE`. Otherwise `sendReaction()` is refused with `E_INVALID_STATE`. | `CallManager.sendReaction` |
| Rate limit | A reaction sooner than 300 ms after the last sent one is dropped without an error | `Config.REACTION_MIN_INTERVAL_MS` |
| No link | If the message cannot be sent, the command is refused with `E_NOT_CONNECTED` and the emoji is not shown on the sender either: both screens show the same. | `CallReactions.send` |
| Delivery | Best effort. No confirmation and no re-send: a reaction that is late has no meaning. | |
| Not in the snapshot | A reaction has its own event, `onReaction`, and is not part of `CallSnapshot`. A snapshot says what is true now, and a reaction is true for a moment only. | `CallReaction` |
