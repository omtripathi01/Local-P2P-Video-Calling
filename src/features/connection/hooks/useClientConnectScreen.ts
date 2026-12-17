import { useCallback } from 'react';
import { useShallow } from 'zustand/react/shallow';

import type { ConnectFormFields } from '@/features/connection/connection.types';
import { useConnectForm } from '@/features/connection/hooks/useConnectForm';
import { selectClientConnectView } from '@/features/connection/store/connection.selectors';
import type { ClientConnectView } from '@/features/connection/store/connection.selectors';
import { selectStatus, useConnectionStore } from '@/features/connection/store/connection.store';
import { connectToHost, disconnectFromHost, useNativeCommand } from '@/native';
import type { ConnectionStatus } from '@/native';
import { useAppNavigation } from '@/shared/navigation';

export interface ClientConnectScreenState {
  readonly status: ConnectionStatus;
  readonly view: ClientConnectView;
  readonly form: ConnectFormFields;
  /** True when address, port and room code are all valid. */
  readonly canConnect: boolean;
  /** True while Kotlin has not yet answered the command. */
  readonly isConnecting: boolean;
  readonly isDisconnecting: boolean;
}

export interface ClientConnectScreenActions {
  readonly changeIp: (text: string) => void;
  readonly changePort: (text: string) => void;
  readonly changeRoomId: (text: string) => void;
  readonly connect: () => void;
  readonly disconnect: () => void;
  readonly goBack: () => void;
}

export interface ClientConnectScreenModel {
  readonly state: ClientConnectScreenState;
  readonly actions: ClientConnectScreenActions;
}

/**
 * Everything the Join screen needs.
 *
 * Two kinds of state meet here. The text in the form belongs to this screen only,
 * so it is `useState` (inside `useConnectForm`). The connection belongs to Kotlin,
 * so it is read from the store and changed only by a command.
 */
export function useClientConnectScreen(): ClientConnectScreenModel {
  const navigation = useAppNavigation();
  const status = useConnectionStore(selectStatus);
  const view = useConnectionStore(useShallow(selectClientConnectView));
  const form = useConnectForm();
  const { run: runConnect, isPending: isConnecting } = useNativeCommand(connectToHost);
  const { run: runDisconnect, isPending: isDisconnecting } = useNativeCommand(disconnectFromHost);
  const { target } = form;

  const connect = useCallback(() => {
    if (target !== null) {
      runConnect(target);
    }
  }, [runConnect, target]);
  const disconnect = useCallback(() => runDisconnect(), [runDisconnect]);
  const goBack = useCallback(() => navigation.goBack(), [navigation]);

  return {
    state: {
      status,
      view,
      form: form.fields,
      canConnect: target !== null,
      isConnecting,
      isDisconnecting,
    },
    actions: {
      changeIp: form.changeIp,
      changePort: form.changePort,
      changeRoomId: form.changeRoomId,
      connect,
      disconnect,
      goBack,
    },
  };
}
