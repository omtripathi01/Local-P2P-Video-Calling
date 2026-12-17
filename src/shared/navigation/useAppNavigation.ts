import { useNavigation } from '@react-navigation/native';

import type { AppNavigation } from '@/shared/navigation/navigation.types';

/** Typed access to navigation. Hooks use this in place of `useNavigation`. */
export function useAppNavigation(): AppNavigation {
  return useNavigation<AppNavigation>();
}
