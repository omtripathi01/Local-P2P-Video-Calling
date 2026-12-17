import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { FloatingReaction } from '@/features/call/components/FloatingReaction';
import { useLiveReactions } from '@/features/call/hooks/useLiveReactions';

/**
 * The layer on which the emoji reactions of both phones float up over the video.
 *
 * It is a sibling of the video, drawn on top of it: the emojis move, the video
 * view does not. The layer takes no touches, so it never blocks a control, and
 * it is hidden from screen readers because the emojis come and go by themselves.
 *
 * Each emoji animates itself and reports when it is done. Then it leaves the
 * store, and with that this list.
 */
export function ReactionOverlay(): ReactElement {
  const { reactions, dismiss } = useLiveReactions();

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
    >
      {reactions.map(reaction => (
        <FloatingReaction key={reaction.id} reaction={reaction} onLanded={dismiss} />
      ))}
    </View>
  );
}
