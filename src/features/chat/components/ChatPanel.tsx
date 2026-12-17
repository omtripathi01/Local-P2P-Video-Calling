import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChatComposer } from '@/features/chat/components/ChatComposer';
import { ChatThread } from '@/features/chat/components/ChatThread';
import { ChatUnavailableNotice } from '@/features/chat/components/ChatUnavailableNotice';
import type { ChatPanelActions, ChatPanelState } from '@/features/chat/hooks/useChatPanel';

export interface ChatPanelProps {
  readonly state: ChatPanelState;
  readonly actions: ChatPanelActions;
}

/**
 * The conversation with its input below it. The chat screen and the chat sheet
 * both show this panel, so the chat looks and behaves the same in both places.
 *
 * The panel fills the room it is given. Its parent keeps it above the keyboard.
 */
export function ChatPanel({ state, actions }: ChatPanelProps): ReactElement {
  return (
    <View style={styles.panel}>
      <ChatThread messages={state.messages} isAvailable={state.isAvailable} />
      {state.isAvailable ? null : <ChatUnavailableNotice />}
      <ChatComposer
        text={state.text}
        canSend={state.canSend}
        isEnabled={state.isAvailable}
        onChangeText={actions.changeText}
        onSend={actions.send}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
  },
});
