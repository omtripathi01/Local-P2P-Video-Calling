import type { ReactElement } from 'react';
import { Animated, StyleSheet, TextInput, View } from 'react-native';

import { ChatSendButton } from '@/features/chat/components/ChatSendButton';
import { APP_CONFIG, STRINGS } from '@/shared/constants';
import { useFocusProgress } from '@/shared/motion';
import { colors, opacity, radius, sizes, spacing, typography } from '@/shared/theme';

export interface ChatComposerProps {
  readonly text: string;
  readonly canSend: boolean;
  /** False while there is no phone to chat with. The field then takes no input. */
  readonly isEnabled: boolean;
  readonly onChangeText: (text: string) => void;
  readonly onSend: () => void;
}

const BORDER_WIDTH = 1;
const FOCUS_BORDER_WIDTH = 2;
/** The field grows with the text up to this many lines. After that the text scrolls. */
const MAX_VISIBLE_LINES = 5;
/** Centres one line of text in a field that is as high as the send button. */
const INPUT_PADDING_VERTICAL = (sizes.controlMd - typography.body.lineHeight) / 2;
const INPUT_MAX_HEIGHT =
  typography.body.lineHeight * MAX_VISIBLE_LINES + INPUT_PADDING_VERTICAL * 2;

/**
 * Where a message is written and sent.
 *
 * The enter key adds a line, as in other chat apps, so only the button sends.
 * A tap on the button does not take the focus away from the field: the keyboard
 * stays open and the next message can be typed at once.
 */
export function ChatComposer({
  text,
  canSend,
  isEnabled,
  onChangeText,
  onSend,
}: ChatComposerProps): ReactElement {
  const focus = useFocusProgress();
  const focusStyle = { opacity: focus.progress };

  return (
    <View style={styles.composer}>
      <View style={[styles.field, !isEnabled && styles.fieldDisabled]}>
        <TextInput
          accessibilityLabel={STRINGS.chat.inputPlaceholder}
          editable={isEnabled}
          maxLength={APP_CONFIG.chatMaxLength}
          multiline
          placeholder={STRINGS.chat.inputPlaceholder}
          placeholderTextColor={colors.textSecondary}
          selectionColor={colors.primary}
          style={styles.input}
          value={text}
          onBlur={focus.onBlur}
          onChangeText={onChangeText}
          onFocus={focus.onFocus}
        />
        {/* A second border on top of the normal one. It fades in while the field has focus. */}
        <Animated.View style={[styles.focusRing, focusStyle]} />
      </View>
      {text.length > 0 ? <ChatSendButton isDisabled={!canSend} onPress={onSend} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  composer: {
    // The button stays at the bottom while the field grows upwards.
    alignItems: 'flex-end',
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  field: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
    borderRadius: radius.xl,
    borderWidth: BORDER_WIDTH,
    flex: 1,
    minHeight: sizes.controlMd,
    paddingHorizontal: spacing.lg,
  },
  fieldDisabled: {
    opacity: opacity.disabled,
  },
  input: {
    color: colors.textPrimary,
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    maxHeight: INPUT_MAX_HEIGHT,
    // Android adds its own padding. The field already has the padding of the design.
    paddingHorizontal: spacing.none,
    paddingVertical: INPUT_PADDING_VERTICAL,
    textAlignVertical: 'center',
  },
  focusRing: {
    borderColor: colors.primary,
    borderRadius: radius.xl,
    borderWidth: FOCUS_BORDER_WIDTH,
    // Negative offsets put the ring exactly on top of the border of the field.
    bottom: -BORDER_WIDTH,
    left: -BORDER_WIDTH,
    pointerEvents: 'none',
    position: 'absolute',
    right: -BORDER_WIDTH,
    top: -BORDER_WIDTH,
  },
});
