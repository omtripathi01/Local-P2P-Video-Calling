import { useIsFocused } from '@react-navigation/native';
import { useCallback } from 'react';

import { useChatPanel } from '@/features/chat/hooks/useChatPanel';
import type { ChatPanelActions, ChatPanelState } from '@/features/chat/hooks/useChatPanel';
import { useAppNavigation } from '@/shared/navigation';
import { useKeyboardHeight } from '@/shared/ui';

export interface ChatScreenState extends ChatPanelState {
  /** The room the on-screen keyboard takes, or 0. The screen leaves this much free at the bottom. */
  readonly keyboardHeight: number;
}

export interface ChatScreenActions extends ChatPanelActions {
  readonly goBack: () => void;
}

export interface ChatScreenModel {
  readonly state: ChatScreenState;
  readonly actions: ChatScreenActions;
}

/**
 * Everything the chat screen needs. The screen itself only lays out components.
 *
 * The chat counts as open only while this screen has the focus. When a call
 * starts, the call screen covers it, and a message that arrives then is unread.
 */
export function useChatScreen(): ChatScreenModel {
  const navigation = useAppNavigation();
  const isFocused = useIsFocused();
  const { state, actions } = useChatPanel(isFocused);
  const keyboardHeight = useKeyboardHeight();

  const goBack = useCallback(() => navigation.goBack(), [navigation]);

  return {
    state: { ...state, keyboardHeight },
    actions: { ...actions, goBack },
  };
}
