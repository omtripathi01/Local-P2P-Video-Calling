import { selectIsCallOngoing } from '@/features/call/store/call.selectors';
import { useCallStore } from '@/features/call/store/call.store';

/**
 * True from the first ring until the call is over. The app layer uses it to show
 * and hide the call screen, so no feature has to navigate to it.
 */
export function useIsCallOngoing(): boolean {
  return useCallStore(selectIsCallOngoing);
}
