import { AppError, isAppError } from '@/shared/errors/AppError';
import { ERROR_CODE, isErrorCode } from '@/shared/errors/errorCodes';

const FALLBACK_MESSAGE = 'Unexpected error';

function readMessage(value: object): string {
  if ('message' in value && typeof value.message === 'string') {
    return value.message;
  }
  return FALLBACK_MESSAGE;
}

/**
 * Turns anything that was thrown or rejected into an AppError, so the rest of
 * the app handles one error type. A rejected native promise arrives as an
 * object with a string `code`; a known code is kept, anything else is E_UNKNOWN.
 */
export function toAppError(value: unknown): AppError {
  if (isAppError(value)) {
    return value;
  }
  if (typeof value === 'object' && value !== null) {
    const code = 'code' in value && isErrorCode(value.code) ? value.code : ERROR_CODE.E_UNKNOWN;
    return new AppError(code, readMessage(value), value);
  }
  const message = typeof value === 'string' ? value : FALLBACK_MESSAGE;
  return new AppError(ERROR_CODE.E_UNKNOWN, message, value);
}
