import type { ReactElement } from 'react';

import { ChatRow } from '@/features/connection/components/ChatRow';
import { ClientConnectBody } from '@/features/connection/components/ClientConnectBody';
import { ConnectForm } from '@/features/connection/components/ConnectForm';
import { ConnectionStatusPill } from '@/features/connection/components/ConnectionStatusPill';
import { HostList } from '@/features/connection/components/HostList';
import { StartCallAction } from '@/features/connection/components/StartCallAction';
import { useClientConnectScreen } from '@/features/connection/hooks/useClientConnectScreen';
import { STRINGS } from '@/shared/constants';
import { Screen, ScreenHeader, Stack } from '@/shared/ui';

/** Client side: pick a Host from the list or enter its details, and join its room. */
export function ClientConnectScreen(): ReactElement {
  const { state, actions } = useClientConnectScreen();

  return (
    <Screen scroll>
      <Stack gap="xl">
        <ScreenHeader
          title={STRINGS.clientConnect.title}
          backLabel={STRINGS.common.back}
          onBack={actions.goBack}
        />
        <ConnectionStatusPill status={state.status} />
        <ClientConnectBody
          view={state.view}
          hostList={
            <HostList
              view={state.hostList}
              isConnecting={state.isConnecting}
              onSelect={actions.connectToFoundHost}
            />
          }
          form={
            <ConnectForm
              fields={state.form}
              canSubmit={state.canConnect}
              hint={state.connectHint}
              isSubmitting={state.isConnecting}
              onChangeIp={actions.changeIp}
              onChangePort={actions.changePort}
              onChangeRoomId={actions.changeRoomId}
              onSubmit={actions.connect}
            />
          }
          callAction={
            <StartCallAction
              isStarting={state.isStartingCall}
              isPermissionBlocked={state.isCallPermissionBlocked}
              onStart={actions.startCall}
              onOpenSettings={actions.openSettings}
            />
          }
          chatRow={
            state.isChatAvailable ? (
              <ChatRow unreadCount={state.unreadChatCount} onPress={actions.openChat} />
            ) : null
          }
          isDisconnecting={state.isDisconnecting}
          onDisconnect={actions.disconnect}
        />
      </Stack>
    </Screen>
  );
}
