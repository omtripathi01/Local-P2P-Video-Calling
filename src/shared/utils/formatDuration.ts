const SECONDS_PER_MINUTE = 60;
const MIN_DIGITS = 2;

function pad(value: number): string {
  return String(value).padStart(MIN_DIGITS, '0');
}

/**
 * A length of time as "mm:ss", for example 75 seconds as "01:15".
 * Minutes keep counting past 59, so an hour and a half reads "90:00".
 */
export function formatDuration(totalSeconds: number): string {
  const wholeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(wholeSeconds / SECONDS_PER_MINUTE);
  const seconds = wholeSeconds % SECONDS_PER_MINUTE;

  return `${pad(minutes)}:${pad(seconds)}`;
}
