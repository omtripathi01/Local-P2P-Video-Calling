import { NavigationContainer } from '@react-navigation/native';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactElement, ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { navigationRef } from '@/app/navigation/navigationRef';
import { navigationTheme } from '@/app/navigation/navigationTheme';
import { AppErrorBoundary } from '@/app/providers/AppErrorBoundary';
import { queryClient } from '@/app/providers/queryClient';
import { useAppFocusSync } from '@/app/providers/useAppFocusSync';

export interface AppProvidersProps {
  readonly children: ReactNode;
}

/**
 * Everything the app needs around it, in one place.
 *
 * The safe-area provider is outermost because the error fallback also uses it.
 */
export function AppProviders({ children }: AppProvidersProps): ReactElement {
  useAppFocusSync();

  return (
    <SafeAreaProvider>
      <AppErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <NavigationContainer ref={navigationRef} theme={navigationTheme}>
            {children}
          </NavigationContainer>
        </QueryClientProvider>
      </AppErrorBoundary>
    </SafeAreaProvider>
  );
}
