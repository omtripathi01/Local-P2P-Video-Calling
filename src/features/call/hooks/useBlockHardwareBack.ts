import { useEffect } from 'react';
import { BackHandler } from 'react-native';

/** Returning true tells Android that the press was handled, so nothing else acts on it. */
function consumeBackPress(): boolean {
  return true;
}

/**
 * Turns the Android back button off while the screen is mounted.
 *
 * A call screen must close only when the call is over. Leaving it with "back"
 * would hide a call that is still running.
 */
export function useBlockHardwareBack(): void {
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', consumeBackPress);

    return () => subscription.remove();
  }, []);
}
