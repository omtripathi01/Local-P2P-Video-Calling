import { useCallback, useEffect, useState } from 'react';

import { motion } from '@/shared/theme';

export interface AutoHideControlsOptions {
  /**
   * While true the controls stay on screen and the countdown does not run. Used
   * while the user needs them: the call is not up yet, or a picker or a sheet
   * that belongs to a control is open.
   */
  readonly isPinned: boolean;
}

export interface AutoHideControls {
  readonly isVisible: boolean;
  /** A tap on the video: it shows hidden controls and hides visible ones. */
  readonly toggle: () => void;
  /**
   * Shows the controls and starts the countdown again from zero. For a touch on
   * a control, and for news the user should see on one (a new chat message).
   */
  readonly keepVisible: () => void;
}

/**
 * Decides when the call controls are on screen.
 *
 * They are shown at the start, leave after `motion.controlsAutoHide` without a
 * touch, and come back with a tap. The video is the reason for the call, so the
 * controls give the picture back as soon as they are not needed.
 */
export function useAutoHideControls({ isPinned }: AutoHideControlsOptions): AutoHideControls {
  const [isVisible, setIsVisible] = useState(true);
  // Counts the reasons to keep the controls. A new number starts a new countdown.
  const [keepCount, setKeepCount] = useState(0);

  // A reason to pin can start while the controls are hidden, for example when the
  // link drops. Showing them in the same render avoids one frame without them,
  // and they are still shown when the reason ends.
  if (isPinned && !isVisible) {
    setIsVisible(true);
  }

  useEffect(() => {
    if (!isVisible || isPinned) {
      return undefined;
    }
    const timer = setTimeout(() => setIsVisible(false), motion.controlsAutoHide);

    return () => clearTimeout(timer);
  }, [isVisible, isPinned, keepCount]);

  const toggle = useCallback((): void => {
    // Pinned controls cannot be hidden: the user would lose the thing they are using.
    if (!isPinned) {
      setIsVisible(current => !current);
    }
  }, [isPinned]);
  const keepVisible = useCallback((): void => {
    setIsVisible(true);
    setKeepCount(count => count + 1);
  }, []);

  return { isVisible: isVisible || isPinned, toggle, keepVisible };
}
