import type { ReactElement } from 'react';

import { ChatRow } from '@/features/connection/components/ChatRow';
import { ConnectionStatusPill } from '@/features/connection/components/ConnectionStatusPill';
import { HostLobbyBody } from '@/features/connection/components/HostLobbyBody';
import { useHostLobbyScreen } from '@/features/connection/hooks/useHostLobbyScreen';
import { STRINGS } from '@/shared/constants';
import { Screen, ScreenHeader, Stack } from '@/shared/ui';

/** Host side: open a room and wait for the Client. */
export function HostLobbyScreen(): ReactElement {
  const { state, actions } = useHostLobbyScreen();

  return (
    <Screen scroll>
      <Stack gap="xl">
        <ScreenHeader
          title={STRINGS.hostLobby.title}
          backLabel={STRINGS.common.back}
          onBack={actions.goBack}
        />
        <ConnectionStatusPill status={state.status} />
        <HostLobbyBody
          view={state.view}
          isStarting={state.isStarting}
          isStopping={state.isStopping}
          chatRow={
            state.isChatAvailable ? (
              <ChatRow unreadCount={state.unreadChatCount} onPress={actions.openChat} />
            ) : null
          }
          onStart={actions.start}
          onStop={actions.stop}
          onShare={actions.share}
        />
      </Stack>
    </Screen>
  );
}
