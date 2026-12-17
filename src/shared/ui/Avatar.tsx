import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { colors, radius, sizes, tones } from '@/shared/theme';
import type { Tone, TypographyVariant } from '@/shared/theme';
import { Icon } from '@/shared/ui/Icon';
import type { IconName, IconSize } from '@/shared/ui/Icon';
import { Text } from '@/shared/ui/Text';

export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

export interface AvatarProps {
  /** A name. Its first letters are shown when no icon is given. */
  readonly label?: string;
  /** Shown in place of the letters. */
  readonly icon?: IconName;
  readonly size?: AvatarSize;
  readonly tone?: Tone;
}

const DEFAULT_ICON: IconName = 'smartphone';
const MAX_INITIALS = 2;

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    borderRadius: radius.full,
    justifyContent: 'center',
  },
  sm: { height: sizes.avatarSm, width: sizes.avatarSm },
  md: { height: sizes.avatarMd, width: sizes.avatarMd },
  lg: { height: sizes.avatarLg, width: sizes.avatarLg },
  xl: { height: sizes.avatarXl, width: sizes.avatarXl },
});

const SIZE_STYLE = {
  sm: styles.sm,
  md: styles.md,
  lg: styles.lg,
  xl: styles.xl,
} as const satisfies Record<AvatarSize, ViewStyle>;

const ICON_SIZE = {
  sm: 'sm',
  md: 'md',
  lg: 'lg',
  xl: 'xl',
} as const satisfies Record<AvatarSize, IconSize>;

const INITIALS_VARIANT = {
  sm: 'label',
  md: 'label',
  lg: 'heading',
  xl: 'title',
} as const satisfies Record<AvatarSize, TypographyVariant>;

/** "Living room phone" becomes "LR". */
function toInitials(label: string): string {
  return label
    .trim()
    .split(/\s+/)
    .slice(0, MAX_INITIALS)
    .map(word => word.charAt(0).toUpperCase())
    .join('');
}

/**
 * A round picture that stands for a phone or a person. There are no photos in
 * this app, so it shows an icon, or the first letters of a name, on a soft
 * background in the colour of its tone.
 */
export function Avatar({ label, icon, size = 'md', tone = 'primary' }: AvatarProps): ReactElement {
  const { foreground, muted } = tones[tone];
  const toneStyle: ViewStyle = { backgroundColor: colors[muted] };
  const initials = label === undefined ? '' : toInitials(label);
  const showsInitials = icon === undefined && initials.length > 0;

  return (
    <View style={[styles.avatar, SIZE_STYLE[size], toneStyle]}>
      {showsInitials ? (
        <Text variant={INITIALS_VARIANT[size]} color={foreground}>
          {initials}
        </Text>
      ) : (
        <Icon name={icon ?? DEFAULT_ICON} size={ICON_SIZE[size]} color={foreground} />
      )}
    </View>
  );
}
