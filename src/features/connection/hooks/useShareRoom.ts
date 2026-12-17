import { useCallback } from 'react';
import { Share } from 'react-native';

import type { HostLobbyView } from '@/features/connection/store/connection.selectors';
import { STRINGS } from '@/shared/constants';
import { createLogger } from '@/shared/utils';

const log = createLogger('Connection');

function logShareFailure(error: unknown): void {
  log.warn('could not open the share sheet', { error });
}

/** The text that is shared, or null while there is no open room to tell about. */
function toShareMessage(view: HostLobbyView): string | null {
  if (view.kind !== 'waiting' && view.kind !== 'connected') {
    return null;
  }
  if (view.roomId === null) {
    return null;
  }
  const fallback = STRINGS.common.notAvailable;

  return STRINGS.hostLobby.shareMessage({
    roomId: view.roomId,
    address: view.address ?? fallback,
    port: view.port === null ? fallback : String(view.port),
  });
}

/**
 * Returns the action that hands the room details to Android's share sheet.
 *
 * The details leave the phone only through the app the user picks there, for
 * example a messenger. A closed share sheet is not an error, and a share sheet
 * that cannot open is no reason to interrupt: the details stay on the screen.
 */
export function useShareRoom(view: HostLobbyView): () => void {
  return useCallback(() => {
    const message = toShareMessage(view);

    if (message !== null) {
      Share.share({ message }).catch(logShareFailure);
    }
  }, [view]);
}
