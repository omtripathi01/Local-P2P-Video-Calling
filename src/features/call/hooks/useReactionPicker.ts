import { useCallback, useEffect, useState } from 'react';
import { BackHandler } from 'react-native';

import { sendReaction, useNativeCommand } from '@/native';

export interface ReactionPickerOptions {
  /** Kotlin accepts a reaction only while the call is up. */
  readonly canReact: boolean;
}

export interface ReactionPicker {
  readonly isOpen: boolean;
  readonly toggle: () => void;
  readonly close: () => void;
  /** Sends the emoji to the other phone and closes the picker. */
  readonly pick: (emoji: string) => void;
}

/** The Android back button closes the open picker. It must not do anything else. */
function useBackToClose(isOpen: boolean, close: () => void): void {
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      // "true" tells Android that the press is used up.
      return true;
    });

    return () => subscription.remove();
  }, [isOpen, close]);
}

/**
 * The row of emojis above the call controls.
 *
 * Nothing is drawn here when an emoji is picked. Kotlin reports every reaction
 * back, also this phone's own, and the floating emoji is drawn from that report.
 * So this phone shows an emoji only when it really went out.
 */
export function useReactionPicker({ canReact }: ReactionPickerOptions): ReactionPicker {
  const [isOpen, setIsOpen] = useState(false);
  const { run: runSendReaction } = useNativeCommand(sendReaction);

  // The link dropped while the picker was open. Closing it here, and not only
  // hiding it, means it does not jump back open when the call returns.
  if (!canReact && isOpen) {
    setIsOpen(false);
  }

  const toggle = useCallback((): void => setIsOpen(current => !current), []);
  const close = useCallback((): void => setIsOpen(false), []);
  const pick = useCallback(
    (emoji: string): void => {
      runSendReaction(emoji);
      setIsOpen(false);
    },
    [runSendReaction],
  );
  useBackToClose(isOpen, close);

  return { isOpen: isOpen && canReact, toggle, close, pick };
}
