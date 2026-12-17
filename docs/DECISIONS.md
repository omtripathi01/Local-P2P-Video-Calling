# Decision log

One row per decision: what we chose, what else we considered, and why. Decisions about parts that are not built yet describe the design we will follow. A decision that changes during implementation is updated here with the new reason.

## 1. Environment

| Decision | Choice | Alternatives considered | Reason |
|---|---|---|---|
| JDK for the build | JDK 17, selected per terminal session. | A global shell setting; a JDK path committed in `gradle.properties`. | React Native is tested on the LTS release, and a machine path must never be committed. |
| Package manager | npm, with `package-lock.json` committed. | Yarn Classic, Yarn Berry, pnpm. | It ships with Node, so nobody installs anything extra; pnpm symlinks need extra Metro setup. |
| Node version | Stated in `.nvmrc` and `engines`. | Leave it to each developer. | The repository states its own tool versions. |
| Git identity | Set inside the repository. | The global Git configuration. | Commit authorship for this project does not depend on, or change, other projects on the machine. |
| Test devices | Emulator for screens, two physical phones for network, camera and audio. | Emulators only. | Each emulator has its own private network, so media cannot pass between two of them. |
| Order of device use | Build everything the emulator can verify first. | Wait for two phones before starting. | Most early work needs no second device. |
| What stays out of Git | Build output, `node_modules`, machine paths, keystores, the APK. | Commit the APK. | Binaries and machine files do not belong in history; the APK is published as a release. |

## 2. Versions and dependencies

| Decision | Choice | Alternatives considered | Reason |
|---|---|---|---|
| How a dependency is accepted | Six questions: hard enough, alive, stable, fits the platform, focused, replaceable. | Add libraries freely. | Every dependency costs build time, size and risk. |
| Library policy | Add a library when it is needed, with a reason and a README line. | A fixed closed list. | A library that saves real time or risk is worth adding. |
| React Native version | 0.88.2. | 0.89.1 (newest); 0.86.x. | Latest minor minus one, latest patch: two months of use and two rounds of fixes. |
| Template-pinned versions | Never changed by hand (React 19.3.0, Kotlin 2.2.0, Gradle 9.4.1, SDK levels). | Bump single tools. | They are tested together as one set. |
| Version pinning | Exact versions for packages with Android code. | Caret ranges everywhere. | A surprise update there can break the native build. |
| Pre-release versions | Not used. | Alpha or release-candidate builds. | Stability matters more than new features. |
| WebRTC engine | `io.github.webrtc-sdk:android` 144.7559.15. | Compile WebRTC ourselves; `stream-webrtc-android`; `react-native-webrtc`. | A maintained prebuilt build; the final patch of its line; keeps the call logic in our Kotlin. |
| Signaling transport | WebSocket. | Raw TCP with our own framing. | Message framing, keep-alive and the close handshake come built in. |
| WebSocket library | `Java-WebSocket` 1.6.0. | Ktor, NanoHTTPD, OkHttp. | One small library gives both the server and the client. |
| JSON on Android | `org.json`. | kotlinx.serialization, Moshi, Gson. | It is built into Android and enough for about ten message types. |
| Asynchronous work in Kotlin | Coroutines on one single-thread dispatcher, the call thread. | Plain threads and `Handler`. | Timers must be cancellable, and every state change must run on one thread. |
| Global state library | Zustand 5.1.0. | Context with `useReducer`, Redux Toolkit, Jotai, MobX, Recoil (no longer maintained). | Stores can be written from outside React, which is where native events arrive. |
| Promise state library | TanStack Query 5.108.7. | Hand-written loading and error flags. | One error path for all commands and automatic refresh of permission status. |
| Navigation | React Navigation 7 with `native-stack`. | Expo Router, Wix react-native-navigation. | The standard choice; uses native Android screens; version 8 is still alpha. |
| Permissions | React Native's `PermissionsAndroid`. | `react-native-permissions`. | Android only and three permissions; the built-in API is enough. |
| Network status | No separate network monitor. A lost link is found by the socket, the keep-alive and WebRTC. `ConnectivityManager` is used only to bind the app to the local network. | `@react-native-community/netinfo`; a `ConnectivityManager` callback. | The links themselves report when they break, and the Kotlin core owns connection state already. |
| UI components | Our own small primitives on `StyleSheet`. | A UI kit. | Consistent look, small APK, nothing to work around. |
| Dependency injection | Manual, through `AppContainer`. | Hilt, Dagger, Koin. | About fifteen classes and one lifetime; a framework adds build risk without benefit at this size. |
| HTTP client | None. | Retrofit, OkHttp. | The app has no HTTP API; its traffic is a WebSocket and WebRTC. |
| Icons | Lucide, wrapped in one `Icon` component. Not added yet. | Vector icon fonts, hand-made SVG. | Clean, consistent icons; the wrapper keeps the library in one file. |
| Libraries per job | One library per job. | A second state or WebSocket library. | Two tools for one job mean two ways to do everything. |
| Use of third-party libraries | Imported in one folder, behind our own interface. | Imported wherever needed. | Replacing a library changes one folder, not the whole app. |
| Lockfile | Committed. | Not committed. | Installs are reproducible. |

