import { useMutation } from '@tanstack/react-query';

/** A function of the native service that starts some work in Kotlin. */
export type NativeCommand<TArgs> = (args: TArgs) => Promise<void>;

export interface NativeCommandHandle<TArgs> {
  /** Sends the command. It returns nothing: the result arrives as a state snapshot. */
  readonly run: (args: TArgs) => void;
  /** True from the call until Kotlin has accepted or refused the command. */
  readonly isPending: boolean;
}

/**
 * Runs a native command as a TanStack mutation.
 *
 * The mutation gives every command the same pending flag and the same error path:
 * a refused command reaches `MutationCache.onError` in the query client, which logs
 * it and tells the user. So a screen hook needs no try/catch.
 *
 * `TArgs` defaults to `void`, which makes `run()` callable without an argument for
 * commands that take none.
 */
export function useNativeCommand<TArgs = void>(
  command: NativeCommand<TArgs>,
): NativeCommandHandle<TArgs> {
  const { mutate, isPending } = useMutation({ mutationFn: command });

  return { run: mutate, isPending };
}
