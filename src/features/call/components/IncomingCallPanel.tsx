import type { ReactElement } from 'react';

import { PermissionBlockedNotice } from '@/features/permissions';
import { STRINGS } from '@/shared/constants';
import { Button, Stack, Text } from '@/shared/ui';

export interface IncomingCallPanelProps {
  readonly isAccepting: boolean;
  readonly isRejecting: boolean;
  /** True when Android no longer asks for camera and microphone access. */
  readonly isPermissionBlocked: boolean;
  readonly onAccept: () => void;
  readonly onReject: () => void;
  readonly onOpenSettings: () => void;
}

/**
 * The ringing call on the Host: who is calling, and "accept" or "decline".
 *
 * No video is shown yet. The camera starts only after the user has accepted.
 */
export function IncomingCallPanel({
  isAccepting,
  isRejecting,
  isPermissionBlocked,
  onAccept,
  onReject,
  onOpenSettings,
}: IncomingCallPanelProps): ReactElement {
  return (
    <Stack flex={1} gap="lg" padding="lg">
      <Stack flex={1} gap="sm" align="center" justify="center">
        <Text variant="title" align="center">
          {STRINGS.call.incomingTitle}
        </Text>
        <Text color="textSecondary" align="center">
          {STRINGS.call.incomingSubtitle}
        </Text>
      </Stack>
      {isPermissionBlocked ? <PermissionBlockedNotice onOpenSettings={onOpenSettings} /> : null}
      <Stack direction="row" gap="lg">
        <Stack flex={1}>
          <Button
            label={STRINGS.call.decline}
            variant="danger"
            size="large"
            loading={isRejecting}
            disabled={isAccepting}
            onPress={onReject}
          />
        </Stack>
        <Stack flex={1}>
          <Button
            label={STRINGS.call.accept}
            variant="success"
            size="large"
            loading={isAccepting}
            disabled={isRejecting}
            onPress={onAccept}
          />
        </Stack>
      </Stack>
    </Stack>
  );
}