## 3. Architecture

| Decision | Choice | Alternatives considered | Reason |
|---|---|---|---|
| Where call logic lives | In Kotlin; JavaScript draws screens and sends commands. | Logic in JavaScript; signaling in JavaScript and media in Kotlin. | The call must survive a reload and the background, and one owner removes sync bugs. |
| Layering | Four layers: UI, App, Bridge, Core, each knowing only the one below. | No fixed layers. | A symptom points to a layer, and a library change stays in one layer. |
| Coordination in the core | Two coordinators: `ConnectionManager` for the signaling link and `CallManager` for the call. `CallManager` reaches the link only through the `PeerChannel` interface. Subsystems do not know each other. | Subsystems call each other; one class for everything. | The whole call flow reads in one file, the link can be understood without the call, and the two fail independently. |
| State ownership | Each state has exactly one owner. | Shared ownership between JavaScript and Kotlin. | Two writers of one fact will disagree. |
| Direction of data | Commands down, snapshots up. | Two-way updates; optimistic UI. | The screen cannot show a state that is not true. |
| Format of state events | The full snapshot with a revision number. | Deltas. | A missed event is corrected by the next one, and order of arrival does not matter. |
| Recovery after a JavaScript reload | A snapshot method per state (`getConnectionSnapshot()`, `getCallSnapshot()`, `getDiscoverySnapshot()`), called on startup. | Rely on the next event. | The UI shows the real state at once, even during a call. |
| Meaning of a command's promise | It resolves when the command is accepted. | It resolves when the work is finished. | State stays the one place that says what is true. |
| Bridge technology | Turbo Native Module and Fabric Native Component with Codegen. | The legacy bridge. | A mismatch between TypeScript and Kotlin fails the build, not the app. |
| Video rendering | A native view; JavaScript only places it. | Send frames to JavaScript. | A frame is megabytes, thirty times a second. |
| Lifetime of the core | Application scope, held by `AppContainer`. | Inside the React Native module. | React Native can recreate a module; the call must not die with it. |
| Staying alive in the background | A foreground service during a call. | No service. | Android would otherwise stop the process or cut the microphone. |
| Error paths | Refusal rejects the promise; failure over time becomes state; unexpected errors are caught at boundaries. | One generic error channel. | Each kind of failure has one predictable path. |
| Error format | Codes, mapped to user text in one TypeScript file. | Raw messages from native code. | Wording and translation change in one place. |
| Logging | Every boundary crossing, with a tag per area. | Ad hoc log lines. | A bug can be located from the log. |
| Presentation pattern | MVI across the bridge; view and view-model hook on the JavaScript side. | MVVM or MVC on the native side. | The native side has no screens, and an Android `ViewModel` is tied to a screen's lifetime. |

## 4. Signaling and state machines

