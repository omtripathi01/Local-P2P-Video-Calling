import type { ReactElement } from 'react';
import { StatusBar } from 'react-native';

import { RootNavigator } from '@/app/navigation/RootNavigator';
import { AppProviders } from '@/app/providers/AppProviders';
import { useBootstrap } from '@/app/useBootstrap';
import { ToastHost } from '@/shared/ui';

/** Root component: providers, navigation and app-wide UI. It holds no feature logic. */
export function App(): ReactElement {
  useBootstrap();

  return (
    <AppProviders>
      <StatusBar barStyle="light-content" />
      <RootNavigator />
      <ToastHost />
    </AppProviders>
  );
}
