import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { RouteName } from '@/shared/navigation/routes';

/**
 * Parameters of every route. No route takes parameters yet, so the list is derived
 * from the route names and cannot fall out of step with them.
 */
export type RootStackParamList = Record<RouteName, undefined>;

export type AppNavigation = NativeStackNavigationProp<RootStackParamList>;
