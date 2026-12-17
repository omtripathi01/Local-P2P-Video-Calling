import type { ReactElement } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { CallDurationLabel } from '@/features/call/components/CallDurationLabel';
import type { ControlsMotion } from '@/features/call/hooks/useControlsMotion';
import type { InCallView } from '@/features/call/store/call.selectors';
import { STRINGS } from '@/shared/constants';
import { spacing } from '@/shared/theme';
import { Chip } from '@/shared/ui';

export interface CallStatusChipsProps {
  readonly view: InCallView;
  readonly motion: ControlsMotion;
}

/**
 * The state of the call in the top left corner: how long it has lasted, and a
 * chip for each microphone that is off.
 *
 * The timer leaves together with the controls. The chips about a muted
 * microphone stay: someone who talks while muted must be able to see why nobody
 * answers, also when the controls are hidden.
 */
export function CallStatusChips({ view, motion }: CallStatusChipsProps): ReactElement {
  return (
    // The column takes no touches: a tap on it reaches the video below.
    <View style={styles.column} pointerEvents="none">
      {/* The count starts when the call is up and goes on while it reconnects. */}
      {view.kind === 'connecting' ? null : (
        <Animated.View style={motion.timerStyle}>
          <CallDurationLabel />
        </Animated.View>
      )}
      <Animated.View style={[styles.chips, motion.chipsStyle]} accessibilityLiveRegion="polite">
        {view.isMicrophoneEnabled ? null : (
          <Chip
            variant="onVideo"
            tone="danger"
            icon="micOff"
            label={STRINGS.call.localMicrophoneOff}
          />
        )}
        {view.isRemoteMicrophoneEnabled ? null : (
          <Chip variant="onVideo" icon="micOff" label={STRINGS.call.remoteMicrophoneOff} />
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  column: {
    gap: spacing.sm,
    left: spacing.lg,
    position: 'absolute',
    right: spacing.lg,
    top: spacing.lg,
  },
  chips: {
    gap: spacing.sm,
  },
});
