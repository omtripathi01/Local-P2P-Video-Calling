import { useIsFocused } from '@react-navigation/native';
import { useCallback } from 'react';

import { ROUTES, useAppNavigation } from '@/shared/navigation';

export interface HomeScreenState {
  /**
   * True while the home screen is the one the user sees. It stays mounted under
   * every other screen, so its looping animation runs only while this is true.
   */
  readonly isFocused: boolean;
}

export interface HomeScreenActions {
  readonly openHost: () => void;
  readonly openJoin: () => void;
}

export interface HomeScreenModel {
  readonly state: HomeScreenState;
  readonly actions: HomeScreenActions;
}

/** Everything the home screen needs. The screen itself only lays out components. */
export function useHomeScreen(): HomeScreenModel {
  const navigation = useAppNavigation();
  const isFocused = useIsFocused();

  const openHost = useCallback(() => navigation.navigate(ROUTES.HOST_LOBBY), [navigation]);
  const openJoin = useCallback(() => navigation.navigate(ROUTES.CLIENT_CONNECT), [navigation]);

  return { state: { isFocused }, actions: { openHost, openJoin } };
}
