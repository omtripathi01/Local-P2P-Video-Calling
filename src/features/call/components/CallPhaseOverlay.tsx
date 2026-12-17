import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import type { InCallPhase } from '@/features/call/store/call.selectors';
import { STRINGS } from '@/shared/constants';
import { colors, spacing } from '@/shared/theme';
import type { Tone } from '@/shared/theme';
import { Appear, Avatar, LoadingDots, Text } from '@/shared/ui';
import type { IconName } from '@/shared/ui';

export interface CallPhaseOverlayProps {
  readonly phase: InCallPhase;
}

/** The phases in which there is no live picture to show. */
type WaitingPhase = Exclude<InCallPhase, 'active'>;

interface PhaseContent {
  readonly icon: IconName;
  readonly tone: Tone;
  readonly title: string;
  /** A second, quieter line. `null` when the title says it all. */
  readonly detail: string | null;
}

const PHASE_CONTENT = {
  connecting: {
    icon: 'video',
    tone: 'primary',
    title: STRINGS.call.status.connecting,
    detail: null,
  },
  reconnecting: {
    icon: 'wifiOff',
    tone: 'warning',
    title: STRINGS.call.status.reconnecting,
    detail: STRINGS.call.status.reconnectingDetail,
  },
} as const satisfies Record<WaitingPhase, PhaseContent>;

/**
 * What the link is doing while the call is not simply running: still connecting,
 * or trying to come back after a loss. It dims the large video, which is empty
 * or frozen at that moment, and says what the app is working on. A call that
 * runs normally needs no words, so nothing is drawn then.
 *
 * It takes no touches. The controls stay on screen in these phases, so the user
 * can always end the call.
 */
export function CallPhaseOverlay({ phase }: CallPhaseOverlayProps): ReactElement | null {
  if (phase === 'active') {
    return null;
  }
  const { icon, tone, title, detail } = PHASE_CONTENT[phase];

  return (
    <View
      style={styles.overlay}
      pointerEvents="none"
      accessible
      accessibilityLabel={detail === null ? title : `${title} ${detail}`}
      accessibilityLiveRegion="polite"
    >
      {/* The key makes the content enter again when one phase follows the other. */}
      <Appear key={phase} from="bottom" style={styles.content}>
        <Avatar size="lg" icon={icon} tone={tone} />
        <Text variant="heading" color="onVideo" align="center">
          {title}
        </Text>
        <LoadingDots color="onVideo" />
        {detail === null ? null : (
          <Text color="onVideoMuted" align="center">
            {detail}
          </Text>
        )}
      </Appear>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    alignItems: 'center',
    backgroundColor: colors.scrim,
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    padding: spacing.xxl,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  content: {
    alignItems: 'center',
    gap: spacing.md,
  },
});