| Decision | Choice | Alternatives considered | Reason |
|---|---|---|---|
| Signaling server | Inside the Host app. | A cloud or external server. | The project brief excludes any external server. |
| Message shape | One JSON envelope: `v`, `type`, `callId`, `payload`. | A shape per message; a binary format. | One parser and one builder; readable in the log. |
| Protocol version | A `v` field checked at join. | No version. | Two app versions fail with a clear reason, not in confusing ways. |
| Stale messages | Every call message carries `callId`. | Trust arrival order. | A late message from an earlier call is dropped. |
| Leaving on purpose | An explicit `leave` message. | Rely on the socket close code. | The other side knows not to reconnect, and the log shows why. |
| Remote media state | A `media_state` message. | Let the remote side show a black picture. | The other side can show "camera off". |
| Keep-alive | WebSocket ping and pong. | An app-level heartbeat; none. | A TCP connection does not notice a Wi-Fi drop by itself. |
| Room ID | Six characters without look-alikes, created by the Host. | A long random token; no room. | Easy to read and type; identifies one hosting session. |
| Room ID and discovery | Advertised over NSD for a one-tap join. | The user types it as a pairing code. | Fewer steps; typing adds no real security on plain-text signaling. |
| Room size | Two. | More than two. | The app is a one-to-one call. |
| Returning device | A `peerId` per Client session. | Treat every join as new. | The Host recognises the same device after a drop. |
| Who makes the offer | The Client, after `call_accept`. | The offer inside `call_request`; the Host offers. | Media is created only after consent, and a fixed offerer prevents glare. |
| ICE candidates | Trickle. | Wait for all candidates. | The call connects sooner. |
| Early ICE candidates | Queued until the remote description is set. | Add at once. | Adding them early fails silently. |
| State modelling | Two state machines: connection and call. | Boolean flags. | The app is always in one known state, and the two things fail independently. |
| Illegal transitions | Refused and logged. | Throw; ignore silently. | A bug is visible but cannot crash the call. |
| End of a call | `ENDED` keeps the reason; one cleanup function for every path. | Return straight to idle; cleanup per path. | The UI can show why, and nothing leaks through a forgotten path. |
| Socket recovery | Timed retries with growing waits of 1, 2 and 3 seconds, then every 3 seconds. | Fixed interval; no retry; longer exponential waits; a retry on Android's network callback. | Fast first retry without hammering a broken network. Inside a 30 second window a long wait would waste most of it. |
| Media recovery | ICE restart on the same peer connection. | Tear down and rebuild the call. | Video resumes without restarting the camera. |
| Reconnect deadline | 30 seconds, then the call ends with a reason. | Retry forever. | A clear ending is better than an endless spinner. |
| What is retried | Only failures that can succeed on retry. | Retry everything. | A refusal gives the same answer again. |
| Timeouts | Every wait has one; all in one `Config` object. | Values spread through the code. | Tuning means editing one file. |
| ICE servers | An empty list: host candidates only. | STUN and TURN. | The project brief excludes them. |
| Signaling security | Plain `ws://`, documented as a limitation. | `wss://` with a pairing code. | Accepted for a local-network demonstration. |

## 5. Folder structure

| Decision | Choice | Alternatives considered | Reason |
|---|---|---|---|
| Organisation | By feature, plus `shared/`. | By file type; by feature only. | A feature can be removed by deleting one folder and one route. |
| Top-level folders | `app`, `features`, `native`, `shared`. | A flat `src/`. | Each has one meaning and one set of allowed imports. |
| Import direction | `app`, `features`, `native`, `shared`, never back. | No restriction. | Lower layers stay reusable. |
| Native events into stores | `app/bootstrap.ts` connects the event bridge to the stores. | The event bridge imports the stores. | `native/` must not depend on `features/`. |
| Feature boundary | An `index.ts` with re-exports only. | Deep imports into a feature. | The inside of a feature can be reorganised freely. |
| Kotlin layout | `di/`, `bridge/`, `core/` with one package per subsystem. | One flat package. | The packages mirror the architecture diagram. |
| Isolating the core | A `core/` package with no React Native imports. | A separate Gradle module now. | The module is the better long-term design but adds build risk now. |
| Codegen specs | `src/native/specs/`. | The repository root. | They belong to the bridge folder. |
| Test location | A separate tree that mirrors `src/`. | Tests beside each source file. | One place to look; folders are ready before the first test. |
| Documentation | `docs/` with Mermaid diagrams. | Images. | A text diagram is reviewed and updated like code. |
| iOS project | Removed. | Kept for later. | The app is Android only; an untested folder suggests support that does not exist. |
| File naming | The export name, with a role suffix. | Free naming. | The role is visible before the file is opened. |
| Import style | The `@/` alias for every project import; no relative imports. | Alias across folders and `./` inside a folder. | One style, no judgement per import, easy to enforce. |
| Number of aliases | One: `@/` for `src/`. | One per top-level folder. | A new folder needs no configuration. |
| Where the alias is defined | The Babel plugin and `tsconfig.json`. | A Metro custom resolver plus a Jest mapping; the `package.json` `imports` field. | The documented React Native method; fewest definitions; Jest works without extra setup. |
| Moving code to `shared/` | On second use. | As soon as it looks reusable. | Code shared too early fits its second user badly. |

