import type { ReactElement } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import type { PressableProps, ViewStyle } from 'react-native';

import { colors, opacity, radius, sizes, spacing } from '@/shared/theme';
import type { ColorToken } from '@/shared/theme';
import { Icon } from '@/shared/ui/Icon';
import type { IconName } from '@/shared/ui/Icon';
import { PressableScale } from '@/shared/ui/PressableScale';
import { Text } from '@/shared/ui/Text';

export type ButtonVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'ghost';
export type ButtonSize = 'medium' | 'large';

export interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  readonly label: string;
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly loading?: boolean;
  readonly fullWidth?: boolean;
  /** Shown before the label. */
  readonly icon?: IconName;
}

const LARGE_HEIGHT = sizes.touchTarget + spacing.sm;

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: spacing.sm,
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

/** A button with a label. It gives way a little under the finger and springs back. */
export function Button({
  label,
  variant = 'primary',
  size = 'medium',
  loading = false,
  fullWidth = false,
  icon,
  disabled,
  ...rest
}: ButtonProps): ReactElement {
  const isDisabled = disabled === true || loading;
  const labelColor = LABEL_COLOR[variant];

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      {...rest}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={[
        styles.base,
        SIZE_STYLE[size],
        VARIANT_STYLE[variant],
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors[labelColor]} />
      ) : (
        <>
          {icon === undefined ? null : <Icon name={icon} size="sm" color={labelColor} />}
          <Text variant="label" color={labelColor}>
            {label}
          </Text>
        </>
      )}
    </PressableScale>
  );
}
