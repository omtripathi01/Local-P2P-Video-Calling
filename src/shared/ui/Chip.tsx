import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { colors, radius, sizes, spacing, tones } from '@/shared/theme';
import type { ColorToken, Tone } from '@/shared/theme';
import { Icon } from '@/shared/ui/Icon';
import type { IconName } from '@/shared/ui/Icon';
import { PressableScale } from '@/shared/ui/PressableScale';
import { Text } from '@/shared/ui/Text';

/**
 * soft:    a tinted pill for a normal screen.
 * onVideo: dark glass that stays readable on top of a picture.
 */
export type ChipVariant = 'soft' | 'onVideo';

export interface ChipProps {
  readonly label: string;
  readonly icon?: IconName;
  readonly tone?: Tone;
  readonly variant?: ChipVariant;
  /** With this the chip is a button. Without it the chip only shows information. */
  readonly onPress?: () => void;
  readonly testID?: string;
}

const styles = StyleSheet.create({
  chip: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: spacing.xs,
    minHeight: sizes.chip,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  onVideo: {
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
    borderWidth: StyleSheet.hairlineWidth,
  },
});

interface ChipLook {
  readonly container: ViewStyle;
  readonly label: ColorToken;
  readonly icon: ColorToken;
}

function resolveLook(variant: ChipVariant, tone: Tone): ChipLook {
  const { foreground, muted } = tones[tone];
  if (variant === 'onVideo') {
    // On video the text is always white. Only the icon carries the tone.
    const icon = tone === 'neutral' ? 'onVideo' : foreground;
    return { container: styles.onVideo, label: 'onVideo', icon };
  }
  const label = tone === 'neutral' ? 'textPrimary' : foreground;
  return { container: { backgroundColor: colors[muted] }, label, icon: foreground };
}

/** A small pill that names a state or a fact: "Muted", "Weak signal", "Host". */
export function Chip({
  label,
  icon,
  tone = 'neutral',
  variant = 'soft',
  onPress,
  testID,
}: ChipProps): ReactElement {
  const look = resolveLook(variant, tone);
  const content = (
    <>
      {icon === undefined ? null : <Icon name={icon} size="sm" color={look.icon} />}
      <Text variant="label" color={look.label}>
        {label}
      </Text>
    </>
  );

  if (onPress === undefined) {
    return (
      <View style={[styles.chip, look.container]} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      // The chip is lower than a comfortable touch target, so the touch area is made larger.
      hitSlop={spacing.sm}
      style={[styles.chip, look.container]}
      testID={testID}
      onPress={onPress}
    >
      {content}
    </PressableScale>
  );
}
