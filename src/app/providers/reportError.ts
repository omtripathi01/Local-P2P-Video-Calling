import { ERROR_MESSAGES } from '@/shared/constants';
import { toAppError } from '@/shared/errors';
import { showToast } from '@/shared/ui';
import { createLogger } from '@/shared/utils';

const log = createLogger('Error');

/**
 * The single path for a failed command or query: log it, then tell the user.
 *
 * The user sees the text mapped from the error code. The raw message goes to the log.
 */
export function reportError(error: unknown): void {
  const appError = toAppError(error);

  log.error(appError.message, appError, { code: appError.code });
  showToast(ERROR_MESSAGES[appError.code], 'danger');
}
