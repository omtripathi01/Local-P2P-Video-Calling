import { selectIsPeerInRoom } from '@/features/connection/store/connection.selectors';
import { useConnectionStore } from '@/features/connection/store/connection.store';

/**
 * True while the other phone is in the room, on the Host and on the Client.
 *
 * Other features use it to decide whether something can be sent to the other
 * phone, for example a chat message.
 */
export function useIsPeerInRoom(): boolean {
  return useConnectionStore(selectIsPeerInRoom);
}
