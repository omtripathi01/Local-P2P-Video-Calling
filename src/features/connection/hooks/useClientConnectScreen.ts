import { useCallback } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { useStartCall } from '@/features/call';
import type { ConnectFormFields } from '@/features/connection/connection.types';
import { useConnectForm } from '@/features/connection/hooks/useConnectForm';
import { useHostDiscovery } from '@/features/connection/hooks/useHostDiscovery';
import { useJoinTarget } from '@/features/connection/hooks/useJoinTarget';
import { useRoomChat } from '@/features/connection/hooks/useRoomChat';
import {
  selectClientConnectView,
  selectClientScreenStatus,
} from '@/features/connection/store/connection.selectors';
import type { ClientConnectView } from '@/features/connection/store/connection.selectors';
import { useConnectionStore } from '@/features/connection/store/connection.store';
import type { HostListView } from '@/features/connection/store/discovery.selectors';
import { MEDIA_PERMISSION_STATUS, runAfterNotificationPrompt } from '@/features/permissions';
import { connectToHost, disconnectFromHost, useNativeCommand } from '@/native';
import type { ConnectionStatus, DiscoveredHost } from '@/native';
import { useAppNavigation } from '@/shared/navigation';

export interface ClientConnectScreenState {
  readonly status: ConnectionStatus;
  readonly view: ClientConnectView;
  /** The Hosts found on this network. */
  readonly hostList: HostListView;
  readonly form: ConnectFormFields;
  /** True when the form says where to connect: all three values, or the room code of a found Host. */
  readonly canConnect: boolean;
  /** What the form still needs, or null. */
  readonly connectHint: string | null;
  /** True while Kotlin has not yet answered the command. */
  readonly isConnecting: boolean;
  readonly isDisconnecting: boolean;
  /** True while the permission dialog is open and until Kotlin has answered. */
  readonly isStartingCall: boolean;
  /** True when Android no longer asks for camera and microphone access. */
  readonly isCallPermissionBlocked: boolean;
  /** True while the other phone is in the room. The way to the chat is shown only then. */
  readonly isChatAvailable: boolean;
  readonly unreadChatCount: number;
}

export interface ClientConnectScreenActions {
  readonly changeIp: (text: string) => void;
  readonly changePort: (text: string) => void;
  readonly changeRoomId: (text: string) => void;
  readonly connect: () => void;
  /** Joins a Host from the list. Its details are already validated, so the form is not used. */
  readonly connectToFoundHost: (host: DiscoveredHost) => void;
  readonly disconnect: () => void;
  readonly startCall: () => void;
  readonly openSettings: () => void;
  readonly openChat: () => void;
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
 *
 * The search for Hosts runs only while the user can pick one: while the form is
 * shown. It stops when a connection attempt starts and when the screen closes.
 *
 * Starting a call belongs to the call feature. This hook only passes it on, and it
 * does not navigate: the call screen opens by itself when the call starts to ring.
 */
export function useClientConnectScreen(): ClientConnectScreenModel {
  const navigation = useAppNavigation();
  const status = useConnectionStore(selectClientScreenStatus);
  const view = useConnectionStore(useShallow(selectClientConnectView));
  const hostList = useHostDiscovery(view.kind === 'form' || view.kind === 'failed');
  const form = useConnectForm();
  const { run: runConnect, isPending: isConnecting } = useNativeCommand(connectToHost);
  const { run: runDisconnect, isPending: isDisconnecting } = useNativeCommand(disconnectFromHost);
  const call = useStartCall();
  const chat = useRoomChat();
  const { target, hint: connectHint } = useJoinTarget(form, hostList);

  const connect = useCallback(() => {
    if (target !== null) {
      runAfterNotificationPrompt(() => runConnect(target));
    }
  }, [runConnect, target]);
  const connectToFoundHost = useCallback(
    (host: DiscoveredHost) => {
      runAfterNotificationPrompt(() =>
        runConnect({ ip: host.address, port: host.port, roomId: host.roomId }),
      );
    },
    [runConnect],
  );
  const disconnect = useCallback(() => runDisconnect(), [runDisconnect]);
  const goBack = useCallback(() => navigation.goBack(), [navigation]);

  return {
    state: {
      status,
      view,
      hostList,
      form: form.fields,
      canConnect: target !== null,
      connectHint,
      isConnecting,
      isDisconnecting,
      isStartingCall: call.isPending,
      isCallPermissionBlocked: call.permissionStatus === MEDIA_PERMISSION_STATUS.BLOCKED,
      isChatAvailable: chat.isAvailable,
      unreadChatCount: chat.unreadCount,
    },
    actions: {
      changeIp: form.changeIp,
      changePort: form.changePort,
      changeRoomId: form.changeRoomId,
      connect,
      connectToFoundHost,
      disconnect,
      startCall: call.start,
      openSettings: call.openSettings,
      openChat: chat.open,
      goBack,
    },
  };
}
