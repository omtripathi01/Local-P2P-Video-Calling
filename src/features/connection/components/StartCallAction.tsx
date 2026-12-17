import type { ReactElement } from 'react';

import { PermissionBlockedNotice } from '@/features/permissions';
import { STRINGS } from '@/shared/constants';
import { Button, Stack } from '@/shared/ui';

export interface StartCallActionProps {
  readonly isStarting: boolean;
  /** True when Android no longer asks for camera and microphone access. */
  readonly isPermissionBlocked: boolean;
  readonly onStart: () => void;
  readonly onOpenSettings: () => void;
}

/**
 * The button a Client uses to call the Host, and the way to Settings when the
 * call cannot start because camera and microphone access is blocked.
 */
export function StartCallAction({
  isStarting,
  isPermissionBlocked,
  onStart,
  onOpenSettings,
}: StartCallActionProps): ReactElement {
  return (
    <Stack gap="md">
      <Button
        label={STRINGS.clientConnect.startCall}
        icon="video"
        size="large"
        fullWidth
        loading={isStarting}
        onPress={onStart}
      />
      {isPermissionBlocked ? <PermissionBlockedNotice onOpenSettings={onOpenSettings} /> : null}
    </Stack>
  );
}
