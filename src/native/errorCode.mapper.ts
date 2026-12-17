import { ERROR_CODE, isErrorCode } from '@/shared/errors';
import type { ErrorCode } from '@/shared/errors';

/**
 * Turns an error code from Kotlin into one this app knows.
 *
 * A code that only a newer native side knows becomes E_UNKNOWN, so every screen
 * still has a message to show.
 */
export function toErrorCode(value: string): ErrorCode {
  return isErrorCode(value) ? value : ERROR_CODE.E_UNKNOWN;
}
