import type { ReactElement } from 'react';
import { StyleSheet } from 'react-native';

import { ReactionOption } from '@/features/call/components/ReactionOption';
import { APP_CONFIG } from '@/shared/constants';
import { colors, motion, radius, spacing } from '@/shared/theme';
import { Appear } from '@/shared/ui';

export interface ReactionPickerProps {
  /** Called with the emoji the user tapped. */
  readonly onPick: (emoji: string) => void;
}

/**
 * The pill with the emojis a call can send, shown above the control bar. The
 * pill slides in and its emojis pop in one after the other.
 *
 * Six emojis of touch size and the padding take 304 points, the same width as
 * the control bar under it.
 */
export function ReactionPicker({ onPick }: ReactionPickerProps): ReactElement {
  return (
    <Appear from="bottom" distance={motion.distance.sm} style={styles.pill}>
      {APP_CONFIG.reactionEmojis.map((emoji, position) => (
        <ReactionOption key={emoji} emoji={emoji} position={position} onPick={onPick} />
      ))}
    </Appear>
  );
}

const styles = StyleSheet.create({
  pill: {
    backgroundColor: colors.glassStrong,
    borderColor: colors.glassBorder,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    padding: spacing.sm,
  },
});
