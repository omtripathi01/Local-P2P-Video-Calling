import type { ErrorCode } from '@/shared/errors/errorCodes';

/**
 * The one error type the app works with. Users see text mapped from `code`;
 * `message` and `cause` are for the log.
 */
export class AppError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string, cause?: unknown) {
    super(message);
    // Keeps `instanceof AppError` reliable if classes are compiled down for the JS engine.
    Object.setPrototypeOf(this, new.target.prototype);
    this.name = 'AppError';
    this.code = code;
    this.cause = cause;
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError;
}
