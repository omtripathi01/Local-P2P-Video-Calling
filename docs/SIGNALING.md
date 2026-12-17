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

## 1. What signaling is

WebRTC sends audio and video directly between two devices. Before it can do that, each device must learn two things about the other:

- a **session description** (SDP): which audio and video it sends and with which codecs. One side makes an _offer_, the other an _answer_.
- **network addresses** (ICE candidates): where it can receive media.

WebRTC does not define how these travel. The channel that carries them is called signaling. In LocalCall the same channel also carries the call events: ring, accept, decline, end.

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
| `callId` | The call the message belongs to. `null` on session messages, required on call messages. |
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

The sub-types in Kotlin mirror this table: `CallMessage` is every message with a `callId`, and `NegotiationMessage` (`offer`, `answer`, `ice_candidate`) is the part that the call layer passes to the media session without reading it.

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
- **Only room members talk.** The Host passes on call messages only from the socket that is in the room. The Client passes on call messages only after its `join` was confirmed.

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

Media is encrypted even without any server: WebRTC always uses DTLS-SRTP. The signaling channel is not encrypted (see [Limitations](LIMITATIONS.md#5-signaling-is-not-encrypted-and-not-authenticated)).

## 10. Bad input

Text from the network is not trusted. `SignalingCodec.decode` never throws:

| Input | Host | Client |
|---|---|---|
| Another protocol version | Answers `join_reject` with `VERSION_MISMATCH` and closes the socket | The connection fails with `E_VERSION_MISMATCH` |
| Not JSON, unknown type, missing field, call message without `callId` | Logged and ignored. The connection stays open. | The same |
| A message only the other role may send (`join` to a Client, `join_ack` to a Host) | Logged and ignored | The same |
| A call message from a socket that is not in the room | Logged and ignored | Not applicable |
