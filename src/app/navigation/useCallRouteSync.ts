import { useEffect } from 'react';

import { navigationRef } from '@/app/navigation/navigationRef';
import { useNavigationReady } from '@/app/navigation/useNavigationReady';
import { useIsCallOngoing } from '@/features/call';
import { ROUTES } from '@/shared/navigation';
import { createLogger } from '@/shared/utils';

const log = createLogger('Navigation');

/** The call route is never the first route, so there is normally a screen to return to. */
function closeCallScreen(): void {
  if (navigationRef.canGoBack()) {
    navigationRef.goBack();
  } else {
    navigationRef.navigate(ROUTES.HOME);
  }
}

/**
 * Shows the call screen while a call is ongoing and closes it when the call is over.
 *
 * This is the only code that navigates to or from the call route. No screen does
 * it, so the screen on display cannot disagree with the call state in Kotlin:
 * an incoming call opens the screen on the Host with no user action, and a call
 * ended by the other phone closes it on this one. After a JavaScript reload during
 * a call, the first snapshot opens the screen again.
 */
export function useCallRouteSync(): void {
  const isCallOngoing = useIsCallOngoing();
  const isNavigationReady = useNavigationReady();

  useEffect(() => {
    if (!isNavigationReady) {
      return;
    }
    const isOnCallRoute = navigationRef.getCurrentRoute()?.name === ROUTES.CALL;

    if (isCallOngoing && !isOnCallRoute) {
      log.info('a call is ongoing, opening the call screen');
      navigationRef.navigate(ROUTES.CALL);
    } else if (!isCallOngoing && isOnCallRoute) {
      log.info('the call is over, closing the call screen');
      closeCallScreen();
    }
  }, [isCallOngoing, isNavigationReady]);
}
