import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChatPanel } from '@/features/chat/components/ChatPanel';
import { useChatPanel } from '@/features/chat/hooks/useChatPanel';
import { STRINGS } from '@/shared/constants';
import { spacing } from '@/shared/theme';
import { BottomSheet, IconButton, ScreenHeader } from '@/shared/ui';

export interface ChatSheetProps {
  readonly visible: boolean;
  /** Called by the close button, a tap outside, the back button, or a pull down. */
  readonly onClose: () => void;
}

/** High enough to read a few messages, low enough to keep the video in sight. */
const SHEET_HEIGHT_RATIO = 0.7;

/**
 * The chat on top of a video call. It slides up over the video, which keeps
 * playing behind it. Place it as the last child of the view that fills the call
 * screen.
 *
 * The chat counts as open only while the sheet is visible. The text being typed
 * is kept when the sheet is closed, so a half-written message is not lost.
 *
 * Like a screen, it gets everything from one hook and only lays out components.
 */
export function ChatSheet({ visible, onClose }: ChatSheetProps): ReactElement {
  const { state, actions } = useChatPanel(visible);

  return (
    <BottomSheet
      visible={visible}
      closeLabel={STRINGS.chat.close}
      heightRatio={SHEET_HEIGHT_RATIO}
      onClose={onClose}
    >
      <View style={styles.header}>
        <ScreenHeader
          title={STRINGS.chat.title}
          trailing={
            <IconButton icon="close" accessibilityLabel={STRINGS.chat.close} onPress={onClose} />
          }
        />
      </View>
      <ChatPanel state={state} actions={actions} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
});
