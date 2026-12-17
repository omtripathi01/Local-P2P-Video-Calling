# End-to-end tests

No test cases exist yet, and no end-to-end test framework is installed. This folder is a placeholder so that the first test has an agreed home.

## What belongs here

Tests that drive the installed app the way a user does. A full call needs two devices on the same network, so the end-to-end flows for this app are:

- Host starts the server, Client joins the room.
- Client calls, Host accepts, both sides see video, either side ends the call.
- Host rejects a call. Client cancels a call. Nobody answers.
- Mute, camera off and camera switch during a call.
- Wi-Fi is switched off and on during a call, and the call recovers.
- Permission denied, then granted in Settings.

Until these are automated they are run by hand on two physical phones.

## Conventions

- One file per user flow, named `<flow>.test.ts`.
- A framework is chosen when the first test is written. It is added as a development dependency and recorded in the decision log.

Kotlin instrumented tests, which run on a device, live in `android/app/src/androidTest/java/com/localcall/`.
