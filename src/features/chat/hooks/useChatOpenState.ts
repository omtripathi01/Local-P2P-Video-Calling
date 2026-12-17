import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import type { AppStateStatus } from 'react-native';

import { setChatOpen, useNativeCommand } from '@/native';

const ACTIVE_STATE: AppStateStatus = 'active';

/** True while the app is in front. Behind the lock screen or another app nobody reads the chat. */
function useIsAppActive(): boolean {
  const [isActive, setIsActive] = useState(() => AppState.currentState === ACTIVE_STATE);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', status => {
      setIsActive(status === ACTIVE_STATE);
    });

    return () => subscription.remove();
  }, []);

  return isActive;
}

/**
 * Tells Kotlin while the conversation is in front of the user.
 *
 * Kotlin counts a message as unread only when it arrives while the chat is closed,
 * and it sets the count to zero when the chat opens. The chat screen and the chat
 * sheet both use this hook, so "open" means the same in both places.
 *
 * `isShown` is true while the screen has the focus or the sheet is visible. The
 * cleanup also runs on unmount, so the chat can never stay "open" by mistake.
 */
export function useChatOpenState(isShown: boolean): void {
  const { run: runSetChatOpen } = useNativeCommand(setChatOpen);
  const isAppActive = useIsAppActive();
  const isOpen = isShown && isAppActive;

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    runSetChatOpen(true);

    return () => runSetChatOpen(false);
  }, [isOpen, runSetChatOpen]);
}
