import { useCallback } from 'react';
import { useShallow } from 'zustand/react/shallow';

import {
  selectHostLobbyView,
  selectHostScreenStatus,
} from '@/features/connection/store/connection.selectors';
import type { HostLobbyView } from '@/features/connection/store/connection.selectors';
import { useConnectionStore } from '@/features/connection/store/connection.store';
import { startLocalServer, stopLocalServer, useNativeCommand } from '@/native';
import type { ConnectionStatus } from '@/native';
import { useAppNavigation } from '@/shared/navigation';

export interface HostLobbyScreenState {
  readonly status: ConnectionStatus;
  readonly view: HostLobbyView;
  /** True while Kotlin has not yet answered the command. */
  readonly isStarting: boolean;
  readonly isStopping: boolean;
}

export interface HostLobbyScreenActions {
  readonly start: () => void;
  readonly stop: () => void;
  readonly goBack: () => void;
}

export interface HostLobbyScreenModel {
  readonly state: HostLobbyScreenState;
  readonly actions: HostLobbyScreenActions;
}

/**
 * Everything the Host lobby needs.
 *
 * The screen is a mirror: it shows the state held in Kotlin and sends commands.
 * It never sets the state itself, and leaving the screen does not stop hosting.
 */
export function useHostLobbyScreen(): HostLobbyScreenModel {
  const navigation = useAppNavigation();
  const status = useConnectionStore(selectHostScreenStatus);
  const view = useConnectionStore(useShallow(selectHostLobbyView));
  const { run: runStart, isPending: isStarting } = useNativeCommand(startLocalServer);
  const { run: runStop, isPending: isStopping } = useNativeCommand(stopLocalServer);

  // The wrappers keep the press event of a button out of the command's arguments.
  const start = useCallback(() => runStart(), [runStart]);
  const stop = useCallback(() => runStop(), [runStop]);
  const goBack = useCallback(() => navigation.goBack(), [navigation]);

  return {
    state: { status, view, isStarting, isStopping },
    actions: { start, stop, goBack },
  };
}