## 6. State management

| Decision | Choice | Alternatives considered | Reason |
|---|---|---|---|
| Kinds of state | Each kind has one home: store, query, `useState`, navigation or selector. | One global store for everything. | Different kinds have different lifetimes and owners. |
| Scope | The smallest place that works. | Global by default. | Global state is harder to reason about. |
| Role of Zustand | Mirrors of state pushed from native code. | Business logic in stores. | Kotlin owns the logic. |
| Role of TanStack Query | Permission status as a query; every native command as a mutation. | Wider use; none. | These are the two places where promise state is real. |
| Boundary | A value is never copied between homes. | Copy query results into stores. | A copy goes stale. |
| Store shape | One snapshot and one setter; the whole snapshot is replaced. | Field-by-field updates. | JavaScript does not decide call state. |
| Ordering of snapshots | A revision number; older snapshots are ignored. | Trust arrival order. | The startup snapshot can arrive after a newer event. |
| Reading state | Selectors that return the smallest piece. | Selecting the whole store. | A component re-renders only for its own data. |
| Derived values | Named selectors. | Stored fields. | A stored derived value must be kept in step by hand. |
| Fast-changing values | Kept out of stores; a timer counts from a timestamp. | A tick in the store. | A tick would re-render every subscriber. |
| Wiring native events | One startup routine: subscribe, then fetch, then return a cleanup. | Subscriptions in components. | No missed events and no duplicate listeners. |
| Navigation for calls | The navigator reads call state. | `navigate()` calls from event handlers. | The screen cannot disagree with the state. |
| Query client settings | `networkMode: 'always'`, `retry: false`, focus tied to `AppState`. | Library defaults. | Local native calls must run without internet, and retries are decided in Kotlin. |
| Command errors | One global handler on the mutation cache. | `try`/`catch` in each handler. | One place logs and reports every failed command. |
| Query keys | One key factory. | Keys typed where they are used. | A typo is a silent cache miss. |

## 7. TypeScript and code

