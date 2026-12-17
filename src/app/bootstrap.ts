import { startCallSync, startReactionSync } from '@/features/call';
import { startChatSync } from '@/features/chat';
import { startConnectionSync, startDiscoverySync } from '@/features/connection';
import type { Unsubscribe } from '@/shared/types';
import { createLogger } from '@/shared/utils';

const log = createLogger('App');

/**
 * Connects application-level subscriptions. Called once, from the root component.
 *
 * It returns a cleanup function, so a reload during development removes the old
 * subscriptions before new ones are added. Without it, every reload would add one
 * more listener and each event would be handled several times.
 */
export function bootstrap(): Unsubscribe {
  const subscriptions: Unsubscribe[] = [
    startConnectionSync(),
    startCallSync(),
    startDiscoverySync(),
    startChatSync(),
    startReactionSync(),
  ];
  log.info('started');

  return () => {
    subscriptions.forEach(unsubscribe => unsubscribe());
    log.info('stopped');
  };
}
