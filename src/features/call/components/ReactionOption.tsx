import { useCallback } from 'react';
import type { ReactElement } from 'react';
import { Animated, StyleSheet } from 'react-native';

import { usePopIn } from '@/features/call/hooks/usePopIn';
import { STRINGS } from '@/shared/constants';
import { motion, radius, sizes } from '@/shared/theme';
import { PressableScale, Text } from '@/shared/ui';

export interface ReactionOptionProps {
  readonly emoji: string;
  /** The place in the row, from 0. A later emoji pops in later. */
  readonly position: number;
  readonly onPick: (emoji: string) => void;
}

/** One emoji of the picker, as a button of a comfortable touch size. */
export function ReactionOption({ emoji, position, onPick }: ReactionOptionProps): ReactElement {
  const popStyle = usePopIn(position * motion.staggerStep);
  const handlePress = useCallback((): void => onPick(emoji), [onPick, emoji]);

  return (
    <Animated.View style={popStyle}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${STRINGS.call.reactions.send} ${emoji}`}
        haptic
        style={styles.option}
        onPress={handlePress}
      >
        {/* The button has a fixed size, so the emoji must not grow with the system font size. */}
        <Text variant="title" allowFontScaling={false}>
          {emoji}
        </Text>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  option: {
    alignItems: 'center',
    borderRadius: radius.full,
    height: sizes.touchTarget,
    justifyContent: 'center',
    width: sizes.touchTarget,
  },
});
