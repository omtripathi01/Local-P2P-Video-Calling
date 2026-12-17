import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { opacity, sizes, spacing } from '@/shared/theme';
import type { Tone } from '@/shared/theme';
import { Avatar } from '@/shared/ui/Avatar';
import type { IconName } from '@/shared/ui/Icon';
import { PressableScale } from '@/shared/ui/PressableScale';
import { Text } from '@/shared/ui/Text';

export interface ListRowProps {
  readonly title: string;
  readonly subtitle?: string;
  /** Shown at the start, in a soft circle in the colour of `tone`. */
  readonly icon?: IconName;
  readonly tone?: Tone;
  /** Shown at the start in place of the icon, for example an `Avatar`. */
  readonly leading?: ReactNode;
  /** Shown at the end, for example a chevron icon, a `Chip` or a `Badge`. */
  readonly trailing?: ReactNode;
  /** With this the whole row is a button. */
  readonly onPress?: () => void;
  readonly disabled?: boolean;
  readonly testID?: string;
}

/** A row gives way only a little under the finger. A large shrink would look like a jump. */
const PRESSED_SCALE = 0.98;

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: sizes.touchTarget + spacing.lg,
    paddingVertical: spacing.sm,
  },
  text: {
    flex: 1,
    gap: spacing.xs / 2,
  },
  disabled: {
    opacity: opacity.disabled,
  },
});

function renderLeading(props: ListRowProps): ReactNode {
  if (props.leading !== undefined) {
    return props.leading;
  }
  if (props.icon === undefined) {
    return null;
  }
  return <Avatar icon={props.icon} size="sm" tone={props.tone ?? 'primary'} />;
}

/** One line of a list: what it is, a detail under it, and an optional action. */
export function ListRow(props: ListRowProps): ReactElement {
  const { title, subtitle, trailing, onPress, disabled = false, testID } = props;
  const content = (
    <>
      {renderLeading(props)}
      <View style={styles.text}>
        <Text variant="body" numberOfLines={1}>
          {title}
        </Text>
        {subtitle === undefined ? null : (
          <Text variant="caption" color="textSecondary" numberOfLines={2}>
            {subtitle}
          </Text>
        )}
      </View>
      {trailing}
    </>
  );

  if (onPress === undefined) {
    return (
      <View style={styles.row} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      scaleTo={PRESSED_SCALE}
      style={[styles.row, disabled && styles.disabled]}
      testID={testID}
      onPress={onPress}
    >
      {content}
    </PressableScale>
  );
}
