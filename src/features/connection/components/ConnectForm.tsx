import type { ReactElement } from 'react';

import type { ConnectFormFields } from '@/features/connection/connection.types';
import { useFieldFocusChain } from '@/features/connection/hooks/useFieldFocusChain';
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

/**
 * Address, port and room code of the Host, and the button that connects.
 *
 * The action key of the keyboard moves to the next field, and on the last field it
 * connects. So the form can be sent while the keyboard covers the button.
 */
export function ConnectForm({
  fields,
  canSubmit,
  isSubmitting,
  onChangeIp,
  onChangePort,
  onChangeRoomId,
  onSubmit,
}: ConnectFormProps): ReactElement {
  const { secondInput, thirdInput, focusSecond, focusThird } = useFieldFocusChain();
  const submitWhenReady = canSubmit && !isSubmitting ? onSubmit : undefined;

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
        returnKeyType="next"
        submitBehavior="submit"
        onChangeText={onChangeIp}
        onSubmit={focusSecond}
      />
      <TextField
        label={STRINGS.clientConnect.portLabel}
        value={fields.port.value}
        error={fields.port.error}
        keyboardType="number-pad"
        maxLength={PORT_MAX_LENGTH}
        returnKeyType="next"
        submitBehavior="submit"
        inputRef={secondInput}
        onChangeText={onChangePort}
        onSubmit={focusThird}
      />
      <TextField
        label={STRINGS.clientConnect.roomIdLabel}
        value={fields.roomId.value}
        error={fields.roomId.error}
        autoCapitalize="characters"
        maxLength={APP_CONFIG.roomIdLength}
        returnKeyType="done"
        inputRef={thirdInput}
        onChangeText={onChangeRoomId}
        onSubmit={submitWhenReady}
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
