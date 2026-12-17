import type { ReactElement } from 'react';

import type { ConnectFormFields } from '@/features/connection/connection.types';
import { useFieldFocusChain } from '@/features/connection/hooks/useFieldFocusChain';
import { APP_CONFIG, STRINGS } from '@/shared/constants';
import { Stack, TextField } from '@/shared/ui';

export interface ConnectFieldsProps {
  readonly fields: ConnectFormFields;
  readonly onChangeIp: (text: string) => void;
  readonly onChangePort: (text: string) => void;
  readonly onChangeRoomId: (text: string) => void;
  /** Called by the action key of the last field. Left out while the form cannot be sent. */
  readonly onSubmit?: () => void;
}

/** "255.255.255.255" */
const IP_MAX_LENGTH = 15;
/** "65535" */
const PORT_MAX_LENGTH = 5;

/**
 * The three inputs of the connect form: address, port and room code of the Host.
 *
 * The action key of the keyboard moves to the next field, and on the last field it
 * sends the form. So the form can be filled in without closing the keyboard.
 *
 * The room code field has no placeholder on purpose: an example code there would
 * look like a value that is already filled in.
 */
export function ConnectFields({
  fields,
  onChangeIp,
  onChangePort,
  onChangeRoomId,
  onSubmit,
}: ConnectFieldsProps): ReactElement {
  const { secondInput, thirdInput, focusSecond, focusThird } = useFieldFocusChain();

  return (
    <Stack gap="lg">
      <TextField
        label={STRINGS.clientConnect.ipLabel}
        value={fields.ip.value}
        error={fields.ip.error}
        placeholder={STRINGS.clientConnect.ipPlaceholder}
        icon="globe"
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
        icon="router"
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
        icon="hash"
        autoCapitalize="characters"
        maxLength={APP_CONFIG.roomIdLength}
        returnKeyType="done"
        inputRef={thirdInput}
        onChangeText={onChangeRoomId}
        onSubmit={onSubmit}
      />
    </Stack>
  );
}
