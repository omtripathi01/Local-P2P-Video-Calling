import type { ReactElement } from 'react';
import { ActivityIndicator, Animated, StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { usePop } from '@/shared/motion';
import { colors, opacity, radius, sizes } from '@/shared/theme';
import type { ColorToken } from '@/shared/theme';
import { Badge } from '@/shared/ui/Badge';
import { Icon } from '@/shared/ui/Icon';
import type { IconName, IconSize } from '@/shared/ui/Icon';
import { PressableScale } from '@/shared/ui/PressableScale';

/**
 * glass:   on top of video.
 * surface: on a normal screen.
 * inverse: light with a dark icon. It marks a switch that is off (muted, camera off).
 * primary, success, danger: the one main action, accepting, and ending.
 */
export type IconButtonVariant = 'glass' | 'surface' | 'primary' | 'success' | 'danger' | 'inverse';
export type IconButtonSize = 'md' | 'lg' | 'xl';

export interface IconButtonProps {
  readonly icon: IconName;
  /** Read by a screen reader. An icon alone says nothing. */
  readonly accessibilityLabel: string;
  readonly onPress?: () => void;
  readonly variant?: IconButtonVariant;
  readonly size?: IconButtonSize;
  readonly disabled?: boolean;
  /** Shows a spinner in place of the icon and blocks presses. */
  readonly loading?: boolean;
  /** A count on the corner of the button. Nothing is shown for zero. */
  readonly badgeCount?: number;
  readonly testID?: string;
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: radius.full,
    justifyContent: 'center',
  },
  md: { height: sizes.controlMd, width: sizes.controlMd },
  lg: { height: sizes.controlLg, width: sizes.controlLg },
  xl: { height: sizes.controlXl, width: sizes.controlXl },
  glass: {
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
    borderWidth: StyleSheet.hairlineWidth,
  },
  surface: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
  },
  primary: { backgroundColor: colors.primary },
  success: { backgroundColor: colors.success },
  danger: { backgroundColor: colors.danger },
  inverse: { backgroundColor: colors.inverseSurface },
  disabled: { opacity: opacity.disabled },
  badge: { position: 'absolute', right: 0, top: 0 },
});

const SIZE_STYLE = {
  md: styles.md,
  lg: styles.lg,
  xl: styles.xl,
} as const satisfies Record<IconButtonSize, ViewStyle>;

const ICON_SIZE = {
  md: 'md',
  lg: 'md',
  xl: 'lg',
} as const satisfies Record<IconButtonSize, IconSize>;

const VARIANT_STYLE = {
  glass: styles.glass,
  surface: styles.surface,
  primary: styles.primary,
  success: styles.success,
  danger: styles.danger,
  inverse: styles.inverse,
} as const satisfies Record<IconButtonVariant, ViewStyle>;

const ICON_COLOR = {
  glass: 'onVideo',
  surface: 'textPrimary',
  primary: 'textInverse',
  success: 'textInverse',
  danger: 'textInverse',
  inverse: 'textInverse',
} as const satisfies Record<IconButtonVariant, ColorToken>;

/**
 * A round button that shows only an icon. The icon pops when it or the variant
 * changes, so a toggle (mute, camera) visibly confirms its new state.
 */
export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  variant = 'surface',
  size = 'md',
  disabled = false,
  loading = false,
  badgeCount = 0,
  testID,
}: IconButtonProps): ReactElement {
  const isDisabled = disabled || loading;
  const iconColor = ICON_COLOR[variant];
  const scale = usePop(`${icon}:${variant}`);
  const popStyle = { transform: [{ scale }] };

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      haptic
      style={[
        styles.button,
        SIZE_STYLE[size],
        VARIANT_STYLE[variant],
        isDisabled && styles.disabled,
      ]}
      testID={testID}
      onPress={onPress}
    >
      {loading ? (
        <ActivityIndicator color={colors[iconColor]} />
      ) : (
        <Animated.View style={popStyle}>
          <Icon name={icon} size={ICON_SIZE[size]} color={iconColor} />
        </Animated.View>
      )}
      {badgeCount > 0 ? (
        <View style={styles.badge}>
          <Badge count={badgeCount} />
        </View>
      ) : null}
    </PressableScale>
  );
}
