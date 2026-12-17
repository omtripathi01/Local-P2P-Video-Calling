const MIN_DIGITS = 2;

function pad(value: number): string {
  return String(value).padStart(MIN_DIGITS, '0');
}

/**
 * The time of day of a moment as "hh:mm" on a 24-hour clock, for example "09:05".
 * The moment is given in milliseconds since 1970 and is shown in the time zone of
 * this phone.
 */
export function formatClockTime(timestampMs: number): string {
  const date = new Date(timestampMs);

  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
