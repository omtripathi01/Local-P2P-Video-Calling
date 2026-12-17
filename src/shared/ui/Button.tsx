import type { ReactElement } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import type { PressableProps, ViewStyle } from 'react-native';

import { colors, opacity, radius, sizes, spacing } from '@/shared/theme';
import type { ColorToken } from '@/shared/theme';
import { Text } from '@/shared/ui/Text';

export type ButtonVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'ghost';
export type ButtonSize = 'medium' | 'large';

export interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  readonly label: string;
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly loading?: boolean;
  readonly fullWidth?: boolean;
}

const LARGE_HEIGHT = sizes.touchTarget + spacing.sm;

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    borderRadius: radius.md,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  medium: {
    minHeight: sizes.touchTarget,
  },
  large: {
    minHeight: LARGE_HEIGHT,
    paddingHorizontal: spacing.xl,
  },
  primary: {
    backgroundColor: colors.primary,
  },
  secondary: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
  },
  // Green is kept for "accept" and "connected", red for actions that end something.
  success: {
    backgroundColor: colors.success,
  },
  danger: {
    backgroundColor: colors.danger,
  },
  // No fill: a ghost button shows only its label.
  ghost: {},
  fullWidth: {
    alignSelf: 'stretch',
  },
  pressed: {
    opacity: opacity.pressed,
  },
  disabled: {
    opacity: opacity.disabled,
  },
});

const VARIANT_STYLE = {
  primary: styles.primary,
  secondary: styles.secondary,
  success: styles.success,
  danger: styles.danger,
  ghost: styles.ghost,
} satisfies Record<ButtonVariant, ViewStyle>;

const SIZE_STYLE = {
  medium: styles.medium,
  large: styles.large,
} satisfies Record<ButtonSize, ViewStyle>;

const LABEL_COLOR = {
  primary: 'textInverse',
  secondary: 'textPrimary',
  success: 'textInverse',
  danger: 'textInverse',
  ghost: 'primary',
} as const satisfies Record<ButtonVariant, ColorToken>;

export function Button({
  label,
  variant = 'primary',
  size = 'medium',
  loading = false,
  fullWidth = false,
  disabled,
  ...rest
}: ButtonProps): ReactElement {
  const isDisabled = disabled === true || loading;
  const labelColor = LABEL_COLOR[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      {...rest}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        SIZE_STYLE[size],
        VARIANT_STYLE[variant],
        fullWidth && styles.fullWidth,
        pressed && styles.pressed,
        isDisabled && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors[labelColor]} />
      ) : (
        <Text variant="label" color={labelColor}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