| Decision | Choice | Alternatives considered | Reason |
|---|---|---|---|
| `interface` or `type` | `interface` for object contracts, `type` for unions and derived types. | One keyword for everything. | Each is used for what it does best. |
| Sets of allowed values | An `as const` object with a derived type. | `enum`. | One definition gives the value and the type, with plain JavaScript output. |
| State with variants | Discriminated unions. | One interface with optional fields. | Impossible combinations cannot be written. |
| Exhaustiveness | `assertNever` in every `switch`, plus a lint rule. | A silent `default`. | A new variant turns every unhandled place into a compile error. |
| Lookups per variant | `satisfies Record<Union, Value>`. | Plain objects. | A missing entry is a compile error. |
| Repeated logic | Generics (store factory, typed event map). | A copy per type. | A fix in one place fixes every use. |
| Related types | Derived with utility types. | Copied shapes. | A derived type updates itself. |
| Validated input | Branded types from parser functions. | Plain strings. | The compiler proves validation happened. |
| Unknown data | `unknown` with type guards. | `any`. | `any` switches checking off. |
| Bridge types | Simple wire types in specs, strict domain types elsewhere, one mapper between them. | The same types everywhere. | Codegen supports a limited set of types, and loose data stops at one door. |
| Type casts | Allowed only in `*.mapper.ts` and `*.parser.ts`. | Allowed anywhere. | A cast needs a runtime check beside it. |
| Compiler strictness | `strict` plus six extra flags. | The template default. | More mistakes are caught at compile time. |
| Logic and UI | Five roles; a screen uses one screen hook. | Logic inside screens. | A redesign cannot break behaviour, and logic is testable without rendering. |
| Effects | In hooks only, with cleanup, never for derived values. | Effects in components. | Hidden logic and leaked listeners are avoided. |
| Constants | Named, defined once, in constants files. | Literals in place. | A value with meaning is changed in one place. |
| User-facing text | `strings.ts` and `errorMessages.ts`. | Text in JSX. | Wording and translation touch one file. |
| Constants in two languages | One file on each side, with the mapper rejecting unknown values. | One shared definition with a build step. | The duplication is small, and a mismatch is caught at once. |
| Logging | One `createLogger`, logging at the command helper, the store factory and the error handler. | `console.log` where needed. | A full trace without scattered log lines, and one exit point. |
| Stores | One factory, `createSnapshotStore`. | A hand-written store per feature. | The revision rule exists once. |
| Commands | One helper, `useNativeCommand`. | `useMutation` written out each time. | Logging and error conversion are not repeated. |
| Queries | Defined with `queryOptions`. | Key and fetch function written separately. | They cannot be mismatched. |
| Error model | `AppError` with a code; `toAppError` normalises anything thrown; an error boundary at the root. | Different error shapes per source. | The app handles one shape. |
| Shared component API | Variants, not boolean flags; extends the wrapped native props. | A flag per look. | Flags allow meaningless combinations. |
| Size limits | File 200, function 60, parameters 3, depth 3, complexity 10. | No limits. | Crossing a limit signals more than one job. |
| Exports | Named only. | Default exports. | Names stay consistent and searchable. |
| Enforcement | TypeScript, ESLint with zero warnings, Prettier, a pre-commit hook. | Convention and review only. | A rule that depends on memory gets broken. |

## 8. Kotlin

| Decision | Choice | Alternatives considered | Reason |
|---|---|---|---|
| Concurrency | Thread confinement: one call thread owns all state. | Locks and `synchronized`. | Events cannot interleave, so there are no races and no deadlocks. |
| Callbacks from other threads | They only hand work to the call thread. | Handle in place. | Library callbacks must return quickly and must not touch state. |
| Timers and retries | Coroutine jobs in an owned scope. | Plain timers; `GlobalScope`. | A job can be cancelled cleanly and cannot outlive its owner. |
| State representation | One immutable `data class` (a snapshot) with an `enum` status. | Mutable fields and flags; a `sealed interface` with one class per state. | The snapshot crosses the bridge as one flat object, and a change is always a whole new value. |
| Transitions | A table of allowed status changes (`ConnectionTransitions`, `CallTransitions`), checked by the state store on every change. | Transitions spread through methods. | The table is data that can be read and tested, and no code can skip it. |
| Publishing state | `SnapshotStore`: only the owner can publish, the store sets the revision number, and listeners are called on the call thread for every change. | Public mutable state; `StateFlow`. | Only the owner can change the state, and a short-lived state such as `ENDED` is never skipped, which a conflating flow could do. |
| Resource release | `Releasable`: idempotent, never throws, reverse order, one path. | Cleanup written per exit path. | Cleanup always finishes, from any direction. |
| WebRTC factory lifetime | Kept for the life of the app. | Built for every call. | It is expensive and holds no camera or microphone. |
| Null handling | No `!!`; no `lateinit` for values that may be absent. | Assertions. | A crash is replaced by a compile-time check. |
| Dependencies | Through the constructor; built only in `AppContainer`. | Globals; objects created in place. | Classes stay replaceable and testable. |
| Context | The application context. | An activity. | An activity reference leaks a destroyed screen. |
| Errors | `AppError` with an `ErrorCode` enum shared with TypeScript. | Different exceptions per area. | One vocabulary on both sides. |
| Where exceptions are caught | At boundaries only. | `try` everywhere. | The core stays readable, and cancellation can travel. |
| Permission checks | Kotlin verifies before using camera or microphone. | Trust JavaScript. | The core does not trust its caller. |
| Event emission | One observer in the bridge module, tied to the module's life. | Emit from several classes. | No duplicate events after a reload. |
| Enumerations | Kotlin `enum class`. | Constant strings. | Kotlin enums are safe, unlike TypeScript enums. |
| Class naming | A role suffix: `Manager`, `Session`, `Controller`, `Router`, `Monitor`, `Policy`, `Codec`. | Free naming. | The same word always means the same kind of class. |
| Compiler warnings | Treated as errors for our own code. | Warnings allowed. | Warnings that do not fail the build pile up. |
| Kotlin linter | Not added yet. | ktlint or detekt now. | It must first be confirmed to work with this Gradle version. |

