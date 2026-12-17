import { Vibration } from 'react-native';

import { createLogger } from '@/shared/utils';

const log = createLogger('Haptics');

/** Long enough to be felt, too short to be heard. */
const TAP_DURATION_MS = 10;

/**
 * A very short vibration that confirms a touch on an important control.
 *
 * Android needs the `android.permission.VIBRATE` permission in the manifest for
 * this. A phone without a vibration motor ignores the call.
 */
export function tapHaptic(): void {
  try {
    Vibration.vibrate(TAP_DURATION_MS);
  } catch (error: unknown) {
    // Feedback is a nicety. A failure here must never stop the action itself.
    log.warn('the vibration could not be played', { error });
  }
}
