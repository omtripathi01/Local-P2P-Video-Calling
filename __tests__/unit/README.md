# Unit tests

No test cases exist yet. This folder is a placeholder so that the first test has an agreed home.

## What belongs here

Tests for one unit in isolation: a pure function, a parser, a mapper, a selector or a store factory. A unit test does not render a screen and does not call native code.

## Conventions

- File name: `<name>.test.ts` (or `<name>.test.tsx` for a component).
- The folder mirrors `src/`. The test for `src/shared/utils/toAppError.ts` is `__tests__/unit/shared/utils/toAppError.test.ts`.
- Imports use the `@/` alias, the same as application code.
- Run with `npm test`.

## Natural first targets

These are pure functions with clear inputs and outputs:

- Validators and parsers for user input (IP address, port, room ID).
- `toAppError`, which turns anything thrown into one error shape.
- The snapshot store factory, including the rule that an older revision is ignored.
- Mappers that convert native wire types into domain types.
- Selectors.

Kotlin unit tests live in `android/app/src/test/java/com/localcall/`. The natural first targets there are the state machine `reduce` function and the signaling codec.
