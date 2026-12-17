# Known limitations

> **Status.** These are the limitations known from the design. The list is updated as milestones land and as the app is tested on two physical phones. Issues found during testing are added here with the same structure.

Each limitation states what it is, why it exists, and how a production app would solve it where a solution exists.

## Network

### 1. Local network only

Both phones must be on the same Wi-Fi network or the same hotspot, and the network must let devices talk to each other. A call cannot be established when:

- the router has client isolation (also called AP isolation) switched on, which is common on guest, hotel and office Wi-Fi;
- the phones are on different subnets with no route between them;
- a VPN on either phone sends traffic away from the local network;
- either phone is on mobile data.

**Why.** The project brief excludes STUN and TURN servers. With an empty ICE server list, WebRTC offers only each phone's own local address. If the two phones cannot reach those addresses directly, no path exists.

**In production.** A STUN server lets phones behind different routers find each other, and a TURN relay carries the media when no direct path exists.

### 2. The Host's address can change after a reconnect

If the Host leaves the Wi-Fi network and returns with a new IP address, the Client's retries go to the old address and fail. The Client ends in a failed state and the user has to find the Host again.

**Why.** The Client reconnects to the address it first connected to. It does not search for the Host again during a reconnect.

**In production.** Re-run discovery during the reconnect window and match the Host by its room ID.

### 3. One Client per room

A room holds the Host and one Client. A second Client receives `ROOM_FULL`.

**Why.** The app is a one-to-one call. A group call needs one peer connection per pair, or a media server, and a different screen design.

## Security

### 4. Signaling is unencrypted and unauthenticated

Signaling uses plain `ws://` on the local network. Anyone on the same network could read or alter the signaling messages, and in theory place themselves between the two phones. Audio and video are always encrypted by WebRTC (DTLS-SRTP), but the fingerprints that protect them travel over this unprotected channel.

**Why.** An encrypted socket needs a certificate, and a server inside a phone on a local network has no trusted one. This was out of scope for a local-network demonstration.

**In production.** Use `wss://` with a certificate created on the device, and show a short pairing code on both screens so the users can confirm that they are connected to each other.

### 5. The room ID is an identifier, not a secret

The room ID identifies a hosting session and prevents joining the wrong Host. It is advertised over NSD and travels in plain text, so it does not control access. The consent step is the Host pressing Accept on each incoming call.

**In production.** Combine it with the pairing code from limitation 4.

## App behaviour

### 6. The Host must be in the foreground to receive a call

The foreground service runs during a call. It does not run while the Host is only waiting. If the Host app is in the background while idle, Android may pause the process, and an incoming call is not shown.

**Why.** Showing an incoming call from the background needs a long-running service for the server and a full-screen call notification. That is a separate piece of work.

**In production.** Keep the server in a foreground service while hosting, and present incoming calls with a full-screen notification.

### 7. Portrait only

The app is locked to portrait orientation.

**Why.** Rotation makes Android recreate the screen, which complicates the video surfaces, and landscape needs a second layout. Neither is needed for the call itself.

### 8. One dark theme

There is one theme, and it is dark.

**Why.** A call screen is video on a dark surface, so the rest of the app matches it. Colours are semantic tokens, so a light theme can be added by changing the token mapping only.

## Engineering

### 9. Lighter automated style checking on the Kotlin side

The TypeScript side is checked by ESLint, Prettier and the type-checker on every commit. The Kotlin side relies on the compiler (with warnings treated as errors for our own code), the official Kotlin code style and review. No Kotlin linter runs yet.

**Next step.** Add a Kotlin linter such as ktlint or detekt once it is confirmed to work with this Gradle version.

### 10. The core is a package, not yet a separate Gradle module

The rule "the core has no React Native imports" is kept by convention and can be checked with one search for `com.facebook.react` under `core/`. The compiler does not enforce it.

**Next step.** Move `core/` into its own Gradle module that does not depend on React Native. The compiler would then refuse such an import.

### 11. No automated tests yet

The test folders exist and describe what belongs in them, but they contain no test cases. The state machines, the signaling codec, the parsers and the mappers are written as pure functions so that tests can be added without changing the design.

## To be verified on devices

These points are open questions, not confirmed limitations. They are tested on two physical phones and then either removed or moved into the list above.

| Point | What is uncertain | Fallback |
|---|---|---|
| One phone provides the hotspot | The phone that provides a hotspot may not offer a usable local address for the hotspot interface to WebRTC, so a call between the hotspot phone and its client may not connect. | A third device provides the hotspot and both phones join it. |
| NSD discovery over a hotspot | Android NSD may not advertise or find services on a hotspot interface on every phone. | Manual entry of IP address, port and room ID, which does not depend on discovery. |
| Camera in the background | Whether video capture can continue while the app is not visible, on every Android version we support. | Pause capture in the background and show a placeholder on the other phone. |
| Audio interruptions and routes | How the call behaves when another app or a phone call takes audio focus, and which audio routes are supported. | Documented as a limitation if a route is not supported. |
