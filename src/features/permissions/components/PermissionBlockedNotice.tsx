import type { ReactElement } from 'react';

import { STRINGS } from '@/shared/constants';
import { Banner } from '@/shared/ui';

export interface PermissionBlockedNoticeProps {
  readonly onOpenSettings: () => void;
}

/**
 * Shown when Android no longer asks for camera and microphone access. The app
 * cannot ask again, so the notice sends the user to the system Settings.
 */
export function PermissionBlockedNotice({
  onOpenSettings,
}: PermissionBlockedNoticeProps): ReactElement {
  return (
    <Banner
      tone="warning"
      message={STRINGS.permissions.blocked}
      actionLabel={STRINGS.permissions.openSettings}
      onAction={onOpenSettings}
    />
  );
}
