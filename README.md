# LocalCall

LocalCall is an Android-only React Native app for one-to-one video calls between two phones on the same Wi-Fi network or mobile hotspot. One phone acts as the Host and runs the signaling server inside the app. The other phone acts as the Client and connects to it. Audio and video travel directly between the two phones with WebRTC. There is no cloud backend, no STUN server and no TURN server.

## Status

The design is complete and the app is being built milestone by milestone.

| Milestone | Scope | Status |
|---|---|---|
| M0 | Base setup: tooling, lint rules, folder structure, theme tokens, shared helpers, navigation shell | Done |
| M1 | Bridge and signaling: native module, Host server, Client connection, room join with manual IP | Done. Checked on an emulator against a simulated peer; the two-phone check runs with M2. |
| M2 | Call end to end: two-way video and audio, accept, reject, end | Built. Ringing, accept, decline, cancel, busy, timeouts, negotiation, camera and video drawing are checked on an emulator against a simulated peer. Media between two phones is checked on devices. |
| M3 | Controls: mute, camera on/off, switch camera | Built and checked on an emulator. |
| M4 | Reconnection: backoff, rejoin, ICE restart, timeouts | Planned |
| M5 | Lifecycle: foreground service, audio focus, background and foreground, permissions, resource release | Planned |
| M6 | Discovery with Android NSD | Planned |
| M7 | UI polish | Planned |
| M8 | Deliverables: diagrams, release APK, test checklist, screen recording | Planned |

## Prerequisites

| Tool | Version | Note |
|---|---|---|
| Node.js | 24 | See `.nvmrc`. Run `nvm use` if you use nvm. |
| JDK | 17 | The build is tested with the LTS release. |
| Android SDK platform | 37 | |
| Android build-tools | 37.0.0 | |
| Android NDK | 27.1.12297006 | Needed by React Native's New Architecture. |
| Device | Android phone or emulator | A real call needs two physical phones. |

If your shell uses a different JDK, select JDK 17 for the current terminal session. On macOS:

```sh
export JAVA_HOME=$(/usr/libexec/java_home -v 17)
```

## Getting started

```sh
npm install
npm start          # starts Metro, keep it running
npm run android    # in a second terminal: builds and installs the debug app
```

## Running on two devices

A local-network call cannot be tested on emulators, because each emulator sits in its own private network. Use two physical phones for anything that involves the network, the camera or audio.

1. Connect both phones over USB with USB debugging enabled and list them:

   ```sh
   adb devices
   ```

2. Debug builds load JavaScript from Metro on the laptop. Forward the Metro port through the cable for each phone:

   ```sh
   adb -s <serial> reverse tcp:8081 tcp:8081
   ```

3. Every other `adb` command also needs the serial when two devices are attached, for example `adb -s <serial> install app.apk`.

For hotspot tests the laptop may not be on the hotspot, so Metro is not reachable. Use a release build for those tests. A release build has the JavaScript packed inside the APK and needs no Metro.

## Scripts

| Script | Command | Purpose |
|---|---|---|
| `npm start` | `react-native start` | Start the Metro bundler. |
| `npm run android` | `react-native run-android` | Build and install the debug app. |
| `npm run typecheck` | `tsc --noEmit` | Type-check the project. |
| `npm run lint` | `eslint . --ext .js,.jsx,.ts,.tsx --max-warnings 0` | Lint with zero warnings allowed. |
| `npm run format` | `prettier --write "**/*.{ts,tsx,js,json}"` | Format the code. |
| `npm run format:check` | `prettier --check "**/*.{ts,tsx,js,json}"` | Check formatting without changing files. |
| `npm run validate` | `npm run typecheck && npm run lint && npm run format:check` | Run every check. Must pass before a commit. |
| `npm test` | `jest --passWithNoTests` | Run tests. No test cases exist yet. |

A pre-commit hook runs the lint and format checks on staged files and then the type-check.

## Project structure

This is the target structure. Folders appear as their milestones land.

