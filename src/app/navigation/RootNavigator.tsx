import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { ReactElement } from 'react';

import { ClientConnectScreen, HomeScreen, HostLobbyScreen } from '@/features/connection';
import { ROUTES } from '@/shared/navigation';
import type { RootStackParamList } from '@/shared/navigation';

const RootStack = createNativeStackNavigator<RootStackParamList>();

const SCREEN_OPTIONS = { headerShown: false } as const;

/** Maps every route name to its screen. The only place that knows all screens. */
export function RootNavigator(): ReactElement {
  return (
    <RootStack.Navigator initialRouteName={ROUTES.HOME} screenOptions={SCREEN_OPTIONS}>
      <RootStack.Screen name={ROUTES.HOME} component={HomeScreen} />
      <RootStack.Screen name={ROUTES.HOST_LOBBY} component={HostLobbyScreen} />
      <RootStack.Screen name={ROUTES.CLIENT_CONNECT} component={ClientConnectScreen} />
    </RootStack.Navigator>
  );
}
