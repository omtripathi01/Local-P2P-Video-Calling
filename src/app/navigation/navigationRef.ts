import { createNavigationContainerRef } from '@react-navigation/native';

import type { RootStackParamList } from '@/shared/navigation';

/**
 * Navigation from outside a screen.
 *
 * A screen navigates through `useAppNavigation`. This ref is for app-level code
 * that reacts to state and has no screen of its own, such as `useCallRouteSync`.
 * Check `isReady()` before use: the navigator mounts after the first render.
 */
export const navigationRef = createNavigationContainerRef<RootStackParamList>();
