# Known limitations and open points

Each limitation states what it is, why it exists, and how a production app would solve it where a solution exists. The last section lists points that are still open because they have not been verified on two phones.

Contents:

- [Network](#network): 1 to 4
- [Security](#security): 5 and 6
- [Calls and media](#calls-and-media): 7 to 14
- [Build and platform](#build-and-platform): 15 to 20
- [Chat, reactions and notifications](#chat-reactions-and-notifications): 21 to 26
- [Dependencies](#dependencies): 27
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

**Second search.** From version 1.1.2 the app also searches directly: the Client sends a small UDP question to every address that shares the first three numbers with its own address, and to the broadcast address, and a Host answers on port 8766 with its room code and port. This needs no multicast. It does not reach a Host in another block of addresses (a network larger than 256 addresses), and it does not work on a network that forbids traffic between its clients; on such a network a call is not possible either.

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

**Chat is part of this.** Chat messages and reactions are signaling messages. The text of a chat message crosses the network as plain text, and a device in the room could send messages that look like they come from the other phone. A chat message is more private than a call event, so this limitation weighs more now than it did before the chat existed. Do not write anything in the chat that the other users of the network must not read.

**Why.** An encrypted socket needs a certificate, and a server inside a phone on a local network has no trusted one. This was out of scope for a local-network demonstration.

**In production.** Use `wss://` with a certificate created on the device, and show a short pairing code on both screens so the users can confirm that they are connected to each other. Encrypt chat messages end to end with a key agreed between the two phones, so that even a readable signaling channel shows no text.

### 6. The room code is an identifier, not a secret

The room code identifies one hosting session and prevents joining the wrong Host. It is advertised over NSD and travels in plain text, so it does not control access. Any device on the network that speaks the protocol can join a free room. The consent step is the Host pressing Accept on each incoming call.

**In production.** Combine it with the pairing code from limitation 5.

## Calls and media

### 7. A waiting Host depends on the session service

A foreground service now runs for as long as a room is open, so a Host can leave the app and is still reached: an incoming call rings, shows a notification with "Answer" and "Decline", and opens over the lock screen. The earlier limitation "the Host must have the app on screen" is solved. What is left:

- **The process must live.** If Android kills the process, the phone restarts or the app crashes, the room is gone and is not opened again. The service is not restarted on purpose (see [Lifecycle](LIFECYCLE.md#3-call-termination-from-either-device)).
- **Long waits with the screen off were not tested.** The app holds no wake lock and no Wi-Fi lock. Whether a room stays reachable through a long sleep of the phone depends on the phone and on its battery settings. Some phone makers stop background apps more strictly than Android itself does.
- **Swiping the app away closes the room.** This is intended: a room that stays open with no screen to close it from would be worse. The Client is told at once.

**In production.** Ask the user to exclude the app from battery optimisation, hold a Wi-Fi lock while a room is open, and test on the phones of the main makers.

### 8. Simple ringing

An incoming call rings with the phone's default ringtone and a fixed vibration pattern, and follows the phone's ringer mode (normal, vibrate, silent). Limits:

- **The caller hears nothing.** There is no ring-back tone on the Client while it waits for an answer.
- **No own ringtone.** The app has no ringtone of its own and no setting to choose one.
- **Before Android 9 the ringtone plays once.** Older versions cannot repeat a ringtone. The vibration repeats on every version.
- **Do Not Disturb.** The app reads the ringer mode only. How a phone combines Do Not Disturb with the ringer mode differs between phones and was not tested.

### 9. The camera closes in the background

When the app leaves the screen during a call, the camera is closed and the other phone shows a placeholder. Audio continues. This is a decision, not a defect: the user cannot see what the camera would send. It also applies when the screen is locked. See [Lifecycle](LIFECYCLE.md#4-background-and-foreground).

### 10. The screen is kept on only during a call

While a call exists (ringing included) the app keeps the display on, so the screen does not time out in the middle of a call. In the lobby, while the Host waits for a call, the display follows the system's timeout. This is no longer a problem for receiving a call: the session service keeps the room open while the screen is off (limitation 7), and an incoming call turns the screen on again.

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

## Chat, reactions and notifications

### 21. The chat is not stored

The conversation lives in memory, on the two phones, for as long as the room exists. It is emptied when the room is closed or left, when the reconnect window ends without a return, and when the app's process ends. There is no history, no export and no search.

- At most 200 messages are kept. Older ones are dropped from the top.
- A message is text of up to 1000 characters. Pictures, files and voice messages are not supported.
- A message that was still marked as sending when the room ended is lost.

**Why.** Chat here is a companion to one call session, not a messenger. Storing messages would need a database, a retention rule and protection of the stored text.

**In production.** A local database with an encrypted store, and messages tied to a stable identity of the other phone and not to a room that lives for one session.

### 22. "Delivered" does not mean "read"

A message is marked as delivered when the other phone's app has received it. There is no read confirmation and no "is typing" sign. A message that arrived while the other phone's app was in the background counts as delivered.

**Both phones need the same version.** An app of version 1.0 ignores chat messages and reactions. A message sent to it stays marked as sending, and a reaction is not shown there. Calls between the two versions work.

### 23. Reactions are limited

- **Six emojis.** Thumbs up, red heart, tears of joy, open mouth, clapping hands, party popper. The list is fixed in the code on both sides, and a phone refuses any other emoji it receives.
- **Only in an active call.** A reaction cannot be sent while the call rings, connects or reconnects.
- **Not guaranteed.** A reaction is sent once and not confirmed. If the link is down at that moment, the command is refused and the emoji is not shown on either phone.
- **Rate limit.** A second reaction within 300 ms of the last one is dropped silently.

**Why a fixed set.** The receiver draws what it is sent, large, over the video. With a fixed list the other phone cannot make this one draw arbitrary text.

### 24. The call notification depends on settings of the phone

What the user sees of an incoming call while the app is not on screen depends on two things the app does not control:

- **Notifications must be allowed.** On Android 13 and later the app asks for this when a room is opened or joined. When the user refuses, no notification is shown: not for the room, not for an incoming call, not for a chat message. The phone still rings and vibrates, and the room and the call still work, but the user has to open the app to answer. Android shows the question at most twice. After that the user can allow notifications only in the system settings, and the app does not point there.
- **Full-screen notifications must be allowed.** This is what opens the call over the lock screen. The user can switch this access off in the system settings, and a phone maker can deliver a phone with it switched off. On Android 14 and later it can also be taken away from apps that are not calling apps when they are installed from a store. Without it the call shows as a notification on top of the screen (a "heads-up"), or on the lock screen as a normal notification, and does not open by itself.

On a phone that is unlocked and in use, Android shows the heads-up notification and not the full call screen. This is the system's behaviour for every calling app.

**In production.** Explain in the app why notifications are needed before the system dialog appears, show a notice with a link to the settings when they are switched off, and check `canUseFullScreenIntent()` with a link to the right settings page.

### 25. Camera and microphone need the app on screen

Android gives camera and microphone to a foreground service only while the app is on screen. For this reason "Answer" in the notification always opens the app. A call cannot be answered as an audio call from the notification while the phone shows another app, and it cannot be answered from a watch or a headset button.

If Android refuses the camera and microphone types for the service all the same, the service goes on without them and asks again when the app returns to the screen. Until then, picture and sound from this phone may not be sent while the app is in the background. See [Lifecycle](LIFECYCLE.md#4-background-and-foreground).

**In production.** Register the app as a calling app with Android's Telecom framework (`ConnectionService`). The system then treats a call of the app like a phone call, including answering from other devices.

### 26. One simple chat notification

- There is one message notification at most. It shows the newest message and the number of unread ones, not a list.
- There is no reply field in the notification. A tap opens the app.
- The notification shows the text of the message. On the lock screen, Android's own setting decides whether the text is visible.
- It is removed when the app comes back on screen, whether or not the chat was opened.

## Dependencies

### 27. An open advisory below the icon library

`npm audit` reports four packages with a finding of moderate severity. All four come from one package, `css-what`, which has three open advisories. The other three are listed only because they depend on it, one above the other: `css-select`, `react-native-svg` and `lucide-react-native`. No fixed version is published.

**Why it does not affect the app.** `css-what` parses CSS selectors. `react-native-svg` uses it in one optional part: the components that read SVG text with a style sheet inside (`SvgCss` and its relatives). The advisories are about a parser that can be made to run out of stack, or to pass special characters through, when it is given a crafted selector. LocalCall draws its icons from components (`<Icon name="mic" />`) and never gives SVG text or CSS to the library, from the network or from anywhere else. The code in question is not called.

**What to do.** Update `react-native-svg` when a version with a fixed `css-what` is published, and run `npm audit` again. If the app ever draws SVG that comes from outside, this must be looked at again first.

## Open points

The app was run on two physical phones (a Samsung Galaxy S25 Ultra with Android 17 and a Samsung Galaxy M34 with Android 16, on one home Wi-Fi network). The full list of what was and was not tested is in [Testing](TESTING.md#4-not-verified). The points below are the ones where the result is uncertain.

The rows of chat, reactions, the session service, notifications, ringing and the lock screen in [Testing](TESTING.md#3-further-scenarios) are marked `pending` until they have been run on the two phones.

| Point | What is uncertain | Fallback |
|---|---|---|
| Discovery on the test Wi-Fi | In eight runs on two phones the host list found the Host within 3 to 5 s five times and stayed empty three times. It worked and failed in both directions, so it does not depend on which phone hosts. A laptop on the same Wi-Fi listened during two empty runs: in one it received no discovery packets from the searching phone, in the other it listed the Host's service while the phone still found nothing. The access point or the phone's NSD service is the likely cause, but this was not proven. Version 1.1.1 holds a multicast lock while it searches or advertises; in the two runs after that change the Host was listed within a second, after two empty runs just before it. | Manual entry of address, port and room code. It connected in every run. |
| One phone provides the hotspot | The phone that provides a hotspot has no Android network object for the hotspot side. The app reads the interface list directly and switches WebRTC's network monitor off for this case, but a call between a hotspot phone and its client was not tested. | A third device or a router provides the network and both phones join it. |
| Discovery over a hotspot | Android NSD may not advertise or find services on a hotspot interface on every phone. | Manual entry of address, port and room code. |
| Sound by ear | On two phones both sides were in call audio mode with the microphone open, and in the browser test the app's audio reached the peer. The runs were driven through `adb` and nobody listened, so two-way sound and the effect of Mute are not confirmed by ear. | None. To be checked by a person in the first call. |
| Echo with both phones in one room | The loudspeaker of one phone can reach the microphone of the other. The hardware echo canceller is on, but the result was not heard. | Headsets, or more distance between the phones. |
| Audio interruptions and headsets | The code path exists (limitation 12) but was not run with a real phone call, alarm or headset. | Documented as a limitation if a case fails. |
| Foreground service types on new Android versions | The session service declares `connectedDevice` for a room and adds `camera` and `microphone` for a call. The rules for these types became stricter with Android 14 and may differ again on Android 16 and 17. The code falls back to `connectedDevice` when the call types are refused and logs a warning. | The call goes on for as long as the app is on screen. |
| A long wait in the background | The app holds no wake lock and no Wi-Fi lock (limitation 7). | Keep the Host screen open, or wake the phone before calling. |
| "End call" in one emulator run | In one run with a development build, a tap on "End call" during a call with real media did not register while the developer banner "Fast Refresh disconnected" was shown. The cause was not determined. On two phones with the release build, which has no developer banner, "End call" worked in every run. | None needed for the release build. |
