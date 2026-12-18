# Testing

This document lists what was tested, how, and with which result. It also says plainly what was **not** verified.

Contents:

1. [How the app was tested](#1-how-the-app-was-tested)
2. [Assignment scenarios](#2-assignment-scenarios)
3. [Further scenarios](#3-further-scenarios)
4. [Not verified](#4-not-verified)
5. [How to run the checklist on two phones](#5-how-to-run-the-checklist-on-two-phones)
6. [Static checks and automated tests](#6-static-checks-and-automated-tests)

## 1. How the app was tested

There are no automated tests yet (see section 6). The app was tested by hand in three set-ups. The first two replace the second phone with a tool on the development machine.

| Set-up | What it is | What it can show | What it cannot show |
|---|---|---|---|
| **Emulator + scripted peer** | The app on an Android emulator. The other side is a small script that speaks the signaling protocol as a Host or as a Client. | Every signaling message, every state change, timeouts, error codes, reconnection of the signaling link, camera and service behaviour of the app | Real audio and video between two devices. The script has no media. |
| **Emulator + browser peer (real media)** | The app on an Android emulator. The other side is a page in a desktop browser that uses the browser's own WebRTC, with a small script that plays the Host's part of the signaling. | A real WebRTC call: ICE with host addresses only, video in both directions, audio from the app, recovery of the media path | Two-way audio by ear, Android behaviour on the second device, discovery over a real network |
| **Two phones** | The app on two physical Android phones on one Wi-Fi network or hotspot | Everything the assignment asks for | |

The scripts and the browser page are test tools on the development machine. They are not part of the app and not in this repository. The app itself needs no server and no computer: the Host phone runs the signaling server.

Results use these words:

| Word | Meaning |
|---|---|
| `passed` | The scenario was run in that set-up and behaved as described |
| `partly` | A part was run and passed; the cell says which part was not |
| `not run` | The scenario was not run in that set-up |
| `not possible` | The set-up cannot show this |
| `pending` | Planned, not run yet |

## 2. Assignment scenarios

These are the scenarios of section 8 of the assignment, in the same order.

| # | Scenario | Emulator + scripted peer | Emulator + browser peer (real media) | Two phones |
|---|---|---|---|---|
| 1 | Host starts the local server | `passed`. Room code, address and port shown. A scripted Client joined. The server refused a wrong room code, another protocol version and a second Client, and ignored malformed messages. | `not run`. The app was the Client in these runs. | `passed`. Each phone hosted in turn: room code, address and port shown, status "Waiting for the other phone". |
| 2 | Client discovers and connects to Host | `partly`. Connecting by manual entry passed. The search starts when the Join screen opens and stops on connect (seen in the log). Finding a real Host through NSD was `not run`: the emulator network has no second device. | `partly`. Connecting by manual entry passed. Discovery `not run`. | `partly`. Manual entry connected in every run. The host list found the Host within 3 to 5 s in five of eight runs (in both directions, and in both runs of the final build), and one tap on "Join" connected. In three runs the list stayed empty for more than 30 s. A laptop on the same Wi-Fi listened during two of them: in one it received no discovery packets from the searching phone, in the other it did list the Host's service while the phone still found nothing. The cause was not determined. See [Limitations](LIMITATIONS.md). |
| 3 | Client initiates a video call | `passed`. Permission dialogs, then `call_request`, state `OUTGOING`, camera open, own picture shown. | `passed` | `passed`. Permission dialogs for camera, microphone and notifications, then `OUTGOING`, own picture shown, and the other phone rang. |
| 4 | Host accepts and rejects incoming calls | `passed`. The incoming call screen opened by itself. Accept sent `call_accept`, and the app answered a replayed offer with an answer and candidates. Decline sent `call_reject` with `DECLINED`; the call ended with `REJECTED`. | `not run`. The app was not the Host in a real-media call. | `passed`. The incoming call screen opened by itself. Accept: both phones `ACTIVE` about 1 s later. Decline: caller `DECLINED`, Host `REJECTED`, both back in the room. |
| 5 | Both devices receive live video and audio | `not possible` | `partly`. Video passed in both directions: the app drew the peer's video full screen with its own picture on top, and the peer decoded the app's camera video (up to 1280x720). Audio from the app reached the peer. **Audio from the peer into the app was not verified**: the test page sent no audio. | `partly`. Video `passed` in both directions and in both role assignments: each phone showed the other's camera full screen and its own picture on top. Audio: both phones were in call audio mode with the microphone open and the loudspeaker route. **Nobody listened**, so sound by ear is `pending`. |
| 6 | Camera switching works | `passed`. Flip switched the camera. That the peer sees the other camera was not checked: the script has no media. | `not run` | `passed`. After Flip the other phone showed the rear camera's picture (dark, the phone lay on a desk). |
| 7 | Microphone mute and unmute works | `passed`. The snapshot changed and `media_state` with `microphoneEnabled: false` was sent. That the peer hears nothing was not checked: the script has no media. | `not run` | `partly`. Mute showed "The other phone is muted" on the other phone and "Unmute" on the own one. That no sound arrives was not checked by ear. |
| 8 | Camera enable and disable works | `passed`. Camera off closed the camera, showed the placeholder, disabled Flip and sent `media_state` with `cameraEnabled: false`. Camera on reopened it. | `partly`. A `media_state` from the peer with `cameraEnabled: false` showed "The other camera is off" in the app. The app's own camera switch was `not run` here. | `passed`. Camera off: "Your camera is off" on the own phone, Flip disabled, "The other camera is off" on the other phone. Camera on: the picture returned. |
| 9 | Either device can terminate the call | `passed` for the ringing phase: the caller's Cancel ended the call with `LOCAL_HANGUP` and sent `call_end`; a `call_end` from the script while the app rang ended it with `CANCELLED`. | `partly`. Hang-up by the peer passed: `ACTIVE` to `ENDED (REMOTE_HANGUP)`. "End call" in the app during a real-media call was `not run`: the tap did not register while a developer banner covered the screen, and the emulator stopped before a second try. | `passed`. "End call" on the Host: Host `LOCAL_HANGUP`, Client `REMOTE_HANGUP`, both back in the room. Cancel by the caller while ringing: caller `LOCAL_HANGUP`, Host `CANCELLED`. Removing the Client app during a call ended it on the Host with `REMOTE_HANGUP`. |
| 10 | Network disconnects during a call | `partly`. Only the signaling link, without a call: the script cut the link and both roles went to `RECONNECTING`. | `passed`. Airplane mode on during an active call: call `ACTIVE` to `RECONNECTING`, connection `RECONNECTING`. | `passed`. Wi-Fi switched off on the Client, and in another run on the Host, during an active call: both phones went to `RECONNECTING` and showed the banner. |
| 11 | Network reconnects | `partly`. Only the signaling link: the Client rejoined with the same peer ID and got `resumed: true`; the Host gave the place back to a returning Client. | `passed`. Airplane mode off: the Client rejoined the room, a new media path was negotiated (ICE restart), and the call returned to `ACTIVE`. | `passed`. Client's Wi-Fi back after 7 s: rejoin, new media path, both phones `ACTIVE` again within 1 s of the rejoin. Host's Wi-Fi back after 7 s: failed in the first run (the Client could not rejoin and the call ended after 30 s). The cause was fixed (`fix(connection): keep the room reachable after the Host's Wi-Fi returns`) and the repeated run passed: both phones `ACTIVE` again 5 s after Wi-Fi was switched on. |
| 12 | App moves to background and foreground | `passed`. In the background the camera closed and `media_state` with `cameraEnabled: false` was sent. On return the camera reopened and `media_state` with `cameraEnabled: true` was sent. The call and its foreground service stayed. | `not run` | `passed`. Client sent to the background during a call: the Host showed "The other camera is off", the call and the service stayed. On return the picture came back. |
| 13 | Permissions are denied and granted again | `partly`. The dialogs for camera and microphone appeared at the start of a call, and granting them passed. Denying, the blocked state with the way to Settings, and granting again were `not run`. | `not run` | `partly`. Denying camera and microphone on Accept left the incoming call screen open with the message "Camera and microphone access is turned off" and the button "Open settings". After the permissions were granted again the next call was accepted. The grant was done with `adb`, not through the Settings screen, and "Open settings" was not pressed. |
| 14 | Resources are released after ending the call | `passed`. After a call ended (checked for the connect timeout, a local end and a removed task) the log showed "Media released", call audio switched off and "Call service stopped", and the state returned to `IDLE`. | `passed` after a hang-up by the peer. | `passed`. After every end both phones logged "Media released", "Call audio off" and "Call service stopped" and returned to `IDLE`. Opening the camera app afterwards was not tried. |

## 3. Further scenarios

Scenarios beyond the assignment's list that were run because they are the cases that usually break.

| # | Scenario | Emulator + scripted peer | Emulator + browser peer (real media) | Two phones |
|---|---|---|---|---|
| 15 | Stop hosting tells the Client | `passed`. The Host sent `leave`; a Client app that received `leave` showed `E_HOST_CLOSED`. | `not run` | `passed`. Client: `FAILED (E_HOST_CLOSED)` with "The host closed the room". |
| 16 | Client connection failures | `passed` for each: nothing listening (`E_CONNECT_FAILED`), no answer to `join` (`E_CONNECT_TIMEOUT`), wrong room (`E_ROOM_NOT_FOUND`), full room (`E_ROOM_FULL`), Host closed the room (`E_HOST_CLOSED`). | `not run` | `not run` |
| 17 | Disconnect tells the Host | `passed`. The Client sent `leave`. | `not run` | `passed`. The Host returned to `LISTENING` at once. |
| 18 | Second call while one is ringing | `passed`. The Host answered `call_reject` with `BUSY`. | `not run` | `not run` (needs a third device) |
| 19 | Nobody answers | `passed`. After 30 s the caller ended with `NO_ANSWER` and sent `call_end`. | `not run` | `partly`. Seen from the Host: after the caller's 30 s the ringing stopped with `CANCELLED`. |
| 20 | Media path never connects | `passed`. 15 s after `call_accept` the call ended with `FAILED`, `call_end` was sent, media was released. | `not run` | `not run` |
| 21 | Offer contents | `passed`. The offer had an audio and a video section and no STUN or TURN entry. All candidates were host candidates. | `passed`. The call connected with host candidates only. | `not run` |
| 22 | Signaling link drops during an active call | `not possible` | `passed`. The call stayed `ACTIVE`, the Client rejoined in about 1 s with `resumed: true`, and `media_state` was sent again. | `not run` on its own: with Wi-Fi off both links drop together (rows 10 and 11). |
| 23 | Host keeps the place of a Client that dropped | `passed`. Same Client back within 30 s: `CONNECTED`, `resumed: true`. Another Client during the wait: admitted as new. Nobody back: `LISTENING` after 30 s. | `not run` | `passed`. While the Client's Wi-Fi was off the Host showed `RECONNECTING`, and it took the Client back when it rejoined. |
| 24 | Client gives up after the reconnect window | `passed`. With the Host gone for good the Client retried and went to `FAILED` with `E_CONNECTION_LOST` after 30 s. The message was shown and the search for Hosts started again. This run used the earlier waits of 1, 2, 4, 8 s between attempts. | `not run` | `partly`. Seen in the failed run of row 11: after the 30 s window the Host ended the call with `CONNECTION_LOST` and returned to `LISTENING`. |
| 25 | Network changes during a call (mobile data to Wi-Fi) | `not possible` | `passed`. The link was rejoined in about 1 s and the call stayed `ACTIVE`. | `not run` |
| 26 | Foreground service during a call | `passed`. The service started with the call as a foreground service of types camera and microphone, with a notification and an "End call" action, and stopped when the call ended. | `passed`. The service stopped after a hang-up by the peer. | `passed`. Service in the foreground with types camera and microphone, and the call notification in the status bar after notifications were allowed. |
| 27 | App swiped away during a call | `passed`. The task was removed with a system command. The call ended with `LOCAL_HANGUP`, the peer received `call_end` and then `leave`, the service stopped and the process ended. | `not run` | `passed`. Client app closed from the recents screen during a call: the Host got `REMOTE_HANGUP`, then returned to `LISTENING`. |
| 28 | JavaScript reload while hosting | `passed`. The room stayed open, the screen showed the real state again, and each change produced one event (no duplicate listeners). | `not run` | `not applicable` (a release build has no reload) |
| 29 | Camera reports a problem during a call | `not run` | `partly`. The defect was found here: a "no frames" report from the emulator camera ended a call. After the fix, calls in the same set-up were no longer ended this way. A camera error or a camera taken by another app was `not run`. | `not run` |
| 30 | Audio interruption (phone call, alarm) | `not run` | `not run` | `not run` |
| 31 | Headset or Bluetooth audio | `not run` | `not run` | `not run` |
| 32 | One phone provides the hotspot | `not possible` | `not possible` | `not run` |
| 33 | Screen stays on during a call | `not run` | `not run` | `passed`. During a call Android held the screen wake lock for the app's window on both phones. It was released when the call screen closed. |

### Chat, reactions, notifications and the new screens

These scenarios came with version 1.1: chat, emoji reactions, the session service with its notifications, ringing, the lock screen and the redesigned screens. Rows 1 to 33 above were run with version 1.0, before these changes.

For this part the app ran on a real phone (Galaxy M34, Android 16, 1080 x 2340), not on the emulator, and the two test tools ran on the development machine on the same Wi-Fi network. Both tools were extended to speak the new messages: the scripted peer joins the phone's room as a Client and can chat, ring, cancel and withhold the confirmation of a message; the browser peer holds a real call and can send a chat message or a reaction during it. The column for two phones is `pending` until the run with the second phone.

| # | Scenario | One phone + scripted peer | One phone + browser peer (real media) | Two phones |
|---|---|---|---|---|
| 34 | Chat in the room, Client to Host and Host to Client | `passed`. A message from the peer appeared on the Host with its time. Two messages written on the phone reached the peer with their ids, and the peer's confirmations came back. | `not run` | `passed`. Messages written on each phone appeared on the other with their time. |
| 35 | Chat during a call, in both directions, from the sheet on top of the video | `not run` | `passed`. During an active call a message from the peer raised the count on the chat button. The sheet opened over the running video, the composer stayed above the keyboard, and the message written there reached the peer. | `passed`. During a call each phone wrote in the chat sheet, and the message appeared on the other phone while the video went on. |
| 36 | A message shows "sending" first and "delivered" after the other phone confirmed it | `passed`. With a peer that sends no confirmation the message showed the clock. After the confirmation it showed the double check. | `not run` | `passed`. A message written with Wi-Fi off showed the clock, and the double check after the rejoin. |
| 37 | Re-send after a link drop: a message written while the link is down arrives after the rejoin, once | `partly`. Run with a message that was written before the cut and not yet confirmed: the peer's socket was cut without a word, the Host went to `RECONNECTING`, the peer rejoined with the same id two seconds later, the log said "1 waiting message(s) are sent again", the same id arrived and was confirmed. The same message sent three times by the peer was shown once and confirmed three times. A message written while the link was down was `not run`. | `not run` | `passed`. Wi-Fi was switched off on the Client during a call, a message was written, Wi-Fi was switched on: the log said "1 waiting message(s) are sent again" and the Host showed the message once. |
| 38 | Unread badge: counts messages that arrive while the chat is closed, and returns to zero when the chat is opened | `partly`. The chat row of the Host screen showed 1 after a message arrived with the chat closed. The return to zero was not looked at on this screen. | `passed`. The chat button of the call showed 1, and no count after the sheet had been opened. | `passed`. The chat button of the call showed 2 on the Host and the chat row of the room showed 1. Both were gone after the chat was opened. |
| 39 | The conversation is emptied on both phones when the room is left, and stays during a short drop | `passed` for this phone. During `RECONNECTING` the conversation stayed on screen. When the peer left the room the log said "The room was left: the conversation is emptied". | `not run` | `passed`. After Disconnect both phones logged "The room was left: the conversation is emptied". |
| 40 | Chat is not available without a second phone in the room: the composer is disabled and says why | `passed`. Without a second phone the room screens show no chat row. With the chat screen open, the peer left the room: the conversation was emptied, the notice "Chat is available while both phones are in the room." appeared and the input could not be used. | `not run` | `not run` |
| 41 | Chat notification: a message that arrives while the app is in the background is announced, a tap opens the app, and the notification is gone when the app is back on screen | `passed`. With the app in the background a message from the peer produced a notification with the text. A tap opened the app, and the notification was gone. | `not run` | `not run` |
| 42 | Reactions in both directions: the emoji floats over the video on both phones and disappears | `not run` | `passed` on the phone. Its own emoji rose on the right and the peer's on the left, over the running video, and both were gone after about two and a half seconds. The peer received the phone's `reaction` message. The browser page does not draw reactions. | `passed`. Each phone sent an emoji at almost the same moment. Both screens showed both: the own one on the right, the other phone's on the left. |
| 43 | Reactions are refused outside an active call, and fast repeated taps do not flood the screen | `not run` | `partly`. The reaction button was disabled while the call was connecting. Fast repeated taps were `not run`. | `not run` |
| 44 | Room notification: shown while hosting and while joined, with the room code. "Leave room" closes the room and tells the other phone. | `passed`. While hosting and while joined the service showed its quiet, ongoing notification with the room code. "Leave room" closed the room: the peer received `leave`, the service stopped and the notification was gone. | `not run` | `partly`. The service showed the room mode on both phones while the room was open. "Leave room" was `not run`. |
| 45 | The Host stays reachable in the background: with the Host app not on screen, the Client joins and calls | `passed`. The Host app was left for 20 seconds. The peer then joined and rang: `join_ack` came at once, and the call notification appeared. | `not run` | `partly`. With another app on the Host's screen the Client called and the Host rang. Joining while the Host app is in the background was `not run`. |
| 46 | Incoming call notification while the Host app is in the background: "Answer" opens the app and connects the call | `passed`. The heads-up notification showed the room, "Incoming video call" and two buttons. The answer button opened the app, the call went from `INCOMING` to `CONNECTING`, `call_accept` reached the peer, and the service changed to the call mode with no refusal in the log. (The script has no media, so the call then ended with `FAILED` after 15 seconds, as expected.) | `not run` | `passed` on Android 17. The answer button of the notification opened the app and the call became `ACTIVE` on both phones. |
| 47 | Incoming call notification while the Host app is in the background: "Decline" declines without opening the app | `passed`. The call ended with `REJECTED`, the peer received `call_reject` with `DECLINED`, the app stayed in the background and the room notification came back. | `not run` | `passed` on Android 17. The call ended with `REJECTED` and the launcher stayed on screen. |
| 48 | Ringing and vibration: start with the incoming call and stop on answer, decline, cancel and timeout. Vibrate mode: no sound. Silent mode: nothing. | `partly`. In vibrate mode the log showed "Incoming call alert on (ringer mode 1)" at the call request and "Incoming call alert off" on answer, on decline and on the caller's cancel. Sound in normal mode, silent mode and the timeout were `not run`, and the vibration itself was not felt by a person. | `not run` | `partly`. In normal ringer mode the log showed "Incoming call alert on (ringer mode 2)" at the call request and "off" on answer and on decline. Nobody listened, and silent mode was `not run`. |
| 49 | Locked phone: an incoming call turns the screen on and shows the call screen over the lock screen. After the call the lock screen is back. | `passed` on a phone with a secure lock screen. With the peer in the room the screen was switched off. A call request turned the screen on (`Dozing` to `Awake`) and the incoming call screen showed over the lock screen (keyguard showing and occluded). Decline on that screen ended the call with `REJECTED`, and the lock screen was back in charge (not occluded). Answering on the locked phone was `not run`. | `not run` | `not run` |
| 50 | Call notification during a call: call time and "Hang up". "Hang up" ends the call on both phones. | `not run` | `passed`. With the app in the background during a real call the notification showed the room, a running call time and "Hang up". The button ended the call: `call_end` reached the peer, and media and audio were released. | `not run` |
| 51 | Foreground service types: `connectedDevice` for a room, plus `camera` and `microphone` for a call, with no "refused camera and microphone" warning in the log | `passed` on Android 16, from the log and `dumpsys activity services`: type `0x10` (`connectedDevice`) while the room was open; the service changed to the call mode after an answer from the notification and after a call started from the app, with no "refused camera and microphone" line. | `passed`. During a real call `dumpsys activity services` showed type `0xD0` (`connectedDevice`, `camera`, `microphone`), with no refusal in the log. | `partly`. During a call both phones (Android 16 and Android 17) reported type `0xD0` with no refusal in the log. The type while only the room is open was not read on Android 17. |
| 52 | Swipe-away while waiting: a Host that is removed from the recent apps list closes the room, and the Client is told at once | `passed`. With the peer in the room the app was swiped away from the recent apps list: the log said "The app was swiped away: the session ends", the peer received `leave` at once, and the notification was gone. | `not run` | `not run` |
| 53 | Call controls auto-hide: the controls disappear after about four seconds, a tap on the video shows them, and they stay while the call connects or reconnects and while the reaction picker or the chat is open | `not run` | `passed`. The controls were gone about five seconds after the call became active, and a tap on the video brought them back. A tap on the place of a hidden button only showed the controls and did not mute. The controls stayed while the call was connecting and while the picker was open. | `passed`. On both phones the controls were gone after four seconds and came back with a tap. A tap on a hidden control only shows the controls. |
| 54 | Reduced motion: with "Remove animations" switched on in the phone's accessibility settings, the looping animations rest and every screen still works | `passed` on the screens that loop. With the animation scale of the phone set to 0, the home screen and the waiting Host screen came to rest (the UI test tool, which waits for an idle screen, could read them, and could not before), and hosting could be started and stopped. Call screens were `not run` in this mode. | `not run` | `not run` |
| 55 | The redesigned screens (home, host, join, incoming, outgoing, in call, chat) on both screen sizes: nothing is cut off, every button is reachable | `partly`. Home, host (before, waiting, connected), join (searching, form, connected), chat with the keyboard open, incoming call and the notification were looked at on 1080 x 2340: nothing cut off. | `partly`. Outgoing, connecting, in call, reaction picker, chat sheet with and without keyboard, and the camera-off state were looked at on 1080 x 2340: nothing cut off. | `passed` for home, host, join, chat, incoming, outgoing, in call, reaction picker and chat sheet on both phones. Both phones are 384 x 832 dp, so this run does not show another screen shape. |
| 56 | Rows 1 to 14 again with the new build (regression) | `partly`. Rows 1, 4 and 9: host start, incoming call with accept and decline, cancel by the caller. | `partly`. Rows 2 (manual entry), 3, 5 (video both ways, 960x540 decoded by the peer), 8 and 9: join, call, camera off and on, mute, hang-up, with media and audio released. | `partly`. Rows 1 to 11 and 14 passed: host start, join from the list, by manual entry and by room code alone, call, accept, answer and decline from the notification, video both ways, flip, mute, camera off and on, end from each phone, Wi-Fi off and on within 30 s, release of media and audio. Rows 12 and 13 and the wait beyond 30 s were `not run` with this build. |

## 4. Not verified

The two-phone runs used a Samsung Galaxy S25 Ultra (Android 17) and a Samsung Galaxy M34 (Android 16) on one home Wi-Fi network, with the release build installed over USB. Each phone was Host in some runs and Client in others. The runs were driven and read through `adb`, so they show what the app did and drew, not what a person heard.

The published build (`v1.0.0`) was run once more from start to end on the two phones, with both screens recorded: host, join from the list, call, accept, mute, camera off and on, flip, Wi-Fi off for 7 s on the Client and back, end, a second call that was declined, disconnect, stop hosting. Every step behaved as in the table above. The same build was also run with one phone against the browser peer: the browser decoded the phone's camera at 1280x720, and the call came back after a Wi-Fi drop of 7 s.

The scenarios of version 1.1 (rows 34 to 56) were first run on one phone against the two test tools. They were then run on the two phones with versions 1.1.0 and 1.1.1, as far as the third column says; the rows marked `not run` there rest on the one-phone result. Version 1.1.1 was run once more from start to end with both screens recorded: host, join from the list, chat, call, accept, reactions, chat during the call, mute, camera off and on, flip, Wi-Fi off for 7 s on the Client and back, end, a second call answered from the notification while another app was on the Host's screen, end, disconnect, stop hosting. The call controls hide after four seconds, so a script that taps a control must first tap the video.

Two defects were found by hand on the two phones with version 1.1.0 and fixed in 1.1.1. A room code typed alone left the Connect button disabled without a reason, and the example address in the empty field looked like a filled value. And the list of Hosts stayed empty in two runs in a row; after a multicast lock was added the Host was listed within a second in the next two runs. Two runs do not prove the cause, so [Limitations](LIMITATIONS.md) still names manual entry as the fallback.

The lock was not enough: in a later run by hand, with the M34 as Host, the S25 Ultra did not list it, and the room code alone could not connect. Version 1.1.2 adds a direct search over UDP that needs no multicast. With it the Host was listed in both directions (after 3.8 s and after 0.2 s), and a join with only the room code typed passed in both directions. What one phone cannot show is that both phones behave the same: the second screen of a chat or a reaction, and the behaviour on the second screen size and Android version.

These points have **not** been verified:

- **Sound by ear.** Both phones were in call audio mode with the microphone open, and in the browser test the app's audio reached the peer. Nobody listened to a call, so two-way sound, the effect of Mute, and echo with both phones in one room are open.
- **Discovery on more networks.** On the test Wi-Fi the host list worked in five runs and stayed empty in three. Manual entry worked every time.
- **Client connection failures on phones** (wrong address, wrong room code, room full). They passed with the scripted peer.
- **Opening Settings from the blocked-permission message**, and granting there.
- **Audio interruptions**: an incoming phone call or an alarm during a call.
- **Audio routing**: headset and Bluetooth.
- **Hotspot**: one phone provides the hotspot and the other joins it.
- **A camera problem during a call** from a real camera event.
- **Long calls**: stability, heat, battery, and a long stay in the background.
- **More devices and Android versions** than the two phones and one emulator.

Open points found during testing are listed in [Limitations](LIMITATIONS.md).

## 5. How to run the checklist on two phones

Preparation: install the release APK on both phones (see the [README](../README.md#build-and-install-the-release-apk)), connect both to the same Wi-Fi network or let one phone provide a hotspot, and switch off any VPN. Phone A is the Host, phone B is the Client.

Steps 19 to 23 need notifications to be allowed for the app on phone A. The app asks for this when hosting starts, so step 1 takes care of it.

| # | Steps | Expected |
|---|---|---|
| 1 | A: open "Host a call", press "Start hosting". | Status "Waiting for the other phone". Room code, address and port are shown. |
| 2 | B: open "Join a call". Wait for the list, press "Join" on the Host. Repeat once with manual entry of address, port and room code. | B appears in the room. Both phones show "Connected". |
| 3 | B: press "Start video call". Allow camera and microphone. | B shows "Calling…" with its own picture. A shows the incoming call screen. |
| 4 | A: press "Decline". Call again from B. A: press "Accept" and allow camera and microphone. | First: B shows that the call was declined. Second: the call connects. |
| 5 | Look and listen on both phones. | Each phone shows the other's video full screen and its own picture small, and each hears the other. |
| 6 | Press "Flip" on each phone. | The other phone sees the rear camera picture. The own picture is no longer mirrored. |
| 7 | Press "Mute", then "Unmute", on each phone. | The other phone hears nothing while muted and shows "The other phone is muted". |
| 8 | Press "Camera off", then "Camera on", on each phone. | The other phone shows "The other camera is off", then video again. |
| 9 | End a call from A. Call again and end it from B. | Both phones leave the call screen each time. The other phone shows that the call was ended. |
| 10 | During a call, switch Wi-Fi off on B. | Both phones show "Reconnecting…" within about 10 s. |
| 11 | Switch Wi-Fi on again within 30 s. Repeat and wait longer than 30 s. | First: the call continues. Second: the call ends on both phones with a "connection was lost" message. |
| 12 | During a call, press Home on B. Wait. Open the app again. | A still hears B and shows "The other camera is off". B shows the call notification with the call time and "Hang up", if notifications were allowed in the permission dialog. After return, B's video is back. |
| 13 | Remove camera and microphone permission in Settings on B. Start a call and deny. Deny again. Then use "Open settings", allow both, and start a call. | After the denial a message explains what is needed. After the second denial the screen offers "Open settings". After allowing, the call starts. |
| 14 | End the call. Open the phone's camera app. | The camera app works at once, the camera and microphone indicators of Android are off, and the notification shows the room again, not a call. |
| 15 | With both phones in the room, open the chat on each phone and write. Write one message on B with Wi-Fi switched off, then switch Wi-Fi on. | Each message appears on the other phone. A message shows as sending first and as delivered after. The message written without Wi-Fi arrives after the rejoin, once. |
| 16 | Close the chat on A. Write on B. Then open the chat on A. | A shows a badge with the number of new messages. The badge is gone after the chat was opened. |
| 17 | During a call, open the reactions on each phone and tap an emoji. Open the chat from the call controls and write. | The emoji floats up over the video on both phones and disappears. The chat opens on top of the video, and the call goes on. |
| 18 | During a call, do not touch the screen for five seconds. Then tap the video. | The controls disappear, and come back with the tap. |
| 19 | A: press Home while hosting. Look at the notifications. B: write a chat message, then start a call. | A shows the room notification with "Leave room". The message is announced on A. Then A rings, vibrates and shows the call notification with "Answer" and "Decline". |
| 20 | A: press "Answer" in the notification. Repeat the call and press "Decline". | First: the app opens and the call connects. Second: B shows that the call was declined, and A stays where it was. |
| 21 | A: lock the phone while hosting. B: start a call. | A's screen turns on and shows the incoming call over the lock screen. After the call the lock screen is back. |
| 22 | Set A to vibrate mode, then to silent mode, and call from B each time. | Vibrate mode: vibration, no sound. Silent mode: neither. The call notification appears in both. |
| 23 | A: while hosting with no call, remove the app from the recent apps list. | B shows "The host closed the room" at once. A's notification is gone. |

To capture what the app did during a run, read the log of each phone:

```sh
adb devices                                  # lists the device IDs
adb -s <device-id> logcat | grep "LocalCall/"
```

Every native log tag starts with `LocalCall/` followed by the area (`LocalCall/Call`, `LocalCall/Connection`, `LocalCall/Chat`, `LocalCall/Service`, and so on). The session service writes which mode it shows ("Session service shows IN_CALL"), and the incoming call alert writes when it starts and stops. Every state change is one line, for example `ACTIVE -> RECONNECTING (call=…, reason=null, revision=12)`.

## 6. Static checks and automated tests

```sh
npm run validate
```

runs the TypeScript compiler, ESLint with zero warnings allowed, and the Prettier check. A pre-commit hook runs ESLint and Prettier on the staged files, and the type-check when a TypeScript file is staged. The Kotlin compiler treats warnings as errors.

There are no test cases yet. The folders exist, so tests have a place when they are written:

| Folder | Intended for |
|---|---|
| `__tests__/unit/` | Jest tests of pure TypeScript: mappers, parsers, selectors, stores |
| `__tests__/integration/` | Jest tests of hooks and screens with a faked native module |
| `e2e/` | End-to-end tests on devices |
| `android/app/src/test/` | JVM unit tests of the Kotlin core: transition tables, `SignalingCodec`, `RoomIdPolicy`, `HostTargetParser` |
| `android/app/src/androidTest/` | Instrumented tests on a device |

`npm test` runs Jest and passes with no tests (`--passWithNoTests`).

The first tests worth writing are the ones for code without any Android or network dependency: the two transition tables, the signaling codec (every message type, bad input, version mismatch) and the TypeScript mappers and snapshot store.
