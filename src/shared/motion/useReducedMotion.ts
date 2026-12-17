import { useEffect } from 'react';
import { AccessibilityInfo } from 'react-native';
import { create } from 'zustand';

import { createLogger } from '@/shared/utils';

interface ReducedMotionState {
  readonly isReduced: boolean;
}

const log = createLogger('Motion');

const useReducedMotionStore = create<ReducedMotionState>()(() => ({ isReduced: false }));

const selectIsReduced = (state: ReducedMotionState): boolean => state.isReduced;

let isWatching = false;

function applySetting(isReduced: boolean): void {
  useReducedMotionStore.setState({ isReduced });
}

/**
 * Reads the system setting once and then follows its changes.
 *
 * There is one listener for the whole app, and it is never removed: many
 * components ask this question, and a listener per component would be waste.
 */
function watchSystemSetting(): void {
  if (isWatching) {
    return;
  }
  isWatching = true;
  AccessibilityInfo.isReduceMotionEnabled()
    .then(applySetting)
    .catch((error: unknown) => {
      // Not fatal: animations stay on, which is the default.
      log.warn('could not read the reduce-motion setting', { error });
    });
  AccessibilityInfo.addEventListener('reduceMotionChanged', applySetting);
}

/**
 * True when the user asked the system to remove animations ("Remove animations"
 * in Android's accessibility settings). Looping and travelling animations must
 * stop then. A short fade may stay.
 */
export function useReducedMotion(): boolean {
  useEffect(watchSystemSetting, []);

  return useReducedMotionStore(selectIsReduced);
}
