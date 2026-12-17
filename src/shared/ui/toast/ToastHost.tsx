import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius, spacing } from '@/shared/theme';
import type { ColorToken } from '@/shared/theme';
import { Text } from '@/shared/ui/Text';
import { selectToast, useToastStore } from '@/shared/ui/toast/toast.store';
import type { ToastTone } from '@/shared/ui/toast/toast.store';
import { useToastAutoHide } from '@/shared/ui/toast/useToastAutoHide';
import { useKeyboardHeight } from '@/shared/ui/useKeyboardHeight';

const styles = StyleSheet.create({
  host: {
    alignItems: 'center',
    left: spacing.lg,
    pointerEvents: 'none',
    position: 'absolute',
    right: spacing.lg,
  },
  toast: {
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  neutral: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
  },
  success: {
    backgroundColor: colors.success,
  },
  danger: {
    backgroundColor: colors.danger,
  },
});

const TONE_STYLE = {
  neutral: styles.neutral,
  success: styles.success,
  danger: styles.danger,
} satisfies Record<ToastTone, ViewStyle>;

const TONE_TEXT_COLOR = {
  neutral: 'textPrimary',
  success: 'textInverse',
  danger: 'textInverse',
} as const satisfies Record<ToastTone, ColorToken>;

/**
 * Mounted once at the app root. Shows the current toast above the bottom safe area,
 * and above the keyboard while it is open.
 */
export function ToastHost(): ReactElement | null {
  const toast = useToastStore(selectToast);
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  useToastAutoHide(toast);

  if (toast === null) {
    return null;
  }
  const positionStyle: ViewStyle = { bottom: insets.bottom + keyboardHeight + spacing.xl };

  return (
    <View style={[styles.host, positionStyle]} accessibilityLiveRegion="polite">
      <View style={[styles.toast, TONE_STYLE[toast.tone]]}>
        <Text variant="label" color={TONE_TEXT_COLOR[toast.tone]} align="center">
          {toast.message}
        </Text>
      </View>
    </View>
  );
}
