import { APP_CONFIG } from '@/shared/constants';
import type { IpAddress, Port, RoomId } from '@/shared/types';

/**
 * The only place that creates `IpAddress`, `Port` and `RoomId` values.
 *
 * Each function checks the text and returns the branded value, or null when the
 * text is not valid. The `as` casts below are safe because the check stands
 * directly before them.
 */

/** One part of an IPv4 address: 0 to 255, without leading zeros. */
const IPV4_PART = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;
const IPV4_PART_COUNT = 4;

const PORT_TEXT = /^\d{1,5}$/;
const MIN_PORT = 1;
const MAX_PORT = 65535;

export function parseIpAddress(text: string): IpAddress | null {
  const value = text.trim();
  const parts = value.split('.');
  const isValid = parts.length === IPV4_PART_COUNT && parts.every(part => IPV4_PART.test(part));

  return isValid ? (value as IpAddress) : null;
}

/** For a port that is already a number, such as one received from native code. */
export function toPort(value: number): Port | null {
  const isValid = Number.isInteger(value) && value >= MIN_PORT && value <= MAX_PORT;

  return isValid ? (value as Port) : null;
}

export function parsePort(text: string): Port | null {
  const value = text.trim();

  return PORT_TEXT.test(value) ? toPort(Number(value)) : null;
}

/** Accepts lower case and surrounding spaces, and returns the code in its one stored form. */
export function parseRoomId(text: string): RoomId | null {
  const value = text.trim().toUpperCase();
  const isValid =
    value.length === APP_CONFIG.roomIdLength &&
    [...value].every(char => APP_CONFIG.roomIdAlphabet.includes(char));

  return isValid ? (value as RoomId) : null;
}
