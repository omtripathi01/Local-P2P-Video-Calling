# LocalCall

LocalCall is an Android app for one-to-one video calls between two phones on the same Wi-Fi network or mobile hotspot. It is built with React Native (TypeScript) and a native Android core written in Kotlin.

- One phone is the **Host**. It runs the signaling server inside the app, creates a room code and accepts or declines incoming calls.
- The other phone is the **Client**. It finds the Host on the network, or takes its address from the user, joins the room and starts the call.
- Audio and video travel **directly** between the two phones with WebRTC.
- There is **no cloud backend, no external signaling server, no STUN server and no TURN server**. Nothing but the two phones is needed.

**APK and screen recording:** see the [Releases page](https://github.com/omtripathi01/local-p2p-video-call/releases) of this repository.

## Contents

- [Features](#features)
- [Requirements](#requirements)
- [Setup](#setup)
- [Run a debug build](#run-a-debug-build)
- [Build and install the release APK](#build-and-install-the-release-apk)
- [How to use the app](#how-to-use-the-app)
- [How it works](#how-it-works)
- [Dependencies](#dependencies)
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
| Controls | Mute and unmute, camera off and on, switch between front and rear camera, end the call. |
| Lifecycle | Foreground service during a call. The camera closes in the background and reopens on return. Permission denial and recovery. Audio focus. One cleanup path that releases camera, microphone and WebRTC objects. |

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

```sh
git clone https://github.com/omtripathi01/local-p2p-video-call.git
cd local-p2p-video-call
npm install
```

There is no iOS project and no extra native setup step. Gradle downloads the Android libraries on the first build.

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
- This command packs the native libraries for `armeabi-v7a`, `arm64-v8a`, `x86` and `x86_64`, so the APK also runs on emulators. The APK on the [Releases page](https://github.com/omtripathi01/local-p2p-video-call/releases) is for phones only and is smaller. It was built with:

  ```sh
  ./gradlew assembleRelease -PreactNativeArchitectures=armeabi-v7a,arm64-v8a
  ```

## How to use the app

Put both phones on the same Wi-Fi network, or connect one phone to the hotspot of the other. Switch off any VPN.

### Host (phone A)

1. Open the app and choose **Host a call**.
2. Press **Start hosting**. The app starts the local server and shows the **room code**, the **address** and the **port**. The status is "Waiting for the other phone".
3. Keep the app open. When the Client joins, the status changes to "Connected".
4. When the Client calls, the incoming call screen opens by itself. Press **Accept** or **Decline**. On the first accept, allow camera and microphone.
5. **Stop hosting** closes the room and tells the Client.

### Client (phone B)

1. Open the app and choose **Join a call**.
2. Connect to the Host in one of two ways:
   - **Host list.** The app searches the network. A Host that is found appears under "Hosts on this network". Press **Join**.
   - **Manual entry.** Type the address, port and room code that the Host screen shows, and press **Connect**. Use this when the Host is not listed (see [Troubleshooting](#troubleshooting)).
3. When the status is "Connected", press **Start video call**. On the first call, allow camera and microphone.
4. Wait for the Host to accept. If the Host declines, is busy or does not answer in 30 seconds, the app says so.

### During a call

| Control | Effect |
|---|---|
| Mute / Unmute | Closes or opens the microphone. The other phone shows that this phone is muted. |
| Camera off / Camera on | Closes or opens the camera. The other phone shows a placeholder. |
| Flip | Switches between the front and the rear camera |
| End call | Ends the call on both phones. The phones stay connected and can call again. |

If the network drops, both phones show "Reconnecting…" and the call continues when the network returns within 30 seconds. If the app goes to the background, the call continues as an audio call with a notification, and video returns when the app is opened again.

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
    BCORE -- "2 WebSocket: join, ring, offer, answer, ICE candidates" --> ACORE
    ACORE <== "3 WebRTC: audio and video, direct" ==> BCORE
```

- **React Native draws the screens. Kotlin owns the call.** Connection, signaling, call state, camera, audio and WebRTC live in a Kotlin core that exists once per app process. A screen change, a JavaScript reload or the background does not end a call.
- **Commands go down, snapshots come up.** JavaScript sends a command through a Turbo Native Module. Kotlin answers with the full new state as an event. The screen only draws the latest state.
- **Signaling runs on the Host phone.** The Client connects to a WebSocket server inside the Host app and exchanges the call events, the SDP offer and answer, and the ICE candidates.
- **Media is direct.** WebRTC is given no ICE servers, so the phones use only their own local addresses.

The full diagrams are in the documents below: the [architecture diagram](docs/ARCHITECTURE.md#2-the-four-layers) and the [signaling flow diagram](docs/SIGNALING.md#6-the-full-flow).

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

Native Android libraries (`android/app/build.gradle`):

| Library | Version | Purpose |
|---|---|---|
| `io.github.webrtc-sdk:android` | 144.7559.15 | WebRTC: camera capture, audio, codecs, the peer connection and video drawing. A prebuilt package of the official WebRTC source. Used with an empty ICE server list. |
| `org.java-websocket:Java-WebSocket` | 1.6.0 | The WebSocket server inside the Host app and the WebSocket client in the Client app |
| `org.jetbrains.kotlinx:kotlinx-coroutines-android` | 1.10.2 | The single "call thread" of the native core and its timers |
| `com.facebook.react:react-android`, `hermes-android` | from React Native 0.88.2 | React Native itself and the Hermes JavaScript engine |

Android platform APIs used without a library: NSD (`NsdManager`) for discovery, `AudioManager` for audio mode, focus and route, `ConnectivityManager` for binding to the local network, a foreground service, and `org.json` for the signaling messages.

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

## Project structure

JavaScript and TypeScript:

```
src/
├── app/               Root component, providers, navigation, start-up wiring. No feature logic.
├── features/
│   ├── connection/    Home, Host and Join screens, discovery list, connect form
│   ├── call/          Incoming, outgoing and in-call screens, call controls
│   └── permissions/   Camera and microphone permission flow
├── native/            The JavaScript half of the bridge: specs, service, events, mappers, video view
└── shared/            Theme, UI primitives, constants and texts, errors, store factory, utilities
```

A feature folder holds `screens/`, `components/`, `hooks/` and `store/`, plus an `index.ts` that is its public API. Imports go one way: `app`, then `features`, then `native`, then `shared`. All project imports use the `@/` alias, which maps to `src/`.

Kotlin:

```
android/app/src/main/java/com/localcall/
├── MainApplication.kt, MainActivity.kt
├── di/           AppContainer: builds and holds the core objects
├── bridge/       Turbo Native Module and native video view. The only package that imports React Native.
├── service/      Foreground service for calls
└── core/
    ├── common/       Call thread, state store, config, error codes, logger
    ├── signaling/    WebSocket server and client, message codec
    ├── connection/   Host and Client sessions, connection state machine, reconnection, network binding
    ├── call/         Call state machine, timers, negotiation, media controls
    ├── webrtc/       WebRTC engine, peer connection, camera and microphone, video routing
    ├── audio/        Audio mode, focus and route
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
| [Signaling](docs/SIGNALING.md) | The message format, every message, the signaling flow diagram, ICE without STUN or TURN |
| [Connection handling](docs/CONNECTION.md) | The connection and call state machines, failures, reconnection, timeouts, network binding, error codes |
| [Lifecycle](docs/LIFECYCLE.md) | Call termination, background and foreground, permissions, audio interruptions, camera trouble, release of resources, listener hygiene |
| [Limitations](docs/LIMITATIONS.md) | Known limitations and open points |
| [Testing](docs/TESTING.md) | The test checklist: what was tested, with which result, and what was not |
| [Conventions](docs/CONVENTIONS.md) | The rules this codebase follows |
| [Decisions](docs/DECISIONS.md) | What was decided, the alternatives and the reasons |

## Platform

Android only, Android 7.0 (API 24) or later. Portrait orientation only.
