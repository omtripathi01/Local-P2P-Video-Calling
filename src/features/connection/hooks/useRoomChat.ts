import { useCallback } from 'react';

import { useUnreadChatCount } from '@/features/chat';
import { useIsPeerInRoom } from '@/features/connection/hooks/useIsPeerInRoom';
import { ROUTES, useAppNavigation } from '@/shared/navigation';

export interface RoomChat {
  /** True while the other phone is in the room. The way to the chat is shown only then. */
  readonly isAvailable: boolean;
  /** Messages of the other phone that were not read yet. */
  readonly unreadCount: number;
  readonly open: () => void;
}

/**
 * The way from a lobby screen to the chat: whether it is open, how many messages
 * wait, and the action that opens it.
 *
 * The Host screen and the Join screen show the same row, so both read it here.
 */
export function useRoomChat(): RoomChat {
  const navigation = useAppNavigation();
  const isAvailable = useIsPeerInRoom();
  const unreadCount = useUnreadChatCount();

  const open = useCallback(() => navigation.navigate(ROUTES.CHAT), [navigation]);

  return { isAvailable, unreadCount, open };
}
