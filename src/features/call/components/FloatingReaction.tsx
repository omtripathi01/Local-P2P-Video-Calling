import type { ReactElement } from 'react';
import { Animated, StyleSheet } from 'react-native';

import { useReactionFlight } from '@/features/call/hooks/useReactionFlight';
import type { LiveReaction } from '@/features/call/store/reaction.store';
import { spacing } from '@/shared/theme';
import { Text } from '@/shared/ui';

export interface FloatingReactionProps {
  readonly reaction: LiveReaction;
  /** Called once with the id of the reaction, when its emoji has faded out. */
  readonly onLanded: (id: string) => void;
}

/**
 * One emoji on its way up the screen. An own reaction starts at the right edge,
 * a reaction of the other phone at the left edge, so it is clear who sent it.
 */
export function FloatingReaction({ reaction, onLanded }: FloatingReactionProps): ReactElement {
  const flightStyle = useReactionFlight({ reaction, onLanded });

  return (
    <Animated.View
      style={[styles.reaction, reaction.mine ? styles.mine : styles.theirs, flightStyle]}
    >
      {/* The size of the emoji is part of the animation. The system font size must not change it. */}
      <Text variant="title" allowFontScaling={false}>
        {reaction.emoji}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  reaction: {
    bottom: spacing.xl,
    position: 'absolute',
  },
  mine: {
    right: spacing.xl,
  },
  theirs: {
    left: spacing.xl,
  },
});
