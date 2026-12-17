import type { ReactElement } from 'react';

import { ProgressNotice } from '@/features/connection/components/ProgressNotice';
import { STRINGS } from '@/shared/constants';
import { Button, Stack } from '@/shared/ui';

export interface ConnectingPanelProps {
  /**
   * The way to the chat, built by the screen. It is there when the link to a
   * joined room is being restored, so earlier messages can still be read.
   */
  readonly chatRow: ReactElement | null;
  readonly isCancelling: boolean;
  readonly onCancel: () => void;
}

/** The Join screen while the link to the Host is opened or restored. */
export function ConnectingPanel({
  chatRow,
  isCancelling,
  onCancel,
}: ConnectingPanelProps): ReactElement {
  return (
    <Stack gap="lg">
      <ProgressNotice message={STRINGS.clientConnect.connecting} />
      {chatRow}
      <Button
        label={STRINGS.clientConnect.cancel}
        variant="secondary"
        fullWidth
        loading={isCancelling}
        onPress={onCancel}
      />
    </Stack>
  );
}
