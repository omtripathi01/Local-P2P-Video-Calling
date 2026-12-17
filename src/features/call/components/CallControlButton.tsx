import type { ReactElement } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { colors, opacity, radius, sizes, spacing } from '@/shared/theme';
import { Text } from '@/shared/ui';

export interface CallControlButtonProps {
  /** What a press will do, for example "Mute" while the microphone is on. */
  readonly label: string;
  /**
   * False while the thing this button controls is switched off. The button is
   * then drawn filled, so it stands out as the thing to undo.
   */
  readonly isOn?: boolean;
  readonly disabled?: boolean;
  readonly onPress: () => void;
  readonly testID?: string;
}

/**
 * One of the controls in the row at the bottom of the call screen. The buttons of
 * a row share its width equally, so every control has the same size.
 */
export function CallControlButton({
  label,
  isOn = true,
  disabled = false,
  onPress,
  testID,
}: CallControlButtonProps): ReactElement {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected: !isOn }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.button,
        isOn ? styles.on : styles.off,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      {/* The label shrinks before it wraps: three buttons share a narrow screen. */}
      <Text
        variant="label"
        color={isOn ? 'textPrimary' : 'textInverse'}
        align="center"
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: radius.md,
    flex: 1,
    justifyContent: 'center',
    minHeight: sizes.callControl,
    paddingHorizontal: spacing.sm,
  },
  on: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
  },
  off: {
    backgroundColor: colors.textPrimary,
  },
  pressed: {
    opacity: opacity.pressed,
  },
  disabled: {
    opacity: opacity.disabled,
  },
});
