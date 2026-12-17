import { useSyncExternalStore } from 'react';

import { navigationRef } from '@/app/navigation/navigationRef';
import type { Unsubscribe } from '@/shared/types';

function subscribeToReady(onReady: () => void): Unsubscribe {
  return navigationRef.addListener('ready', onReady);
}

function getIsReady(): boolean {
  return navigationRef.isReady();
}

/**
 * True once the navigator can take commands.
 *
 * Readiness lives outside React, in the navigation container. `useSyncExternalStore`
 * reads it during render and again after subscribing, so the moment between the
 * two cannot be missed.
 */
export function useNavigationReady(): boolean {
  return useSyncExternalStore(subscribeToReady, getIsReady);
}
