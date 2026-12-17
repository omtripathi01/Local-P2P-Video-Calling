import { useCallback } from 'react';

import { ROUTES, useAppNavigation } from '@/shared/navigation';

export interface HomeScreenActions {
  readonly openHost: () => void;
  readonly openJoin: () => void;
}

export interface HomeScreenModel {
  readonly actions: HomeScreenActions;
}

/** Everything the home screen needs. The screen itself only lays out components. */
export function useHomeScreen(): HomeScreenModel {
  const navigation = useAppNavigation();

  const openHost = useCallback(() => navigation.navigate(ROUTES.HOST_LOBBY), [navigation]);
  const openJoin = useCallback(() => navigation.navigate(ROUTES.CLIENT_CONNECT), [navigation]);

  return { actions: { openHost, openJoin } };
}
