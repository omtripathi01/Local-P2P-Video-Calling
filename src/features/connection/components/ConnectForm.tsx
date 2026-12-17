import type { ReactElement } from 'react';

import type { ConnectFormFields } from '@/features/connection/connection.types';
import { APP_CONFIG, STRINGS } from '@/shared/constants';
import { Button, Stack, TextField } from '@/shared/ui';

export interface ConnectFormProps {
  readonly fields: ConnectFormFields;
  readonly canSubmit: boolean;
  readonly isSubmitting: boolean;
  readonly onChangeIp: (text: string) => void;
  readonly onChangePort: (text: string) => void;
  readonly onChangeRoomId: (text: string) => void;
  readonly onSubmit: () => void;
}

/** "255.255.255.255" */
const IP_MAX_LENGTH = 15;
/** "65535" */
const PORT_MAX_LENGTH = 5;

/** Address, port and room code of the Host, and the button that connects. */
export function ConnectForm({
  fields,
  canSubmit,
  isSubmitting,
  onChangeIp,
  onChangePort,
  onChangeRoomId,
  onSubmit,
}: ConnectFormProps): ReactElement {
  return (
    <Stack gap="lg">
      <TextField
        label={STRINGS.clientConnect.ipLabel}
        value={fields.ip.value}
        error={fields.ip.error}
        placeholder={STRINGS.clientConnect.ipPlaceholder}
        keyboardType="decimal-pad"
        autoCapitalize="none"
        maxLength={IP_MAX_LENGTH}
        onChangeText={onChangeIp}
      />
      <TextField
        label={STRINGS.clientConnect.portLabel}
        value={fields.port.value}
        error={fields.port.error}
        keyboardType="number-pad"
        maxLength={PORT_MAX_LENGTH}
        onChangeText={onChangePort}
      />
      <TextField
        label={STRINGS.clientConnect.roomIdLabel}
        value={fields.roomId.value}
        error={fields.roomId.error}
        autoCapitalize="characters"
        maxLength={APP_CONFIG.roomIdLength}
        onChangeText={onChangeRoomId}
      />
      <Button
        label={STRINGS.clientConnect.connect}
        size="large"
        fullWidth
        disabled={!canSubmit}
        loading={isSubmitting}
        onPress={onSubmit}
      />
    </Stack>
  );
}
