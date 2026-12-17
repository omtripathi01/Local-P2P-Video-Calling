import { useChatComposer } from '@/features/chat/hooks/useChatComposer';
import { useChatOpenState } from '@/features/chat/hooks/useChatOpenState';
import { selectIsChatAvailable, selectMessages } from '@/features/chat/store/chat.selectors';
import { useChatStore } from '@/features/chat/store/chat.store';
import type { ChatMessage } from '@/native';

export interface ChatPanelState {
  /** Oldest first, as Kotlin publishes them. */
  readonly messages: readonly ChatMessage[];
  readonly text: string;
  readonly canSend: boolean;
  /** False while there is no second phone in the room. Nothing can be sent then. */
  readonly isAvailable: boolean;
}

export interface ChatPanelActions {
  readonly changeText: (text: string) => void;
  readonly send: () => void;
}

export interface ChatPanelModel {
  readonly state: ChatPanelState;
  readonly actions: ChatPanelActions;
}

/**
 * Everything the conversation needs: the messages, the text being written and
 * the send command. The chat screen and the chat sheet show the same panel, so
 * both get their data from this one hook.
 *
 * `isShown` says whether the user can see the panel right now. While it is true
 * Kotlin treats arriving messages as read.
 */
export function useChatPanel(isShown: boolean): ChatPanelModel {
  useChatOpenState(isShown);
  const messages = useChatStore(selectMessages);
  const isAvailable = useChatStore(selectIsChatAvailable);
  const { text, canSend, changeText, send } = useChatComposer(isAvailable);

  return {
    state: { messages, text, canSend, isAvailable },
    actions: { changeText, send },
  };
}
