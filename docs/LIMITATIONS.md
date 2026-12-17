# Known limitations and open points

Each limitation states what it is, why it exists, and how a production app would solve it where a solution exists. The last section lists points that are still open because they have not been verified on two phones.

Contents:

- [Network](#network): 1 to 4
- [Security](#security): 5 and 6
- [Calls and media](#calls-and-media): 7 to 14
- [Build and platform](#build-and-platform): 15 to 20
- [Open points](#open-points)

## Network

### 1. Local network only

Both phones must be on the same Wi-Fi network or the same hotspot, and the network must let its devices talk to each other. A call cannot be established when:

- the access point isolates clients from each other (client isolation or AP isolation), which is common on guest, hotel and office Wi-Fi;
- the phones are on different subnets with no route between them;
- a VPN on either phone sends traffic away from the local network;
- either phone is only on mobile data.

**Why.** The project brief excludes STUN and TURN servers. With an empty ICE server list, WebRTC offers only each phone's own local addresses. If the two phones cannot reach those addresses directly, no path exists. See [Signaling](SIGNALING.md#9-ice-without-stun-or-turn).

**In production.** A STUN server lets phones behind different routers find each other, and a TURN relay carries the media when no direct path exists.

### 2. Discovery does not work on every network

The Client finds Hosts with Android NSD (mDNS). This has limits:

- Only IPv4 addresses are used. A Host that resolves only to an IPv6 address is not listed.
- Networks that block multicast or isolate clients do not pass the discovery packets. The Host is then not listed, although a direct connection may still work.
- On one home Wi-Fi network the list worked in five of eight runs on two phones (see [Open points](#open-points)). The search can also need a few seconds right after a phone joins the network.
- A Host that disappears without stopping (battery empty, out of range) stays in the list until Android reports the service as lost.
- If the search cannot start, the Join screen says so and the list stays empty.

**Fallback.** Manual entry of the address, port and room code that the Host screen shows. It does not depend on discovery.

### 3. One Client per room

A room holds the Host and one Client. A second Client receives `ROOM_FULL`.

**Why.** The app is a one-to-one call. A group call needs one peer connection per pair, or a media server, and a different screen design.

### 4. Reconnection has fixed limits

- **30 seconds.** A link that is lost has 30 seconds to come back, on the signaling link and on the media path. After that the connection fails or the call ends. See [Connection handling](CONNECTION.md#9-timeouts).
- **Timed retries only.** The Client retries after 1, 2, 3, 3, … seconds. It does not listen for a signal from Android that the network is back, so a retry can come up to 3 seconds after the network returned.
- **The Host's address must stay the same.** The Client reconnects to the address it first connected to. If the Host returns to the Wi-Fi network with a new IP address, the retries fail, the connection ends with `E_CONNECTION_LOST`, and the user joins again.
- **The first attempt is not retried.** Automatic retries start only after the Client was in the room. A first connection that fails shows its error at once.

**In production.** Search for the Host again during the reconnect window and match it by its room code. Start a retry from Android's network callback as well as from the timer.

## Security

### 5. Signaling is not encrypted and not authenticated

Signaling uses plain `ws://` on the local network. Anyone on the same network could read or change the signaling messages, and in theory place themselves between the two phones. Audio and video are always encrypted by WebRTC (DTLS-SRTP), but the fingerprints that protect them travel over this unprotected channel.

**Why.** An encrypted socket needs a certificate, and a server inside a phone on a local network has no trusted one. This was out of scope for a local-network demonstration.

**In production.** Use `wss://` with a certificate created on the device, and show a short pairing code on both screens so the users can confirm that they are connected to each other.

### 6. The room code is an identifier, not a secret

The room code identifies one hosting session and prevents joining the wrong Host. It is advertised over NSD and travels in plain text, so it does not control access. Any device on the network that speaks the protocol can join a free room. The consent step is the Host pressing Accept on each incoming call.

**In production.** Combine it with the pairing code from limitation 5.

## Calls and media

### 7. The Host must have the app on screen to receive a call

The foreground service runs only while a call has the camera or microphone open. It does not run while the Host waits for a call or while a call only rings. If the Host app is in the background, Android may pause the process, and an incoming call is not shown: there is no notification for it.

For the same reason, a Host that is swiped away while it only waits cannot send `leave`. The Client sees a lost link and gives up after 30 seconds.

**Why.** Showing an incoming call from the background needs a long-running service for the server and a full-screen call notification. That is a separate piece of work.

**In production.** Keep the server in a foreground service while hosting, and present incoming calls with a full-screen notification.

### 8. No ringtone

An incoming call is shown on the screen only. No sound is played and the phone does not vibrate. The caller hears no ring-back tone.

### 9. The camera closes in the background

When the app leaves the screen during a call, the camera is closed and the other phone shows a placeholder. Audio continues. This is a decision, not a defect: the user cannot see what the camera would send. It also applies when the screen is locked. See [Lifecycle](LIFECYCLE.md#4-background-and-foreground).

### 10. The screen is kept on only during a call

The video view asks Android to keep the display on, so the screen does not time out while a call is shown. A video view exists only on the call screen. In the lobby, while the Host waits for a call, the display follows the system's timeout, and limitation 7 applies once the app is no longer on screen.

**Workaround for a long wait.** Set a long screen timeout in the phone's display settings, or touch the screen from time to time.

### 11. A camera that stops delivering frames is not restarted automatically

If the camera reports that it delivers no frames, the app only writes a log line. Frames normally return by themselves. If they do not, the user presses "Camera off" and "Camera on", which opens the camera again. A camera error or a camera taken by another app switches the camera off in the call, and the user switches it on again in the same way. See [Lifecycle](LIFECYCLE.md#7-camera-trouble).

### 12. Simple audio handling

- **Route.** A connected headset (wired, USB or Bluetooth) is used, otherwise the loudspeaker. There is no button to choose the route and no earpiece mode.
- **When the route is chosen.** When call audio starts and when audio focus returns after an interruption. A headset that is connected or removed in the middle of a call is not handled by the app; what happens then is decided by Android.
- **Interruptions.** When another app takes audio focus, the microphone is closed and the other phone is told. The Mute button on this phone keeps showing the user's own choice, so it does not show that the microphone is closed for the moment. Received audio is not silenced by the app.
- **Bluetooth.** No Bluetooth permission is requested and no Bluetooth audio link is managed by the app. Bluetooth headsets were not tested.

### 13. A call does not survive the end of the process

If Android kills the process or the app crashes, the call is gone and is not restored. The other phone ends its call after the reconnect window. Removing the camera or microphone permission in the system Settings during a call also ends the process: this is Android's behaviour.

### 14. Portrait only, one dark theme

The app is locked to portrait orientation and has one dark theme.

**Why.** Rotation makes Android recreate the screen, which complicates the video surfaces, and landscape needs a second layout. A call screen is video on a dark surface, so the rest of the app matches it. Colours are semantic tokens, so a light theme can be added by changing the token mapping only.

## Build and platform

### 15. Android only

There is no iOS project. The native core is Kotlin and uses Android APIs (NSD, `AudioManager`, foreground service). The minimum Android version is 7.0 (API 24).

### 16. The release APK is signed with the debug key

The `release` build type uses the debug signing configuration of the React Native template, so the APK can be built and installed without a private keystore. Code shrinking is off (`enableProguardInReleaseBuilds = false`).

**Consequence.** The APK is for testing. It cannot be published to a store, and it cannot be installed over a build signed with another key.

**In production.** A release keystore kept outside the repository, and R8 with keep rules for WebRTC.

### 17. No automated tests yet

The test folders exist and describe what belongs in them, but they contain no test cases. The transition tables, the signaling codec, the parsers and the mappers have no Android or network dependency, so tests can be added without changing the design. What was tested by hand is in [Testing](TESTING.md).

### 18. Lighter automated style checking on the Kotlin side

The TypeScript side is checked by ESLint, Prettier and the type-checker on every commit. The Kotlin side relies on the compiler (with warnings treated as errors), the official Kotlin code style and review. No Kotlin linter runs yet.

**Next step.** Add a Kotlin linter such as ktlint or detekt once it is confirmed to work with this Gradle version.

### 19. The core is a package, not yet a separate Gradle module

The rule "the core has no React Native imports" is kept by convention and can be checked with one search for `com.facebook` under `core/` and `service/`. The compiler does not enforce it.

**Next step.** Move `core/` into its own Gradle module that does not depend on React Native. The compiler would then refuse such an import.

### 20. Local network permission of newer Android versions

The app targets API level 36. For apps that target API level 37 or higher, Android requires a new permission for access to the local network (`ACCESS_LOCAL_NETWORK`), which covers both the sockets and NSD. The app does not declare or request it.

**Consequence.** Nothing today. When the target API level is raised to 37, the permission must be declared and requested before hosting, joining or searching, or these will fail.

## Open points

The app was run on two physical phones (a Samsung Galaxy S25 Ultra with Android 17 and a Samsung Galaxy M34 with Android 16, on one home Wi-Fi network). The full list of what was and was not tested is in [Testing](TESTING.md#4-not-verified). The points below are the ones where the result is uncertain.

| Point | What is uncertain | Fallback |
|---|---|---|
| Discovery on the test Wi-Fi | In eight runs on two phones the host list found the Host within 3 to 5 s five times and stayed empty three times. It worked and failed in both directions, so it does not depend on which phone hosts. A laptop on the same Wi-Fi listened during two empty runs: in one it received no discovery packets from the searching phone, in the other it listed the Host's service while the phone still found nothing. The access point or the phone's NSD service is the likely cause, but this was not proven. | Manual entry of address, port and room code. It connected in every run. |
| One phone provides the hotspot | The phone that provides a hotspot has no Android network object for the hotspot side. The app reads the interface list directly and switches WebRTC's network monitor off for this case, but a call between a hotspot phone and its client was not tested. | A third device or a router provides the network and both phones join it. |
| Discovery over a hotspot | Android NSD may not advertise or find services on a hotspot interface on every phone. | Manual entry of address, port and room code. |
| Sound by ear | On two phones both sides were in call audio mode with the microphone open, and in the browser test the app's audio reached the peer. The runs were driven through `adb` and nobody listened, so two-way sound and the effect of Mute are not confirmed by ear. | None. To be checked by a person in the first call. |
| Echo with both phones in one room | The loudspeaker of one phone can reach the microphone of the other. The hardware echo canceller is on, but the result was not heard. | Headsets, or more distance between the phones. |
| Audio interruptions and headsets | The code path exists (limitation 12) but was not run with a real phone call, alarm or headset. | Documented as a limitation if a case fails. |
| "End call" in one emulator run | In one run with a development build, a tap on "End call" during a call with real media did not register while the developer banner "Fast Refresh disconnected" was shown. The cause was not determined. On two phones with the release build, which has no developer banner, "End call" worked in every run. | None needed for the release build. |
