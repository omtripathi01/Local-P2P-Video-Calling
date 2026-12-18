import type { ReactElement } from 'react';

import { ConnectFields } from '@/features/connection/components/ConnectFields';
import type { ConnectFormFields } from '@/features/connection/connection.types';
import { STRINGS } from '@/shared/constants';
import { Button, Stack, Text } from '@/shared/ui';

export interface ConnectFormProps {
  readonly fields: ConnectFormFields;
  readonly canSubmit: boolean;
  /** Says what the form still needs. Shown above the button. */
  readonly hint: string | null;
  readonly isSubmitting: boolean;
  readonly onChangeIp: (text: string) => void;
  readonly onChangePort: (text: string) => void;
  readonly onChangeRoomId: (text: string) => void;
  readonly onSubmit: () => void;
}

/**
 * Address, port and room code of the Host, and the button that connects.
 *
 * The action key of the last field connects too. So the form can be sent while
 * the keyboard covers the button.
 */
export function ConnectForm({
  fields,
  canSubmit,
  hint,
  isSubmitting,
  onChangeIp,
  onChangePort,
  onChangeRoomId,
  onSubmit,
}: ConnectFormProps): ReactElement {
  const submitWhenReady = canSubmit && !isSubmitting ? onSubmit : undefined;

  return (
    <Stack gap="lg">
      <ConnectFields
        fields={fields}
        onChangeIp={onChangeIp}
        onChangePort={onChangePort}
        onChangeRoomId={onChangeRoomId}
        onSubmit={submitWhenReady}
      />
      {hint === null ? null : (
        <Text variant="caption" color="textSecondary">
          {hint}
        </Text>
      )}
      <Button
        label={STRINGS.clientConnect.connect}
        icon="plug"
        size="large"
        fullWidth
        disabled={!canSubmit}
        loading={isSubmitting}
        onPress={onSubmit}
      />
    </Stack>
  );
}
