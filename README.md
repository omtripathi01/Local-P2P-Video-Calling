# LocalCall

LocalCall is an Android app for one-to-one video calls between two phones on the same Wi-Fi network or mobile hotspot. It is built with React Native (TypeScript) and a native Android core written in Kotlin.

- One phone is the **Host**. It runs the signaling server inside the app, creates a room code and accepts or declines incoming calls.
- The other phone is the **Client**. It finds the Host on the network, or takes its address from the user, joins the room and starts the call.
- Audio and video travel **directly** between the two phones with WebRTC.
- The two phones can also **chat** while they are in the room, and send **emoji reactions** during a call. Both use the same local link.
- There is **no cloud backend, no external signaling server, no STUN server and no TURN server**. Nothing but the two phones is needed.

**Downloads** (release [1.1.2](https://github.com/omtripathi01/Local-P2P-Video-Calling/releases/tag/v1.1.2)):

- APK: [`LocalCall-v1.1.2.apk`](https://github.com/omtripathi01/Local-P2P-Video-Calling/releases/download/v1.1.2/LocalCall-v1.1.2.apk)
- Screen recording: [`LocalCall-v1.1.1-two-phone-demo.mp4`](https://github.com/omtripathi01/Local-P2P-Video-Calling/releases/download/v1.1.2/LocalCall-v1.1.1-two-phone-demo.mp4), 3 min 45 s, no sound. It shows one complete run on two phones with both screens side by side: host, join, chat, call, reactions, chat during the call, mute, camera off and on, camera flip, a network loss and the recovery, a call answered from the notification, and the end.

## Screenshots

| Home | Host waiting | Join | Chat | Incoming call |
|---|---|---|---|---|
| ![Home screen](docs/screenshots/01-home.png) | ![Host screen with the room code](docs/screenshots/02-host-waiting.png) | ![Join screen with a found Host](docs/screenshots/03-join.png) | ![Chat in the room](docs/screenshots/04-chat.png) | ![Incoming call screen](docs/screenshots/05-incoming-call.png) |

| In a call | Reactions | Chat during a call | Reconnecting |
|---|---|---|---|
| ![Call with the other phone muted](docs/screenshots/06-in-call.png) | ![Emoji reactions over the video](docs/screenshots/07-reactions.png) | ![Chat sheet during a call](docs/screenshots/08-chat-in-call.png) | ![Reconnecting after a network loss](docs/screenshots/09-reconnecting.png) |

An incoming call while another app is on screen:

![Incoming call notification with Decline and Answer](docs/screenshots/10-call-notification.png)

## What the assignment asks for, and where it is

| Deliverable | Where |
|---|---|
| React Native source code (TypeScript) | [`src/`](src) |
| Native Android code (Kotlin) | [`android/app/src/main/java/com/localcall/`](android/app/src/main/java/com/localcall) |
| README with setup and run steps | this file |
| Architecture diagram | [Architecture](docs/ARCHITECTURE.md#2-the-four-layers), and the short one under [How it works](#how-it-works) |
| Signaling flow diagram | [Signaling](docs/SIGNALING.md#6-the-full-flow) |
| Dependency list | [Dependencies](#dependencies) |
| APK | [Releases page](https://github.com/omtripathi01/Local-P2P-Video-Calling/releases) |
| Screen recording of a call on two devices | [Releases page](https://github.com/omtripathi01/Local-P2P-Video-Calling/releases) |
| Connection handling | [Connection handling](docs/CONNECTION.md) |
| Lifecycle handling | [Lifecycle](docs/LIFECYCLE.md) |
| Known limitations | [Limitations](docs/LIMITATIONS.md) |
| The scenarios of section 8, with results | [Testing](docs/TESTING.md#2-assignment-scenarios) |

Rules of the assignment that the code keeps: no cloud backend, no Firebase, no Supabase, no external Node or Python server, no hosted signaling, no third-party calling service, no STUN and no TURN. The signaling server runs inside the Host app, and WebRTC gets an empty list of ICE servers.

## Stack and main decisions

Each line is a decision with its reason. The alternatives that were weighed are in [Decisions](docs/DECISIONS.md).

| Decision | Reason |
|---|---|
| React Native 0.88 with the New Architecture, TypeScript in strict mode | The assignment asks for React Native. The New Architecture gives a typed bridge (Turbo Native Module, Fabric component) that is generated from one TypeScript spec. |
| The call lives in a Kotlin core, not in JavaScript | A call must survive a screen change, the background and a JavaScript reload, and it needs a foreground service, audio focus and the camera. All of that is native. JavaScript only draws the state. |
| Commands go down, full state snapshots come up | The screen never has to guess: it draws the last snapshot. Each snapshot has a revision number, so a late one is dropped. |
| One "call thread" for all native state | Signaling, timers and WebRTC callbacks arrive on different threads. Moving every change to one thread removes locks and races. |
| WebSocket server inside the Host app (`Java-WebSocket`) | The assignment forbids an external server. A WebSocket gives ordered, reliable messages with little code. |
| WebRTC from the `io.github.webrtc-sdk` package, with no ICE servers | It is a maintained build of the official WebRTC source. On one network the phones reach each other with their local addresses, so STUN and TURN are not needed. |
| Two searches for the Host: Android NSD and a direct UDP search, with manual entry as the fallback | NSD is part of Android, but it depends on multicast packets, and on the test network it missed the Host in several runs. The direct search asks each address of the own network and worked in every run. Address, port and room code can still be typed. |
| Explicit state machines for connection and call | Every state and every allowed change is written down in one table. An event that does not fit the state is refused and logged. |
| Zustand for mirrored state, TanStack Query for commands | Zustand holds what Kotlin pushes. TanStack Query holds the pending and error state of a command that returns a promise. Neither holds business logic. |
| Manual dependency injection (`AppContainer`), no Hilt or Dagger | About twenty objects are built once per process. A plain class shows the whole wiring on one page. |
| One foreground service for room, ringing and call | Android stops a background app's network and camera without one. One service with three modes avoids two services that must agree. |
| Chat and reactions as more message types on the same WebSocket | No second connection to open, secure and repair. A message is confirmed by the other phone and sent again after a short drop. |
| Feature folders, imports only through the `@/` alias, hooks hold the logic | A feature can be read and changed alone. A screen component contains no logic, so it can be redrawn without touching behaviour. |
| Lint and compiler rules as hard limits | ESLint with zero warnings, strict TypeScript, Kotlin warnings as errors, a pre-commit hook. The rules are listed in [Conventions](docs/CONVENTIONS.md). |

## Contents

- [Screenshots](#screenshots)
- [What the assignment asks for, and where it is](#what-the-assignment-asks-for-and-where-it-is)
- [Stack and main decisions](#stack-and-main-decisions)
- [Features](#features)
- [Requirements](#requirements)
- [Setup](#setup)
- [Run a debug build](#run-a-debug-build)
- [Build and install the release APK](#build-and-install-the-release-apk)
- [How to use the app](#how-to-use-the-app)
- [How it works](#how-it-works)
- [Beyond one network: calls from anywhere](#beyond-one-network-calls-from-anywhere)
- [Dependencies](#dependencies)
- [Permissions](#permissions)
- [Project structure](#project-structure)
- [Scripts](#scripts)
- [Troubleshooting](#troubleshooting)
- [Documentation](#documentation)

## Features

| Area | What the app does |
|---|---|
| Connection | Host and Client modes. Local WebSocket server on the Host. Room code. Discovery of Hosts with Android NSD, or manual entry of address, port and room code. Connection status on screen. Clear messages for every failure. |
| Reconnection | A lost signaling link is rejoined with the same identity. A lost media path is repaired with an ICE restart. Both have a limit of 30 seconds. |
| Call | Call from Client to Host. Incoming call screen with Accept and Decline. Two-way video and audio. Own picture and the other phone's picture. |
| Controls | Mute and unmute, camera off and on, switch between front and rear camera, end the call. The controls hide after a few seconds without a touch, and a tap on the video shows them again. |
| Chat | Text messages between the two phones while both are in the room, also during a call. A message shows "sending" until the other phone confirms it. A message written during a short break of the link is sent again when the link returns. An unread count. The conversation is kept in memory only and ends with the room. |
| Reactions | Six emojis that either phone can send during a call. Each one rises over the video on both phones for a moment and then disappears. |
| Notifications | While a room is open: a quiet notification with **Leave room**. An incoming call while the app is not on screen: the phone rings and vibrates, and a call notification offers **Answer** and **Decline**. During a call: a notification with the call time and **Hang up**. A chat message that arrives while the app is not on screen: a message notification. |
| Lock screen | An incoming call turns the screen on and is shown over the lock screen. |
| Lifecycle | One foreground service for the whole session, so a Host that leaves the app can still be reached. The camera closes in the background and reopens on return. Permission denial and recovery. Audio focus. One cleanup path that releases camera, microphone and WebRTC objects. |
| Look and feel | One dark theme built from design tokens. Icons, round icon buttons and shared components. Animations with one set of motion values, switched off for loops when the phone asks for reduced motion. |

## Requirements

| Tool | Version | Note |
|---|---|---|
| Node.js | 24 | See `.nvmrc`. Run `nvm use` if you use nvm. |
| JDK | 17 | |
| Android SDK platform | 37 | `compileSdk` 37, `targetSdk` 36, `minSdk` 24 (Android 7.0) |
| Android build-tools | 37.0.0 | |
| Android NDK | 27.1.12297006 | Needed by React Native's New Architecture |
| Devices | Two Android phones | Both on one Wi-Fi network, or one on the hotspot of the other. USB debugging on, for installing with `adb`. |

The Android SDK, platform-tools (`adb`) and the NDK are installed with Android Studio or the SDK command-line tools. `ANDROID_HOME` must point to the SDK.

If your shell uses another JDK, select JDK 17 for the current terminal session. On macOS:

```sh
export JAVA_HOME=$(/usr/libexec/java_home -v 17)
```

**Emulators.** One emulator is enough to build the app and open its screens. A call between two emulators is not possible in a simple way, because each emulator sits in its own private network. Use two phones for calls.

## Setup

1. Install the tools listed under [Requirements](#requirements).
2. Get the code and its packages:

   ```sh
   git clone https://github.com/omtripathi01/Local-P2P-Video-Calling.git
   cd Local-P2P-Video-Calling
   npm install
   ```

3. Connect two Android phones over USB with USB debugging on, and check that both are listed:

   ```sh
   adb devices
   ```

4. Build the release APK and install it on each phone:

   ```sh
   cd android
   ./gradlew assembleRelease
   adb -s <serial> install -r app/build/outputs/apk/release/app-release.apk
   ```

5. Connect both phones to the same Wi-Fi network and open LocalCall on both.

To skip steps 1 to 4, install the ready APK from the [Releases page](https://github.com/omtripathi01/Local-P2P-Video-Calling/releases) on both phones.

## Run a debug build

A debug build loads its JavaScript from the Metro bundler on the development machine.

```sh
npm start          # terminal 1: starts Metro, keep it running
npm run android    # terminal 2: builds and installs the debug app
```

With two phones connected over USB:

1. List the devices and note the two serial numbers:

   ```sh
   adb devices
   ```

2. Forward the Metro port through the cable for each phone, so the phone reaches Metro without being on the same network as the development machine:

   ```sh
   adb -s <serial> reverse tcp:8081 tcp:8081
   ```

3. Install on each phone:

   ```sh
   npx react-native run-android --device <serial>
   ```

The mapping of step 2 is lost when a phone is unplugged. Run the command again after reconnecting it.

## Build and install the release APK

A release build has the JavaScript packed inside the APK and needs no Metro and no cable. Use it for real tests, for a hotspot, and for handing the app to someone else.

```sh
cd android
./gradlew assembleRelease
```

The APK is written to:

```
android/app/build/outputs/apk/release/app-release.apk
```

Install it on each phone:

```sh
adb devices
adb -s <serial> install -r android/app/build/outputs/apk/release/app-release.apk
```

Or copy the APK to the phone and open it there (the phone must allow installs from that source).

Notes:

- The release build is signed with the debug key of the React Native template, so it builds without a private keystore. It is meant for testing, not for a store. See [Limitations](docs/LIMITATIONS.md#16-the-release-apk-is-signed-with-the-debug-key).
- If a debug build of the app is already installed, `install -r` replaces it. Both use the same key and the same application ID, `com.localcall`.
- This command packs the native libraries for `armeabi-v7a`, `arm64-v8a`, `x86` and `x86_64`, so the APK also runs on emulators. The APK on the [Releases page](https://github.com/omtripathi01/Local-P2P-Video-Calling/releases) is for phones only and is smaller. It was built with:

  ```sh
  ./gradlew assembleRelease -PreactNativeArchitectures=armeabi-v7a,arm64-v8a
  ```

## How to use the app

Put both phones on the same Wi-Fi network, or connect one phone to the hotspot of the other. Switch off any VPN.

### Host (phone A)

1. Open the app and choose **Host a call**.
2. Press **Start hosting**. On Android 13 and later the app first asks whether it may show notifications: allow it, or the notifications of this list are not shown. The app then starts the local server and shows the **room code**, the **address** and the **port**. The status is "Waiting for the other phone".
3. When the Client joins, the status changes to "Connected". You may leave the app while you wait: a notification shows that the room is open, and the room stays reachable.
4. When the Client calls, the phone rings.
   - With the app on screen, the incoming call screen opens by itself. Press **Accept** or **Decline**.
   - With the app in the background or the phone locked, a call notification appears. **Answer** opens the app and answers the call. **Decline** declines it without opening the app.
   - On the first accept, allow camera and microphone.
5. **Stop hosting** closes the room and tells the Client. **Leave room** in the notification does the same.

### Client (phone B)

1. Open the app and choose **Join a call**.
2. Connect to the Host in one of two ways:
   - **Host list.** The app searches the network. A Host that is found appears under "Hosts on this network". Press **Join**.
   - **Manual entry.** Type the address, port and room code that the Host screen shows, and press **Connect**. Use this when the Host is not listed (see [Troubleshooting](#troubleshooting)).
   - **Room code alone.** When the Host is listed, typing only its room code and pressing **Connect** joins it too. When it is not listed, the form says that the address is needed as well.
3. When the status is "Connected", press **Start video call**. On the first call, allow camera and microphone.
4. Wait for the Host to accept. If the Host declines, is busy or does not answer in 30 seconds, the app says so.

### Chat

While both phones are in the room, the Host screen and the Join screen show an entry for the chat, with the number of unread messages. Either phone can write. During a call the chat opens from the call controls, on top of the video.

- A message is marked as sending until the other phone has confirmed it, and as delivered after that.
- A message written while the link is down for a moment waits and is sent when the link returns.
- A message that arrives while the app is not on screen is shown as a notification.
- The conversation is not stored. It is gone when the room is closed or left.

### During a call

| Control | Effect |
|---|---|
| Mute / Unmute | Closes or opens the microphone. The other phone shows that this phone is muted. |
| Camera off / Camera on | Closes or opens the camera. The other phone shows a placeholder. |
| Flip | Switches between the front and the rear camera |
| Reactions | Opens a row of six emojis. A tap sends one: it floats up over the video on both phones and fades. |
| Chat | Opens the chat on top of the video. The button shows the number of unread messages. |
| End call | Ends the call on both phones. The phones stay connected and can call again. |

The controls hide after about four seconds without a touch. A tap on the video shows them again.

If the network drops, both phones show "Reconnecting…" and the call continues when the network returns within 30 seconds. If the app goes to the background, the call continues as an audio call with a notification that shows the call time and a **Hang up** button, and video returns when the app is opened again.

## How it works

```mermaid
flowchart LR
    subgraph A["Phone A: Host"]
        direction TB
        AUI["React Native screens"]
        ACORE["Kotlin core<br/>signaling server, call state, WebRTC"]
        AUI -- "commands" --> ACORE
        ACORE -- "state snapshots" --> AUI
    end
    subgraph B["Phone B: Client"]
        direction TB
        BUI["React Native screens"]
        BCORE["Kotlin core<br/>signaling client, call state, WebRTC"]
        BUI -- "commands" --> BCORE
        BCORE -- "state snapshots" --> BUI
    end
    ACORE -. "1 NSD: the Host advertises its room" .-> BCORE
    BCORE -- "2 WebSocket: join, ring, offer, answer, ICE candidates, chat, reactions" --> ACORE
    ACORE <== "3 WebRTC: audio and video, direct" ==> BCORE
```

- **React Native draws the screens. Kotlin owns the call.** Connection, signaling, call state, camera, audio and WebRTC live in a Kotlin core that exists once per app process. A screen change, a JavaScript reload or the background does not end a call.
- **Commands go down, snapshots come up.** JavaScript sends a command through a Turbo Native Module. Kotlin answers with the full new state as an event. The screen only draws the latest state.
- **A Host is found in two ways at once.** Android NSD, and a direct search that needs no multicast: the Client asks every address of its own network over UDP, and a Host answers with its room code and port. Either result fills the list, so typing the room code alone is enough to join.
- **Signaling runs on the Host phone.** The Client connects to a WebSocket server inside the Host app and exchanges the call events, the SDP offer and answer, and the ICE candidates.
- **Chat and reactions use the same link.** They are three more message types on the WebSocket. No second connection and no data channel is opened for them.
- **One foreground service keeps the session alive.** It runs while a room is open or a call exists, shows the matching notification, and lets the phone ring for an incoming call.
- **Media is direct.** WebRTC is given no ICE servers, so the phones use only their own local addresses.

The full diagrams are in the documents below: the [architecture diagram](docs/ARCHITECTURE.md#2-the-four-layers) and the [signaling flow diagram](docs/SIGNALING.md#6-the-full-flow).

## Beyond one network: calls from anywhere

This app works on one Wi-Fi network or hotspot, because the assignment forbids every server. This section describes what a version needs in which the two phones can be anywhere: on different Wi-Fi networks, or on mobile data in different countries.

### Why it does not work today

Three things in this app depend on the shared network. Each one needs a replacement.

| What the app does today | Why it fails across the internet | What replaces it |
|---|---|---|
| The Host phone runs the signaling server. The Client connects to the Host's local address, such as `192.168.1.8`. | A local address is valid only inside one network. A phone behind a home router or a mobile carrier cannot be reached from outside. | A **signaling server** on the internet. Both phones connect outward to it, and it passes the messages between them. |
| The Client finds the Host with Android NSD, or with a typed address and room code. | Discovery packets do not leave the local network. | **Accounts and a user directory.** A person is called by an identity (phone number, user name), not by an address. |
| WebRTC gets no ICE servers and uses local addresses only. | Each phone knows only its private address. Routers (NAT) and firewalls stand between the phones. | **STUN** to learn the public address, and **TURN** to relay the media when no direct path exists. |
| The Host must have the app open, with a foreground service that keeps the room alive. | Nobody keeps an app open all day to wait for a call. | **Push notifications** that wake the app when a call arrives. |

### How it works

```mermaid
flowchart LR
    A["Phone A<br/>caller"]
    B["Phone B<br/>callee"]
    SIG["Signaling server<br/>WebSocket over TLS<br/>accounts, presence, call routing"]
    PUSH["Push service<br/>Firebase Cloud Messaging"]
    STUN["STUN server"]
    TURN["TURN server<br/>relay"]

    A -- "1 sign in, call user B" --> SIG
    SIG -- "2 B is not connected: wake it" --> PUSH
    PUSH -- "3 high-priority push" --> B
    B -- "4 connect, ring, accept" --> SIG
    A <-- "5 offer, answer, ICE candidates" --> SIG
    B <-- "5 offer, answer, ICE candidates" --> SIG
    A -. "6 what is my public address?" .-> STUN
    B -. "6 what is my public address?" .-> STUN
    A <== "7a media, direct, when the routers allow it" ==> B
    A <-- "7b media through the relay, when they do not" --> TURN
    B <-- "7b media through the relay, when they do not" --> TURN
```

1. **Sign in.** Each phone has an account and keeps a connection to the signaling server while the app is open. It also registers its push token with the server.
2. **Call.** Phone A sends "call user B" to the server. The server looks up B.
3. **Wake.** When B has no open connection, the server sends a high-priority push message. Android starts the app for a few seconds, and the app shows the incoming call screen and rings, as this app already does from its service.
4. **Ring and accept.** B connects to the server and answers. Accept, decline, busy, cancel and timeout are the same messages this app sends today, now routed by the server.
5. **Negotiate.** Offer, answer and ICE candidates travel through the server. This is the same exchange as today.
6. **Find a path.** Each phone asks a STUN server for its public address and offers it as a candidate, next to its local addresses and a relay address from the TURN server. ICE tests all pairs and takes the best one that works.
7. **Media.** When the routers allow it, audio and video go directly between the phones, as today. When they do not (strict routers, many mobile and company networks), the media goes through the TURN relay. The call works in both cases; the relay only costs bandwidth on the server.

The media stays encrypted from phone to phone in both cases. WebRTC encrypts it with keys that the two phones agree on (DTLS-SRTP), so a TURN relay forwards packets that it cannot read.

### What is required

**Servers and services**

| Part | Purpose | Usual choice |
|---|---|---|
| Signaling server | Keeps one connection per phone, routes call messages, knows who is online, ends calls that time out | A WebSocket service behind TLS. Several instances with a shared store (for example Redis) once one instance is not enough. |
| Accounts and authentication | Who a user is, and proof of it on every connection | Sign-in by phone number or e-mail, short-lived tokens |
| Database | Users, devices, push tokens, call history, stored chat messages | PostgreSQL or a similar database |
| Push service | Wakes the app for an incoming call or message | Firebase Cloud Messaging with high-priority data messages |
| STUN server | Tells a phone its public address | `coturn`. Cheap: a few small packets per call. |
| TURN server | Relays media when no direct path exists | `coturn` in several regions, with short-lived credentials from the signaling server. This is the main running cost: relayed calls use the server's bandwidth. |
| Media server (only for group calls) | Receives each person's video once and forwards it to the others | An SFU such as mediasoup, Janus or LiveKit. Not needed for one-to-one calls. |
| Monitoring | Call set-up time, share of relayed calls, failed calls, quality reports | Metrics and logs from the servers, and WebRTC statistics sent by the app |

**Changes in the app**

| Area | Change |
|---|---|
| Signaling transport | The Kotlin core already speaks to "the other side" through one interface (`PeerChannel`). The Host's server and NSD discovery are replaced by one client that connects to the signaling server over `wss://`. The call state machine and the message types stay. |
| Identity | Sign-in screens, a token store, and a contact list in place of the room code |
| ICE configuration | The empty ICE server list becomes the STUN and TURN addresses, with credentials that the app fetches before each call |
| Incoming calls | A push message handler starts the session service and the ringing. Android's Telecom integration (a self-managed `ConnectionService`) makes the call behave like a phone call: it is shown on the lock screen, on a watch and in the car, and it handles a GSM call that arrives at the same time. |
| Chat | Messages are stored on the server until the other phone confirms them, so a message reaches a phone that was offline. Today a message waits only while the room is open. |
| Network changes | A phone that moves from Wi-Fi to mobile data gets a new address. The ICE restart that this app already does after a network loss covers this case. |
| Quality | Bitrate and resolution follow the measured network (WebRTC does most of this). The app adds a "poor connection" notice and an audio-only fallback. |
| Security | Certificate checks for the signaling connection, permission and privacy screens, blocking and reporting of users, and optionally end-to-end encrypted chat with keys held only on the phones |

**What stays as it is**

The largest part of this code does not change: the call state machine, WebRTC media handling, camera and audio control, the session service with its notifications and ringing, the reconnection logic, the React Native screens, and the rule that Kotlin owns the state and JavaScript draws it. The local mode can also remain as a second transport for places without internet.

### Cases a real service must handle

| Case | Handling |
|---|---|
| The callee is offline or has no network | The server keeps the call ringing for a limit, then reports "no answer". A missed-call push is sent, and it is shown when the phone is back. |
| The callee has several devices | All devices ring. The first that accepts takes the call, and the server tells the others to stop. |
| Both people call each other at the same moment | The server decides which call wins, and both phones join that one. |
| The push message arrives late or not at all | The caller sees "ringing" only after the callee's phone confirmed the call. Battery settings of some phone makers delay pushes, so the app asks the user to exclude it from battery optimisation. |
| The app is killed during a call | The server notices the lost connection and ends the call for the other phone after a short wait for a reconnect. |
| No direct path (symmetric NAT, strict firewall) | TURN relay over UDP, then over TCP, then over TLS on port 443 for networks that allow only web traffic |
| The signaling server restarts | Phones reconnect with their token and resume their call by its ID. The media path is not affected, because it does not pass through this server. |
| Abuse | Rate limits for calls and messages, block lists, and TURN credentials that expire, so the relay cannot be used by others |

### Rough order of work

1. Signaling server with accounts and tokens. The app gets a second transport next to the local one. Calls work when both apps are open.
2. STUN and TURN, with credentials from the server. Calls work across networks.
3. Push messages and Telecom integration. Calls reach a phone whose app is closed.
4. Stored chat messages, missed calls and call history.
5. Several devices per user, monitoring, more TURN regions.
6. Group calls with an SFU, if they are wanted.

## Dependencies

Every dependency was added for a stated reason. The reasons and the alternatives are in [Decisions](docs/DECISIONS.md).

Runtime packages (`package.json`):

| Package | Version | Purpose |
|---|---|---|
| `react-native` | 0.88.2 | The app framework. New Architecture and Hermes are on. |
| `react` | 19.3.0 | UI library required by React Native |
| `@react-navigation/native` | 7.5.4 | Navigation core |
| `@react-navigation/native-stack` | 7.21.3 | Stack navigator that uses native Android screens |
| `react-native-screens` | 4.31.0 | Native screen containers required by the stack navigator |
| `react-native-safe-area-context` | 5.11.1 | Safe area insets for edge-to-edge layout |
| `zustand` | 5.1.0 | Stores that mirror the state pushed from Kotlin |
| `@tanstack/react-query` | 5.108.7 | Promise state for native commands and for the permission status |
| `lucide-react-native` | 1.94.0 | The icon set. One consistent family of line icons. It is imported in one file only (`src/shared/ui/Icon.tsx`), so the rest of the app names an icon and does not know the library. |
| `react-native-svg` | 15.16.2 | Draws the icons. Lucide icons are SVG drawings, and React Native has no SVG support of its own. It is the one new library with native code. |

Native Android libraries (`android/app/build.gradle`):

| Library | Version | Purpose |
|---|---|---|
| `io.github.webrtc-sdk:android` | 144.7559.15 | WebRTC: camera capture, audio, codecs, the peer connection and video drawing. A prebuilt package of the official WebRTC source. Used with an empty ICE server list. |
| `org.java-websocket:Java-WebSocket` | 1.6.0 | The WebSocket server inside the Host app and the WebSocket client in the Client app |
| `org.jetbrains.kotlinx:kotlinx-coroutines-android` | 1.10.2 | The single "call thread" of the native core and its timers |
| `com.facebook.react:react-android`, `hermes-android` | from React Native 0.88.2 | React Native itself and the Hermes JavaScript engine |

Android platform APIs used without an added library: NSD (`NsdManager`) for discovery, `AudioManager` for audio mode, focus and route, `ConnectivityManager` for binding to the local network, a foreground service, notifications in Android's call style (`NotificationCompat.CallStyle` from `androidx.core`, which React Native already brings in), `RingtoneManager` and `Vibrator` for ringing, and `org.json` for the signaling messages.

Animations use React Native's own `Animated` API with the native driver. No animation library was added.

`npm audit` reports one open advisory of moderate severity, in `css-what` below `react-native-svg`. The code in question is not called by this app. See [Limitations](docs/LIMITATIONS.md#27-an-open-advisory-below-the-icon-library).

Development tools:

| Package | Version | Purpose |
|---|---|---|
| `typescript` | ^6.0.3 | Type-checking, with strict settings |
| `eslint` | ^8.19.0 | Lint, with zero warnings allowed |
| `prettier` | 2.8.8 | Formatting |
| `babel-plugin-module-resolver` | 5.0.3 | Resolves the `@/` import alias |
| `husky` | 9.1.7 | Runs the pre-commit hook |
| `lint-staged` | 17.7.0 | Runs the checks on staged files only |
| `jest` | ^29.6.3 | Test runner. No test cases exist yet. |
| `@react-native-community/cli` | 20.2.0 | The `react-native` command line |

Build toolchain: Gradle 9.4.1, Kotlin 2.2.0, JDK 17. Kotlin warnings are treated as errors.

Not used, on purpose: no Firebase, no Supabase, no backend, no hosted signaling, no third-party calling SDK, no STUN or TURN server, no HTTP client.

## Permissions

All permissions are declared in `android/app/src/main/AndroidManifest.xml`. Only three are asked from the user: camera, microphone and notifications. The others are granted at install.

| Permission | Why the app needs it |
|---|---|
| `INTERNET` | Sockets on the local network: signaling and media. Nothing leaves the network. |
| `ACCESS_NETWORK_STATE` | Finds the Wi-Fi or hotspot network and binds the app to it |
| `CAMERA` | Video. Asked when a call starts or is answered. |
| `RECORD_AUDIO` | Audio. Asked together with the camera. |
| `MODIFY_AUDIO_SETTINGS` | Call audio mode and the loudspeaker route |
| `POST_NOTIFICATIONS` | The notifications of the room, of a call and of a chat message. Asked from Android 13. The call itself works without it. |
| `FOREGROUND_SERVICE` | The session service that keeps the room and the call alive while the app is not on screen |
| `FOREGROUND_SERVICE_CAMERA`, `FOREGROUND_SERVICE_MICROPHONE` | Android wants one permission per kind of work of a foreground service. These two cover a call. |
| `FOREGROUND_SERVICE_CONNECTED_DEVICE` | **New.** The kind of work while a room is open and no call runs: a connection to another device. |
| `CHANGE_WIFI_MULTICAST_STATE` | **New.** From Android 14 a service of the kind "connected device" must also hold one permission from a fixed list that shows the app talks to another device. This is the one that fits a session on the local Wi-Fi network. |
| `USE_FULL_SCREEN_INTENT` | **New.** An incoming call opens the app over the lock screen. The user or the phone maker can switch this access off: see [Limitations](docs/LIMITATIONS.md#24-the-call-notification-depends-on-settings-of-the-phone). |
| `VIBRATE` | **New.** An incoming call vibrates, and icon buttons give a short touch feedback. |

## Project structure

JavaScript and TypeScript:

```
src/
├── app/               Root component, providers, navigation, start-up wiring. No feature logic.
├── features/
│   ├── connection/    Home, Host and Join screens, discovery list, connect form
│   ├── call/          Incoming, outgoing and in-call screens, call controls, emoji reactions
│   ├── chat/          Chat screen, chat sheet for use during a call, message list, composer
│   └── permissions/   Camera and microphone permission flow
├── native/            The JavaScript half of the bridge: specs, service, events, mappers, video view
└── shared/
    ├── theme/         Design tokens: colours, spacing, radius, type, sizes, elevation, motion values
    ├── motion/        Animation hooks: appear, press, loop, pop, reduced motion, touch feedback
    ├── ui/            Shared components. `Icon.tsx` is the only file that imports the icon library.
    ├── constants/     Settings, error messages, query keys
    │   └── strings/   All user-facing text, one file per area of the app
    └── …              Errors, navigation types, the store factory, utilities
```

A feature folder holds `screens/`, `components/`, `hooks/` and `store/`, plus an `index.ts` that is its public API. Imports go one way: `app`, then `features`, then `native`, then `shared`. All project imports use the `@/` alias, which maps to `src/`.

Kotlin:

```
android/app/src/main/java/com/localcall/
├── MainApplication.kt, MainActivity.kt
├── di/           AppContainer: builds and holds the core objects
├── bridge/       Turbo Native Module and native video view. The only package that imports React Native.
├── service/      The session foreground service, its notifications, the chat message notification
└── core/
    ├── common/       Call thread, state store, config, error codes, logger
    ├── signaling/    WebSocket server and client, message codec
    ├── connection/   Host and Client sessions, connection state machine, reconnection, network binding
    ├── call/         Call state machine, timers, negotiation, media controls, emoji reactions
    ├── chat/         The conversation: messages, delivery, unread count
    ├── webrtc/       WebRTC engine, peer connection, camera and microphone, video routing
    ├── audio/        Audio mode, focus and route. Ringtone and vibration for an incoming call.
    ├── discovery/    NSD advertising and search
    └── lifecycle/    App visibility
```

Other folders:

```
docs/                          Documentation
__tests__/unit, integration    Prepared for Jest tests. No test cases yet.
e2e/                           Prepared for end-to-end tests. No test cases yet.
android/app/src/test, androidTest   Prepared for Kotlin tests. No test cases yet.
```

## Scripts

| Script | Command | Purpose |
|---|---|---|
| `npm start` | `react-native start` | Start the Metro bundler |
| `npm run android` | `react-native run-android` | Build and install the debug app |
| `npm run typecheck` | `tsc --noEmit` | Type-check the project |
| `npm run lint` | `eslint . --ext .js,.jsx,.ts,.tsx --max-warnings 0` | Lint with zero warnings allowed |
| `npm run format` | `prettier --write "**/*.{ts,tsx,js,json}"` | Format the code |
| `npm run format:check` | `prettier --check "**/*.{ts,tsx,js,json}"` | Check formatting without changing files |
| `npm run validate` | `npm run typecheck && npm run lint && npm run format:check` | Run every check |
| `npm test` | `jest --passWithNoTests` | Run tests. No test cases exist yet. |

A pre-commit hook runs ESLint and Prettier on the staged files, and the type-check when a TypeScript file is staged.

## Troubleshooting

**Using the app**

- **The Host does not appear in the list.** Some networks block discovery packets or isolate devices from each other. Use manual entry with the address, port and room code from the Host screen. If manual entry fails too, the network does not let the phones talk to each other: use another network or a hotspot.
- **"Could not reach the host".** Check that both phones are on the same network, that the Host screen still shows "Waiting for the other phone", and that no VPN is on.
- **The call rings but never connects.** The network lets the WebSocket through but not the media. This happens with client isolation or a VPN. See [Limitations](docs/LIMITATIONS.md#1-local-network-only).
- **No video from the other phone after it left the app.** The camera closes while an app is in the background or the screen is off. It reopens when the app is on screen again.
- **An incoming call does not show while the app is in the background.** Check that notifications are allowed for the app. On some phones the permission "Full screen notifications" (or a similar name) must also be on for the call to open over the lock screen. The phone rings in every case, unless it is set to silent.
- **The phone does not ring.** The app follows the phone's ringer setting: sound and vibration in normal mode, vibration only in vibrate mode, nothing in silent mode.
- **The chat cannot be written to.** Chat needs a second phone in the room. It is available while the status is "Connected" or "Reconnecting".
- **Read the log.** Every state change is one log line:

  ```sh
  adb -s <serial> logcat | grep "LocalCall/"
  ```

**Building**

- **`TurboModuleRegistry.getEnforcing(...): 'P2PCall' could not be found`** after a spec file in `src/native/specs` was added or changed. The native build decides at configure time whether the app has Codegen output, and an older configuration is cached. Delete `android/app/.cxx` and build again.
- **The build stops on a Kotlin warning.** This is intended: `allWarningsAsErrors` is on in `android/app/build.gradle`. Fix the warning.
- **Metro is not reachable from a phone.** Run `adb -s <serial> reverse tcp:8081 tcp:8081` again. The mapping is lost when the phone reconnects.
- **`adb` says "more than one device".** Add `-s <serial>` to the command.

## Documentation

| Document | Content |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) | Layers, the architecture diagram, why the call logic is in Kotlin, data flow, native methods and events, threading |
| [Signaling](docs/SIGNALING.md) | The message format, every message, the signaling flow diagram, chat and reactions, ICE without STUN or TURN |
| [Connection handling](docs/CONNECTION.md) | The connection and call state machines, failures, reconnection, timeouts, network binding, error codes |
| [Lifecycle](docs/LIFECYCLE.md) | Call termination, background and foreground, the session service and its notifications, ringing, the lock screen, permissions, audio interruptions, camera trouble, release of resources, listener hygiene |
| [Limitations](docs/LIMITATIONS.md) | Known limitations and open points |
| [Testing](docs/TESTING.md) | The test checklist: what was tested, with which result, and what was not |
| [Conventions](docs/CONVENTIONS.md) | The rules this codebase follows |
| [Decisions](docs/DECISIONS.md) | What was decided, the alternatives and the reasons |

## Platform

Android only, Android 7.0 (API 24) or later. Portrait orientation only.
