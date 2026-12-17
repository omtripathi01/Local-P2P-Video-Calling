import { focusManager } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import type { AppStateStatus } from 'react-native';

function handleAppStateChange(status: AppStateStatus): void {
  focusManager.setFocused(status === 'active');
}

/**
 * Tells TanStack Query when the app returns to the foreground.
 *
 * React Native has no browser "window focus", so queries that should refresh on return
 * (permission status after a visit to Settings) need this signal.
 */
export function useAppFocusSync(): void {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => subscription.remove();
  }, []);
}
