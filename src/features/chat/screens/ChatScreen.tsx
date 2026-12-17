import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { ChatPanel } from '@/features/chat/components/ChatPanel';
import { useChatScreen } from '@/features/chat/hooks/useChatScreen';
import { STRINGS } from '@/shared/constants';
import { spacing } from '@/shared/theme';
import { Screen, ScreenHeader } from '@/shared/ui';

/**
 * The conversation with the other phone of the room, as a full screen.
 *
 * The screen is not padded: the list of messages reaches both edges, and each
 * part sets its own padding. The app draws edge to edge, so Android does not
 * shrink the window for the keyboard. The body leaves that room free itself,
 * which keeps the input right above the keyboard.
 */
export function ChatScreen(): ReactElement {
  const { state, actions } = useChatScreen();
  const keyboardStyle: ViewStyle = { paddingBottom: state.keyboardHeight };

  return (
    <Screen padded={false}>
      <View style={styles.header}>
        <ScreenHeader
          title={STRINGS.chat.title}
          backLabel={STRINGS.common.back}
          onBack={actions.goBack}
        />
      </View>
      <View style={[styles.body, keyboardStyle]}>
        <ChatPanel state={state} actions={actions} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  body: {
    flex: 1,
  },
});
