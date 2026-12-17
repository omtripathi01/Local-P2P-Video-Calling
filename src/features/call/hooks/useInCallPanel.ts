import { useCallback, useEffect, useState } from 'react';

import { useAutoHideControls } from '@/features/call/hooks/useAutoHideControls';
import { useControlsMotion } from '@/features/call/hooks/useControlsMotion';
import type { ControlsMotion } from '@/features/call/hooks/useControlsMotion';
import { useReactionPicker } from '@/features/call/hooks/useReactionPicker';
import type { InCallPhase } from '@/features/call/store/call.selectors';
import { useUnreadChatCount } from '@/features/chat';

export interface InCallControlsState {
  readonly isVisible: boolean;
  readonly motion: ControlsMotion;
  /** A tap on the video: it shows or hides the controls, or closes the open picker. */
  readonly onVideoTap: () => void;
  /** A touch on any control: the controls stay for another round. */
  readonly onTouch: () => void;
}

export interface InCallReactionsState {
  /** False while the call is not up: Kotlin would refuse the reaction. */
  readonly canReact: boolean;
  readonly isPickerOpen: boolean;
  readonly onTogglePicker: () => void;
  readonly onPick: (emoji: string) => void;
}

export interface InCallChatState {
  readonly isOpen: boolean;
  /** Messages of the other phone that arrived while the chat was closed. */
  readonly unreadCount: number;
  readonly onOpen: () => void;
  readonly onClose: () => void;
}

export interface InCallPanelModel {
  readonly controls: InCallControlsState;
  readonly reactions: InCallReactionsState;
  readonly chat: InCallChatState;
}

/**
 * What the in-call panel shows besides the call itself: whether the controls are
 * on screen, the reaction picker and the chat sheet.
 *
 * This is state of the screen only (which things are open), so it lives here and
 * not in a store. It is a hook of the panel and not part of `useCallScreen`,
 * because the timer behind the controls must run only while there are controls.
 */
export function useInCallPanel(phase: InCallPhase): InCallPanelModel {
  const canReact = phase === 'active';
  const picker = useReactionPicker({ canReact });
  const [isChatOpen, setIsChatOpen] = useState(false);
  const unreadCount = useUnreadChatCount();
  // The controls stay while the user needs them: the call is not up, or
  // something that was opened from a control is still open.
  const isPinned = phase !== 'active' || picker.isOpen || isChatOpen;
  const { isVisible, toggle, keepVisible } = useAutoHideControls({ isPinned });
  const controlsMotion = useControlsMotion(isVisible);

  // A message arrived while the controls were hidden. They come back, so the
  // count on the chat button is seen. This runs again for every further message.
  useEffect(() => {
    if (unreadCount > 0) {
      keepVisible();
    }
  }, [unreadCount, keepVisible]);

  const { close: closePicker, isOpen: isPickerOpen } = picker;
  const handleVideoTap = useCallback((): void => {
    // With the picker open, a tap beside it means "never mind".
    if (isPickerOpen) {
      closePicker();
      return;
    }
    toggle();
  }, [isPickerOpen, closePicker, toggle]);
  const openChat = useCallback((): void => {
    // One thing at a time above the controls.
    closePicker();
    setIsChatOpen(true);
  }, [closePicker]);
  const closeChat = useCallback((): void => setIsChatOpen(false), []);

  return {
    controls: {
      isVisible,
      motion: controlsMotion,
      onVideoTap: handleVideoTap,
      onTouch: keepVisible,
    },
    reactions: {
      canReact,
      isPickerOpen,
      onTogglePicker: picker.toggle,
      onPick: picker.pick,
    },
    chat: { isOpen: isChatOpen, unreadCount, onOpen: openChat, onClose: closeChat },
  };
}
