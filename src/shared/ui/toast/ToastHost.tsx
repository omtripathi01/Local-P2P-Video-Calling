import type { ReactElement } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, elevation, radius, spacing } from '@/shared/theme';
import type { ColorToken } from '@/shared/theme';
import { Icon } from '@/shared/ui/Icon';
import type { IconName } from '@/shared/ui/Icon';
import { Text } from '@/shared/ui/Text';
import { selectToast, useToastStore } from '@/shared/ui/toast/toast.store';
import type { ToastTone } from '@/shared/ui/toast/toast.store';
import { useToastAutoHide } from '@/shared/ui/toast/useToastAutoHide';
import { useToastTransition } from '@/shared/ui/toast/useToastTransition';
import { useKeyboardHeight } from '@/shared/ui/useKeyboardHeight';

const styles = StyleSheet.create({
  host: {
    alignItems: 'center',
    // Above sheets and controls, which have their own elevation.
    elevation: elevation.overlay,
    left: spacing.lg,
    pointerEvents: 'none',
    position: 'absolute',
    right: spacing.lg,
  },
  toast: {
    alignItems: 'center',
    borderRadius: radius.lg,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  text: {
    flexShrink: 1,
  },
  neutral: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.borderStrong,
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

const TONE_ICON = {
  neutral: 'info',
  success: 'check',
  danger: 'alert',
} as const satisfies Record<ToastTone, IconName>;

/**
 * Mounted once at the app root. Shows the current toast above the bottom safe area,
 * and above the keyboard while it is open. The toast slides in and out.
 */
export function ToastHost(): ReactElement | null {
  const current = useToastStore(selectToast);
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  useToastAutoHide(current);
  const { toast, style } = useToastTransition(current);

  if (toast === null) {
    return null;
  }
  const positionStyle: ViewStyle = { bottom: insets.bottom + keyboardHeight + spacing.xl };
  const contentColor = TONE_TEXT_COLOR[toast.tone];

  return (
    <View style={[styles.host, positionStyle]} accessibilityLiveRegion="polite">
      <Animated.View style={[styles.toast, TONE_STYLE[toast.tone], style]}>
        <Icon name={TONE_ICON[toast.tone]} size="sm" color={contentColor} />
        <Text variant="label" color={contentColor} style={styles.text}>
          {toast.message}
        </Text>
      </Animated.View>
    </View>
  );
}
