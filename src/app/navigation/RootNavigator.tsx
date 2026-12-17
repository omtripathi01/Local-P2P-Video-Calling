import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { ReactElement } from 'react';

import { useCallRouteSync } from '@/app/navigation/useCallRouteSync';
import { CallScreen } from '@/features/call';
import { ChatScreen } from '@/features/chat';
import { ClientConnectScreen, HomeScreen, HostLobbyScreen } from '@/features/connection';
import { ROUTES } from '@/shared/navigation';
import type { RootStackParamList } from '@/shared/navigation';

const RootStack = createNativeStackNavigator<RootStackParamList>();

const SCREEN_OPTIONS = { headerShown: false } as const;

/**
 * The call screen fades in over whatever screen the user is on, and it cannot be
 * swiped away: it closes only when the call is over.
 */
const CALL_SCREEN_OPTIONS = { animation: 'fade', gestureEnabled: false } as const;

/** The chat rises from the bottom, like a sheet, so it reads as a layer on top of the room. */
const CHAT_SCREEN_OPTIONS = { animation: 'slide_from_bottom' } as const;

/** Maps every route name to its screen. The only place that knows all screens. */
export function RootNavigator(): ReactElement {
  useCallRouteSync();

  return (
    <RootStack.Navigator initialRouteName={ROUTES.HOME} screenOptions={SCREEN_OPTIONS}>
      <RootStack.Screen name={ROUTES.HOME} component={HomeScreen} />
      <RootStack.Screen name={ROUTES.HOST_LOBBY} component={HostLobbyScreen} />
      <RootStack.Screen name={ROUTES.CLIENT_CONNECT} component={ClientConnectScreen} />
      <RootStack.Screen name={ROUTES.CHAT} component={ChatScreen} options={CHAT_SCREEN_OPTIONS} />
      <RootStack.Screen name={ROUTES.CALL} component={CallScreen} options={CALL_SCREEN_OPTIONS} />
    </RootStack.Navigator>
  );
}
