# Conventions

These are the rules this codebase follows. Each rule has an ID so that code reviews and commit messages can refer to it. Where a tool can check a rule, the tool checks it.

Contents:

1. [Architecture](#1-architecture)
2. [Signaling and state machines](#2-signaling-and-state-machines)
3. [Folder structure](#3-folder-structure)
4. [State management](#4-state-management)
5. [TypeScript](#5-typescript)
6. [Code](#6-code)
7. [Kotlin](#7-kotlin)
8. [UI](#8-ui)
9. [How the rules are enforced](#9-how-the-rules-are-enforced)

## 1. Architecture

| ID | Rule | Reason |
|---|---|---|
| A1 | The Kotlin core owns connection, call and media state. JavaScript only mirrors it. | A call must survive a JavaScript reload and the background. One owner removes sync bugs. |
| A2 | Dependencies point downward only. The core has zero React Native imports. | The core can be tested and reused without React Native. |
| A3 | The bridge has no logic: check arguments, forward, convert types. | A decision in the bridge is hidden from the core and cannot be tested there. |
| A4 | Commands go down, snapshots come up. No optimistic UI for call state. | The screen can never show a state that is not true. |
| A5 | Subsystems never call each other. `ConnectionManager` coordinates the signaling link, `CallManager` coordinates the call, `ChatManager` owns the conversation, and the last two reach the link only through the `PeerChannel` interface. | The whole call flow reads in one file. A change to one subsystem cannot break another. |
| A6 | One state, one owner. | Two writers of the same fact will disagree one day. |
| A7 | Every boundary crossing is logged with a tag. | A bug can be located from the log alone. |
| A8 | Core objects live at application scope, never inside a React Native module or a view. | React Native can recreate modules and views. The call must outlive them. |
| A9 | Android components (the service, notifications, the ringtone, the lock screen) follow the state of the core as listeners. The core never calls them. | The core stays free of Android screens and services, and the rules for what Android shows are in one place. |
| A10 | State is a snapshot. Only something that is true for a moment and then gone (an emoji reaction) may be an event. | An event that is missed is lost. That is acceptable for a reaction and not for state. |

The four layers, from top to bottom: UI (screens and components), App (stores, hooks, services), Bridge (TypeScript spec and Kotlin module), Core (Kotlin). A layer may know only the layer directly below it.

## 2. Signaling and state machines

| ID | Rule | Reason |
|---|---|---|
| S1 | One envelope for every message. One codec file builds and parses them. | Validation and logging happen in one place. |
| S2 | Every call message carries `callId`. A message for a different call is dropped. A message that belongs to the room and not to a call (chat) carries none. | A late message from an earlier call cannot corrupt the current one. |
| S3 | Only the Client creates offers, including ICE restarts. | A fixed offerer makes offer collisions (glare) impossible. |
| S4 | State changes only through the state machine. No code sets a state directly. | The app is always in exactly one known state. |
| S5 | An illegal transition is refused and logged. It never throws and never passes silently. | A logic bug shows the moment it happens and cannot crash the call. |
| S6 | Every path into `ENDED` runs the same single cleanup function. | One exit means no resource leaks through a forgotten path. |
| S7 | Every wait has a timeout. Nothing waits forever. | An endless wait looks like a frozen app. |
| S8 | Retry only what can succeed on retry. | Retrying a refusal gives the same refusal. |
| S9 | All timeouts and limits live in one `Config` object. | Tuning behaviour means editing one file. |
| S10 | Unknown or broken messages are logged and ignored. They never crash the app. | One bad message must not end a working connection. |
| S11 | The codec refuses every value outside the limits the app itself keeps when it sends: length of a text, length of an ID, the set of allowed emojis. | What reaches the screen from the network is bounded. |
| S12 | A message that must not be lost is confirmed by the receiver, sent again after a drop, and recognised by its ID when it arrives twice. | Delivery at least once, shown exactly once. |

## 3. Folder structure

| ID | Rule | Reason |
|---|---|---|
| F1 | Feature code lives in its feature folder. Removing a feature means deleting one folder and one route. | A feature can be understood and removed in one place. |
| F2 | Imports go one way: `app`, then `features`, then `native`, then `shared`. Never back. | Lower layers stay reusable and cannot drag features along. |
| F3 | Features use each other only through `index.ts`. | The inside of a feature can be reorganised without breaking others. |
| F4 | Only `native/` touches the native module. Only Kotlin `bridge/` imports React Native. | A change to the bridge API touches one folder on each side. |
| F5 | Move code to `shared/` when a second feature needs it, not before. | Code shared too early is shaped by its first user and fits the second badly. |
| F6 | One component, hook or class per file. The file name equals the export name, with a role suffix. | The file name says exactly what is inside. |
| F7 | `index.ts` files contain re-exports only. | Logic in an `index.ts` hides behaviour behind an import. |
| F8 | Every import of our own code uses the `@/` alias. No relative imports. ESLint reports them as errors. | One import style. Every import shows the full address of what it uses. |
| F9 | No dead code or dead folders. Test placeholders are the only exception, and each has a README. | Unused code misleads readers and suggests support that does not exist. |
| F10 | Structure rules are enforced by ESLint wherever a rule exists for it. | A rule that depends on memory gets broken. |

### Import direction

```
app  ->  features  ->  native  ->  shared
```

| Folder | Contains | May import from |
|---|---|---|
| `app/` | Startup wiring, providers, navigation | Everything |
| `features/` | One folder per user-facing capability | `native/`, `shared/`, other features only through their `index.ts` |
| `native/` | The bridge to Kotlin | `shared/` |
| `shared/` | Generic building blocks | Libraries only |

Native events reach feature stores through `app/bootstrap.ts`. The event bridge in `native/` only offers subscriptions. It never imports a store.

### The `@/` alias

`@/` maps to `src/`. It is defined in two files that must agree: `babel.config.js` (through `babel-plugin-module-resolver`) and `tsconfig.json` (`paths`). Jest and Metro need nothing extra, because both read files after Babel has rewritten the alias. The only file allowed to use a relative import is the root `index.js`, which sits outside `src/` and reads `app.json` beside it.

```ts
import { Button } from '@/shared/ui';                              // correct
import { useCallStore } from '@/features/call/store/call.store';   // correct inside features/call only
import { CallScreen } from '@/features/call';                      // correct from anywhere
import { Button } from '../../shared/ui';                          // lint error
```

### File naming

| Kind | Pattern | Example |
|---|---|---|
| Component or screen | `PascalCase.tsx`, name equals the export. Screens end in `Screen`. | `CallControls.tsx`, `CallScreen.tsx` |
| Hook | `useXxx.ts` | `useCallActions.ts` |
| Store | `xxx.store.ts` | `call.store.ts` |
| Service | `xxx.service.ts` | `p2pCall.service.ts` |
| Types | `xxx.types.ts` | `native.types.ts` |
| Mapper or parser (type casts allowed) | `xxx.mapper.ts`, `xxx.parser.ts` | `connection.mapper.ts`, `connection.parser.ts` |
| Selectors of a store | `xxx.selectors.ts` | `connection.selectors.ts` |
| Sync: keeps one store equal to native state | `xxx.sync.ts` | `connection.sync.ts` |
| Styles, only when large | `Xxx.styles.ts` | `CallScreen.styles.ts` |
| Folder | lowercase | `features/call` |
| Kotlin | One class per file, file name equals class name | `CallManager.kt` |
| Codegen module spec | `Native<Name>.ts` | `NativeP2PCall.ts` |
| Codegen component spec | `<Name>NativeComponent.ts` | `RTCVideoViewNativeComponent.ts` |

### Where does a new file go?

Ask in this order:

1. Does it talk to native code? Then `native/`.
2. Is it used by exactly one feature? Then inside that feature.
3. Is a second feature about to use it? Then move it to `shared/`. Not earlier.
4. Does it only wire things together at startup? Then `app/`.

A type lives next to the thing that owns it: the contract with Kotlin in `src/native/`, feature types inside the feature, generic helpers in `src/shared/types/`, props in the same file as the component.

## 4. State management

| ID | Rule | Reason |
|---|---|---|
| ST1 | Every fact has one home: native-pushed in Zustand, promise results in TanStack Query, screen-only in `useState`. | Different kinds of state have different lifetimes and owners. |
| ST2 | Never copy a value from one home into another. | A copy is a second source of truth and will go stale. |
| ST3 | A store holds a snapshot and a setter. No business logic and no async work in stores. | Logic in a store would compete with the Kotlin core. |
| ST4 | Native snapshots are written into a store by that feature's `*.sync.ts` only, and every sync is started from `app/bootstrap.ts`. | One writer per store makes the path of every snapshot traceable, and one start-up routine owns every subscription and its cleanup. |
| ST5 | Components read through selectors that return the smallest piece they need. Never select the whole store. | A component re-renders only when its own data changes. |
| ST6 | Anything that can be calculated is a named selector. It is never stored. | A stored derived value has to be kept in step by hand. |
| ST7 | Selecting several fields uses `useShallow`. | A new object from a selector looks changed on every run. |
| ST8 | Every native command runs through `useMutation` inside a feature hook. Components call the hook, never the service. | Every command gets the same logging and the same error path. |
| ST9 | Query keys come from the key factory file. | A hand-typed key with a typo is a silent cache miss. |
| ST10 | Progress is read from store state. Refusal is read from the mutation error. | A command's promise resolves on acceptance, not on completion. |
| ST11 | Fast-changing values (timers, animations) stay out of stores. | A tick in a store re-renders every subscriber. |
| ST12 | Anything that subscribes returns a cleanup function, and is subscribed exactly once. | Reloads would otherwise stack duplicate listeners. |
| ST13 | Call screens are shown by reading call state, never by imperative navigation. | The screen is calculated from state, so it cannot disagree with it. |

Where each kind of state lives:

| Kind | Example | Home |
|---|---|---|
| Native-owned, pushed to JavaScript | Connection status, call status, mic muted, discovered hosts | Zustand store (a mirror) |
| Result of asking for something | Permission status, a refused command | TanStack Query |
| App-wide UI state | A toast message | Zustand store in `shared/` |
| One screen only | Text typed in a form | `useState` |
| Navigation | Current screen | React Navigation |
| Derived | "Is a call in progress?" | A selector. Stored nowhere. |

## 5. TypeScript

| ID | Rule | Reason |
|---|---|---|
| TS1 | `strict` plus the extra compiler flags. The type-check must pass before any commit. | The compiler finds mistakes before a person has to. |
| TS2 | No `any`. Use `unknown` and narrow it. | `any` switches checking off and spreads silently. |
| TS3 | `interface` for object contracts, `type` for unions and derived types. | Each keyword is used for what it does best, so the choice is never debated. |
| TS4 | A set of allowed values is one `as const` object, with its type derived from it. No `enum`. | The list is written once and gives both the runtime value and the type. |
| TS5 | State with variants is a discriminated union. No bags of optional fields. | Impossible combinations cannot be written. |
| TS6 | Every `switch` over a union ends with `assertNever`. | Adding a variant turns every unhandled `switch` into a compile error. |
| TS7 | A lookup per union member is `satisfies Record<Union, Value>`. | A missing entry is a compile error. |
| TS8 | Derive types with utility types. Do not copy shapes. | A derived type updates itself. A copy must be updated by hand. |
| TS9 | Logic that repeats for several types is written once as a generic. | A fix in one place fixes every use. |
| TS10 | Data from outside (user input, native, JSON) is `unknown` until a type guard or parser has checked it. | Types do not exist at runtime, so the edges need real checks. |
| TS11 | Validated input becomes a branded type. Functions that need valid input ask for the brand. | The compiler proves that validation happened. |
| TS12 | No `!` and no `as`, except `as const` and inside mappers and parsers. | Both tell the compiler "trust me" and hide real errors. |
| TS13 | Shared data is `readonly`. | JavaScript holds a mirror of native state and must not edit it. |
| TS14 | Exported functions and hooks declare their return type. | The signature is the contract. Drift is caught at the function, not at its callers. |
| TS15 | `import type` for type-only imports. | It is clear what is real code and what disappears at build time. |

Compiler flags added on top of `strict`: `noUncheckedIndexedAccess`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitOverride`.

Wire types and domain types: the Codegen spec files in `src/native/specs/` use simple wire types. The rest of the app uses strict domain types (unions, branded types, read-only fields). A mapper in `src/native/` converts wire to domain with runtime checks, and it is the only place where loose data is accepted.

Smaller habits: `null` means "known to be empty" and `?` means "may be left out". Props are an `interface` named `<Component>Props`, and components are plain functions (no `React.FC`). Navigation is typed with one `RootStackParamList`.

## 6. Code

| ID | Rule | Reason |
|---|---|---|
| CR1 | Screens render. Hooks decide. Services talk to the outside. | Each file has one job, and a redesign cannot break behaviour. |
| CR2 | A screen uses exactly one screen hook and no store, mutation or service directly. | The screen stays a description of layout. |
| CR3 | Presentational components take props in and send events out. Nothing else. | They depend only on props, so they are reusable and easy to test. |
| CR4 | Effects live in hooks, return a cleanup when they subscribe, and are never used for derived values. | Effects in components hide logic. Missing cleanup leaks listeners. |
| CR5 | A value with meaning is a named constant, defined once. | A bare number tells the reader nothing and has to be changed in many places. |
| CR6 | All user-facing text comes from `shared/constants/strings/` or `errorMessages.ts`. The strings have one file per area of the app (`home.ts`, `call.ts`, `chat.ts`, …), and `strings/index.ts` joins them into one `STRINGS` object. | A wording change or a translation touches one folder, and two people who work on different screens do not edit the same file. |
| CR7 | All logging goes through `createLogger`. No `console` calls. | One exit point for logs can be redirected later in one place. |
| CR8 | Stores are made with `createSnapshotStore`. Commands run through `useNativeCommand`. Queries are defined with `queryOptions`. | A shared mechanism exists once. |
| CR9 | Every failure becomes an `AppError` through `toAppError`. Users see text mapped from the code. | The app handles one error shape, and users never see raw messages. |
| CR10 | Never catch and ignore. | A swallowed error is a bug with no trace. |
| CR11 | Shared components know no feature, use variants not boolean flags, and are styled with tokens only. | They stay reusable and consistent. |
| CR12 | File 200 lines, function 60 lines, 3 parameters, depth 3, complexity 10. | A unit that crosses a limit is doing more than one job. |
| CR13 | Split by responsibility, not by line count. | Cutting a file in half fixes nothing. |
| CR14 | Named exports only. | A default export can be imported under any name, which breaks searching. |
| CR15 | Every promise is awaited, returned or explicitly `void`. | A forgotten promise is a silent failure. |
| CR16 | Names follow the prefix table. No abbreviations. | A name tells the reader what a thing does before the file is opened. |
| CR17 | Comments explain why. No commented-out code. | The code already says what. Git remembers old code. |
| CR18 | `npm run validate` passes with zero warnings before every commit, enforced by the pre-commit hook. | Code that breaks a rule cannot be committed. |
| CR19 | A lint disable carries its reason in the same comment. | An unexplained exception cannot be reviewed. |

The only default exports are the ones a tool requires (Codegen spec files).

### The five roles in JavaScript

Every JavaScript or TypeScript file has exactly one of these roles.

| Role | Lives in | Allowed to use | Not allowed |
|---|---|---|---|
| Presentational component | `components/`, `shared/ui/` | Props, theme, other components, tiny UI-only state | Stores, queries, mutations, services, navigation, effects that touch the outside world |
| Screen | `screens/` | Exactly one screen hook, and components | Stores, mutations or services directly. Business conditions. |
| Screen hook | `hooks/useXxxScreen.ts` | Selectors, action hooks, navigation, local state | JSX, styles |
| Action hook | `hooks/useXxxActions.ts` | The command helper and a service | Anything visual |
| Service | `native/`, `*.service.ts` | Plain functions and promises | React hooks |

The quick test: a line about what is true goes in a hook. A line about how it looks goes in a component.

### Size limits

| Thing | Limit | Lint rule |
|---|---|---|
| File | 200 lines | `max-lines` |
| Function, component or hook | 60 lines | `max-lines-per-function` |
| Parameters | 3 | `max-params` |
| Nesting depth | 3 | `max-depth` |
| Branches in one function | 10 | `complexity` |

Blank lines and comments do not count. The limits are lint errors.

| Symptom | What to do |
|---|---|
| Component too long | Give each visual section its own component. Move logic into a hook. Move a large style block to `Xxx.styles.ts`. |
| Hook too long | Split by concern, for example `useCallTimer`, `useCallActions`, `useCallScreen`. |
| Function too long | Extract steps into named functions. |
| More than three parameters | Pass one options object with an `interface`. |
| Deep nesting | Use guard clauses: handle the exceptional case first and return. |

### Naming

| Kind | Rule | Example |
|---|---|---|
| Boolean | Starts with `is`, `has`, `can` or `should` | `isMuted`, `canStartCall` |
| Event prop | `onX` | `onToggleMic` |
| Handler implementation | `handleX` | `handleToggleMic` |
| Hook | `useX`; screen hook `useXScreen`; action hook `useXActions` | `useCallScreen` |
| Constant | `UPPER_SNAKE_CASE` | `RING_TIMEOUT_MS` |
| Type or interface | `PascalCase` | `CallSnapshot` |
| Number with a unit | The unit is part of the name | `timeoutMs`, `connectedAtMs` |

Function prefixes carry a promise to the reader:

| Prefix | Promise |
|---|---|
| `isX` / `hasX` | Returns a boolean. No side effects. |
| `parseX` | Checks input. May fail and return `null`. |
| `toX` | Converts. Always succeeds. |
| `createX` | Builds and returns a new thing. |
| `selectX` | A store selector. Pure. |
| `getX` | A cheap read. |

No abbreviations: `connection`, not `conn`; `message`, not `msg`. Terms everyone knows are fine: `id`, `ip`, `url`, `sdp`, `ice`.

### Shared helpers

| Need | Helper | Where |
|---|---|---|
| A store that mirrors a native snapshot | `createSnapshotStore<T>()` | `shared/` |
| A native command with logging and error conversion | `useNativeCommand()` | `native/` |
| A query definition (key and fetch function together) | `queryOptions()` | Beside the feature's service |
| A log line | `createLogger(tag)` | `shared/utils` |
| Turning anything thrown into one error shape | `toAppError()` | `shared/` |

Constants that exist in both languages (statuses and error codes) are kept in one file on each side, each with a comment that points to the other. The mapper rejects an unknown value, so a mismatch shows the first time it happens.

## 7. Kotlin

| ID | Rule | Reason |
|---|---|---|
| K1 | All call state is read and changed on the call thread only. | On one thread events cannot interleave, so races are impossible. |
| K2 | A callback from any library or system thread only hands work to the call thread. | Library callbacks must return quickly and must not touch state. |
| K3 | No locks and no `synchronized` in the core. Confinement replaces them. | A lock can be forgotten, and two locks can deadlock. |
| K4 | Every coroutine runs in an owned scope. Never `GlobalScope`. | Work in an owned scope is cancelled with its owner. |
| K5 | Every timer is a stored `Job`, cancelled when its state is left. | A forgotten timer fires into a call that has already ended. |
| K6 | State is one immutable `data class` (a snapshot) with an `enum` status. The allowed changes of status are a table (`ConnectionTransitions`, `CallTransitions`), and every change goes through the state store, which refuses a change that is not in the table. | The state machine is data that can be read and tested line by line, and no code can skip it. |
| K7 | `when` over a sealed type has no `else` at the top level. | A new state forces a new branch. |
| K8 | Every class holding a resource implements `Releasable`. `release()` is idempotent and never throws. | Cleanup can start from several directions at once and must always finish. |
| K9 | Release in reverse order of creation, through the single `releaseCall()` path. | Later resources depend on earlier ones. |
| K10 | Every `register` has a matching `unregister` in the same class. | A missing unregister is a leak. |
| K11 | No `!!`. No `lateinit` for values that may be absent. `val` by default. | A runtime crash is replaced by a compile-time check. |
| K12 | Dependencies arrive through the constructor. Only `AppContainer` builds objects. | Classes stay replaceable and testable. |
| K13 | The core holds the application `Context`, never an `Activity`. | Holding an Activity keeps a destroyed screen in memory. |
| K14 | One error type, `AppError`, with a code shared with TypeScript. | Both languages use one error vocabulary. |
| K15 | Catch at boundaries. Never swallow `CancellationException`. | The inside of the core stays readable, and cancellation can travel. |
| K16 | Kotlin verifies permissions before using camera or microphone. | The core does not trust its caller. |
| K17 | The bridge module is thin, and it is the only place that emits events. | A second emitter causes duplicate events. |
| K18 | All logging through `Logger`. All numbers through `Config`. | Logs and settings each have one place. |

Kotlin size limits: one class per file, file up to 300 lines, function up to 60 lines. `CallManager` coordinates and delegates. Anything with its own lifecycle is its own class.

Class names end with a word that says what kind of thing the class is:

| Suffix | Means | Example |
|---|---|---|
| `Manager` | A coordinator. One per area. | `ConnectionManager`, `CallManager`, `DiscoveryManager` |
| `Session`, `Link` | One connection with its own life | `HostSession`, `ClientSession`, `ClientLink`, `WebRtcMediaSession`, `PeerLink` |
| `Controller` | Owns and operates one resource | `SessionServiceController` |
| `Router` | Decides where something goes | `AudioRouter`, `VideoRouter` |
| `Monitor` | Watches the system and reports changes | `AppVisibilityMonitor` |
| `Notifier`, `Alert` | Tells the user about something outside the app's own screen | `MessageNotifier`, `IncomingCallAlert` |
| `Policy`, `Transitions` | A pure decision, no side effects | `RoomIdPolicy`, `CallTransitions` |
| `Codec`, `Parser` | Converts between two formats | `SignalingCodec`, `HostTargetParser` |
| `Snapshot`, `Message`, `View` | Data only | `CallSnapshot`, `ChatSnapshot`, `SignalingMessage`, `SessionView` |
| `Store` | Holds one state and tells listeners | `SnapshotStore`, `CallStateStore` |
| `Mapper` | Converts between layers | `CallSnapshotMapper` |

Log tags: `LocalCall/App`, `LocalCall/Bridge`, `LocalCall/Call`, `LocalCall/Chat`, `LocalCall/Connection`, `LocalCall/Signaling`, `LocalCall/Discovery`, `LocalCall/WebRTC`, `LocalCall/Audio`, `LocalCall/Service` on the Kotlin side, and `LocalCall/JS/<Area>` on the JavaScript side. Both appear in one timeline in `adb logcat`.

## 8. UI

| ID | Rule | Reason |
|---|---|---|
| UI1 | Screens use components. Components use primitives. Primitives use tokens. | A design change is made at the lowest level that covers it. |
| UI2 | No raw colour, spacing, font size or radius outside `shared/theme`. | One change to a token updates every screen. |
| UI3 | Components use semantic colours (`danger`), never palette colours (`red500`). | The name describes the job, so a new theme changes only the mapping. |
| UI4 | Spacing between siblings comes from `Stack` `gap`, not from margins on children. | Margins on children cause double spacing and misalignment. |
| UI5 | Every screen starts with `Screen`. | Background, safe areas and padding are the same everywhere. |
| UI6 | Every screen handles loading, empty, error and success. | Missing states are the most common UI defect. |
| UI7 | Empty and error states tell the user what to do next. | A dead end leaves the user stuck. |
| UI8 | Red is only for destructive actions. Green is only for accept and connected. | The meaning of a colour stays predictable. |
| UI9 | Colour is never the only signal. | Not everyone can tell colours apart. |
| UI10 | Touch targets are at least 48. Icon-only buttons need an accessibility label. | Small targets are hard to hit, and an unlabelled icon is invisible to a screen reader. |
| UI11 | Styles use `StyleSheet.create`. No inline styles, no colour literals. | Styles stay in one place per component and use tokens. |
| UI12 | The icon library is imported only inside `Icon` (`shared/ui/Icon.tsx`). Every other file names an icon: `<Icon name="mic" />`. | The library can be replaced by editing one file, and a name that does not exist does not compile. |
| UI13 | Every duration, distance, scale, easing and spring comes from the `motion` tokens (`shared/theme/motion.ts`). No animation writes its own number. | The whole app moves with one rhythm, and a change is made in one place. |
| UI14 | Animations use React Native's `Animated` with `useNativeDriver: true`, and change only `transform` and `opacity`. | These two need no new layout and no JavaScript thread, so movement stays smooth while JavaScript is busy. |
| UI15 | Animation logic lives in hooks (`shared/motion`, or a feature hook built on them). A component only applies the animated style. | The same movement is written once, and a component stays a description of what is shown. |
| UI16 | A looping animation stops when the phone asks for reduced motion (`useReducedMotion`; `useLoop` does this by itself). An animation that only decorates must never be needed to understand or use a screen. | Movement makes some people ill, and the system setting is their way to say so. |
| UI17 | Never animate a view that contains the native video surface (`RTCVideoView`). Animate the views drawn on top of it. | A transform or an opacity change does not act on a native surface as it does on a normal view. |
| UI18 | An animation that starts in an effect is stopped in the cleanup of that effect. | An animation that runs on after its view is gone wastes work and can update a value nobody reads. |

Token scales: spacing 4, 8, 12, 16, 24, 32, 48. Radius 4, 8, 12, 20, 28, and `pill` or `full` for round ends and circles. Typography variants `title`, `heading`, `body`, `label`, `caption`. Sizes for icons, controls (48, 56, 72) and avatars. Elevation `none`, `raised`, `floating`, `overlay`. Tones (`neutral`, `primary`, `success`, `warning`, `danger`), each a foreground colour with a tinted background. Motion durations `instant` 90, `fast` 160, `base` 240, `slow` 400 milliseconds. The app has one dark theme.

The design system has three steps, each built on the one before: tokens (`shared/theme`), motion hooks (`shared/motion`), components (`shared/ui`). A feature component uses them and adds no colour, size or duration of its own. See [Architecture](ARCHITECTURE.md#the-design-system).

## 9. How the rules are enforced

A rule that depends on people remembering it will be broken. So every rule that a tool can check is checked by a tool.

| Tool | Checks |
|---|---|
| TypeScript (`npm run typecheck`) | Everything in section 5, with `strict` and the extra flags. |
| ESLint (`npm run lint`) | Alias-only imports, the import direction between layers, feature internals, size limits, `no-console`, hook rules, no `any`, no `!`, no `as` outside `*.mapper.ts` and `*.parser.ts`, `interface` for object types, `import type`, explicit return types on exports, exhaustive `switch`, unhandled promises, no `enum`, no default exports, no inline styles, no colour literals, no text literals in JSX. |
| Review | The motion rules UI13 to UI18 and the single import of the icon library (UI12). No lint rule checks them yet. One search each confirms them: `lucide-react-native` appears in one file under `src/`, and `useNativeDriver: false` appears in none. |
| Prettier (`npm run format:check`) | Formatting. |
| `.editorconfig` | Indentation and line endings in every editor. |

- `npm run validate` runs the type-check, the lint and the format check.
- ESLint runs with `--max-warnings 0`. A rule is either an error or switched off.
- A pre-commit hook (Husky with lint-staged) runs ESLint and Prettier on the staged files, and the type-check when a TypeScript file is staged. Code that breaks a rule cannot be committed.
- The ESLint configuration reads the feature folders from disk, so a new feature is covered without a configuration change.
- Kotlin: compiler warnings are treated as errors for our own code. A deprecated Android API that is still needed for older phones gets `@Suppress` with the reason beside it. Automated style checking on the Kotlin side is lighter than on the JavaScript side (see [Limitations](LIMITATIONS.md)).
