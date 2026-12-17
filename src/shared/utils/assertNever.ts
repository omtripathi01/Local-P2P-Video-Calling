/**
 * Put this in the default branch of a switch over a union.
 * If a new member is added and not handled, the call stops compiling.
 */
export function assertNever(value: never): never {
  throw new Error(`Unhandled case: ${JSON.stringify(value)}`);
}
