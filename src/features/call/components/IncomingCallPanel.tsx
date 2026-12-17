import type { ReactElement } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { CallActionButton } from '@/features/call/components/CallActionButton';
import { RingingLayout } from '@/features/call/components/RingingLayout';
import { useAcceptBounce } from '@/features/call/hooks/useAcceptBounce';
import { PermissionBlockedNotice } from '@/features/permissions';
import { STRINGS } from '@/shared/constants';
import { motion } from '@/shared/theme';
import { Appear } from '@/shared/ui';

export interface IncomingCallPanelProps {
  readonly isAccepting: boolean;
  readonly isRejecting: boolean;
  /** True when Android no longer asks for camera and microphone access. */
  readonly isPermissionBlocked: boolean;
  readonly onAccept: () => void;
  readonly onReject: () => void;
  readonly onOpenSettings: () => void;
}

/** The two buttons enter one after the other. */
const DECLINE_DELAY = motion.staggerStep;
const ACCEPT_DELAY = 2 * motion.staggerStep;

/**
 * The ringing call on the Host: who is calling, and "accept" or "decline".
 *
 * No video is shown yet. The camera starts only after the user has accepted.
 * Decline is on the left and accept on the right, as on the phone's own call
 * screen. The accept button bounces until the user has chosen.
 */
export function IncomingCallPanel({
  isAccepting,
  isRejecting,
  isPermissionBlocked,
  onAccept,
  onReject,
  onOpenSettings,
}: IncomingCallPanelProps): ReactElement {
  const bounceStyle = useAcceptBounce(!isAccepting && !isRejecting);

  return (
    <RingingLayout title={STRINGS.call.incomingTitle} subtitle={STRINGS.call.incomingSubtitle}>
      {isPermissionBlocked ? <PermissionBlockedNotice onOpenSettings={onOpenSettings} /> : null}
      <View style={styles.actions}>
        <Appear delay={DECLINE_DELAY}>
          <CallActionButton
            icon="phoneOff"
            variant="danger"
            label={STRINGS.call.decline}
            loading={isRejecting}
            disabled={isAccepting}
            onPress={onReject}
          />
        </Appear>
        <Appear delay={ACCEPT_DELAY}>
          <Animated.View style={bounceStyle}>
            <CallActionButton
              icon="video"
              variant="success"
              label={STRINGS.call.accept}
              loading={isAccepting}
              disabled={isRejecting}
              onPress={onAccept}
            />
          </Animated.View>
        </Appear>
      </View>
    </RingingLayout>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
  },
});
