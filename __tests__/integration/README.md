# Integration tests

No test cases exist yet. This folder is a placeholder so that the first test has an agreed home.

## What belongs here

Tests for several units working together on the JavaScript side, with the native module replaced by a fake. Examples:

- A screen hook together with its store and its action hook.
- The startup routine: subscribe to events, fetch the snapshot, write into the stores, clean up.
- A native command from the hook through the command helper to the error handler.
- The navigator showing the right screens for a given call state.

A test that needs a real device or a real native module does not belong here. See `e2e/`.

## Conventions

- File name: `<name>.test.ts` or `<name>.test.tsx`.
- The folder mirrors `src/`.
- Imports use the `@/` alias, the same as application code.
- The native module is faked at the service boundary in `src/native/`, never deeper.
- Run with `npm test`.
