import { useEffect, useState } from 'react';

const TICK_MS = 1000;

/**
 * Counts the seconds of a call.
 *
 * It returns null while `isRunning` is false. The count starts at 0 when
 * `isRunning` turns true, goes on for as long as it stays true, and is dropped
 * when it turns false.
 *
 * Each value is the difference between two clock readings, not a number of ticks.
 * Android slows timers down while the app is in the background, and a count of
 * ticks would then fall behind.
 *
 * The count starts when this screen sees the call come up. The start time is not
 * part of the call state that Kotlin sends, so a reload of the JavaScript runtime
 * during a call starts the count again.
 */
export function useCallDuration(isRunning: boolean): number | null {
  const [seconds, setSeconds] = useState<number | null>(null);

  useEffect(() => {
    if (!isRunning) {
      return undefined;
    }
    const startedAt = Date.now();
    setSeconds(0);
    const timer = setInterval(() => {
      setSeconds(Math.floor((Date.now() - startedAt) / TICK_MS));
    }, TICK_MS);

    return () => {
      clearInterval(timer);
      setSeconds(null);
    };
  }, [isRunning]);

  return seconds;
}