JavaScript and TypeScript:

```
src/
├── app/         Startup wiring, providers, navigation. No feature logic.
├── features/
│   ├── connection/    Host and Client connection flows
│   ├── call/          Ringing, the call, in-call controls
│   └── permissions/   Camera and microphone permission flow
├── native/      The JavaScript half of the bridge. The only folder that touches native code.
└── shared/      ui, theme, hooks, utils, constants, types. Knows no feature.
```

A feature folder holds the parts it needs from `screens/`, `components/`, `hooks/` and `store/`, plus an `index.ts` that is its public API.

Kotlin:

```
android/app/src/main/java/com/localcall/
├── MainApplication.kt, MainActivity.kt
├── di/        AppContainer: builds and holds the core objects
├── bridge/    The only package that imports React Native
└── core/      call, connection, signaling, discovery, webrtc, service, common
```

Imports go one way: `app`, then `features`, then `native`, then `shared`. All project imports use the `@/` alias, which maps to `src/`.

## Dependencies

Runtime packages:

| Package | Version | Purpose |
|---|---|---|
| `react-native` | 0.88.2 | The app framework. |
| `react` | 19.3.0 | UI library required by React Native. |
| `@react-navigation/native` | 7.5.4 | Navigation core. |
| `@react-navigation/native-stack` | 7.21.3 | Stack navigator that uses native Android screens. |
| `react-native-screens` | 4.31.0 | Native screen containers required by the stack navigator. |
| `react-native-safe-area-context` | 5.11.1 | Safe area insets for edge-to-edge layout. |
| `zustand` | 5.1.0 | Stores that mirror state pushed from native code. |
| `@tanstack/react-query` | 5.108.7 | Promise state for native commands and permission status. |

Development tools worth noting:

| Package | Version | Purpose |
|---|---|---|
| `babel-plugin-module-resolver` | 5.0.3 | Resolves the `@/` import alias. |
| `husky` | 9.1.7 | Runs the pre-commit hook. |
| `lint-staged` | 17.7.0 | Runs lint and format checks on staged files only. |
| `eslint`, `prettier`, `typescript` | from the React Native template | Lint, formatting and type-checking. |

Native Android libraries (declared in `android/app/build.gradle`):

| Library | Version | Purpose |
|---|---|---|
| `org.java-websocket:Java-WebSocket` | 1.6.0 | WebSocket server inside the Host app, and the WebSocket client in the Client app. |
| `io.github.webrtc-sdk:android` | 144.7559.15 | WebRTC: camera capture, codecs, the peer connection and video drawing. A prebuilt package of the official WebRTC source. Used with an empty ICE server list. |
| `org.jetbrains.kotlinx:kotlinx-coroutines-android` | 1.10.2 | The single "call thread" of the native core, and its timers. |

The WebRTC engine is listed here when it is added to the build (milestone M2).

## Troubleshooting

- **`TurboModuleRegistry.getEnforcing(...): 'P2PCall' could not be found`** after a spec file in `src/native/specs` was added or changed. The native build decides at configure time whether the app has Codegen output, and an older configuration is cached. Delete `android/app/.cxx` and build again.
- **The build stops on a Kotlin warning.** This is intended: `allWarningsAsErrors` is on in `android/app/build.gradle`. Fix the warning.
- **Metro is not reachable from a device.** Run `adb -s <serial> reverse tcp:8081 tcp:8081` again; the mapping is lost when the device reconnects.

## Documentation

- [Architecture](docs/ARCHITECTURE.md): layers, data flow, signaling protocol, state machines.
- [Lifecycle](docs/LIFECYCLE.md): connection handling, reconnection, background behaviour, resource release.
- [Limitations](docs/LIMITATIONS.md): known limitations and open points.
- [Conventions](docs/CONVENTIONS.md): the rules this codebase follows.
- [Decisions](docs/DECISIONS.md): what was decided, the alternatives and the reasons.

## Platform

Android only. Portrait orientation only.