## 9. UI

| Decision | Choice | Alternatives considered | Reason |
|---|---|---|---|
| Structure | Tokens, primitives, feature components, screens. | Styles written per screen. | A change is made at the lowest level that covers it. |
| Colour tokens | A palette and semantic names on top of it. | Palette colours used directly. | A new theme changes only the mapping. |
| Scales | Fixed scales for spacing, radius and type. | Free values. | Everything aligns, and there is no debate between 14 and 16. |
| Token types | Primitives accept token names only. | Any colour or number. | A value outside the system does not compile. |
| Theme | One dark theme. | Light and dark; follow the system. | A call screen is video on dark; one theme halves visual checking. |
| Spacing between items | `Stack` with `gap`. | Margins on children. | Spacing is set once on the parent. |
| Primitives | Built when a screen first needs one. | All built up front. | No unused components. |
| Screen states | Every screen handles loading, empty, error and success. | Success only. | Missing states are the most common UI defect. |
| Local preview | Mirrored for the front camera only. | Always or never mirrored. | People expect a mirror of themselves, and the real world from the rear camera. |
| Camera off | A placeholder, driven by `media_state`. | A black rectangle. | The user understands what happened. |
| Orientation | Portrait only. | Rotation with a landscape layout. | Rotation recreates the screen and the video surfaces. |
| Screen during a call | Kept awake. Not implemented yet: see [Limitations](LIMITATIONS.md). | The system timeout. | The screen must not switch off during a call. |
| Colour meaning | Red for destructive, green for accept and connected, amber for in progress. | Free use. | Meaning stays predictable, and colour is never the only signal. |
| Accessibility | Touch targets of at least 48; required labels on icon buttons; text contrast 4.5 to 1. | Left for later. | Cheap to do from the start, costly to add afterwards. |
| Order of work | Function first, polish last. | Polish each screen as it is built. | Logic and look are separate, so polish cannot break behaviour. |

## 10. Process

| Decision | Choice | Alternatives considered | Reason |
|---|---|---|---|
| Milestone routine | Explain, build, verify, record, commit and push. | No fixed routine. | Every milestone ends in a known, working state. |
| Definition of done | Validates, runs on the right hardware, documented, pushed. | "It compiles". | Done means usable by someone else. |
| Order of milestones | Risk first: the first real call comes as early as the base allows. | Easy parts first. | Unknowns are found while there is time to react. |
| Base setup first | Tooling and rules before features. | Add lint rules at the end. | Rules added late mean hundreds of fixes at once. |
| If time runs short | Cut UI polish, then discovery, then ICE restart. Never the call, the controls, resource release or the deliverables. | Decide when it happens. | The order is decided calmly in advance. |
| Commit style | Conventional Commits. | Free-form messages. | The history reads as the story of how the app was built. |
| Branching | Small commits on `main`. | A branch and pull request per feature. | One developer; `main` always builds. |
| Pushes | One per milestone, with a description. | One at the end. | Progress is visible phase by phase. |
| APK | Published as a GitHub release. | Committed to the repository. | Binaries do not belong in Git history. |
